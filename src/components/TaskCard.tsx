import { parseISO } from 'date-fns'
import { motion } from 'framer-motion'
import {
  Bell,
  BellRing,
  Brain,
  Check,
  Clock3,
  Gauge,
  CalendarClock,
  Pencil,
  Trash2,
} from 'lucide-react'
import type { Task } from '../types'
import { useStore } from '../store/AppStore'
import { useUi } from '../store/UiProvider'
import { categoryIcon } from '../lib/icons'
import { levelColor, levelLabel, clampImportance } from '../lib/importance'
import { cx, deadlineTone } from '../lib/utils'
import { Badge, IconButton } from './ui'

const TONE_CLASS = {
  overdue: 'text-rose-300',
  today: 'text-amber-200',
  soon: 'text-sky-200',
  later: 'text-mist-400',
  none: 'text-mist-500',
  done: 'text-emerald-200',
} as const

const PRIORITY_DOT = {
  high: 'bg-rose-300/90',
  medium: 'bg-amber-200/90',
  low: 'bg-sky-300/80',
} as const

export function TaskCard({ task, compact = false }: { task: Task; compact?: boolean }) {
  const { state, toggleComplete, deleteTask, pushToast } = useStore()
  const { openTask: openDetail, openComposer } = useUi()

  const category = state.categories.find((c) => c.id === task.categoryId)
  const CatIcon = categoryIcon(category?.icon ?? 'Sparkles')
  const tone = deadlineTone(task)
  const nextReminder = task.reminders
    .filter((r) => r.enabled && !r.firedAt)
    .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())[0]

  const handleDelete = () => {
    deleteTask(task.id)
    pushToast('Task removed', `“${task.title}” was deleted.`, 'info')
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cx(
        'glass card-hover group relative cursor-pointer overflow-hidden rounded-2xl',
        task.completed && 'opacity-70',
      )}
      onClick={() => openDetail(task.id)}
    >
      <span
        className="absolute inset-y-0 left-0 w-[3px]"
        style={{ backgroundColor: category?.color ?? '#a78bfa', opacity: task.completed ? 0.4 : 0.85 }}
      />

      <div className={cx('pl-4 pr-3', compact ? 'py-3' : 'py-3.5 sm:py-4')}>
        <div className="flex items-start gap-3">
          <button
            onClick={(e) => {
              e.stopPropagation()
              toggleComplete(task.id)
            }}
            aria-label={task.completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
            aria-pressed={task.completed}
            className={cx(
              'mt-0.5 flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full border transition-all duration-300 ring-soft',
              task.completed
                ? 'border-transparent bg-[rgb(var(--accent-rgb))] text-[#4a3339] shadow-[0_1px_4px_rgba(var(--accent-rgb)/0.45)]'
                : 'border-white/25 text-transparent hover:border-[rgba(var(--accent-rgb)/0.8)] hover:bg-[rgba(var(--accent-rgb)/0.12)]',
            )}
          >
            <Check size={12} strokeWidth={3} />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h4
                className={cx(
                  'min-w-0 text-[14px] font-normal leading-snug text-mist-100',
                  task.completed && 'strike text-mist-500',
                )}
              >
                {task.title}
              </h4>
              <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100 max-sm:opacity-100">
                <IconButton
                  label="Edit task"
                  className="h-7 w-7 border-white/8 bg-transparent text-mist-500 hover:text-white"
                  onClick={(e) => {
                    e.stopPropagation()
                    openComposer(task)
                  }}
                >
                  <Pencil size={12.5} />
                </IconButton>
                <IconButton
                  label="Delete task"
                  className="h-7 w-7 border-white/8 bg-transparent text-mist-500 hover:text-rose-300"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDelete()
                  }}
                >
                  <Trash2 size={12.5} />
                </IconButton>
              </div>
            </div>

            {!compact && task.description && (
              <p className="mt-1 line-clamp-2 text-[12px] font-light leading-relaxed text-mist-500">
                {task.description}
              </p>
            )}

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <Badge color={category?.color} icon={<CatIcon size={10.5} />}>
                {category?.name ?? 'Uncategorised'}
              </Badge>
              <span
                className="inline-flex items-center gap-1 rounded-full border border-white/8 bg-white/[0.04] px-1.5 py-0.5 text-[10.5px] text-mist-400"
                title={`Effort: ${task.effort}`}
              >
                <Gauge size={10.5} className="text-[rgb(var(--accent-rgb))]" /> {task.effort}
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-full border border-white/8 bg-white/[0.04] px-1.5 py-0.5 text-[10.5px] text-mist-400"
                title={`Time required: ${task.time}`}
              >
                <Clock3 size={10.5} className="text-sky-300/80" /> {task.time}
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-full border border-white/8 bg-white/[0.04] px-1.5 py-0.5 text-[10.5px] text-mist-400"
                title={`Difficulty: ${task.difficulty}`}
              >
                <Brain size={10.5} className="text-rose-300/70" /> {task.difficulty}
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10.5px] font-medium"
                style={{
                  borderColor: `${levelColor(task.importance)}66`,
                  backgroundColor: `${levelColor(task.importance)}1f`,
                  color: levelColor(task.importance),
                }}
                title={`Importance ${clampImportance(task.importance)}/10 · ${levelLabel(task.importance)}`}
              >
                {clampImportance(task.importance)}/10
              </span>
              <span
                className="ml-auto flex items-center gap-1 text-[10.5px] text-mist-500"
                title={`${task.priority} priority`}
              >
                <span className={cx('h-1.5 w-1.5 rounded-full', PRIORITY_DOT[task.priority])} />
                {task.priority}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
              <span className={cx('inline-flex items-center gap-1', TONE_CLASS[tone.tone])}>
                <CalendarClock size={11.5} strokeWidth={1.8} />
                {tone.label}
                {tone.sub && tone.tone !== 'done' && (
                  <span className="text-mist-500">· {tone.sub}</span>
                )}
              </span>
              {task.reminders.length > 0 && !task.completed && (
                <span
                  className={cx(
                    'inline-flex items-center gap-1',
                    nextReminder ? 'text-mist-400' : 'text-mist-600',
                  )}
                  title={
                    nextReminder
                      ? `Reminder ${parseISO(nextReminder.at).toLocaleString()}`
                      : 'Reminder already rang'
                  }
                >
                  {nextReminder ? <BellRing size={11} /> : <Bell size={11} />}
                  {nextReminder
                    ? `${task.reminders.filter((r) => r.enabled).length} reminder${
                        task.reminders.filter((r) => r.enabled).length === 1 ? '' : 's'
                      }`
                    : 'reminded'}
                </span>
              )}
              {task.notes.length > 0 && (
                <span className="text-[10.5px] text-mist-500">{task.notes.length} notes</span>
              )}
              {task.postponed > 0 && (
                <span className="text-[10.5px] text-amber-200/70">
                  rescheduled {task.postponed}×
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  )
}
