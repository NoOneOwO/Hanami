import type { AppState } from '../../types'
import { requireClient } from '../supabase'
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../defaults'
import { categoryRow, taskFromRows, treeFromRow, settingsFromProfile } from './mappers'
import type {
  CategoryRow,
  DeadlineChangeRow,
  NoteRow,
  ProfileRow,
  ReminderRow,
  TaskRow,
  TreeRow,
} from './mappers'

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message || 'Could not reach the database.')
  return (result.data ?? []) as T
}

/** Inserts the default categories once per account; the fixed ids make it idempotent. */
export async function seedDefaultCategories(userId: string): Promise<AppState['categories']> {
  const db = requireClient()
  const rows = DEFAULT_CATEGORIES.map((c, i) => categoryRow(c, userId, i))
  const { error } = await db.from('categories').upsert(rows, { onConflict: 'id', ignoreDuplicates: true })
  if (error) throw new Error(error.message)
  return DEFAULT_CATEGORIES.map((c) => ({ ...c }))
}

/**
 * Pulls the whole private workspace. Every table is filtered by RLS as well as
 * by an explicit user filter, so a stale token can never read another garden.
 */
export async function loadWorkspace(userId: string): Promise<AppState> {
  const db = requireClient()

  const [profileRes, categoriesRes, tasksRes, remindersRes, notesRes, changesRes, treesRes] =
    await Promise.all([
      db.from('profiles').select('*').eq('id', userId).maybeSingle(),
      db.from('categories').select('*').eq('user_id', userId).order('sort_order', { ascending: true }),
      db.from('tasks').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      db.from('task_reminders').select('*').eq('user_id', userId),
      db.from('task_notes').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
      db.from('deadline_changes').select('*').eq('user_id', userId).order('changed_at', { ascending: true }),
      db.from('trees').select('*').eq('user_id', userId).order('planted_at', { ascending: true }),
    ])

  if (profileRes.error) throw new Error(profileRes.error.message)
  if (categoriesRes.error) throw new Error(categoriesRes.error.message)
  if (tasksRes.error) throw new Error(tasksRes.error.message)
  if (remindersRes.error) throw new Error(remindersRes.error.message)
  if (notesRes.error) throw new Error(notesRes.error.message)
  if (changesRes.error) throw new Error(changesRes.error.message)
  if (treesRes.error) throw new Error(treesRes.error.message)

  const profile = (profileRes.data as ProfileRow | null) ?? null

  // First sign-in: create the preferences row so later updates have a target.
  if (!profile) {
    const { error } = await db.from('profiles').upsert(
      {
        id: userId,
        ...settingsRow(DEFAULT_SETTINGS),
        created_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )
    if (error) throw new Error(error.message)
  }

  let categories: AppState['categories'] = (unwrap<CategoryRow[]>(categoriesRes) ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    color: row.color,
    icon: row.icon,
    custom: Boolean(row.is_custom),
  }))
  if (categories.length === 0) categories = await seedDefaultCategories(userId)

  const fallbackCategoryId = categories[0]?.id ?? ''

  const reminders = unwrap<ReminderRow[]>(remindersRes)
  const notes = unwrap<NoteRow[]>(notesRes)
  const changes = unwrap<DeadlineChangeRow[]>(changesRes)

  const group = <T extends { task_id: string }>(rows: T[]) => {
    const map = new Map<string, T[]>()
    for (const row of rows) {
      const list = map.get(row.task_id)
      if (list) list.push(row)
      else map.set(row.task_id, [row])
    }
    return map
  }

  const remindersByTask = group(reminders)
  const notesByTask = group(notes)
  const changesByTask = group(changes)

  const tasks = (unwrap<TaskRow[]>(tasksRes) ?? []).map((row) =>
    taskFromRows(
      row,
      remindersByTask.get(row.id) ?? [],
      notesByTask.get(row.id) ?? [],
      changesByTask.get(row.id) ?? [],
      fallbackCategoryId,
    ),
  )

  const trees = (unwrap<TreeRow[]>(treesRes) ?? []).map(treeFromRow)

  return {
    version: 2,
    tasks,
    categories,
    trees,
    settings: settingsFromProfile(profile),
  }
}

function settingsRow(settings: typeof DEFAULT_SETTINGS) {
  return {
    display_name: settings.name,
    accent: settings.accent,
    reduced_motion: settings.reducedMotion,
    particles_enabled: settings.particles,
    notifications_enabled: settings.notificationsEnabled,
  }
}

/** Replaces the whole workspace in one transaction (backup restore). */
export async function replaceWorkspace(state: AppState): Promise<void> {
  const db = requireClient()
  const { error } = await db.rpc('import_workspace', { p_data: state })
  if (error) throw new Error(error.message)
}
