import { useMemo } from 'react'
import {
  format,
  isSameDay,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
} from 'date-fns'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  Brain,
  CheckCircle2,
  Clock3,
  Gauge,
  Leaf,
  Repeat,
  Sparkles,
  TrendingUp,
  TriangleAlert,
  Zap,
} from 'lucide-react'
import { useStore } from '../store/AppStore'
import { useUi } from '../store/UiProvider'
import { BarChart, DistributionRow, Donut } from '../components/charts'
import { Button, EmptyState } from '../components/ui'
import { buildWisdom } from '../lib/wisdom'
import { percent } from '../lib/utils'

const EFFORT_COLORS = { low: '#9fbccb', medium: '#c6b2d6', high: '#e39cb0' }
const TIME_COLORS = { short: '#a2bd97', medium: '#efb9c6', long: '#c6b2d6' }
const DIFFICULTY_COLORS = { easy: '#a2bd97', moderate: '#e8c27f', difficult: '#d5909c' }

export function AnalyticsPage() {
  const { state, seedExamples } = useStore()
  const { navigate } = useUi()
  const completed = state.tasks.filter((t) => t.completed && t.completedAt)
  const wisdom = buildWisdom(state)
  const wisdomPanel = (
    <section className="relative overflow-hidden rounded-2xl border border-[rgba(var(--accent-rgb)/0.26)] bg-[linear-gradient(152deg,rgba(var(--accent-rgb)/0.1),rgba(255,255,255,0.02))] p-4 sm:p-5">
      <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(var(--accent-rgb)/0.2),transparent_70%)]" />
      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">
              <Brain size={12} className="text-[rgb(var(--accent-rgb))]" /> Wisdom
            </p>
            <h2 className="mt-1 font-display text-[20px] font-light leading-tight text-white">
              What your successes and misses are telling you
            </h2>
          </div>
          <span className="rounded-full border border-[rgba(var(--accent-rgb)/0.4)] bg-[rgba(var(--accent-rgb)/0.14)] px-2.5 py-1 text-[9.5px] uppercase tracking-[0.14em] text-[rgb(var(--accent-rgb))]">
            Read from your own record
          </span>
        </div>

        <p className="mt-3 max-w-3xl text-[13px] font-light leading-relaxed text-mist-200">
          {wisdom.verdict}
        </p>

        {wisdom.stats.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-2">
            {wisdom.stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-white/8 bg-black/15 px-3 py-1.5"
              >
                <p className="font-display text-[15px] font-light leading-none text-white">{stat.value}</p>
                <p className="mt-1 text-[9px] uppercase tracking-[0.14em] text-mist-500">{stat.label}</p>
              </div>
            ))}
          </div>
        )}

        {wisdom.points.length > 0 && (
          <div className="mt-4 grid gap-2.5 md:grid-cols-2">
            {wisdom.points.map((point, i) => {
              const Icon =
                point.kind === 'strength' ? CheckCircle2 : point.kind === 'risk' ? TriangleAlert : TrendingUp
              const tone =
                point.kind === 'strength'
                  ? 'text-emerald-200/80'
                  : point.kind === 'risk'
                    ? 'text-amber-200/80'
                    : 'text-[rgb(var(--accent-rgb))]'
              return (
                <motion.div
                  key={point.title}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="rounded-xl border border-white/8 bg-white/[0.03] p-3"
                >
                  <p className={`flex items-center gap-1.5 text-[11px] font-medium ${tone}`}>
                    <Icon size={12} className="shrink-0" />
                    {point.title}
                  </p>
                  <p className="mt-1.5 text-[11.5px] font-light leading-relaxed text-mist-400">
                    {point.body}
                  </p>
                </motion.div>
              )
            })}
          </div>
        )}

        {wisdom.next.length > 0 && (
          <div className="mt-4 rounded-xl border border-white/8 bg-black/15 p-3">
            <p className="text-[10px] uppercase tracking-[0.16em] text-mist-500">Next week, try this</p>
            <ul className="mt-2 space-y-1.5">
              {wisdom.next.map((line) => (
                <li key={line} className="flex items-start gap-2 text-[12px] font-light leading-relaxed text-mist-300">
                  <ArrowRight size={11} className="mt-1 shrink-0 text-[rgb(var(--accent-rgb))]/80" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="mt-3 text-[10px] font-light leading-relaxed text-mist-600">
          Written on this device from your own task history — deadlines, completions, reschedules and the
          bare trees in your forest. No task title is sent anywhere.
        </p>
      </div>
    </section>
  )

  const data = useMemo(() => {
    const today = new Date()
    const last14 = Array.from({ length: 14 }, (_, i) => subDays(today, 13 - i))
    const daily = last14.map((d) => ({
      label: format(d, 'd'),
      sub: format(d, 'EEE d MMM'),
      value: completed.filter((t) => isSameDay(parseISO(t.completedAt as string), d)).length,
    }))

    const weekStart = startOfWeek(today, { weekStartsOn: 1 })
    const monthStart = startOfMonth(today)
    const weekCompleted = completed.filter((t) => parseISO(t.completedAt as string) >= weekStart)
    const monthCompleted = completed.filter((t) => parseISO(t.completedAt as string) >= monthStart)

    const withDeadline = completed.filter((t) => t.deadline)
    const late = withDeadline.filter(
      (t) => parseISO(t.completedAt as string).getTime() > parseISO(t.deadline as string).getTime(),
    )
    const onTime = withDeadline.length - late.length
    const postponed = state.tasks.reduce((sum, t) => sum + t.postponed, 0)
    const completionRate = percent(completed.length, state.tasks.length)

    const weekdays = Array.from({ length: 7 }, (_, i) => {
      const start = startOfWeek(today, { weekStartsOn: 1 })
      const day = subDays(start, -i)
      return {
        label: format(day, 'EEE'),
        value: completed.filter((t) => parseISO(t.completedAt as string).getDay() === day.getDay()).length,
      }
    })
    const bestDay = [...weekdays].sort((a, b) => b.value - a.value)[0]

    const monthly = Array.from({ length: 6 }, (_, i) => {
      const month = subMonths(monthStart, 5 - i)
      return {
        label: format(month, 'MMM'),
        value: completed.filter((t) => {
          const d = parseISO(t.completedAt as string)
          return d.getMonth() === month.getMonth() && d.getFullYear() === month.getFullYear()
        }).length,
      }
    })

    const effort = (['low', 'medium', 'high'] as const).map((key) => ({
      label: key,
      value: state.tasks.filter((t) => t.effort === key).length,
      color: EFFORT_COLORS[key],
    }))
    const time = (['short', 'medium', 'long'] as const).map((key) => ({
      label: key,
      value: state.tasks.filter((t) => t.time === key).length,
    }))
    const difficulty = (['easy', 'moderate', 'difficult'] as const).map((key) => ({
      label: key,
      value: state.tasks.filter((t) => t.difficulty === key).length,
    }))

    const highEffortWeek = weekCompleted.filter((t) => t.effort === 'high').length
    const quickWins = completed.filter((t) => t.time === 'short' && t.difficulty === 'easy').length
    const averagePerDay = completed.length > 0 ? (completed.length / 14).toFixed(1) : '0'

    return {
      daily,
      weekCompleted,
      monthCompleted,
      weekdays,
      bestDay,
      monthly,
      effort,
      time,
      difficulty,
      late,
      onTime,
      withDeadline,
      postponed,
      completionRate,
      highEffortWeek,
      quickWins,
      averagePerDay,
    }
  }, [completed, state.tasks])

  if (state.tasks.length === 0) {
    return (
      <div>
        <h1 className="font-display text-[26px] font-light tracking-tight text-white sm:text-[30px]">Analytics</h1>
        <p className="mt-1 mb-4 text-[12px] font-light text-mist-500">
          Gentle insight into how you spend your energy.
        </p>
        <EmptyState
          icon={<BarChart3 size={19} />}
          title="No data to reflect on yet"
          description="Once you complete a few tasks, this page fills with your patterns: productive days, energy spent, and deadlines met."
          action={
            <div className="flex gap-2">
              <Button variant="primary" size="sm" onClick={() => navigate('tasks')}>
                Go to tasks
              </Button>
              <Button variant="ghost" size="sm" onClick={seedExamples} icon={<Sparkles size={13} />}>
                Load examples
              </Button>
            </div>
          }
        />
        <div className="mt-4">{wisdomPanel}</div>
      </div>
    )
  }

  const insights = [
    data.weekCompleted.length > 0
      ? `You completed ${data.weekCompleted.length} task${data.weekCompleted.length === 1 ? '' : 's'} this week${
          data.highEffortWeek > 0 ? `, including ${data.highEffortWeek} high-effort` : ''
        }.`
      : 'No completions this week yet — a single small task would start the pattern.',
    data.bestDay && data.bestDay.value > 0
      ? `${data.bestDay.label} is your most productive day, with ${data.bestDay.value} completions on record.`
      : 'Your most productive day will appear once you complete a few tasks.',
    data.withDeadline.length > 0
      ? `You finished ${data.onTime} of ${data.withDeadline.length} deadline-bound tasks on time (${percent(data.onTime, data.withDeadline.length)}%).`
      : 'None of your completed tasks had a deadline. Add one to track punctuality.',
    data.postponed > 0
      ? `You have moved deadlines ${data.postponed} time${data.postponed === 1 ? '' : 's'} in total. Each move is recorded, never hidden.`
      : 'You have not needed to reschedule anything yet. Steady.',
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-light tracking-tight text-white sm:text-[30px]">Analytics</h1>
          <p className="mt-1 text-[12px] font-light text-mist-500">
            Patterns, not pressure. Everything below comes from your real task history.
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-mist-400">
          <TrendingUp size={12} className="text-[rgb(var(--accent-rgb))]" />
          {data.averagePerDay} tasks/day over 14 days
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {[
          { label: 'This week', value: data.weekCompleted.length, hint: 'tasks completed', icon: CheckCircle2, tone: 'text-emerald-200' },
          { label: 'This month', value: data.monthCompleted.length, hint: 'tasks completed', icon: CalendarIcon, tone: 'text-sky-200' },
          { label: 'Completion rate', value: `${data.completionRate}%`, hint: 'of all tasks', icon: TrendingUp, tone: 'text-[rgb(var(--accent-rgb))]' },
          { label: 'On-time rate', value: data.withDeadline.length ? `${percent(data.onTime, data.withDeadline.length)}%` : '—', hint: `${data.late.length} late`, icon: Clock3, tone: 'text-amber-200' },
        ].map(({ label, value, hint, icon: Icon, tone }) => (
          <div key={label} className="glass rounded-2xl px-3.5 py-3">
            <div className="flex items-start justify-between">
              <p className="text-[10px] uppercase tracking-[0.14em] text-mist-500">{label}</p>
              <Icon size={13} className={tone} />
            </div>
            <p className="mt-1.5 font-display text-[22px] font-light leading-none text-white">{value}</p>
            <p className="mt-1 text-[10px] text-mist-600">{hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="glass rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-[10.5px] uppercase tracking-[0.16em] text-mist-400">Last 14 days</p>
              <p className="mt-0.5 text-[11px] font-light text-mist-500">Tasks completed per day</p>
            </div>
            <BarChart3 size={15} className="text-[rgb(var(--accent-rgb))]/70" />
          </div>
          <BarChart data={data.daily} height={150} />
        </div>

        <div className="glass rounded-2xl p-4">
          <p className="mb-3 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">Energy spent</p>
          <Donut
            segments={data.effort}
            centerValue={completed.length}
            centerLabel="completed"
          />
          <p className="mt-3 border-t border-white/7 pt-2.5 text-[10.5px] font-light leading-relaxed text-mist-500">
            Effort distribution across all {state.tasks.length} tasks. High-effort work is worth
            protecting time for.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="glass rounded-2xl p-4">
          <p className="mb-3 flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">
            <Clock3 size={12} className="text-sky-200" /> Time required
          </p>
          {(['short', 'medium', 'long'] as const).map((key) => (
            <DistributionRow
              key={key}
              label={key}
              value={data.time.find((x) => x.label === key)?.value ?? 0}
              total={state.tasks.length}
              color={TIME_COLORS[key]}
            />
          ))}
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="mb-3 flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">
            <Brain size={12} className="text-rose-200" /> Difficulty
          </p>
          {(['easy', 'moderate', 'difficult'] as const).map((key) => (
            <DistributionRow
              key={key}
              label={key}
              value={data.difficulty.find((x) => x.label === key)?.value ?? 0}
              total={state.tasks.length}
              color={DIFFICULTY_COLORS[key]}
            />
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="glass rounded-2xl p-4">
          <p className="mb-3 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">Most productive days</p>
          <BarChart data={data.weekdays} height={110} />
          <p className="mt-2 text-[10.5px] font-light text-mist-500">
            Completions by weekday, across your whole history.
          </p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="mb-3 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">Six-month rhythm</p>
          <BarChart data={data.monthly} height={110} />
          <p className="mt-2 text-[10.5px] font-light text-mist-500">
            A slow view of your consistency — no streaks to break.
          </p>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-3">
        {[
          { icon: Gauge, label: 'High-effort tasks', value: state.tasks.filter((t) => t.effort === 'high').length, hint: 'across all work' },
          { icon: Zap, label: 'Quick wins', value: data.quickWins, hint: 'short & easy, completed' },
          { icon: Repeat, label: 'Reschedules', value: data.postponed, hint: 'recorded, never hidden' },
        ].map(({ icon: Icon, label, value, hint }) => (
          <div key={label} className="glass flex items-center gap-3 rounded-2xl px-3.5 py-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/8 bg-white/[0.04] text-mist-300">
              <Icon size={14} />
            </span>
            <div>
              <p className="font-display text-[18px] font-light leading-none text-white">{value}</p>
              <p className="mt-1 text-[10.5px] text-mist-400">{label}</p>
              <p className="text-[9.5px] text-mist-600">{hint}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="glass relative overflow-hidden rounded-2xl p-4">
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[radial-gradient(circle,rgba(var(--accent-rgb)/0.18),transparent_70%)]" />
        <p className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">
          <Sparkles size={12} className="text-[rgb(var(--accent-rgb))]" /> What this says about you
        </p>
        <div className="mt-2.5 space-y-1.5">
          {insights.map((line, i) => (
            <motion.p
              key={i}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
              className="flex items-start gap-2 text-[12px] font-light leading-relaxed text-mist-300"
            >
              <Leaf size={11} className="mt-1 shrink-0 text-[rgb(var(--accent-rgb))]/70" />
              {line}
            </motion.p>
          ))}
          {data.late.length > 0 && (
            <p className="flex items-start gap-2 pt-1 text-[11.5px] font-light leading-relaxed text-amber-200/70">
              <TriangleAlert size={11} className="mt-1 shrink-0" />
              {data.late.length} task{data.late.length === 1 ? '' : 's'} finished after their deadline. Rescheduling
              early keeps the pressure low.
            </p>
          )}
        </div>
      </div>

      {wisdomPanel}
    </div>
  )
}

function CalendarIcon({ size, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size ?? 14}
      height={size ?? 14}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      className={className}
      aria-hidden
    >
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </svg>
  )
}
