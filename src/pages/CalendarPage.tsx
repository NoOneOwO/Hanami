import { useMemo, useState, type ReactNode } from 'react'
import {
  addDays,
  addMonths,
  addWeeks,
  format,
  isPast,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { motion } from 'framer-motion'
import {
  BellRing,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  TriangleAlert,
} from 'lucide-react'
import type { Task } from '../types'
import { useStore } from '../store/AppStore'
import { useUi } from '../store/UiProvider'
import { EmptyState, IconButton, Select } from '../components/ui'
import { cx, dayKey, isTaskOverdue } from '../lib/utils'

type View = 'month' | 'week' | 'day'

interface DayData {
  completed: Task[]
  scheduled: Task[]
  overdue: Task[]
  reminders: Array<{ task: Task; at: string }>
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function CalendarPage() {
  const { state } = useStore()
  const { openTask, openComposer } = useUi()
  const [view, setView] = useState<View>('month')
  const [cursor, setCursor] = useState(() => new Date())
  const [selected, setSelected] = useState(() => new Date())

  const maps = useMemo(() => {
    const completed = new Map<string, Task[]>()
    const scheduled = new Map<string, Task[]>()
    const overdue = new Map<string, Task[]>()
    const reminders = new Map<string, Array<{ task: Task; at: string }>>()
    const add = <T,>(map: Map<string, T[]>, key: string, value: T) => {
      const list = map.get(key) ?? []
      list.push(value)
      map.set(key, list)
    }
    for (const task of state.tasks) {
      if (task.completedAt) add(completed, dayKey(task.completedAt), task)
      if (task.deadline) {
        add(scheduled, dayKey(task.deadline), task)
        if (!task.completed && isPast(parseISO(task.deadline))) add(overdue, dayKey(task.deadline), task)
      }
      for (const r of task.reminders) add(reminders, dayKey(r.at), { task, at: r.at })
    }
    return { completed, scheduled, overdue, reminders }
  }, [state.tasks])

  const dayData = (date: Date): DayData => {
    const key = dayKey(date)
    return {
      completed: maps.completed.get(key) ?? [],
      scheduled: maps.scheduled.get(key) ?? [],
      overdue: maps.overdue.get(key) ?? [],
      reminders: maps.reminders.get(key) ?? [],
    }
  }

  const monthGrid = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 })
    return Array.from({ length: 42 }, (_, i) => addDays(start, i))
  }, [cursor])

  const weekDays = useMemo(() => {
    const start = startOfWeek(cursor, { weekStartsOn: 1 })
    return Array.from({ length: 7 }, (_, i) => addDays(start, i))
  }, [cursor])

  const shift = (dir: -1 | 1) => {
    const next = view === 'month' ? addMonths(cursor, dir) : view === 'week' ? addWeeks(cursor, dir) : addDays(cursor, dir)
    setCursor(next)
    setSelected(next)
  }

  const goToday = () => {
    const now = new Date()
    setCursor(now)
    setSelected(now)
  }

  const selectedData = dayData(selected)
  const selectedTotal = selectedData.completed.length + selectedData.scheduled.length

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-light tracking-tight text-white sm:text-[30px]">Calendar</h1>
          <p className="mt-1 text-[12px] font-light text-mist-500">
            A quiet record of what you finished, what lies ahead, and what slipped.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-0.5">
          {(['month', 'week', 'day'] as View[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cx(
                'rounded-full px-3 py-1.5 text-[11.5px] capitalize transition',
                view === v ? 'bg-white/10 text-white' : 'text-mist-500 hover:text-mist-200',
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="glass rounded-3xl p-3 sm:p-4">
        {/* header */}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <IconButton label="Previous" onClick={() => shift(-1)}>
              <ChevronLeft size={16} />
            </IconButton>
            <IconButton label="Next" onClick={() => shift(1)}>
              <ChevronRight size={16} />
            </IconButton>
          </div>
          <h2 className="ml-1 font-display text-[19px] font-light text-white sm:text-[22px]">
            {view === 'day' ? format(cursor, 'd MMMM yyyy') : format(cursor, 'MMMM yyyy')}
          </h2>
          <button
            onClick={goToday}
            className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-mist-300 transition hover:border-white/25 hover:text-white"
          >
            Today
          </button>
          <div className="ml-auto flex items-center gap-1.5">
            <Select
              value={format(cursor, 'MMMM')}
              onChange={(e) => {
                const month = new Date(`${e.target.value} 1, ${cursor.getFullYear()}`)
                setCursor(month)
                setSelected(month)
              }}
              className="!w-auto !py-1.5 text-[11.5px]"
            >
              {Array.from({ length: 12 }, (_, i) => format(new Date(2024, i, 1), 'MMMM')).map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </Select>
            <Select
              value={String(cursor.getFullYear())}
              onChange={(e) => {
                const d = new Date(cursor)
                d.setFullYear(Number(e.target.value))
                setCursor(d)
                setSelected(d)
              }}
              className="!w-auto !py-1.5 text-[11.5px]"
            >
              {Array.from({ length: 12 }, (_, i) => new Date().getFullYear() - 5 + i).map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </Select>
          </div>
        </div>

        {view === 'month' && (
          <div>
            <div className="grid grid-cols-7 border-b border-white/7 pb-1.5">
              {WEEKDAYS.map((d) => (
                <div key={d} className="px-1 text-center text-[9.5px] uppercase tracking-[0.12em] text-mist-500 sm:text-[10px]">
                  {d}
                </div>
              ))}
            </div>
            <div className="mt-1.5 grid grid-cols-7 gap-1">
              {monthGrid.map((day) => {
                const data = dayData(day)
                const inMonth = isSameMonth(day, cursor)
                const isSelected = isSameDay(day, selected)
                const today = isToday(day)
                const late = data.overdue.length
                const done = data.completed.length
                const due = data.scheduled.filter((t) => !data.overdue.includes(t)).length
                return (
                  <button
                    key={day.toISOString()}
                    onClick={() => setSelected(day)}
                    className={cx(
                      'relative flex min-h-[54px] flex-col items-center justify-start rounded-lg border px-1 py-1.5 transition-all duration-200 sm:min-h-[76px] sm:rounded-xl sm:px-1.5 sm:py-2',
                      isSelected
                        ? 'border-[rgba(var(--accent-rgb)/0.55)] bg-[rgba(var(--accent-rgb)/0.13)]'
                        : 'border-transparent hover:border-white/12 hover:bg-white/[0.04]',
                      !inMonth && 'opacity-35',
                    )}
                  >
                    <span
                      className={cx(
                        'flex h-6 w-6 items-center justify-center rounded-full text-[11.5px] sm:text-[12px]',
                        today ? 'bg-[rgb(var(--accent-rgb))] font-medium text-[#4a3339]' : 'text-mist-200',
                      )}
                    >
                      {format(day, 'd')}
                    </span>
                    <div className="mt-1 flex items-center gap-0.5 sm:gap-1">
                      {done > 0 && (
                        <span className="flex h-1.5 w-1.5 items-center justify-center rounded-full bg-emerald-300/90 sm:h-[5px] sm:w-[5px]" title={`${done} completed`} />
                      )}
                      {due > 0 && (
                        <span className="h-1.5 w-1.5 rounded-full bg-sky-300/80 sm:h-[5px] sm:w-[5px]" title={`${due} due`} />
                      )}
                      {late > 0 && (
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-300/90 sm:h-[5px] sm:w-[5px]" title={`${late} overdue`} />
                      )}
                    </div>
                    <div className="mt-1 hidden w-full flex-col gap-0.5 sm:flex">
                      {data.completed.slice(0, 1).map((t) => (
                        <span key={t.id} className="truncate rounded bg-emerald-300/10 px-1 text-[9px] text-emerald-200/80">
                          {t.title}
                        </span>
                      ))}
                      {data.scheduled
                        .filter((t) => !t.completed)
                        .slice(0, 1)
                        .map((t) => (
                          <span
                            key={t.id}
                            className={cx(
                              'truncate rounded px-1 text-[9px]',
                              late > 0 ? 'bg-rose-300/10 text-rose-200/80' : 'bg-sky-300/10 text-sky-200/80',
                            )}
                          >
                            {t.title}
                          </span>
                        ))}
                    </div>
                    {data.reminders.length > 0 && (
                      <BellRing size={8} className="absolute right-1 top-1 text-[rgb(var(--accent-rgb))]/70 sm:right-1.5 sm:top-1.5" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {view === 'week' && (
          <div className="grid gap-2 md:grid-cols-7">
            {weekDays.map((day) => {
              const data = dayData(day)
              return (
                <div
                  key={day.toISOString()}
                  className={cx(
                    'flex min-h-[120px] flex-col rounded-xl border p-2',
                    isToday(day)
                      ? 'border-[rgba(var(--accent-rgb)/0.4)] bg-[rgba(var(--accent-rgb)/0.08)]'
                      : 'border-white/7 bg-white/[0.02]',
                    isSameDay(day, selected) && 'ring-1 ring-[rgba(var(--accent-rgb)/0.5)]',
                  )}
                  onClick={() => setSelected(day)}
                >
                  <div className="mb-1.5 flex items-baseline justify-between">
                    <span className="text-[10px] uppercase tracking-[0.12em] text-mist-500">
                      {format(day, 'EEE')}
                    </span>
                    <span className={cx('text-[13px]', isToday(day) ? 'text-[rgb(var(--accent-rgb))]' : 'text-mist-200')}>
                      {format(day, 'd')}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {data.completed.map((t) => (
                      <button
                        key={t.id}
                        onClick={(e) => { e.stopPropagation(); openTask(t.id) }}
                        className="flex w-full items-center gap-1 rounded bg-emerald-300/10 px-1.5 py-1 text-left text-[10px] text-emerald-200/90 hover:bg-emerald-300/20"
                      >
                        <Check size={9} strokeWidth={2.4} className="shrink-0" aria-hidden />
                        <span className="truncate">{t.title}</span>
                      </button>
                    ))}
                    {data.scheduled
                      .filter((t) => !t.completed)
                      .map((t) => (
                        <button
                          key={t.id}
                          onClick={(e) => { e.stopPropagation(); openTask(t.id) }}
                          className={cx(
                            'block w-full truncate rounded px-1.5 py-1 text-left text-[10px]',
                            isTaskOverdue(t)
                              ? 'bg-rose-300/10 text-rose-200/90 hover:bg-rose-300/20'
                              : 'bg-sky-300/10 text-sky-200/90 hover:bg-sky-300/20',
                          )}
                        >
                          {t.title}
                        </button>
                      ))}
                    {data.completed.length + data.scheduled.length === 0 && (
                      <p className="py-2 text-center text-[10px] text-mist-600">—</p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {view === 'day' && (
          <div className="rounded-2xl border border-white/7 bg-white/[0.02] p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[12px] text-mist-300">{format(cursor, 'EEEE, d MMMM yyyy')}</p>
              <span className="text-[10.5px] text-mist-500">
                {dayData(cursor).completed.length} completed · {dayData(cursor).scheduled.length} due
              </span>
            </div>
            <div className="space-y-1.5">
              {Array.from({ length: 24 }, (_, h) => h)
                .filter((h) => dayData(cursor).scheduled.some((t) => t.deadline && parseISO(t.deadline).getHours() === h))
                .map((h) => (
                  <div key={h} className="flex gap-2">
                    <span className="w-10 shrink-0 pt-0.5 text-right text-[10px] text-mist-600">
                      {String(h).padStart(2, '0')}:00
                    </span>
                    <div className="flex-1 space-y-1 border-l border-white/8 pl-2">
                      {dayData(cursor)
                        .scheduled.filter((t) => t.deadline && parseISO(t.deadline).getHours() === h)
                        .map((t) => (
                          <DayRow key={t.id} task={t} kind={isTaskOverdue(t) ? 'overdue' : 'scheduled'} onClick={() => openTask(t.id)} />
                        ))}
                    </div>
                  </div>
                ))}
              {dayData(cursor).scheduled.length === 0 && dayData(cursor).completed.length === 0 && (
                <EmptyState
                  compact
                  icon={<CalendarDays size={17} />}
                  title="Nothing scheduled"
                  description="A clear day. Add a task if you'd like to give this date a purpose."
                  action={
                    <button onClick={() => openComposer()} className="btn btn-soft btn-sm">
                      Add a task
                    </button>
                  }
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Selected day detail */}
      <motion.div
        layout
        className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]"
      >
        <div className="glass rounded-3xl p-4">
          <p className="text-[10.5px] uppercase tracking-[0.18em] text-mist-500">Selected day</p>
          <h3 className="mt-1 font-display text-[20px] font-light text-white">
            {format(selected, 'EEEE d MMMM')}
          </h3>
          <p className="mt-0.5 text-[11.5px] font-light text-mist-500">
            {selectedTotal === 0 ? 'No activity recorded' : `${selectedTotal} task${selectedTotal === 1 ? '' : 's'} in total`}
          </p>
          <div className="mt-3.5 grid grid-cols-3 gap-2">
            {[
              { label: 'Completed', value: selectedData.completed.length, color: 'text-emerald-200' },
              { label: 'Scheduled', value: selectedData.scheduled.length, color: 'text-sky-200' },
              { label: 'Overdue', value: selectedData.overdue.length, color: 'text-rose-200' },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-white/7 bg-white/[0.025] px-2.5 py-2">
                <p className={cx('font-display text-[18px] font-light leading-none', s.color)}>{s.value}</p>
                <p className="mt-1 text-[9.5px] uppercase tracking-[0.12em] text-mist-500">{s.label}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-1.5">
            <Legend color="bg-emerald-300" label="Completed on this date" />
            <Legend color="bg-sky-300" label="Deadline scheduled" />
            <Legend color="bg-rose-300" label="Became overdue" />
            <Legend color="bg-[rgb(var(--accent-rgb))]" label="Reminder rang or planned" />
          </div>
        </div>

        <div className="glass rounded-3xl p-4">
          <div className="grid gap-4 md:grid-cols-3">
            <DayColumn
              title="Completed"
              icon={<CheckCircle2 size={12} className="text-emerald-200" />}
              empty="Nothing was completed on this day."
            >
              {selectedData.completed.map((t) => (
                <DayRow
                  key={t.id}
                  task={t}
                  kind="completed"
                  onClick={() => openTask(t.id)}
                  timeLabel={t.completedAt ? format(parseISO(t.completedAt), 'HH:mm') : undefined}
                />
              ))}
            </DayColumn>

            <DayColumn
              title="Scheduled"
              icon={<Clock3 size={12} className="text-sky-200" />}
              empty="No deadlines on this day."
            >
              {selectedData.scheduled
                .filter((t) => !selectedData.overdue.includes(t))
                .map((t) => (
                  <DayRow
                    key={t.id}
                    task={t}
                    kind="scheduled"
                    onClick={() => openTask(t.id)}
                    timeLabel={t.deadline ? format(parseISO(t.deadline), 'HH:mm') : undefined}
                  />
                ))}
              {selectedData.reminders.map((r) => (
                <div key={`${r.task.id}-${r.at}`} className="flex items-start gap-1.5 rounded-lg border border-white/6 px-2 py-1.5">
                  <BellRing size={11} className="mt-0.5 shrink-0 text-[rgb(var(--accent-rgb))]" />
                  <div className="min-w-0">
                    <p className="truncate text-[11px] text-mist-300">{r.task.title}</p>
                    <p className="text-[9.5px] text-mist-500">reminder {format(parseISO(r.at), 'HH:mm')}</p>
                  </div>
                </div>
              ))}
            </DayColumn>

            <DayColumn
              title="Became overdue"
              icon={<TriangleAlert size={12} className="text-rose-200" />}
              empty="Nothing slipped on this date."
            >
              {selectedData.overdue.map((t) => (
                <DayRow key={t.id} task={t} kind="overdue" onClick={() => openTask(t.id)} />
              ))}
            </DayColumn>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2 text-[10.5px] text-mist-500">
      <span className={cx('h-1.5 w-1.5 rounded-full', color)} />
      {label}
    </div>
  )
}

function DayColumn({
  title,
  icon,
  empty,
  children,
}: {
  title: string
  icon: ReactNode
  empty: string
  children: ReactNode
}) {
  const hasChildren = Array.isArray(children) ? children.flat().filter(Boolean).length > 0 : Boolean(children)
  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-mist-400">
        {icon}
        {title}
      </p>
      <div className="space-y-1.5">
        {hasChildren ? children : <p className="text-[10.5px] font-light leading-relaxed text-mist-600">{empty}</p>}
      </div>
    </div>
  )
}

function DayRow({
  task,
  kind,
  onClick,
  timeLabel,
}: {
  task: Task
  kind: 'completed' | 'scheduled' | 'overdue'
  onClick: () => void
  timeLabel?: string
}) {
  const { state } = useStore()
  const category = state.categories.find((c) => c.id === task.categoryId)
  return (
    <button
      onClick={onClick}
      className={cx(
        'flex w-full items-start gap-1.5 rounded-lg border px-2 py-1.5 text-left transition hover:border-white/16',
        kind === 'completed'
          ? 'border-emerald-300/15 bg-emerald-300/[0.05]'
          : kind === 'overdue'
            ? 'border-rose-300/20 bg-rose-300/[0.05]'
            : 'border-white/7 bg-white/[0.02]',
      )}
    >
      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: category?.color ?? 'var(--accent)' }} />
      <span className="min-w-0 flex-1">
        <span className={cx('block truncate text-[11px]', kind === 'completed' ? 'text-mist-400' : 'text-mist-200')}>
          {task.title}
        </span>
        <span className="mt-0.5 block text-[9.5px] text-mist-500">
          {timeLabel ? `${timeLabel} · ` : ''}
          {category?.name ?? 'Uncategorised'}
          {kind === 'overdue' && ' · missed'}
        </span>
      </span>
    </button>
  )
}
