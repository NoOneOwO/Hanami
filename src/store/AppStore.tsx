import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import type {
  AppState,
  Category,
  NoteKind,
  Settings,
  Task,
  TaskInput,
  Toast,
  ToastTone,
} from '../types'
import { createInitialState, normalizeState } from '../lib/defaults'
import { clampImportance, levelLabel } from '../lib/importance'
import { makeTree } from '../lib/forest'
import { ensureNotificationPermission, fireNotification, syncReminderSchedule } from '../lib/notify'
import { formatDeadline, uid } from '../lib/utils'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { loadWorkspace } from '../lib/db/api'
import { readCache, readOutbox, writeCache, type QueueItem } from '../lib/db/offline'
import { SyncEngine, type SyncSnapshot } from '../lib/db/sync'
import type { Op } from '../lib/db/ops'
import { loadLegacyWorkspace, toDatabaseReady } from '../lib/db/legacy'

interface StoreValue {
  state: AppState
  ready: boolean
  authChecked: boolean
  authenticated: boolean
  loadError: string | null
  user: { id: string; email: string | null } | null
  sync: SyncSnapshot
  reload: () => Promise<void>
  retrySync: () => void
  signOut: () => Promise<void>
  toasts: Toast[]
  pushToast: (title: string, body?: string, tone?: ToastTone) => void
  dismissToast: (id: string) => void
  addTask: (input: TaskInput) => Task
  updateTask: (id: string, patch: Partial<Task>) => void
  deleteTask: (id: string) => void
  toggleComplete: (id: string) => void
  addReminder: (taskId: string, at: string, note?: string) => void
  updateReminder: (
    taskId: string,
    reminderId: string,
    patch: { at?: string; enabled?: boolean; firedAt?: string | null },
  ) => void
  removeReminder: (taskId: string, reminderId: string) => void
  addNote: (taskId: string, text: string, kind?: NoteKind) => void
  rescheduleTask: (taskId: string, deadline: string, reason: string) => void
  addCategory: (input: { name: string; color: string; icon: string }) => Category
  updateCategory: (id: string, patch: Partial<Category>) => void
  deleteCategory: (id: string) => void
  updateSettings: (patch: Partial<Settings>) => void
  requestNotifications: () => Promise<'granted' | 'denied' | 'unsupported'>
  seedExamples: () => void
  clearTasks: () => void
  exportData: () => string
  importData: (json: string) => { ok: boolean; error?: string }
}

const StoreContext = createContext<StoreValue | null>(null)

const EMPTY_SYNC: SyncSnapshot = { status: 'idle', pending: 0, lastSavedAt: null, message: null }

/** "a hard 8" — used in completion toasts. */
function formatImportance(score: number): string {
  const n = clampImportance(score)
  return `a ${levelLabel(n).toLowerCase()} ${n}/10 plant`
}

interface BootResult {
  state: AppState | null
  error: string | null
  queued: QueueItem[]
}

/** One shared boot per account, so StrictMode's double mount cannot import or
 *  load the workspace twice. */
const bootRuns = new Map<string, Promise<BootResult>>()

async function bootWorkspace(userId: string): Promise<BootResult> {
  const inFlight = bootRuns.get(userId)
  if (inFlight) return inFlight

  const run = (async (): Promise<BootResult> => {
    const cached = await readCache(userId)
    const queued = await readOutbox(userId)

    // One-time rescue of progress saved by the previous local-only version.
    if (queued.length === 0) {
      try {
        const legacy = await loadLegacyWorkspace()
        const key = `hanami:legacy-imported:${userId}`
        if (legacy && !localStorage.getItem(key)) {
          const current = await loadWorkspace(userId)
          if (current.tasks.length === 0 && current.trees.length === 0) await importLegacy(legacy)
          localStorage.setItem(key, new Date().toISOString())
        }
      } catch {
        /* the local snapshot stays available; nothing is lost */
      }
    }

    try {
      const fresh = await loadWorkspace(userId)
      // When writes are still queued offline, the cached snapshot is newer.
      if (queued.length > 0 && cached) return { state: cached.state, error: null, queued }
      return { state: fresh, error: null, queued }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not reach the database.'
      if (cached) return { state: cached.state, error: message, queued }
      return { state: null, error: message, queued }
    }
  })()

  bootRuns.set(userId, run)
  void run.finally(() => {
    window.setTimeout(() => {
      if (bootRuns.get(userId) === run) bootRuns.delete(userId)
    }, 1500)
  })
  return run
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside <AppProvider>')
  return ctx
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(createInitialState)
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [session, setSession] = useState<Session | null>(null)
  const [authChecked, setAuthChecked] = useState(!isSupabaseConfigured)
  const [sync, setSync] = useState<SyncSnapshot>(EMPTY_SYNC)

  const stateRef = useRef(state)
  stateRef.current = state
  const userIdRef = useRef<string | null>(null)
  const engineRef = useRef<SyncEngine | null>(null)
  const loadTokenRef = useRef(0)

  // ── Toast helpers ────────────────────────────────────────────────────────
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const pushToast = useCallback(
    (title: string, body?: string, tone: ToastTone = 'info') => {
      const toast: Toast = { id: uid(), title, body, tone }
      setToasts((prev) => [...prev.slice(-3), toast])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== toast.id))
      }, 6500)
    },
    [],
  )

  /** Applies a change locally at once, mirrors it to IndexedDB and queues the
   *  database write. The UI never waits on the network. */
  const apply = useCallback((updater: (prev: AppState) => AppState, ops: Op[] = []) => {
    const next = updater(stateRef.current)
    stateRef.current = next
    setState(next)
    const userId = userIdRef.current
    if (userId) void writeCache(userId, next)
    ops.forEach((op) => engineRef.current?.enqueue(op))
  }, [])

  const patchTask = useCallback(
    (taskId: string, updater: (task: Task) => Task) => {
      const current = stateRef.current.tasks.find((t) => t.id === taskId)
      if (!current) return
      const nextTask = updater(current)
      apply(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? nextTask : t)),
        }),
        [{ kind: 'task.sync', task: nextTask }],
      )
    },
    [apply],
  )

  // ── Authentication session ───────────────────────────────────────────────
  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    void supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return
      setSession(data.session)
      setAuthChecked(true)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setAuthChecked(true)
    })
    return () => {
      cancelled = true
      listener.subscription.unsubscribe()
    }
  }, [])

  // ── Load the workspace whenever the signed-in user changes ───────────────
  const userId = session?.user.id ?? null

  useEffect(() => {
    const token = ++loadTokenRef.current
    engineRef.current?.dispose()
    engineRef.current = null
    userIdRef.current = userId

    if (!userId) {
      const empty = createInitialState()
      stateRef.current = empty
      setReady(false)
      setLoadError(null)
      setState(empty)
      setSync(EMPTY_SYNC)
      return
    }

    setReady(false)
    setLoadError(null)
    setSync({ ...EMPTY_SYNC, status: 'loading' })

    void (async () => {
      const result = await bootWorkspace(userId)
      if (token !== loadTokenRef.current) return

      if (result.state) {
        stateRef.current = result.state
        setState(result.state)
        void writeCache(userId, result.state)
        setReady(true)
      }

      if (result.error) {
        if (result.state) {
          pushToast(
            'Working from local cache',
            'Changes will sync when the database is reachable again.',
            'warning',
          )
        } else {
          setLoadError(result.error)
        }
      }

      const engine = new SyncEngine(userId, setSync, () => {
        void refreshAfterDrain(userId)
      })
      engineRef.current = engine
      engine.start(result.queued)
    })()

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  /** After offline writes drain, pull the authoritative server copy once. */
  const refreshAfterDrain = useCallback(async (uid: string) => {
    if ((engineRef.current?.pendingCount() ?? 0) > 0) return
    try {
      const fresh = await loadWorkspace(uid)
      if (userIdRef.current !== uid) return
      stateRef.current = fresh
      setState(fresh)
      await writeCache(uid, fresh)
      setLoadError(null)
    } catch {
      /* the queue already reports retry state */
    }
  }, [])

  const reload = useCallback(async () => {
    const uid = userIdRef.current
    if (!uid) return
    setLoadError(null)
    setSync((prev) => ({ ...prev, status: 'loading' }))
    try {
      const fresh = await loadWorkspace(uid)
      stateRef.current = fresh
      setState(fresh)
      await writeCache(uid, fresh)
      setSync((prev) => ({ ...prev, status: prev.pending > 0 ? prev.status : 'idle' }))
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not reach the database.')
    }
  }, [])

  const retrySync = useCallback(() => {
    engineRef.current?.retryNow()
  }, [])

  const signOut = useCallback(async () => {
    engineRef.current?.dispose()
    engineRef.current = null
    if (supabase) await supabase.auth.signOut()
  }, [])

  // ── Connection awareness ─────────────────────────────────────────────────
  useEffect(() => {
    const offline = () => engineRef.current?.handleOffline()
    const online = () => engineRef.current?.handleOnline()
    window.addEventListener('offline', offline)
    window.addEventListener('online', online)
    return () => {
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', online)
    }
  }, [])

  // Keep the accent + reduced-motion classes on the document root.
  useEffect(() => {
    const root = document.documentElement
    root.dataset.accent = state.settings.accent
    root.classList.toggle('calm', state.settings.reducedMotion)
  }, [state.settings.accent, state.settings.reducedMotion])

  // ── Reminder scheduler (runs while the app is open) ─────────────────────
  useEffect(() => {
    if (!ready) return
    let cancelled = false

    const tick = () => {
      if (cancelled) return
      const now = Date.now()
      const due: Array<{ task: Task; reminderId: string; at: string }> = []
      for (const task of stateRef.current.tasks) {
        if (task.completed) continue
        for (const r of task.reminders) {
          if (r.enabled && !r.firedAt && new Date(r.at).getTime() <= now) {
            due.push({ task, reminderId: r.id, at: r.at })
          }
        }
      }
      if (due.length === 0) return
      const firedAt = new Date().toISOString()
      const changed: Task[] = []
      const tasks = stateRef.current.tasks.map((task) => {
        const hits = due.filter((d) => d.task.id === task.id)
        if (hits.length === 0) return task
        const next: Task = {
          ...task,
          reminders: task.reminders.map((r) =>
            hits.some((h) => h.reminderId === r.id) ? { ...r, firedAt } : r,
          ),
        }
        changed.push(next)
        return next
      })
      if (changed.length === 0) return
      apply(
        (prev) => ({ ...prev, tasks }),
        changed.map((task): Op => ({ kind: 'task.sync', task })),
      )
      due.slice(0, 3).forEach(({ task }) => {
        void fireNotification(
          `Reminder — ${task.title}`,
          task.deadline ? `Deadline: ${formatDeadline(task.deadline)}` : 'A gentle nudge from your garden.',
        )
        pushToast(
          `Reminder — ${task.title}`,
          task.deadline ? `Deadline ${formatDeadline(task.deadline)}` : 'Gentle nudge',
          'warning',
        )
      })
    }

    tick()
    const interval = window.setInterval(tick, 15000)
    const onVisible = () => {
      if (!document.hidden) tick()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [ready, apply, pushToast])

  // ── Task actions ────────────────────────────────────────────────────────
  const addTask = useCallback(
    (input: TaskInput): Task => {
      const now = new Date().toISOString()
      const task: Task = {
        id: uid(),
        title: input.title.trim(),
        description: input.description.trim(),
        categoryId: input.categoryId,
        effort: input.effort,
        time: input.time,
        difficulty: input.difficulty,
        priority: input.priority,
        importance: clampImportance(input.importance),
        createdAt: now,
        deadline: input.deadline,
        originalDeadline: input.deadline,
        completed: false,
        completedAt: null,
        reminders: input.reminders.map((at) => ({
          id: uid(),
          at,
          enabled: true,
          firedAt: null,
        })),
        notes: [],
        history: [],
        postponed: 0,
      }
      apply((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }), [
        { kind: 'task.sync', task },
      ])
      return task
    },
    [apply],
  )

  const updateTask = useCallback(
    (id: string, patch: Partial<Task>) => {
      patchTask(id, (task) => ({ ...task, ...patch }))
    },
    [patchTask],
  )

  const deleteTask = useCallback(
    (id: string) => {
      apply(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.filter((t) => t.id !== id),
          trees: prev.trees.filter((t) => t.taskId !== id),
        }),
        [{ kind: 'task.delete', taskId: id }],
      )
    },
    [apply],
  )

  const toggleComplete = useCallback(
    (id: string) => {
      const current = stateRef.current.tasks.find((t) => t.id === id)
      if (!current) return
      const completing = !current.completed
      const completedAt = completing ? new Date().toISOString() : null

      if (!completing) {
        // Reopening never destroys what already grew: the plant stays as a
        // record of the work that was done, and re-completing cannot plant a
        // second one because the original tree is reused below.
        apply(
          (prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === id ? { ...t, completed: false, completedAt: null } : t,
            ),
          }),
          [{ kind: 'task.reopen', taskId: id }],
        )
        pushToast('Task reopened', 'Its plant stays in the forest as a record of the work done.', 'info')
        return
      }

      const existing = stateRef.current.trees.find((t) => t.taskId === id)
      const tree = existing ?? makeTree(current, completedAt as string, stateRef.current.trees.length)
      const nextTask: Task = { ...current, completed: true, completedAt }
      apply(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === id ? nextTask : t)),
          trees: existing ? prev.trees : [...prev.trees, tree],
        }),
        [
          { kind: 'task.sync', task: nextTask },
          { kind: 'task.complete', taskId: id, completedAt: completedAt as string, tree },
        ],
      )
      pushToast(
        existing ? 'Task completed again' : 'A plant has taken root',
        `“${current.title}” is complete. Your forest grows by ${formatImportance(current.importance)}.`,
        'success',
      )
    },
    [apply, pushToast],
  )

  const addReminder = useCallback(
    (taskId: string, at: string, note?: string) => {
      patchTask(taskId, (task) => ({
        ...task,
        reminders: [...task.reminders, { id: uid(), at, enabled: true, firedAt: null, note }],
      }))
    },
    [patchTask],
  )

  const updateReminder = useCallback(
    (
      taskId: string,
      reminderId: string,
      patch: { at?: string; enabled?: boolean; firedAt?: string | null },
    ) => {
      patchTask(taskId, (task) => ({
        ...task,
        reminders: task.reminders.map((r) =>
          r.id === reminderId
            ? { ...r, ...patch, firedAt: patch.at ? null : patch.firedAt ?? r.firedAt ?? null }
            : r,
        ),
      }))
    },
    [patchTask],
  )

  const removeReminder = useCallback(
    (taskId: string, reminderId: string) => {
      patchTask(taskId, (task) => ({
        ...task,
        reminders: task.reminders.filter((r) => r.id !== reminderId),
      }))
    },
    [patchTask],
  )

  const addNote = useCallback(
    (taskId: string, text: string, kind: NoteKind = 'comment') => {
      if (!text.trim()) return
      const note = { id: uid(), text: text.trim(), createdAt: new Date().toISOString(), kind }
      patchTask(taskId, (task) => ({ ...task, notes: [...task.notes, note] }))
    },
    [patchTask],
  )

  const rescheduleTask = useCallback(
    (taskId: string, deadline: string, reason: string) => {
      patchTask(taskId, (task) => {
        const at = new Date().toISOString()
        return {
          ...task,
          deadline,
          originalDeadline: task.originalDeadline ?? task.deadline,
          history: [
            ...task.history,
            { id: uid(), from: task.deadline, to: deadline, reason: reason.trim(), at },
          ],
          postponed: task.postponed + 1,
          notes: reason.trim()
            ? [...task.notes, { id: uid(), text: reason.trim(), createdAt: at, kind: 'postpone' }]
            : task.notes,
        }
      })
    },
    [patchTask],
  )

  // ── Categories & settings ───────────────────────────────────────────────
  const addCategory = useCallback(
    (input: { name: string; color: string; icon: string }) => {
      const category: Category = { ...input, id: uid(), custom: true }
      const index = stateRef.current.categories.length
      apply((prev) => ({ ...prev, categories: [...prev.categories, category] }), [
        { kind: 'category.sync', category, index },
      ])
      return category
    },
    [apply],
  )

  const updateCategory = useCallback(
    (id: string, patch: Partial<Category>) => {
      const index = stateRef.current.categories.findIndex((c) => c.id === id)
      const current = stateRef.current.categories[index]
      if (!current) return
      const category = { ...current, ...patch }
      apply(
        (prev) => ({
          ...prev,
          categories: prev.categories.map((c) => (c.id === id ? category : c)),
        }),
        [{ kind: 'category.sync', category, index }],
      )
    },
    [apply],
  )

  const deleteCategory = useCallback(
    (id: string) => {
      const prev = stateRef.current
      if (prev.categories.length <= 1) return
      const fallback = prev.categories.find((c) => c.id !== id)
      if (!fallback) return
      apply(
        (current) => ({
          ...current,
          categories: current.categories.filter((c) => c.id !== id),
          tasks: current.tasks.map((t) =>
            t.categoryId === id ? { ...t, categoryId: fallback.id } : t,
          ),
        }),
        [{ kind: 'category.delete', categoryId: id, fallbackId: fallback.id }],
      )
    },
    [apply],
  )

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      const settings = { ...stateRef.current.settings, ...patch }
      apply((prev) => ({ ...prev, settings }), [{ kind: 'settings.sync', settings }])
    },
    [apply],
  )

  const requestNotifications = useCallback(async (): Promise<'granted' | 'denied' | 'unsupported'> => {
    const result = await ensureNotificationPermission()
    updateSettings({ notificationsEnabled: result === 'granted' })
    if (result === 'granted') void syncReminderSchedule(stateRef.current.tasks)
    return result
  }, [updateSettings])

  // Keep Android's alarm schedule in step with the reminders in the database.
  useEffect(() => {
    if (!ready) return
    void syncReminderSchedule(state.tasks)
  }, [ready, state.tasks])

  // ── Data lifecycle ──────────────────────────────────────────────────────
  const seedExamples = useCallback(() => {
    const now = new Date()
    const iso = (days: number, hour = 18, minute = 0) => {
      const d = new Date(now)
      d.setDate(d.getDate() + days)
      d.setHours(hour, minute, 0, 0)
      return d.toISOString()
    }
    const cat = (name: string) =>
      stateRef.current.categories.find((c) => c.name.toLowerCase() === name.toLowerCase())?.id ??
      stateRef.current.categories[0]?.id ??
      ''
    const mk = (
      partial: Partial<Task> & Pick<Task, 'title' | 'categoryId' | 'effort' | 'time' | 'difficulty'>,
    ): Task => ({
      id: uid(),
      description: '',
      priority: 'medium',
      importance: 5,
      createdAt: iso(-7, 9),
      deadline: null,
      originalDeadline: null,
      completed: false,
      completedAt: null,
      reminders: [],
      notes: [],
      history: [],
      postponed: 0,
      ...partial,
    })

    const tasks: Task[] = [
      mk({
        title: 'Finish the machine learning assignment',
        description:
          'Complete the gradient descent notebook, write the short reflection and submit through the portal.',
        categoryId: cat('Study'),
        effort: 'high',
        time: 'long',
        difficulty: 'difficult',
        priority: 'high',
        importance: 9,
        deadline: iso(2, 23, 59),
        reminders: [{ id: uid(), at: iso(1, 20), enabled: true, firedAt: null }],
        notes: [
          {
            id: uid(),
            text: 'Started the notebook, data preprocessing is done.',
            createdAt: iso(-1, 21),
            kind: 'comment',
          },
        ],
      }),
      mk({
        title: 'Read two chapters of “Deep Work”',
        categoryId: cat('Study'),
        effort: 'low',
        time: 'medium',
        difficulty: 'easy',
        priority: 'low',
        deadline: iso(3, 21),
      }),
      mk({
        title: 'Refactor the auth module',
        description: 'Split the session helpers, add tests for token refresh.',
        categoryId: cat('Programming'),
        effort: 'medium',
        time: 'medium',
        difficulty: 'moderate',
        priority: 'high',
        deadline: iso(1, 17),
      }),
      mk({
        title: 'Ship portfolio site update',
        categoryId: cat('Projects'),
        effort: 'high',
        time: 'long',
        difficulty: 'difficult',
        priority: 'high',
        deadline: iso(-1, 18),
        notes: [
          {
            id: uid(),
            text: 'Underestimated the responsive pass.',
            createdAt: iso(-1, 19),
            kind: 'comment',
          },
        ],
      }),
      mk({
        title: 'Evening walk — 30 minutes',
        categoryId: cat('Health & Fitness'),
        effort: 'low',
        time: 'short',
        difficulty: 'easy',
        priority: 'medium',
        deadline: iso(0, 20),
      }),
      mk({
        title: 'Pay the electricity bill',
        categoryId: cat('Finance'),
        effort: 'low',
        time: 'short',
        difficulty: 'easy',
        priority: 'high',
        importance: 8,
        deadline: iso(0, 12),
        completed: true,
        completedAt: iso(0, 10, 24),
      }),
      mk({
        title: "Plan next week's study blocks",
        categoryId: cat('Personal'),
        effort: 'medium',
        time: 'short',
        difficulty: 'moderate',
        priority: 'medium',
        importance: 6,
        completed: true,
        completedAt: iso(-1, 22, 5),
        deadline: iso(-1, 21),
      }),
      mk({
        title: 'Review pull requests',
        categoryId: cat('Work'),
        effort: 'medium',
        time: 'short',
        difficulty: 'moderate',
        priority: 'medium',
        importance: 10,
        completed: true,
        completedAt: iso(-2, 16, 40),
        deadline: iso(-2, 18),
      }),
      mk({
        title: 'Tidy the desk & water the plants',
        categoryId: cat('Personal'),
        effort: 'low',
        time: 'short',
        difficulty: 'easy',
        priority: 'low',
        importance: 2,
        completed: true,
        completedAt: iso(-3, 19, 12),
      }),
    ]

    const trees = tasks
      .filter((t) => t.completed && t.completedAt)
      .sort((a, b) => (a.completedAt as string).localeCompare(b.completedAt as string))
      .map((t, i) => makeTree(t, t.completedAt as string, i))

    const next: AppState = {
      ...stateRef.current,
      tasks: [...tasks, ...stateRef.current.tasks],
      trees: [...stateRef.current.trees, ...trees],
    }
    apply(() => next, [{ kind: 'workspace.replace', state: next }])
    pushToast('Example tasks added', 'Explore, then clear them whenever you like.', 'success')
  }, [apply, pushToast])

  const clearTasks = useCallback(() => {
    apply((prev) => ({ ...prev, tasks: [], trees: [] }), [{ kind: 'tasks.clear' }])
    pushToast('Workspace cleared', 'All tasks and trees were removed.', 'info')
  }, [apply, pushToast])

  const exportData = useCallback(() => JSON.stringify(stateRef.current, null, 2), [])

  const importData = useCallback(
    (json: string) => {
      try {
        const parsed = JSON.parse(json)
        if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'Not a valid Hanami backup.' }
        const next = toDatabaseReady(normalizeState(parsed))
        apply(() => next, [{ kind: 'workspace.replace', state: next }])
        pushToast(
          'Backup restored',
          `${next.tasks.length} tasks and ${next.trees.length} trees are being written to the database.`,
          'success',
        )
        return { ok: true }
      } catch {
        return { ok: false, error: 'That file could not be read as JSON.' }
      }
    },
    [apply, pushToast],
  )

  const value = useMemo<StoreValue>(
    () => ({
      state,
      ready,
      authChecked,
      authenticated: Boolean(session),
      loadError,
      user: session?.user ? { id: session.user.id, email: session.user.email ?? null } : null,
      sync,
      reload,
      retrySync,
      signOut,
      toasts,
      pushToast,
      dismissToast,
      addTask,
      updateTask,
      deleteTask,
      toggleComplete,
      addReminder,
      updateReminder,
      removeReminder,
      addNote,
      rescheduleTask,
      addCategory,
      updateCategory,
      deleteCategory,
      updateSettings,
      requestNotifications,
      seedExamples,
      clearTasks,
      exportData,
      importData,
    }),
    [
      state,
      ready,
      authChecked,
      loadError,
      session,
      sync,
      reload,
      retrySync,
      signOut,
      toasts,
      pushToast,
      dismissToast,
      addTask,
      updateTask,
      deleteTask,
      toggleComplete,
      addReminder,
      updateReminder,
      removeReminder,
      addNote,
      rescheduleTask,
      addCategory,
      updateCategory,
      deleteCategory,
      updateSettings,
      requestNotifications,
      seedExamples,
      clearTasks,
      exportData,
      importData,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

/** Imports the previous version's local workspace into PostgreSQL. */
async function importLegacy(state: AppState): Promise<void> {
  if (!supabase) return
  const prepared = toDatabaseReady(state)
  const { error } = await supabase.rpc('import_workspace', { p_data: prepared })
  if (error) throw new Error(error.message)
}
