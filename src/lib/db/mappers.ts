import type {
  Accent,
  Category,
  DeadlineChange,
  Difficulty,
  Effort,
  NoteKind,
  PlantKind,
  Priority,
  Reminder,
  Settings,
  Task,
  TaskNote,
  TimeNeed,
  Tree,
  TreeVariant,
} from '../../types'
import { clampImportance, plantKindFor } from '../importance'

export interface ProfileRow {
  id: string
  display_name: string | null
  accent: string | null
  reduced_motion: boolean | null
  particles_enabled: boolean | null
  notifications_enabled: boolean | null
}

export interface CategoryRow {
  id: string
  name: string
  color: string
  icon: string
  is_custom: boolean | null
  sort_order: number | null
}

export interface TaskRow {
  id: string
  category_id: string | null
  title: string
  description: string | null
  effort: string | null
  time_need: string | null
  difficulty: string | null
  priority: string | null
  importance: number | null
  deadline: string | null
  original_deadline: string | null
  completed: boolean | null
  completed_at: string | null
  postponed_count: number | null
  created_at: string
}

export interface ReminderRow {
  id: string
  task_id: string
  remind_at: string
  enabled: boolean | null
  note: string | null
  fired_at: string | null
}

export interface NoteRow {
  id: string
  task_id: string
  body: string
  kind: string | null
  created_at: string
}

export interface DeadlineChangeRow {
  id: string
  task_id: string
  from_deadline: string | null
  to_deadline: string
  reason: string | null
  changed_at: string
}

export interface TreeRow {
  id: string
  task_id: string
  title: string | null
  tree_type: string | null
  plant_kind: string | null
  importance: number | null
  planted_at: string
  growth_stage: string | null
  position_x: number | null
  position_y: number | null
  scale: number | null
  seed: number | null
  milestones: unknown
}

/** Database timestamps are normalised to ISO-8601 so string sorting is safe. */
const iso = (value: string | null | undefined): string | null => {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

const NOW = () => new Date().toISOString()

const ACCENTS: Accent[] = ['blossom', 'sage', 'rose', 'peach', 'lavender']

export function settingsFromProfile(profile: ProfileRow | null): Settings {
  const accent = ACCENTS.includes(profile?.accent as Accent) ? (profile?.accent as Accent) : 'blossom'
  return {
    name: profile?.display_name ?? '',
    reducedMotion: Boolean(profile?.reduced_motion),
    particles: profile?.particles_enabled ?? true,
    accent,
    notificationsEnabled: Boolean(profile?.notifications_enabled),
  }
}

export function profilePatch(settings: Settings) {
  return {
    display_name: settings.name,
    accent: settings.accent,
    reduced_motion: settings.reducedMotion,
    particles_enabled: settings.particles,
    notifications_enabled: settings.notificationsEnabled,
    updated_at: NOW(),
  }
}

export function categoryFromRow(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    icon: row.icon,
    custom: Boolean(row.is_custom),
  }
}

export function categoryRow(category: Category, userId: string, index: number) {
  return {
    id: category.id,
    user_id: userId,
    name: category.name,
    color: category.color,
    icon: category.icon,
    is_custom: Boolean(category.custom),
    sort_order: index,
  }
}

export function taskFromRows(
  row: TaskRow,
  reminders: ReminderRow[],
  notes: NoteRow[],
  history: DeadlineChangeRow[],
  fallbackCategoryId: string,
): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    categoryId: row.category_id ?? fallbackCategoryId,
    effort: (row.effort ?? 'medium') as Effort,
    time: (row.time_need ?? 'medium') as TimeNeed,
    difficulty: (row.difficulty ?? 'moderate') as Difficulty,
    priority: (row.priority ?? 'medium') as Priority,
    importance: clampImportance(row.importance ?? 5),
    createdAt: iso(row.created_at) ?? NOW(),
    deadline: iso(row.deadline),
    originalDeadline: iso(row.original_deadline),
    completed: Boolean(row.completed),
    completedAt: iso(row.completed_at),
    reminders: reminders.map(reminderFromRow),
    notes: notes.map(noteFromRow),
    history: history.map(changeFromRow),
    postponed: row.postponed_count ?? 0,
  }
}

export function taskRow(task: Task, userId: string) {
  return {
    id: task.id,
    user_id: userId,
    category_id: task.categoryId,
    title: task.title,
    description: task.description,
    effort: task.effort,
    time_need: task.time,
    difficulty: task.difficulty,
    priority: task.priority,
    importance: clampImportance(task.importance),
    deadline: task.deadline,
    original_deadline: task.originalDeadline,
    completed: task.completed,
    completed_at: task.completedAt,
    postponed_count: task.postponed,
    created_at: task.createdAt,
    updated_at: NOW(),
  }
}

export function reminderRow(reminder: Reminder, taskId: string, userId: string) {
  return {
    id: reminder.id,
    user_id: userId,
    task_id: taskId,
    remind_at: reminder.at,
    enabled: reminder.enabled,
    note: reminder.note ?? null,
    fired_at: reminder.firedAt ?? null,
  }
}

export function reminderFromRow(row: ReminderRow): Reminder {
  return {
    id: row.id,
    at: iso(row.remind_at) ?? NOW(),
    enabled: row.enabled ?? true,
    note: row.note ?? undefined,
    firedAt: iso(row.fired_at),
  }
}

export function noteRow(note: TaskNote, taskId: string, userId: string) {
  return {
    id: note.id,
    user_id: userId,
    task_id: taskId,
    body: note.text,
    kind: note.kind,
    created_at: note.createdAt,
  }
}

export function noteFromRow(row: NoteRow): TaskNote {
  return {
    id: row.id,
    text: row.body,
    createdAt: iso(row.created_at) ?? NOW(),
    kind: (row.kind === 'postpone' ? 'postpone' : 'comment') as NoteKind,
  }
}

export function changeRow(change: DeadlineChange, taskId: string, userId: string) {
  return {
    id: change.id,
    user_id: userId,
    task_id: taskId,
    from_deadline: change.from,
    to_deadline: change.to,
    reason: change.reason,
    changed_at: change.at,
  }
}

export function changeFromRow(row: DeadlineChangeRow): DeadlineChange {
  return {
    id: row.id,
    from: iso(row.from_deadline),
    to: iso(row.to_deadline) ?? NOW(),
    reason: row.reason ?? '',
    at: iso(row.changed_at) ?? NOW(),
  }
}

export function treeFromRow(row: TreeRow): Tree {
  const importance = clampImportance(row.importance ?? 5)
  return {
    id: row.id,
    taskId: row.task_id,
    title: row.title ?? '',
    completedAt: iso(row.planted_at) ?? NOW(),
    x: row.position_x ?? 50,
    y: row.position_y ?? 70,
    scale: row.scale ?? 1,
    variant: (row.tree_type ?? 'round') as TreeVariant,
    importance,
    kind: (row.plant_kind as PlantKind | null) ?? plantKindFor(importance),
    seed: row.seed ?? 0.5,
  }
}
