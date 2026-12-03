// ── Hanami data model ────────────────────────────────────────────────────────

export type Effort = 'low' | 'medium' | 'high'
export type TimeNeed = 'short' | 'medium' | 'long'
export type Difficulty = 'easy' | 'moderate' | 'difficult'
export type Priority = 'low' | 'medium' | 'high'
export type NoteKind = 'comment' | 'postpone'
/** Importance 1–3 easy · 4–6 medium · 7–9 hard · 10 insane. */
export type ImportanceLevel = 'easy' | 'medium' | 'hard' | 'insane'
/** Which plant a completed task grows, decided by its importance score. */
export type PlantKind = 'grass' | 'pine' | 'blossom' | 'mythical'

export interface Category {
  id: string
  name: string
  color: string
  icon: string
  custom?: boolean
}

export interface Reminder {
  id: string
  at: string
  enabled: boolean
  note?: string
  firedAt?: string | null
}

export interface DeadlineChange {
  id: string
  from: string | null
  to: string
  reason: string
  at: string
}

export interface TaskNote {
  id: string
  text: string
  createdAt: string
  kind: NoteKind
}

export interface Task {
  id: string
  title: string
  description: string
  categoryId: string
  effort: Effort
  time: TimeNeed
  difficulty: Difficulty
  priority: Priority
  /** 1–10, chosen when the task is created. Drives the forest plant. */
  importance: number
  createdAt: string
  deadline: string | null
  originalDeadline: string | null
  completed: boolean
  completedAt: string | null
  reminders: Reminder[]
  notes: TaskNote[]
  history: DeadlineChange[]
  postponed: number
}

export type TreeVariant =
  | 'sapling'
  | 'round'
  | 'birch'
  | 'maple'
  | 'oak'
  | 'bamboo'
  | 'pine'
  | 'cedar'
  | 'redwood'
  | 'blossom'
  | 'willow'
  | 'grass'
  | 'mythical'
  /** Planted for a task whose deadline passed unfinished. Worth nothing. */
  | 'dead'

export interface Tree {
  id: string
  taskId: string
  title: string
  completedAt: string
  x: number
  y: number
  scale: number
  variant: TreeVariant
  /** Importance of the task that planted this entry. */
  importance: number
  /** Plant family derived from the importance score. */
  kind: PlantKind
  seed: number
}

export type Accent = 'blossom' | 'sage' | 'rose' | 'peach' | 'lavender'

export interface Settings {
  name: string
  reducedMotion: boolean
  particles: boolean
  accent: Accent
  notificationsEnabled: boolean
}

export interface AppState {
  version: number
  tasks: Task[]
  categories: Category[]
  trees: Tree[]
  settings: Settings
}

export interface TaskInput {
  title: string
  description: string
  categoryId: string
  effort: Effort
  time: TimeNeed
  difficulty: Difficulty
  priority: Priority
  importance: number
  deadline: string | null
  reminders: string[]
}

export type ToastTone = 'success' | 'info' | 'warning' | 'error'

export interface Toast {
  id: string
  title: string
  body?: string
  tone: ToastTone
}
