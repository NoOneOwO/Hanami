import {
  differenceInCalendarDays,
  format,
  isPast,
  isToday,
  isTomorrow,
  parseISO,
  startOfDay,
} from 'date-fns'
import type { Difficulty, Effort, Priority, Task, TimeNeed } from '../types'

export const cx = (...parts: Array<string | false | null | undefined>) =>
  parts.filter(Boolean).join(' ')

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export const EFFORT_LABEL: Record<Effort, string> = { low: 'Low', medium: 'Medium', high: 'High' }
export const TIME_LABEL: Record<TimeNeed, string> = { short: 'Short', medium: 'Medium', long: 'Long' }
export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Easy',
  moderate: 'Moderate',
  difficult: 'Difficult',
}
export const PRIORITY_LABEL: Record<Priority, string> = { low: 'Low', medium: 'Medium', high: 'High' }

export const EFFORT_HINT: Record<Effort, string> = {
  low: 'Barely any energy',
  medium: 'A steady push',
  high: 'Deep focus demanded',
}
export const TIME_HINT: Record<TimeNeed, string> = {
  short: 'Under 30 minutes',
  medium: '30 min – 2 hours',
  long: 'Half a day or more',
}
export const DIFFICULTY_HINT: Record<Difficulty, string> = {
  easy: 'Comfortable, familiar',
  moderate: 'Needs some thought',
  difficult: 'Mentally demanding',
}

/** The combined 3-dimensional classification label, e.g. "High Effort • Long Duration • Difficult" */
export function classificationLabel(task: Pick<Task, 'effort' | 'time' | 'difficulty'>): string {
  return `${EFFORT_LABEL[task.effort]} Effort • ${TIME_LABEL[task.time]} Duration • ${
    DIFFICULTY_LABEL[task.difficulty]
  }`
}

export function classificationShort(task: Pick<Task, 'effort' | 'time' | 'difficulty'>): string {
  return `${EFFORT_LABEL[task.effort]}•${TIME_LABEL[task.time]}•${DIFFICULTY_LABEL[task.difficulty]}`
}

/** Human interpretation of the 27 combinations. */
export function classificationMeaning(task: Pick<Task, 'effort' | 'time' | 'difficulty'>): string {
  const { effort, time, difficulty } = task
  if (effort === 'high' && time === 'long' && difficulty === 'difficult')
    return 'A major, demanding project — protect real time and energy for this.'
  if (effort === 'high' && time === 'short' && difficulty === 'easy')
    return 'Intense but quick — a short burst of energy clears it.'
  if (effort === 'low' && time === 'long' && difficulty === 'easy')
    return 'Relaxed and time-consuming — easy background work.'
  if (effort === 'low' && time === 'short' && difficulty === 'difficult')
    return 'Mentally challenging but brief — a small, sharp puzzle.'
  if (effort === 'medium' && time === 'medium' && difficulty === 'moderate')
    return 'A balanced task — steady, ordinary progress.'
  const energy = effort === 'high' ? 'a lot of energy' : effort === 'medium' ? 'steady energy' : 'little energy'
  const dur = time === 'long' ? 'a long stretch of time' : time === 'medium' ? 'a moderate sitting' : 'a short sitting'
  const mind = difficulty === 'difficult' ? 'mentally demanding' : difficulty === 'moderate' ? 'reasonably engaging' : 'comfortable'
  return `Needs ${energy}, ${dur}, and is ${mind}.`
}

export const parseDay = (iso: string) => startOfDay(parseISO(iso))

export function formatDeadline(iso: string | null): string {
  if (!iso) return 'No deadline'
  const d = parseISO(iso)
  const day = differenceInCalendarDays(d, new Date())
  const time = format(d, 'HH:mm')
  if (day === 0) return `Today · ${time}`
  if (day === 1) return `Tomorrow · ${time}`
  if (day === -1) return `Yesterday · ${time}`
  if (day > 1 && day < 7) return `${format(d, 'EEEE')} · ${time}`
  return format(d, 'd MMM yyyy · HH:mm')
}

export function formatDay(iso: string): string {
  return format(parseISO(iso), 'EEE, d MMM')
}

export function isTaskOverdue(task: Task): boolean {
  if (task.completed || !task.deadline) return false
  return isPast(parseISO(task.deadline))
}

export function isTaskDueToday(task: Task): boolean {
  return !!task.deadline && isToday(parseISO(task.deadline))
}

export function isTaskDueTomorrow(task: Task): boolean {
  return !!task.deadline && isTomorrow(parseISO(task.deadline))
}

export interface DeadlineTone {
  label: string
  sub: string
  tone: 'overdue' | 'today' | 'soon' | 'later' | 'none' | 'done'
}

export function deadlineTone(task: Task): DeadlineTone {
  if (task.completed) {
    return {
      label: task.completedAt ? `Done ${format(parseISO(task.completedAt), 'd MMM')}` : 'Completed',
      sub: task.completedAt ? format(parseISO(task.completedAt), 'HH:mm') : '',
      tone: 'done',
    }
  }
  if (!task.deadline) return { label: 'No deadline', sub: 'Open-ended', tone: 'none' }
  const d = parseISO(task.deadline)
  const diff = differenceInCalendarDays(d, new Date())
  if (isPast(d)) {
    const late = Math.abs(diff)
    return {
      label: formatDeadline(task.deadline),
      sub: late === 0 ? 'Overdue earlier today' : `${late} day${late === 1 ? '' : 's'} overdue`,
      tone: 'overdue',
    }
  }
  if (diff === 0) return { label: formatDeadline(task.deadline), sub: 'Due today', tone: 'today' }
  if (diff <= 3) return { label: formatDeadline(task.deadline), sub: `In ${diff} day${diff === 1 ? '' : 's'}`, tone: 'soon' }
  return { label: formatDeadline(task.deadline), sub: `In ${diff} days`, tone: 'later' }
}

export const isQuickWin = (t: Pick<Task, 'time' | 'difficulty' | 'effort'>) =>
  t.time === 'short' && t.difficulty === 'easy'

export const isHeavy = (t: Pick<Task, 'effort'>) => t.effort === 'high'
export const isLongHaul = (t: Pick<Task, 'time'>) => t.time === 'long'
export const isMentallyChallenging = (t: Pick<Task, 'difficulty'>) => t.difficulty === 'difficult'

export function sortTasks(tasks: Task[], sort: string): Task[] {
  const copy = [...tasks]
  const rank = { high: 0, medium: 1, low: 2 } as const
  switch (sort) {
    case 'deadline':
      return copy.sort((a, b) => {
        if (!a.deadline && !b.deadline) return a.title.localeCompare(b.title)
        if (!a.deadline) return 1
        if (!b.deadline) return -1
        return parseISO(a.deadline).getTime() - parseISO(b.deadline).getTime()
      })
    case 'importance':
      return copy.sort((a, b) => (b.importance ?? 0) - (a.importance ?? 0))
    case 'priority':
      return copy.sort((a, b) => rank[a.priority] - rank[b.priority])
    case 'difficulty':
      return copy.sort(
        (a, b) =>
          ['easy', 'moderate', 'difficult'].indexOf(b.difficulty) -
          ['easy', 'moderate', 'difficult'].indexOf(a.difficulty),
      )
    case 'effort':
      return copy.sort(
        (a, b) => ['low', 'medium', 'high'].indexOf(b.effort) - ['low', 'medium', 'high'].indexOf(a.effort),
      )
    case 'category':
      return copy.sort((a, b) => a.categoryId.localeCompare(b.categoryId))
    case 'created':
      return copy.sort((a, b) => parseISO(b.createdAt).getTime() - parseISO(a.createdAt).getTime())
    case 'title':
      return copy.sort((a, b) => a.title.localeCompare(b.title))
    default:
      return copy
  }
}

export function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}

export function fromLocalInputValue(value: string): string | null {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toISOString()
}

export const dayKey = (d: Date | string) => format(typeof d === 'string' ? parseISO(d) : d, 'yyyy-MM-dd')

export function percent(part: number, whole: number): number {
  if (whole <= 0) return 0
  return Math.round((part / whole) * 100)
}

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
