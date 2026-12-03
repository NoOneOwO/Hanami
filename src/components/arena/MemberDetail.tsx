import { useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { X } from 'lucide-react'
import type { AppState } from '../../types'
import { memberBreakdown, type Standing } from '../../lib/social'
import { achievementsFor, KIND_LABEL, tierFor } from '../../lib/score'
import type { PlantKind } from '../../types'
import { useStore } from '../../store/AppStore'
import { Modal, SectionHeading } from '../ui'
import { UserAvatar } from '../UserAvatar'
import { FactionTag, ScoreMeter, StreakFlame, TierChip } from './shared'
import { cx } from '../../lib/utils'

const KIND_ORDER: PlantKind[] = ['grass', 'pine', 'blossom', 'mythical']

/**
 * Everything a faction member (or anyone on the global board) can know about
 * another gardener: score anatomy, plant collection, categories, recent work.
 */
export function MemberDetail({
  standing,
  role,
  onClose,
}: {
  standing: Standing
  role?: string | null
  onClose: () => void
}) {
  const { state: myState } = useStore()
  const [state, setState] = useState<AppState | null>(null)

  useEffect(() => {
    let live = true
    void memberBreakdown(standing.user.id).then((result) => {
      if (live) setState(result.state)
    })
    return () => {
      live = false
    }
  }, [standing.user.id])

  const { breakdown, user } = standing
  const { tier, next, progress } = tierFor(breakdown.total)
  const achievements = achievementsFor(state ?? myState, breakdown, {
    rank: standing.rank,
    factionName: standing.faction?.name ?? null,
  })

  const recent = state
    ? [...state.tasks]
        .filter((task) => task.completed && task.completedAt)
        .sort((a, b) => (b.completedAt as string).localeCompare(a.completedAt as string))
        .slice(0, 6)
    : []

  const parts = [
    { label: 'Forest', value: breakdown.treePoints, color: '#8fae82' },
    { label: 'Finished tasks', value: breakdown.taskPoints, color: '#94b6c7' },
    { label: 'Streak', value: breakdown.streakPoints, color: '#d7a05f' },
  ]

  return (
    <Modal
      open
      onClose={onClose}
      title={user.displayName || user.username}
      subtitle={`@${user.username} · rank #${standing.rank}`}
      size="lg"
      footer={
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] text-mist-500">
            Joined {format(parseISO(user.createdAt), 'd MMM yyyy')}
          </span>
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[11px] text-mist-400 transition hover:text-white"
          >
            <X size={11} /> close
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-start gap-3">
          <UserAvatar src={user.avatar} name={user.displayName || user.username} size={64} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <TierChip name={tier.name} color={tier.color} />
              <FactionTag faction={standing.faction} />
              <StreakFlame days={breakdown.streak} />
              {role && (
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[9.5px] uppercase tracking-[0.12em] text-mist-400">
                  {role}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[11.5px] font-light leading-relaxed text-mist-400">
              {user.bio || 'No bio written yet.'}
            </p>
          </div>
          <div className="text-right">
            <p className="font-display text-[26px] font-light leading-none text-white">
              {breakdown.total.toLocaleString()}
            </p>
            <p className="text-[9.5px] uppercase tracking-[0.16em] text-mist-500">forest score</p>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-[10.5px] text-mist-500">
            <span>{tier.name}</span>
            <span>
              {next ? `${(next.min - breakdown.total).toLocaleString()} to ${next.name}` : 'Highest tier'}
            </span>
          </div>
          <ScoreMeter value={progress} max={100} color={tier.color} height={7} />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: 'Trees', value: breakdown.trees },
            { label: 'Completed', value: breakdown.completed },
            { label: 'Streak', value: `${breakdown.streak}d` },
            { label: 'This week', value: breakdown.weekly },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-white/7 bg-white/[0.02] px-3 py-2">
              <p className="text-[9.5px] uppercase tracking-[0.14em] text-mist-500">{stat.label}</p>
              <p className="mt-0.5 font-display text-[17px] font-light text-white">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="border-t border-white/8 pt-3">
          <SectionHeading title="Score anatomy" subtitle="Where the points come from" />
          <div className="space-y-2">
            {parts.map((part) => (
              <div key={part.label}>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-mist-400">{part.label}</span>
                  <span className="text-mist-200">{part.value.toLocaleString()}</span>
                </div>
                <ScoreMeter value={part.value} max={Math.max(breakdown.total, 1)} color={part.color} />
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-white/7 bg-white/[0.02] p-3">
            <p className="text-[10px] uppercase tracking-[0.16em] text-mist-500">Plant collection</p>
            <div className="mt-2 space-y-1.5">
              {KIND_ORDER.map((kind) => (
                <div key={kind} className="flex items-center justify-between text-[11.5px]">
                  <span className="text-mist-400">{KIND_LABEL[kind]}</span>
                  <span className="text-mist-100">{breakdown.kinds[kind]}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-white/7 bg-white/[0.02] p-3">
            <p className="text-[10px] uppercase tracking-[0.16em] text-mist-500">Categories in use</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(state?.categories ?? []).slice(0, 8).map((category) => (
                <span
                  key={category.id}
                  className="inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px]"
                  style={{ borderColor: `${category.color}44`, backgroundColor: `${category.color}18`, color: category.color }}
                >
                  {category.name}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-white/8 pt-3">
          <SectionHeading title="Trophies" subtitle={`${achievements.filter((a) => a.earned).length} of ${achievements.length} earned`} />
          <div className="stagger-rows grid grid-cols-3 gap-1.5 sm:grid-cols-4">
            {achievements.map((achievement) => (
              <div
                key={achievement.key}
                title={achievement.description}
                className={cx(
                  'rounded-xl border px-2 py-2 text-center transition',
                  achievement.earned
                    ? 'border-[rgba(var(--accent-rgb)/0.32)] bg-[rgba(var(--accent-rgb)/0.1)]'
                    : 'border-white/6 bg-white/[0.015] opacity-45 grayscale',
                )}
              >
                <span
                  className={cx(
                    'inline-flex h-7 w-7 items-center justify-center rounded-lg',
                    achievement.earned ? 'bg-[rgba(var(--accent-rgb)/0.14)] text-[rgb(var(--accent-rgb))]' : 'text-mist-500',
                  )}
                >
                  <achievement.icon size={15} strokeWidth={1.7} />
                </span>
                <p className="mt-0.5 text-[9.5px] leading-tight text-mist-300">{achievement.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-white/8 pt-3">
          <SectionHeading title="Recently grown" subtitle="Last tasks they finished" />
          {recent.length === 0 ? (
            <p className="py-1 text-[11.5px] font-light text-mist-500">Nothing planted yet.</p>
          ) : (
            <ul className="divide-y divide-white/7">
              {recent.map((task) => (
                <li key={task.id} className="flex items-center gap-2.5 py-1.5">
                  <span
                    className="w-8 shrink-0 rounded-md border border-white/8 bg-white/[0.03] py-0.5 text-center text-[9.5px] text-mist-500"
                    title={`Importance ${task.importance}/10`}
                  >
                    {task.importance}/10
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[12px] text-mist-200">{task.title}</span>
                  <span className="shrink-0 text-[10px] text-mist-600">
                    {task.completedAt ? format(parseISO(task.completedAt), 'd MMM') : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  )
}
