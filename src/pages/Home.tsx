import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { format, isPast, isToday, parseISO } from 'date-fns'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Flame,
  Leaf,
  ListTodo,
  Plus,
  Sparkles,
  Sprout,
  TriangleAlert,
} from 'lucide-react'
import { useStore } from '../store/AppStore'
import { useUi } from '../store/UiProvider'
import { TaskCard } from '../components/TaskCard'
import { ForestScene } from '../components/ForestScene'
import { Button, EmptyState, ProgressBar, SectionHeading } from '../components/ui'
import { cx, formatDay, isTaskOverdue, percent } from '../lib/utils'

function greeting(hour: number): string {
  if (hour < 5) return 'Still awake'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  if (hour < 21) return 'Good evening'
  return 'Good night'
}

function ProgressRing({ value }: { value: number }) {
  const radius = 50
  const circumference = 2 * Math.PI * radius
  return (
    <div className="relative h-[122px] w-[122px] shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--accent)" />
            <stop offset="100%" stopColor="var(--accent-soft)" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(146,112,104,0.14)" strokeWidth="7" />
        <motion.circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="url(#ring-grad)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - (Math.min(100, value) / 100) * circumference }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: 'drop-shadow(0 2px 5px rgba(var(--accent-rgb)/0.4))' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[26px] font-light leading-none text-white">{value}%</span>
        <span className="mt-1 text-[9.5px] uppercase tracking-[0.18em] text-mist-500">today</span>
      </div>
    </div>
  )
}

function StatTile({
  label,
  value,
  icon,
  tone,
}: {
  label: string
  value: number | string
  icon: ReactNode
  tone?: string
}) {
  return (
    <div className="glass flex items-center gap-3 rounded-2xl px-3.5 py-3">
      <span className={cx('flex h-8 w-8 items-center justify-center rounded-xl border border-white/8 bg-white/[0.04]', tone)}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="font-display text-[19px] font-light leading-none text-white">{value}</p>
        <p className="mt-1 truncate text-[10.5px] uppercase tracking-[0.14em] text-mist-500">{label}</p>
      </div>
    </div>
  )
}

export function HomePage() {
  const { state, seedExamples } = useStore()
  const { navigate, openComposer, openTask } = useUi()
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(id)
  }, [])

  const { tasks, trees, settings } = state
  const pending = tasks.filter((t) => !t.completed)
  const completed = tasks.filter((t) => t.completed)

  const dueToday = tasks.filter((t) => t.deadline && isToday(parseISO(t.deadline)))
  const pendingToday = dueToday.filter((t) => !t.completed)
  const completedToday = tasks.filter((t) => t.completedAt && isToday(parseISO(t.completedAt)))
  const overdue = pending
    .filter(isTaskOverdue)
    .sort((a, b) => new Date(a.deadline as string).getTime() - new Date(b.deadline as string).getTime())

  const upcoming = pending
    .filter((t) => t.deadline && !isPast(parseISO(t.deadline)) && !isToday(parseISO(t.deadline)))
    .sort((a, b) => new Date(a.deadline as string).getTime() - new Date(b.deadline as string).getTime())
    .slice(0, 4)

  const dayProgress = dueToday.length > 0
    ? percent(dueToday.filter((t) => t.completed).length, dueToday.length)
    : percent(completed.filter((t) => t.completedAt && isToday(parseISO(t.completedAt))).length, Math.max(completedToday.length, 1))

  const reminders = useMemo(
    () =>
      tasks
        .filter((t) => !t.completed)
        .flatMap((t) => t.reminders.map((r) => ({ task: t, reminder: r })))
        .filter(({ reminder }) => reminder.enabled && !reminder.firedAt)
        .sort((a, b) => new Date(a.reminder.at).getTime() - new Date(b.reminder.at).getTime())
        .slice(0, 3),
    [tasks],
  )

  const name = settings.name.trim()
  const greetingText = `${greeting(now.getHours())}${name ? `, ${name}` : ''}`

  if (tasks.length === 0) {
    return (
      <div className="mx-auto max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="glass relative overflow-hidden rounded-3xl px-6 py-10 text-center sm:px-12 sm:py-14"
        >
          <div className="pointer-events-none absolute inset-x-0 -top-24 h-56 bg-[radial-gradient(ellipse_at_center,rgba(var(--accent-rgb)/0.22),transparent_70%)]" />
          <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl border border-[rgba(227,156,176,0.4)] bg-[linear-gradient(150deg,rgba(255,250,247,0.95),rgba(250,224,230,0.7))] text-[#b3788a]">
            <Sprout size={26} strokeWidth={1.4} />
          </div>
          <p className="text-[10.5px] uppercase tracking-[0.28em] text-mist-500">Your quiet clearing</p>
          <h1 className="mt-3 font-display text-3xl font-light leading-tight text-white sm:text-[38px]">
            {greetingText}.
          </h1>
          <p className="mx-auto mt-3 max-w-md text-[13.5px] font-light leading-relaxed text-mist-400">
            Hanami is a quiet spring garden for your responsibilities. Add your first task and a
            small cherry sapling will appear here when you complete it.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-2 sm:flex-row">
            <Button variant="primary" onClick={() => openComposer()} icon={<Plus size={15} />}>
              Create your first task
            </Button>
            <Button variant="ghost" onClick={seedExamples} icon={<Sparkles size={14} />}>
              Load example tasks
            </Button>
          </div>
          <div className="mt-9 grid gap-2 text-left sm:grid-cols-3">
            {[
              { icon: ListTodo, title: 'Three-dimensional tasks', text: 'Effort, time and difficulty shape how each task is handled.' },
              { icon: BellRing, title: 'Reminders that ring', text: 'Real browser notifications, with multiple reminders per task.' },
              { icon: Leaf, title: 'A forest of progress', text: 'Every completed task plants a tree you can revisit.' },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-white/8 bg-white/[0.025] p-3.5">
                <Icon size={15} className="text-[rgb(var(--accent-rgb))]" />
                <p className="mt-2 text-[12px] text-mist-200">{title}</p>
                <p className="mt-1 text-[11px] font-light leading-relaxed text-mist-500">{text}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="glass relative overflow-hidden rounded-3xl px-5 py-5 sm:px-7 sm:py-6"
      >
        <div className="pointer-events-none absolute -right-20 -top-28 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(var(--accent-rgb)/0.18),transparent_68%)]" />
        <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-[10.5px] uppercase tracking-[0.2em] text-mist-500">
              <span>{format(now, 'EEEE d MMMM')}</span>
              <span className="h-1 w-1 rounded-full bg-mist-600" />
              <span className="text-[rgb(var(--accent-rgb))]">
                {pending.length === 0 ? 'all clear' : `${pending.length} open`}
              </span>
            </p>
            <h1 className="mt-2.5 font-display text-[27px] font-light leading-tight tracking-tight text-white sm:text-[34px]">
              {greetingText}
            </h1>
            <p className="mt-1.5 max-w-md text-[12.5px] font-light leading-relaxed text-mist-400">
              {pendingToday.length > 0
                ? `${pendingToday.length} task${pendingToday.length === 1 ? '' : 's'} would love your attention today. Take them one at a time.`
                : overdue.length > 0
                  ? 'Nothing due today, but a few deadlines slipped behind. A gentle reset could help.'
                  : 'Nothing is due today. Enjoy the quiet, or get ahead on something small.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="primary" size="sm" onClick={() => openComposer()} icon={<Plus size={14} />}>
                Quick add task
              </Button>
              <Button variant="soft" size="sm" onClick={() => navigate('tasks')} icon={<ArrowRight size={13} />}>
                All tasks
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigate('calendar')} icon={<CalendarDays size={13} />}>
                Calendar
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigate('analytics')} icon={<BarChart3 size={13} />}>
                Stats
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-4 self-end sm:self-auto">
            <ProgressRing value={dayProgress} />
          </div>
        </div>
        <div className="relative mt-4 flex items-center gap-2 text-[11px] text-mist-500">
          <span>{completedToday.length} completed today</span>
          <span className="h-1 w-1 rounded-full bg-mist-600" />
          <span>{trees.length} {trees.length === 1 ? 'tree' : 'trees'} planted</span>
          <span className="h-1 w-1 rounded-full bg-mist-600" />
          <span>{percent(completed.length, tasks.length)}% of all tasks done</span>
        </div>
      </motion.section>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile label="Due today" value={pendingToday.length} icon={<ListTodo size={14} className="text-sky-200" />} />
        <StatTile label="Done today" value={completedToday.length} icon={<CheckCircle2 size={14} className="text-emerald-200" />} />
        <StatTile
          label="Overdue"
          value={overdue.length}
          icon={<TriangleAlert size={14} className={overdue.length ? 'text-amber-200' : 'text-mist-500'} />}
        />
        <StatTile label="Forest trees" value={trees.length} icon={<Leaf size={14} className="text-[rgb(var(--accent-rgb))]" />} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <section>
            <SectionHeading
              title="Today's gentle focus"
              subtitle={pendingToday.length ? 'Due before midnight' : 'Nothing left for today'}
              action={
                <button onClick={() => navigate('tasks')} className="text-[11px] text-mist-500 hover:text-white">
                  view all
                </button>
              }
            />
            {pendingToday.length > 0 ? (
              <div className="space-y-2">
                {pendingToday.map((task) => (
                  <TaskCard key={task.id} task={task} compact />
                ))}
              </div>
            ) : (
              <EmptyState
                compact
                icon={<Sparkles size={17} />}
                title="Today is clear"
                description="Nothing is due today. If you feel like it, pick something small from your upcoming list."
              />
            )}
          </section>

          {overdue.length > 0 && (
            <section>
              <SectionHeading
                title="Slipped past"
                subtitle="Give these a new, realistic deadline"
                icon={<TriangleAlert size={12} className="text-amber-200" />}
              />
              <div className="space-y-2">
                {overdue.slice(0, 3).map((task) => (
                  <TaskCard key={task.id} task={task} compact />
                ))}
              </div>
            </section>
          )}

          <section>
            <SectionHeading title="Coming up" subtitle="The next deadlines on your horizon" />
            {upcoming.length > 0 ? (
              <div className="glass divide-y divide-white/6 overflow-hidden rounded-2xl">
                {upcoming.map((task) => {
                  const category = state.categories.find((c) => c.id === task.categoryId)
                  return (
                    <button
                      key={task.id}
                      onClick={() => openTask(task.id)}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white/[0.04]"
                    >
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: category?.color ?? 'var(--accent)' }}
                      />
                      <span className="min-w-0 flex-1 truncate text-[12.5px] text-mist-200">{task.title}</span>
                      <span className="shrink-0 text-[10.5px] text-mist-500">
                        {task.deadline ? formatDay(task.deadline) : ''}
                      </span>
                      <CalendarClock size={12} className="shrink-0 text-mist-600" />
                    </button>
                  )
                })}
              </div>
            ) : (
              <EmptyState
                compact
                icon={<CalendarClock size={17} />}
                title="No upcoming deadlines"
                description="Give your next task a deadline and it will appear here."
              />
            )}
          </section>
        </div>

        <div className="space-y-5">
          <section>
            <SectionHeading
              title="Your forest"
              subtitle={`${trees.length} trees · ${completed.length} tasks completed`}
              action={
                <button onClick={() => navigate('forest')} className="text-[11px] text-mist-500 hover:text-white">
                  enter
                </button>
              }
            />
            <ForestScene
              trees={trees.slice(-14)}
              compact
              className="h-[172px]"
              onSelect={() => navigate('forest')}
              emptyHint={
                <div className="text-center">
                  <Sprout size={20} className="mx-auto text-[rgb(var(--accent-rgb))]/70" />
                  <p className="mt-2 text-[12px] text-mist-300">A quiet clearing</p>
                  <p className="mt-0.5 text-[10.5px] font-light text-mist-500">
                    Complete a task to plant the first sapling.
                  </p>
                </div>
              }
            />
          </section>

          <section>
            <SectionHeading title="Upcoming reminders" icon={<BellRing size={12} className="text-[rgb(var(--accent-rgb))]" />} />
            {reminders.length > 0 ? (
              <div className="space-y-1.5">
                {reminders.map(({ task, reminder }) => (
                  <button
                    key={reminder.id}
                    onClick={() => openTask(task.id)}
                    className="glass flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition hover:border-white/16"
                  >
                    <BellRing size={13} className="mt-0.5 shrink-0 text-[rgb(var(--accent-rgb))]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] text-mist-200">{task.title}</span>
                      <span className="mt-0.5 block text-[10.5px] text-mist-500">
                        {format(parseISO(reminder.at), 'EEE d MMM · HH:mm')}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="glass rounded-xl px-3.5 py-3 text-[11.5px] font-light leading-relaxed text-mist-500">
                No reminders scheduled. Open a task and add one — it will ring even while you work
                in another tab.
              </div>
            )}
          </section>

          <section className="glass relative overflow-hidden rounded-2xl p-4">
            <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[radial-gradient(circle,rgba(var(--accent-rgb)/0.22),transparent_70%)]" />
            <p className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">
              <Flame size={12} className="text-amber-200/80" /> A gentle note
            </p>
            <p className="mt-2 font-display text-[15px] font-light leading-snug text-mist-200">
              Progress doesn't need to be loud.
            </p>
            <p className="mt-1.5 text-[11.5px] font-light leading-relaxed text-mist-500">
              {pending.length === 0
                ? 'Everything is done. Rest is part of the work.'
                : overdue.length > 0
                  ? 'Pick one overdue task and give it a kinder deadline. A forest grows one tree at a time.'
                  : 'Choose the task that would make tomorrow feel lighter, and begin there.'}
            </p>
            <div className="mt-3">
              <ProgressBar value={percent(completed.length, tasks.length)} />
              <p className="mt-1.5 text-[10px] text-mist-500">
                {completed.length} of {tasks.length} tasks completed all time
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
