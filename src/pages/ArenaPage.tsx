import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Crown, Flame, Sparkles, Swords, Trophy, Users } from 'lucide-react'
import { factionOf, globalBoard, type Faction } from '../lib/social'
import { scoreFor, tierFor } from '../lib/score'
import { useStore } from '../store/AppStore'
import { useUi } from '../store/UiProvider'
import { GlobalBoard } from '../components/arena/GlobalBoard'
import { FactionHub } from '../components/arena/FactionHub'
import { FactionHall } from '../components/arena/FactionHall'
import { ScoreMeter, TierChip, emblemIcon } from '../components/arena/shared'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { Button } from '../components/ui'
import { cx } from '../lib/utils'

type Tab = 'global' | 'factions' | 'hall'

export function ArenaPage() {
  const { state, user, ready } = useStore()
  const { navigate } = useUi()
  const [tab, setTab] = useState<Tab>('global')
  const [version, setVersion] = useState(0)
  const [rank, setRank] = useState<number | null>(null)
  const [total, setTotal] = useState(0)
  const [faction, setFaction] = useState<Faction | null>(null)

  const breakdown = scoreFor(state)
  const { tier, next, progress } = tierFor(breakdown.total)

  useEffect(() => {
    if (!user) return
    let live = true
    void (async () => {
      const [board, own] = await Promise.all([globalBoard(), factionOf(user.id)])
      if (!live) return
      const row = board.find((entry) => entry.user.id === user.id)
      setRank(row?.rank ?? null)
      setTotal(board.length)
      setFaction(own)
    })()
    return () => {
      live = false
    }
  }, [user, version, ready])

  const bump = () => setVersion((value) => value + 1)
  const FactionIcon = faction ? emblemIcon(faction.emblem) : null
  const activeTab: Tab = tab === 'hall' && !faction ? 'factions' : tab

  const tabs: Array<{ key: Tab; label: string; icon: typeof Trophy }> = [
    { key: 'global', label: 'Leaderboard', icon: Trophy },
    { key: 'factions', label: 'Factions', icon: Swords },
    ...(faction ? [{ key: 'hall' as Tab, label: 'My hall', icon: Crown }] : []),
  ]

  return (
    <div className="space-y-4">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-3xl border border-[rgba(198,160,92,0.28)] px-5 py-5 sm:px-7"
        style={{
          background:
            'linear-gradient(120deg, rgba(255,250,240,0.96), rgba(253,236,239,0.9) 55%, rgba(236,242,226,0.95))',
        }}
      >
        <div className="pointer-events-none absolute -left-16 -top-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(198,160,92,0.25),transparent_70%)]" />
        <div className="pointer-events-none absolute -right-10 -bottom-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(217,143,164,0.28),transparent_70%)]" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.26em] text-[#a17c3d]">
              <Trophy size={12} /> the arena
            </p>
            <h1 className="mt-1.5 font-display text-[28px] font-light leading-tight tracking-tight text-white sm:text-[34px]">
              Grow quietly. <span className="text-[rgb(var(--accent-rgb))]">Rank loudly.</span>
            </h1>
            <p className="mt-1 max-w-md text-[12px] font-light leading-relaxed text-mist-400">
              Every plant counts toward your forest score. Climb the global board alone, or gather a
              faction and take the crew crown together.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" variant="soft" icon={<Users size={12} />} onClick={() => navigate('people')}>
              Gardeners
            </Button>
            <Button size="sm" variant="primary" icon={<Swords size={12} />} onClick={() => setTab(faction ? 'hall' : 'factions')}>
              {faction ? 'My hall' : 'Find a faction'}
            </Button>
          </div>
        </div>

        <div className="relative mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="rounded-2xl border border-[rgba(146,112,104,0.2)] bg-[rgba(255,253,250,0.62)] px-3 py-2.5 backdrop-blur-sm">
            <div className="flex flex-wrap items-center gap-2">
              <TierChip name={tier.name} color={tier.color} />
              <span className="text-[10.5px] text-mist-500">{tier.blurb}</span>
              {next && (
                <span className="ml-auto text-[10px] text-mist-500">
                  {(next.min - breakdown.total).toLocaleString()} pts to {next.name}
                </span>
              )}
            </div>
            <div className="mt-1.5">
              <ScoreMeter value={progress} max={100} color={tier.color} height={5} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-3">
            {[
              { label: 'Rank', value: rank ? `#${rank}` : '—', count: null as number | null },
              { label: 'Score', value: '', count: breakdown.total },
              { label: 'Streak', value: `${breakdown.streak}d`, count: null as number | null },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[rgba(146,112,104,0.2)] bg-[rgba(255,253,250,0.62)] px-3 py-2.5 text-center backdrop-blur-sm"
              >
                <p className="font-display text-[17px] font-light leading-none text-white">
                  {stat.count === null ? stat.value : <AnimatedNumber value={stat.count} />}
                </p>
                <p className="mt-1 text-[9px] uppercase tracking-[0.14em] text-mist-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="relative mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-mist-500">
          <span className="inline-flex items-center gap-1">
            <Flame size={10} /> {breakdown.trees} plants · {breakdown.completed} finished
          </span>
          {total > 0 && (
            <span className="inline-flex items-center gap-1">
              <Sparkles size={10} /> {total} gardener{total === 1 ? '' : 's'} in the running
            </span>
          )}
          {faction && FactionIcon && (
            <span className="inline-flex items-center gap-1">
              <FactionIcon size={10} strokeWidth={1.9} /> {faction.name} [{faction.tag}]
            </span>
          )}
        </p>
      </motion.section>

      <div className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-0.5">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            aria-pressed={activeTab === key}
            className={cx(
              'press relative flex items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-[12px] transition-colors',
              activeTab === key ? 'text-white' : 'text-mist-500 hover:text-mist-200',
            )}
          >
            {activeTab === key && (
              <motion.span
                layoutId="arena-tab"
                className="absolute inset-0 rounded-[10px] bg-[rgba(var(--accent-rgb)/0.18)] ring-1 ring-inset ring-[rgba(var(--accent-rgb)/0.28)]"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <Icon size={13} className="relative" />
            <span className="relative">{label}</span>
          </button>
        ))}
      </div>

      {activeTab === 'global' && <GlobalBoard refreshKey={version} />}
      {activeTab === 'factions' && (
        <FactionHub refreshKey={version} onChanged={bump} onOpenHall={() => setTab('hall')} />
      )}
      {activeTab === 'hall' && faction && <FactionHall refreshKey={version} onChanged={bump} />}
    </div>
  )
}
