import { motion } from 'framer-motion'
import {
  Bird,
  Cat,
  Coffee,
  Crown,
  Flame,
  Flower2,
  Leaf,
  Medal,
  MoonStar,
  Mountain,
  Swords,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { FactionLite } from '../../lib/social'
import type { Tier } from '../../lib/score'
import { cx } from '../../lib/utils'

const MEDAL_TONE = [
  { ring: 'border-[rgba(198,160,92,0.55)] bg-[rgba(198,160,92,0.18)]', ink: 'text-[#a07c2e]' },
  { ring: 'border-[rgba(150,152,156,0.5)] bg-[rgba(150,152,156,0.16)]', ink: 'text-[#7c8085]' },
  { ring: 'border-[rgba(176,124,84,0.5)] bg-[rgba(176,124,84,0.16)]', ink: 'text-[#96663f]' },
]

export function RankBadge({ rank, size = 30 }: { rank: number; size?: number }) {
  const medal = rank <= 3 ? MEDAL_TONE[rank - 1] : null
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-xl border font-display',
        medal
          ? `${medal.ring} ${medal.ink}`
          : 'border-[rgba(146,112,104,0.22)] bg-white/[0.03] text-mist-500',
      )}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      aria-label={`Rank ${rank}`}
    >
      {medal ? <Medal size={size * 0.58} strokeWidth={1.7} /> : rank}
    </span>
  )
}

export function TierChip({ name, color }: { name: string; color: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wide"
      style={{ borderColor: `${color}55`, backgroundColor: `${color}1f`, color }}
    >
      <Crown size={9} />
      {name}
    </span>
  )
}

export function tierChipFor(tier: Tier) {
  return <TierChip name={tier.name} color={tier.color} />
}

/* ── Faction emblems ────────────────────────────────────────────────────── */
/* Emblems are stored as short keys ('blossom', 'swords', …) and drawn with
   Lucide icons. The map also accepts the old emoji values so factions saved
   before this change keep their badge. */

const EMBLEM_ICONS: Record<string, LucideIcon> = {
  blossom: Flower2,
  swords: Swords,
  moon: MoonStar,
  tea: Coffee,
  fox: Cat,
  dragon: Flame,
  leaf: Leaf,
  spark: Zap,
  dove: Bird,
  mountain: Mountain,
}

const LEGACY_EMBLEMS: Record<string, string> = {
  '\u{1F338}': 'blossom',
  '\u2694\uFE0F': 'swords',
  '\u{1F319}': 'moon',
  '\u{1F375}': 'tea',
  '\u{1F98A}': 'fox',
  '\u{1F409}': 'dragon',
  '\u{1F33F}': 'leaf',
  '\u{1F525}': 'spark',
  '\u{1F54A}\uFE0F': 'dove',
  '\u{1F5FB}': 'mountain',
}

export function emblemKey(value: string | undefined): string {
  if (!value) return 'blossom'
  return LEGACY_EMBLEMS[value] ?? value
}

export function emblemIcon(value: string | undefined): LucideIcon {
  return EMBLEM_ICONS[emblemKey(value)] ?? Flower2
}

export function FactionEmblem({
  emblem,
  color,
  size = 36,
  className,
}: {
  emblem: string | undefined
  color: string
  size?: number
  className?: string
}) {
  const Icon = emblemIcon(emblem)
  return (
    <span
      className={cx('inline-flex shrink-0 items-center justify-center rounded-xl border', className)}
      style={{
        width: size,
        height: size,
        borderColor: `${color}66`,
        backgroundColor: `${color}22`,
        color,
      }}
    >
      <Icon size={Math.round(size * 0.46)} strokeWidth={1.6} />
    </span>
  )
}

export function FactionTag({ faction }: { faction: FactionLite | null }) {
  if (!faction) return null
  const Icon = emblemIcon(faction.emblem)
  return (
    <span
      className="inline-flex max-w-[9rem] items-center gap-1 truncate rounded-full border px-1.5 py-0.5 text-[9.5px] font-medium tracking-wide"
      style={{ borderColor: `${faction.color}55`, backgroundColor: `${faction.color}1a`, color: faction.color }}
      title={`${faction.name} [${faction.tag}]`}
    >
      <Icon size={9} strokeWidth={1.9} aria-hidden />
      {faction.tag}
    </span>
  )
}

export function ScoreMeter({
  value,
  max,
  color = 'var(--accent)',
  height = 6,
}: {
  value: number
  max: number
  color?: string
  height?: number
}) {
  const ratio = max > 0 ? Math.max(0.03, Math.min(1, value / max)) : 0.03
  return (
    <span
      className="block w-full overflow-hidden rounded-full bg-white/8"
      style={{ height }}
      role="presentation"
    >
      <motion.span
        className="block h-full w-full origin-left rounded-full"
        style={{ background: `linear-gradient(90deg, ${color}, ${color}77)` }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: ratio }}
        transition={{ type: 'spring', stiffness: 140, damping: 24 }}
      />
    </span>
  )
}

export function StreakFlame({ days }: { days: number }) {
  if (days <= 0) return null
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(224,150,95,0.35)] bg-[rgba(224,150,95,0.12)] px-1.5 py-0.5 text-[10px] text-[#b8722f]">
      <Flame size={9} strokeWidth={2} aria-hidden />
      {days}d
    </span>
  )
}

export function StatPill({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-white/7 bg-white/[0.025] px-3 py-2">
      <p className="text-[9.5px] uppercase tracking-[0.14em] text-mist-500">{label}</p>
      <p className="mt-0.5 font-display text-[17px] font-light leading-none text-white">{value}</p>
    </div>
  )
}

