import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Crown, Sparkles, TrendingUp, TreePine, Trophy, Users } from 'lucide-react'
import { globalBoard, type Standing } from '../../lib/social'
import { tierFor } from '../../lib/score'
import { useStore } from '../../store/AppStore'
import { UserAvatar } from '../UserAvatar'
import { AnimatedNumber } from '../AnimatedNumber'
import { EmptyState } from '../ui'
import { cx } from '../../lib/utils'
import { FactionTag, RankBadge, ScoreMeter, StreakFlame, TierChip } from './shared'
import { MemberDetail } from './MemberDetail'

type Mode = 'all' | 'week'

export function GlobalBoard({ refreshKey }: { refreshKey: number }) {
  const { user } = useStore()
  const [board, setBoard] = useState<Standing[]>([])
  const [mode, setMode] = useState<Mode>('all')
  const [selected, setSelected] = useState<Standing | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let live = true
    setLoading(true)
    void globalBoard().then((rows) => {
      if (!live) return
      setBoard(rows)
      setLoading(false)
    })
    return () => {
      live = false
    }
  }, [refreshKey])

  const value = (standing: Standing) =>
    mode === 'all' ? standing.breakdown.total : standing.breakdown.weekly
  const sorted = [...board].sort((a, b) => value(b) - value(a))
  const max = sorted.length > 0 ? value(sorted[0]) : 1
  const podium = sorted.slice(0, 3)
  const rest = sorted.slice(3, 50)
  const mine = sorted.find((row) => row.user.id === user?.id) ?? null
  const myPosition = mine ? sorted.indexOf(mine) + 1 : null
  const above = myPosition && myPosition > 1 ? sorted[myPosition - 2] : null
  const inTopFifty = myPosition !== null && myPosition <= 50

  if (loading) {
    return (
      <div className="glass rounded-2xl p-6 text-center text-[12px] text-mist-500">
        Counting blossoms…
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-0.5">
          {(
            [
              { key: 'all', label: 'All time' },
              { key: 'week', label: 'Last 7 days' },
            ] as const
          ).map((option) => (
            <button
              key={option.key}
              onClick={() => setMode(option.key)}
              className={cx(
                'rounded-[10px] px-3 py-1.5 text-[11.5px] transition',
                mode === option.key
                  ? 'bg-[rgba(var(--accent-rgb)/0.18)] text-white'
                  : 'text-mist-500 hover:text-mist-200',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p className="flex items-center gap-1.5 text-[10.5px] text-mist-500">
          <Users size={11} /> {sorted.length} gardener{sorted.length === 1 ? '' : 's'} · top 50 shown
        </p>
      </div>

      {podium.length > 0 && (
        <section className="glass relative overflow-hidden rounded-2xl px-3 pb-3 pt-5">
          <div className="pointer-events-none absolute inset-x-0 -top-24 h-52 bg-[radial-gradient(ellipse_at_center,rgba(198,160,92,0.22),transparent_70%)]" />
          <p className="relative mb-4 flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.24em] text-mist-500">
            <Crown size={11} /> the podium
          </p>
          <div className="relative grid grid-cols-3 items-end gap-2">
            {[podium[1], podium[0], podium[2]].map((standing, index) => {
              if (!standing) return <div key={`empty-${index}`} />
              const place = sorted.indexOf(standing) + 1
              const tier = tierFor(standing.breakdown.total)
              const champion = place === 1
              return (
                <motion.button
                  key={standing.user.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.06, type: 'spring', stiffness: 220, damping: 26 }}
                  onClick={() => setSelected(standing)}
                  className={cx(
                    'group relative flex flex-col items-center rounded-2xl border px-2 pb-2.5 pt-3 text-center transition',
                    champion
                      ? 'border-[rgba(198,160,92,0.45)] bg-[linear-gradient(180deg,rgba(255,247,229,0.9),rgba(255,255,255,0.5))] shadow-[0_18px_40px_-28px_rgba(160,120,60,0.9)]'
                      : 'border-white/10 bg-white/[0.045] hover:border-white/20',
                  )}
                >
                  {champion && (
                    <span
                      className="absolute -top-3.5 flex h-7 w-7 items-center justify-center rounded-full border border-[rgba(198,160,92,0.55)] bg-[#fffaf0] text-[#b58f43] shadow-[0_6px_14px_-8px_rgba(160,120,60,0.9)]"
                      aria-hidden
                    >
                      <Crown size={13} strokeWidth={1.9} />
                    </span>
                  )}
                  <span className="relative">
                    <UserAvatar
                      src={standing.user.avatar}
                      name={standing.user.displayName || standing.user.username}
                      size={champion ? 62 : 48}
                      className={champion ? 'ring-2 ring-[rgba(198,160,92,0.5)] ring-offset-2 ring-offset-transparent' : ''}
                    />
                    <span className="absolute -bottom-1 -right-1">
                      <RankBadge rank={place} size={champion ? 22 : 19} />
                    </span>
                  </span>
                  <p className="mt-2 w-full truncate text-[11.5px] text-mist-100">
                    {standing.user.displayName || standing.user.username}
                  </p>
                  <p className="w-full truncate text-[9.5px] text-mist-500">@{standing.user.username}</p>
                  <p className="mt-1 font-display text-[17px] font-light leading-none text-white">
                    {value(standing).toLocaleString()}
                  </p>
                  <p className="text-[8.5px] uppercase tracking-[0.14em] text-mist-500">
                    {mode === 'all' ? 'score' : 'this week'}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1">
                    <FactionTag faction={standing.faction} />
                  </div>
                  <span className="mt-1 text-[9px]" style={{ color: tier.tier.color }}>
                    {tier.tier.name}
                  </span>
                </motion.button>
              )
            })}
          </div>
        </section>
      )}

      {mine && (
        <section className="relative overflow-hidden rounded-2xl border border-[rgba(var(--accent-rgb)/0.4)] bg-[linear-gradient(115deg,rgba(var(--accent-rgb)/0.16),rgba(255,255,255,0.45))] p-3">
          <div className="flex flex-wrap items-center gap-3">
            <RankBadge rank={myPosition ?? 0} size={38} />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] uppercase tracking-[0.16em] text-mist-500">Your standing</p>
              <p className="font-display text-[17px] font-light text-white">
                #{myPosition} of {sorted.length}
                <span className="ml-2 text-[11.5px] font-normal text-mist-500">
                  {above
                    ? `${(value(above) - value(mine)).toLocaleString()} points behind #${myPosition! - 1}`
                    : 'Leading the garden'}
                </span>
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-[21px] font-light leading-none text-white">
                <AnimatedNumber value={value(mine)} />
              </p>
              <p className="text-[9px] uppercase tracking-[0.14em] text-mist-500">
                {mode === 'all' ? 'total' : 'weekly'}
              </p>
            </div>
          </div>
          <div className="mt-2">
            <ScoreMeter
              value={value(mine)}
              max={Math.max(value(above ?? sorted[0] ?? mine), 1)}
              height={5}
            />
          </div>
        </section>
      )}

      {sorted.length <= 3 ? (
        <p className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2 text-center text-[10.5px] text-mist-500">
          Rankings fill in as more gardeners join — the podium already shows everyone with a garden.
        </p>
      ) : null}

      {sorted.length <= 1 ? (
        <EmptyState
          icon={<Sparkles size={20} />}
          title="You are the first gardener here"
          description="Create another account on this device — or invite a friend — and the leaderboard will fill with rival forests."
        />
      ) : rest.length === 0 ? null : (
        <section className="glass overflow-hidden rounded-2xl">
          <div className="flex items-center gap-2 border-b border-white/8 px-3.5 py-2.5 text-[10px] uppercase tracking-[0.18em] text-mist-500">
            <Trophy size={11} /> standings
            <span className="ml-auto hidden sm:inline">trees · streak · score</span>
          </div>
          <ul className="stagger-rows divide-y divide-white/6">
            {rest.map((standing) => {
              const tier = tierFor(standing.breakdown.total)
              return (
                <li key={standing.user.id}>
                  <button
                    onClick={() => setSelected(standing)}
                    className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition hover:bg-white/[0.04]"
                  >
                    <RankBadge rank={sorted.indexOf(standing) + 1} size={26} />
                    <UserAvatar
                      src={standing.user.avatar}
                      name={standing.user.displayName || standing.user.username}
                      size={30}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-[12.5px] text-mist-100">
                          {standing.user.displayName || standing.user.username}
                        </span>
                        {standing.user.id === user?.id && (
                          <span className="rounded-full bg-[rgba(var(--accent-rgb)/0.2)] px-1.5 text-[9px] text-[rgb(var(--accent-rgb))]">
                            you
                          </span>
                        )}
                        <FactionTag faction={standing.faction} />
                      </span>
                      <span className="mt-1 flex items-center gap-1.5">
                        <ScoreMeter value={value(standing)} max={max} height={3} />
                        <span className="shrink-0 text-[9px] text-mist-600">{tier.tier.name}</span>
                      </span>
                    </span>
                    <span className="hidden w-16 shrink-0 items-center justify-end gap-1 text-[10.5px] text-mist-500 sm:flex">
                      <TreePine size={11} strokeWidth={1.8} /> {standing.breakdown.trees}
                    </span>
                    <span className="hidden w-16 shrink-0 justify-end sm:flex">
                      <StreakFlame days={standing.breakdown.streak} />
                    </span>
                    <span className="w-14 shrink-0 text-right font-display text-[14px] font-light text-white">
                      {value(standing).toLocaleString()}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          {!inTopFifty && mine && (
            <div className="border-t border-white/10 bg-white/[0.02]">
              <button
                onClick={() => setSelected(mine)}
                className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition hover:bg-white/[0.04]"
              >
                <RankBadge rank={myPosition ?? 0} size={26} />
                <UserAvatar src={mine.user.avatar} name={mine.user.displayName || mine.user.username} size={30} />
                <span className="min-w-0 flex-1 truncate text-[12.5px] text-mist-100">You</span>
                <span className="w-14 shrink-0 text-right font-display text-[14px] font-light text-white">
                  {value(mine).toLocaleString()}
                </span>
              </button>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-white/8 px-3.5 py-2 text-[10px] text-mist-600">
            <span className="inline-flex items-center gap-1">
              <TrendingUp size={10} /> tap anyone for their full dossier
            </span>
            <span className="inline-flex items-center gap-1">
              <TierChip name={tierFor(mine?.breakdown.total ?? 0).tier.name} color={tierFor(mine?.breakdown.total ?? 0).tier.color} />
            </span>
          </div>
        </section>
      )}

      {selected && <MemberDetail standing={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
