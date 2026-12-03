import type { AppState } from '../../types'
import { createInitialState, normalizeState } from '../defaults'
import { get, put, STORE_WORKSPACES } from './db'

/** Each account has one private garden, keyed by its user id. */
export async function loadWorkspace(userId: string): Promise<AppState> {
  const stored = await get<AppState>(STORE_WORKSPACES, userId)
  return stored ? normalizeState(stored) : createInitialState()
}

export async function saveWorkspace(userId: string, state: AppState): Promise<void> {
  await put(STORE_WORKSPACES, userId, state)
}

export interface PublicActivity {
  taskCount: number
  completedCount: number
  treeCount: number
  categories: string[]
  recent: Array<{ id: string; title: string; completedAt: string; importance: number }>
}

/** The slice of another gardener's work that their profile shows. */
export async function loadPublicActivity(userId: string): Promise<PublicActivity> {
  const state = await loadWorkspace(userId)
  const completed = state.tasks
    .filter((task) => task.completed && task.completedAt)
    .sort((a, b) => (b.completedAt as string).localeCompare(a.completedAt as string))
  return {
    taskCount: state.tasks.length,
    completedCount: completed.length,
    treeCount: state.trees.length,
    categories: state.categories.map((category) => category.name),
    recent: completed.slice(0, 8).map((task) => ({
      id: task.id,
      title: task.title,
      completedAt: task.completedAt as string,
      importance: task.importance,
    })),
  }
}
