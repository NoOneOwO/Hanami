import type { AppState } from '../../types'
import { loadState } from '../storage'
import { DEFAULT_CATEGORIES } from '../defaults'
import { uid } from '../utils'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const asUuid = (id: string) => (UUID_RE.test(id) ? id : uid())

/**
 * Legacy category ids looked like "cat-study"; PostgreSQL uses uuids. This maps
 * a backup (or the old browser store) onto ids the database will accept while
 * keeping every relationship intact.
 */
export function toDatabaseReady(state: AppState): AppState {
  const categoryIds = new Map<string, string>()
  const categories = state.categories.map((category) => {
    const id = asUuid(category.id)
    categoryIds.set(category.id, id)
    return { ...category, id }
  })
  const safeCategories =
    categories.length > 0 ? categories : DEFAULT_CATEGORIES.map((c) => ({ ...c }))
  const fallbackCategory = safeCategories[0].id

  const taskIds = new Map<string, string>()
  const tasks = state.tasks.map((task) => {
    const id = asUuid(task.id)
    taskIds.set(task.id, id)
    return {
      ...task,
      id,
      categoryId:
        categoryIds.get(task.categoryId) ??
        (UUID_RE.test(task.categoryId) ? task.categoryId : fallbackCategory),
      reminders: task.reminders.map((r) => ({ ...r, id: asUuid(r.id) })),
      notes: task.notes.map((n) => ({ ...n, id: asUuid(n.id) })),
      history: task.history.map((h) => ({ ...h, id: asUuid(h.id) })),
    }
  })
  const byId = new Map(tasks.map((t) => [t.id, t]))

  const trees = state.trees
    .filter((tree) => taskIds.has(tree.taskId))
    .map((tree) => {
      const taskId = taskIds.get(tree.taskId) as string
      return {
        ...tree,
        id: asUuid(tree.id),
        taskId,
        title: tree.title || byId.get(taskId)?.title || '',
      }
    })

  return { ...state, version: 2, categories: safeCategories, tasks, trees }
}

/**
 * Reads whatever the local-only version left in IndexedDB / localStorage.
 * Returns null when there is nothing worth rescuing.
 */
export async function loadLegacyWorkspace(): Promise<AppState | null> {
  try {
    const legacy = await loadState()
    if (!legacy) return null
    if (legacy.tasks.length === 0 && legacy.trees.length === 0) return null
    return toDatabaseReady(legacy)
  } catch {
    return null
  }
}
