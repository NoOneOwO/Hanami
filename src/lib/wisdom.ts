import { format, parseISO, startOfWeek, subDays, subWeeks } from 'date-fns'
import type { AppState, Task } from '../types'
import { isTaskOverdue, percent } from './utils'

/**
 * Wisdom, not another chart.
 *
 * This reads the whole record — what you finished, what you promised and did
 * not, when you actually work, which kinds of work you avoid — and turns it
 * into plain sentences you can act on. Everything runs on this device against
 * your own data: no task title ever leaves the app, and nothing is invented.
 */

export type WisdomKind = 'strength' | 'risk' | 'pattern'

export interface WisdomPoint {
  kind: WisdomKind
  title: string
  body: string
}

export interface Wisdom {
  verdict: string
  points: WisdomPoint[]
  next: string[]
  stats: Array<{ label: string; value: string }>
  hasData: boolean
}

function avg(values: number[]): number {
  if (values.length === 0) return 0
  return values.reduce((a, b) => a + b, 0) / values.length
}

function categoryRate(tasks: Task[], id: string) {
  const all = tasks.filter((t) => t.categoryId === id)
  const done = all.filter((t) => t.completed)
  return { label: '', all: all.length, done: done.length, rate: percent(done.length, all.length) }
}

export function buildWisdom(state: AppState): Wisdom {
  const tasks = state.tasks
  const done = tasks.filter((t) => t.completed && t.completedAt)
  const open = tasks.filter((t) => !t.completed)
  const dead = state.trees.filter((t) => t.variant === 'dead')
  const today = new Date()

  if (tasks.length === 0) {
    return {
      verdict:
        'Nothing to read yet. Finish a few tasks — including one you miss — and this page starts telling you the truth about how you work.',
      points: [],
      next: ['Add three tasks with real deadlines.', 'Complete one and let one slip, so there is something to compare.'],
      stats: [],
      hasData: false,
    }
  }

  const rate = percent(done.length, tasks.length)
  const withDeadline = done.filter((t) => t.deadline)
  const late = withDeadline.filter(
    (t) => parseISO(t.completedAt as string).getTime() > parseISO(t.deadline as string).getTime(),
  )
  const onTimeRate = percent(withDeadline.length - late.length, withDeadline.length)
  const overdueOpen = open.filter(isTaskOverdue)
  const postponed = tasks.reduce((sum, t) => sum + t.postponed, 0)

  const last14 = done.filter((t) => parseISO(t.completedAt as string) >= subDays(today, 14))
  const prev14 = done.filter((t) => {
    const d = parseISO(t.completedAt as string)
    return d >= subDays(today, 28) && d < subDays(today, 14)
  })
  const trend = last14.length - prev14.length

  const weekdays = Array.from({ length: 7 }, (_, i) => {
    const start = startOfWeek(today, { weekStartsOn: 1 })
    const day = subDays(start, -i)
    return {
      label: format(day, 'EEEE'),
      value: done.filter((t) => parseISO(t.completedAt as string).getDay() === day.getDay()).length,
    }
  })
  const bestDay = [...weekdays].sort((a, b) => b.value - a.value)[0]

  const byCategory = state.categories
    .map((c) => ({ ...categoryRate(tasks, c.id), name: c.name }))
    .filter((c) => c.all >= 2)
    .sort((a, b) => b.rate - a.rate)
  const strongest = byCategory[0]
  const weakest = byCategory[byCategory.length - 1]

  const importantDone = done.filter((t) => t.importance >= 7)
  const importantOpen = open.filter((t) => t.importance >= 7)
  const importanceGap = avg(importantDone.map((t) => t.importance)) - avg(importantOpen.map((t) => t.importance))

  const highEffort = tasks.filter((t) => t.effort === 'high')
  const highEffortRate = percent(highEffort.filter((t) => t.completed).length, highEffort.length)

  const points: WisdomPoint[] = []

  // How the record is trending right now.
  if (last14.length > 0) {
    points.push({
      kind: trend >= 0 ? 'pattern' : 'risk',
      title: trend >= 0 ? 'Momentum is holding' : 'The last fortnight went quiet',
      body:
        trend >= 0
          ? `${last14.length} finished in the last two weeks against ${prev14.length} the two weeks before. That is ${trend === 0 ? 'exactly the same pace' : `+${trend} more`} — the habit is doing the work, not motivation.`
          : `${last14.length} finished in the last two weeks against ${prev14.length} before that. Not a collapse, but the slope matters more than the count: pick two small tasks tomorrow and the line turns back.`,
    })
  }

  // The gap between promise and delivery.
  if (withDeadline.length >= 3) {
    if (onTimeRate >= 70) {
      points.push({
        kind: 'strength',
        title: 'You finish what you promise',
        body: `${onTimeRate}% of dated tasks landed before their deadline (${withDeadline.length - late.length} of ${withDeadline.length}). You can afford to give yourself harder deadlines than you do.`,
      })
    } else {
      points.push({
        kind: 'risk',
        title: 'Your deadlines are optimistic',
        body: `Only ${onTimeRate}% of dated tasks beat their deadline; ${late.length} arrived late. Your estimates are roughly ${Math.max(1, Math.round((late.length / Math.max(1, withDeadline.length)) * 100))}% too tight — add a day on purpose and you will start hitting them.`,
      })
    }
  }

  if (dead.length > 0 || overdueOpen.length > 0) {
    points.push({
      kind: 'risk',
      title: 'The bare trees in the forest',
      body: `${dead.length} ${dead.length === 1 ? 'task' : 'tasks'} went past the deadline unfinished${overdueOpen.length > 0 ? `, and ${overdueOpen.length} ${overdueOpen.length === 1 ? 'is' : 'are'} still open` : ''}. Those are not character flaws — they are tasks that were too big, too vague, or never actually chosen. Shrink one of them today and it revives.`,
    })
  }

  if (bestDay && bestDay.value >= 2) {
    points.push({
      kind: 'pattern',
      title: `${bestDay.label} is your day`,
      body: `You complete more on ${bestDay.label}s than any other day (${bestDay.value} finished). Put the hard, important task there and keep that day's calendar light.`,
    })
  }

  if (strongest && weakest && strongest.rate - weakest.rate >= 25 && strongest.name !== weakest.name) {
    points.push({
      kind: 'pattern',
      title: `${strongest.name} is not the problem`,
      body: `${strongest.name} runs at ${strongest.rate}% while ${weakest.name} sits at ${weakest.rate}%. The work you avoid is not laziness — it is usually the work with no clear first step. Give ${weakest.name} one ten-minute action this week.`,
    })
  }

  if (Math.abs(importanceGap) >= 1.2) {
    points.push({
      kind: importanceGap > 0 ? 'strength' : 'risk',
      title: importanceGap > 0 ? 'You save your best for what matters' : 'The big things are waiting',
      body:
        importanceGap > 0
          ? `Finished tasks average ${avg(done.map((t) => t.importance)).toFixed(1)}/10 importance, while the open ones average ${avg(open.map((t) => t.importance)).toFixed(1)}/10. You are clearing the heavy work rather than the easy work.`
          : `Your open tasks average ${avg(open.map((t) => t.importance)).toFixed(1)}/10 importance against ${avg(done.map((t) => t.importance)).toFixed(1)}/10 for what you finish. The valuable work is being deferred — pick the highest-importance open task and take one step.`,
    })
  }

  if (highEffort.length >= 3) {
    points.push({
      kind: highEffortRate >= 50 ? 'strength' : 'risk',
      title: highEffortRate >= 50 ? 'Heavy work does not scare you' : 'Heavy work stalls',
      body: `${highEffortRate}% of your high-effort tasks are finished (${highEffort.filter((t) => t.completed).length} of ${highEffort.length}). ${highEffortRate >= 50 ? 'You can take on one more ambitious thing without breaking the rhythm.' : 'Split the next one into three sittings; the block is size, not will.'}`,
    })
  }

  if (postponed >= 3) {
    points.push({
      kind: 'risk',
      title: 'Rescheduling is becoming the habit',
      body: `${postponed} reschedules across ${tasks.length} tasks. Every move is honest — that is why it is recorded — but a task moved more than twice is usually not a scheduling problem. Rewrite it smaller, or delete it and mean it.`,
    })
  }

  const verdict =
    done.length === 0
      ? `Nothing is finished yet, but ${tasks.length} ${tasks.length === 1 ? 'task is' : 'tasks are'} planted. The first completion changes what this page can tell you.`
      : rate >= 70
        ? `You finish ${rate}% of what you take on, and ${onTimeRate >= 60 ? 'mostly on time' : 'the finishing is stronger than the scheduling'}. Your record says this is a system that works — the next gain is in choosing better tasks, not in trying harder.`
        : rate >= 40
          ? `You finish ${rate}% of what you take on. There is real work happening here, but roughly ${100 - rate}% of your list is being carried rather than done — and carried work is what costs you quiet.`
          : `Only ${rate}% of your tasks are finished. That is not a discipline problem yet; it is a sizing problem. The list is bigger than the week, and no amount of effort fixes a list that is too big.`

  const next: string[] = []
  if (overdueOpen.length > 0 || dead.length > 0) {
    next.push(
      `Revive one bare tree: pick the smallest unfinished task and finish it today.`,
    )
  }
  if (withDeadline.length >= 3 && onTimeRate < 70) {
    next.push('Add one clear day to every deadline you set this week.')
  }
  if (weakest && strongest && strongest.rate - weakest.rate >= 25) {
    next.push(`Give “${weakest.name}” ten minutes before anything else, once.`)
  }
  if (bestDay && bestDay.value >= 2) {
    next.push(`Keep ${bestDay.label} for the one task you keep avoiding.`)
  }
  if (next.length < 2) {
    next.push('Finish three small tasks before adding a fourth to the list.')
    next.push('Leave one evening completely unplanned; rest is part of the system.')
  }

  return {
    verdict,
    points: points.slice(0, 5),
    next: next.slice(0, 3),
    stats: [
      { label: 'Completion', value: `${rate}%` },
      { label: 'On time', value: withDeadline.length ? `${onTimeRate}%` : '—' },
      { label: 'Bare trees', value: String(dead.length) },
      { label: 'Two-week trend', value: `${trend >= 0 ? '+' : ''}${trend}` },
    ],
    hasData: true,
  }
}

/** Last week's count, used by the page for a small sparkline-ish comparison. */
export function lastWeekCompletions(tasks: Task[]): number {
  const start = subWeeks(startOfWeek(new Date(), { weekStartsOn: 1 }), 1)
  return tasks.filter(
    (t) => t.completedAt && parseISO(t.completedAt) >= start && parseISO(t.completedAt) < subWeeks(start, -1),
  ).length
}
