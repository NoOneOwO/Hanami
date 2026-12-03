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
import { makeDeadTree, makeTree } from '../lib/forest'
import { ensureNotificationPermission, fireNotification, syncReminderSchedule } from '../lib/notify'
import { formatDeadline, isTaskOverdue, uid } from '../lib/utils'
import {
  onAuthChange,
  restoreSession,
  signOut as endAuthSession,
  updateProfile as updateAuthProfile,
  type AuthUser,
  type ProfilePatch,
} from '../lib/auth'
import { loadWorkspace, saveWorkspace } from '../lib/local/workspace'
import { EMPTY_SYNC, type SyncSnapshot } from '../lib/local/sync'

interface StoreValue {
  state: AppState
  ready: boolean
  authChecked: boolean
  authenticated: boolean
  loadError: string | null
  user: AuthUser | null
  sync: SyncSnapshot
  reload: () => Promise<void>
  retrySync: () => void
  signOut: () => Promise<void>
  updateProfile: (patch: ProfilePatch) => Promise<AuthUser>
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

/** "a hard 8" — used in completion toasts. */
function formatImportance(score: number): string {
  const n = clampImportance(score)
  return `a ${levelLabel(n).toLowerCase()} ${n}/10 plant`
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
  const [user, setUser] = useState<AuthUser | null>(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [sync, setSync] = useState<SyncSnapshot>(EMPTY_SYNC)

  const stateRef = useRef(state)
  stateRef.current = state
  const userIdRef = useRef<string | null>(null)
  const loadTokenRef = useRef(0)
  const saveTimerRef = useRef<number | null>(null)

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

  const persist = useCallback(async (ownerId: string, next: AppState) => {
    try {
      await saveWorkspace(ownerId, next)
      if (userIdRef.current !== ownerId) return
      setSync({ status: 'saved', pending: 0, lastSavedAt: new Date().toISOString(), message: null })
    } catch (error) {
      if (userIdRef.current !== ownerId) return
      setSync({
        status: 'retrying',
        pending: 0,
        lastSavedAt: null,
        message: error instanceof Error ? error.message : 'Could not save on this device.',
      })
    }
  }, [])

  /** Applies a change locally at once and schedules a durable save. */
  const apply = useCallback(
    (updater: (prev: AppState) => AppState) => {
      const next = updater(stateRef.current)
      stateRef.current = next
      setState(next)
      const ownerId = userIdRef.current
      if (!ownerId) return
      setSync((prev) => ({ ...prev, status: 'saving' }))
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current)
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null
        void persist(ownerId, next)
      }, 200)
    },
    [persist],
  )

  const patchTask = useCallback(
    (taskId: string, updater: (task: Task) => Task) => {
      const current = stateRef.current.tasks.find((t) => t.id === taskId)
      if (!current) return
      const nextTask = updater(current)
      apply((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? nextTask : t)),
      }))
    },
    [apply],
  )

  // ── Account session ──────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false
    const unsubscribe = onAuthChange((session) => {
      if (cancelled) return
      setUser(session?.user ?? null)
      setAuthChecked(true)
    })
    void restoreSession().then((session) => {
      if (cancelled) return
      setUser(session?.user ?? null)
      setAuthChecked(true)
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  // ── Load the garden whenever the signed-in user changes ──────────────────
  const userId = user?.id ?? null

  useEffect(() => {
    const token = ++loadTokenRef.current
    userIdRef.current = userId
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }

    if (!userId) {
      const empty = createInitialState()
      stateRef.current = empty
      setState(empty)
      setReady(false)
      setLoadError(null)
      setSync(EMPTY_SYNC)
      return
    }

    setReady(false)
    setLoadError(null)
    setSync({ ...EMPTY_SYNC, status: 'loading' })

    void (async () => {
      try {
        const fresh = await loadWorkspace(userId)
        if (token !== loadTokenRef.current) return
        stateRef.current = fresh
        setState(fresh)
        setReady(true)
        setSync(EMPTY_SYNC)
      } catch (error) {
        if (token !== loadTokenRef.current) return
        setLoadError(error instanceof Error ? error.message : 'Could not open this garden.')
      }
    })()
  }, [userId])

  const reload = useCallback(async () => {
    const ownerId = userIdRef.current
    if (!ownerId) return
    setLoadError(null)
    setSync((prev) => ({ ...prev, status: 'loading' }))
    try {
      const fresh = await loadWorkspace(ownerId)
      stateRef.current = fresh
      setState(fresh)
      setSync(EMPTY_SYNC)
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not open this garden.')
    }
  }, [])

  const retrySync = useCallback(() => {
    const ownerId = userIdRef.current
    if (!ownerId) return
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }
    setSync((prev) => ({ ...prev, status: 'saving' }))
    void persist(ownerId, stateRef.current)
  }, [persist])

  const signOut = useCallback(async () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }
    const ownerId = userIdRef.current
    if (ownerId) await saveWorkspace(ownerId, stateRef.current).catch(() => undefined)
    await endAuthSession()
  }, [])

  const updateProfile = useCallback(
    async (patch: ProfilePatch) => {
      const next = await updateAuthProfile(patch)
      setUser(next)
      if (patch.displayName !== undefined) {
        const settings = { ...stateRef.current.settings, name: next.displayName }
        apply((prev) => ({ ...prev, settings }))
      }
      return next
    },
    [apply],
  )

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
      apply((prev) => ({ ...prev, tasks }))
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
      apply((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }))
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
      apply((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
        trees: prev.trees.filter((t) => t.taskId !== id),
      }))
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
        apply((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === id ? { ...t, completed: false, completedAt: null } : t,
          ),
        }))
        pushToast('Task reopened', 'Its plant stays in the forest as a record of the work done.', 'info')
        return
      }

      const existing = stateRef.current.trees.find(
        (t) => t.taskId === id && t.variant !== 'dead',
      )
      const dead = stateRef.current.trees.find((t) => t.taskId === id && t.variant === 'dead')
      const grown = makeTree(current, completedAt as string, stateRef.current.trees.length)
      // A revived tree keeps the exact spot the dead one was standing in.
      const tree = existing ?? (dead ? { ...grown, x: dead.x, y: dead.y, seed: dead.seed } : grown)
      const nextTask: Task = { ...current, completed: true, completedAt }
      apply((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? nextTask : t)),
        trees: existing
          ? prev.trees
          : dead
            ? prev.trees.map((t) => (t.id === dead.id ? tree : t))
            : [...prev.trees, tree],
      }))
      pushToast(
        dead
          ? 'A dead tree came back to life'
          : existing
            ? 'Task completed again'
            : 'A plant has taken root',
        dead
          ? `“${current.title}” is finished at last, and the bare tree is growing again.`
          : `“${current.title}” is complete. Your forest grows by ${formatImportance(current.importance)}.`,
        dead ? 'info' : 'success',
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
      apply((prev) => ({ ...prev, categories: [...prev.categories, category] }))
      return category
    },
    [apply],
  )

  const updateCategory = useCallback(
    (id: string, patch: Partial<Category>) => {
      apply((prev) => ({
        ...prev,
        categories: prev.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }))
    },
    [apply],
  )

  const deleteCategory = useCallback(
    (id: string) => {
      const prev = stateRef.current
      if (prev.categories.length <= 1) return
      const fallback = prev.categories.find((c) => c.id !== id)
      if (!fallback) return
      apply((current) => ({
        ...current,
        categories: current.categories.filter((c) => c.id !== id),
        tasks: current.tasks.map((t) => (t.categoryId === id ? { ...t, categoryId: fallback.id } : t)),
      }))
    },
    [apply],
  )

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      const settings = { ...stateRef.current.settings, ...patch }
      apply((prev) => ({ ...prev, settings }))
    },
    [apply],
  )

  const requestNotifications = useCallback(async (): Promise<'granted' | 'denied' | 'unsupported'> => {
    const result = await ensureNotificationPermission()
    updateSettings({ notificationsEnabled: result === 'granted' })
    if (result === 'granted') void syncReminderSchedule(stateRef.current.tasks)
    return result
  }, [updateSettings])

  // Keep Android's alarm schedule in step with the reminders in the garden.
  useEffect(() => {
    if (!ready) return
    void syncReminderSchedule(state.tasks)
  }, [ready, state.tasks])

  // A deadline that passes with the task still open plants a dead tree. One
  // per task, ever — it is a record, not a penalty that keeps piling up.
  useEffect(() => {
    if (!ready) return
    const missed = state.tasks.filter(
      (task) => isTaskOverdue(task) && !state.trees.some((tree) => tree.taskId === task.id),
    )
    if (missed.length === 0) return
    const base = state.trees.length
    const now = new Date().toISOString()
    apply((prev) => ({
      ...prev,
      trees: [...prev.trees, ...missed.map((task, i) => makeDeadTree(task, now, base + i))],
    }))
    pushToast(
      missed.length === 1 ? 'A bare tree took root' : `${missed.length} bare trees took root`,
      missed.length === 1
        ? `“${missed[0].title}” passed its deadline. It stands bare in the forest until you finish it.`
        : `“${missed[0].title}” and ${missed.length - 1} more passed their deadlines. Finish them and the trees grow again.`,
      'warning',
    )
  }, [apply, pushToast, ready, state.tasks, state.trees])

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

    apply((prev) => ({
      ...prev,
      tasks: [...tasks, ...prev.tasks],
      trees: [...prev.trees, ...trees],
    }))
    pushToast('Example tasks added', 'Explore, then clear them whenever you like.', 'success')
  }, [apply, pushToast])

  const clearTasks = useCallback(() => {
    apply((prev) => ({ ...prev, tasks: [], trees: [] }))
    pushToast('Workspace cleared', 'All tasks and trees were removed.', 'info')
  }, [apply, pushToast])

  const exportData = useCallback(() => JSON.stringify(stateRef.current, null, 2), [])

  const importData = useCallback(
    (json: string) => {
      try {
        const parsed = JSON.parse(json)
        if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'Not a valid Hanami backup.' }
        const next = normalizeState(parsed)
        apply(() => next)
        pushToast(
          'Backup restored',
          `${next.tasks.length} tasks and ${next.trees.length} trees are in place.`,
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
      authenticated: Boolean(user),
      loadError,
      user,
      sync,
      reload,
      retrySync,
      signOut,
      updateProfile,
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
      user,
      sync,
      reload,
      retrySync,
      signOut,
      updateProfile,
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

