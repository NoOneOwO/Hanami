import type { AppState, Category, Settings, Task, Tree } from '../../types'
import { requireClient } from '../supabase'
import {
  categoryRow,
  changeRow,
  noteRow,
  profilePatch,
  reminderRow,
  taskRow,
} from './mappers'

export type Op =
  | { kind: 'task.sync'; task: Task }
  | { kind: 'task.delete'; taskId: string }
  | { kind: 'task.complete'; taskId: string; completedAt: string; tree: Tree }
  | { kind: 'task.reopen'; taskId: string }
  | { kind: 'category.sync'; category: Category; index: number }
  | { kind: 'category.delete'; categoryId: string; fallbackId: string }
  | { kind: 'settings.sync'; settings: Settings }
  | { kind: 'tasks.clear' }
  | { kind: 'workspace.replace'; state: AppState }

interface DbError {
  message: string
}

function ensure(error: DbError | null): void {
  if (error) throw new Error(error.message || 'The database rejected that change.')
}

async function deleteMissing(table: string, taskId: string, userId: string, keep: string[]) {
  const db = requireClient()
  let query = db.from(table).delete().eq('task_id', taskId).eq('user_id', userId)
  if (keep.length > 0) query = query.not('id', 'in', `(${keep.join(',')})`)
  const { error } = await query
  ensure(error)
}

async function syncTask(task: Task, userId: string): Promise<void> {
  const db = requireClient()

  const { error } = await db.from('tasks').upsert(taskRow(task, userId), { onConflict: 'id' })
  ensure(error)

  if (task.reminders.length > 0) {
    const { error: reminderError } = await db
      .from('task_reminders')
      .upsert(task.reminders.map((r) => reminderRow(r, task.id, userId)), { onConflict: 'id' })
    ensure(reminderError)
  }
  await deleteMissing('task_reminders', task.id, userId, task.reminders.map((r) => r.id))

  if (task.notes.length > 0) {
    const { error: noteError } = await db
      .from('task_notes')
      .upsert(task.notes.map((n) => noteRow(n, task.id, userId)), { onConflict: 'id' })
    ensure(noteError)
  }

  if (task.history.length > 0) {
    const { error: historyError } = await db
      .from('deadline_changes')
      .upsert(task.history.map((h) => changeRow(h, task.id, userId)), { onConflict: 'id' })
    ensure(historyError)
  }
}

/** Executes one queued write. Throws on failure so the queue can retry it. */
export async function executeOp(op: Op, userId: string): Promise<void> {
  const db = requireClient()

  switch (op.kind) {
    case 'task.sync':
      await syncTask(op.task, userId)
      return

    case 'task.delete': {
      const { error } = await db.from('tasks').delete().eq('id', op.taskId).eq('user_id', userId)
      ensure(error)
      return
    }

    case 'task.complete': {
      const { error } = await db.rpc('complete_task', {
        p_task_id: op.taskId,
        p_completed_at: op.completedAt,
        p_tree: {
          id: op.tree.id,
          title: op.tree.title,
          variant: op.tree.variant,
          x: op.tree.x,
          y: op.tree.y,
          scale: op.tree.scale,
          seed: op.tree.seed,
          kind: op.tree.kind,
          importance: op.tree.importance,
        },
      })
      ensure(error)
      return
    }

    case 'task.reopen': {
      const { error } = await db.rpc('reopen_task', { p_task_id: op.taskId })
      ensure(error)
      return
    }

    case 'category.sync': {
      const { error } = await db
        .from('categories')
        .upsert(categoryRow(op.category, userId, op.index), { onConflict: 'id' })
      ensure(error)
      return
    }

    case 'category.delete': {
      const { error } = await db.rpc('delete_category', {
        p_category_id: op.categoryId,
        p_fallback_id: op.fallbackId,
      })
      ensure(error)
      return
    }

    case 'settings.sync': {
      const { error } = await db.from('profiles').upsert(
        { id: userId, ...profilePatch(op.settings) },
        { onConflict: 'id' },
      )
      ensure(error)
      return
    }

    case 'tasks.clear': {
      const { error } = await db.from('tasks').delete().eq('user_id', userId)
      ensure(error)
      return
    }

    case 'workspace.replace': {
      const { error } = await db.rpc('import_workspace', { p_data: op.state })
      ensure(error)
      return
    }

    default:
      return
  }
}

/** Stable key so repeated edits of the same row collapse into one write. */
export function opKey(op: Op): string {
  switch (op.kind) {
    case 'task.sync':
      return `${op.kind}:${op.task.id}`
    case 'task.delete':
    case 'task.complete':
    case 'task.reopen':
      return `${op.kind}:${op.taskId}`
    case 'category.sync':
      return `${op.kind}:${op.category.id}`
    case 'category.delete':
      return `${op.kind}:${op.categoryId}`
    case 'settings.sync':
      return 'settings'
    case 'tasks.clear':
      return 'tasks.clear'
    case 'workspace.replace':
      return 'workspace.replace'
    default:
      return 'unknown'
  }
}
