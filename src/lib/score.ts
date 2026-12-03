import { format, parseISO, subDays } from 'date-fns'
import {
  Cherry,
  Crown,
  Flame,
  Gem,
  Medal,
  Moon,
  Mountain,
  Palette,
  Sprout,
  Swords,
  Trees,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { AppState, PlantKind } from '../types'

/**
 * Forest score: the number the arena ranks you by.
 *
 * Every tree is worth a flat, published number of points — its species value.
 * Grass is worth 2, an oak 34, the mythical tree 120 — so the score is simply
 * "what is standing in your forest", never a hidden multiplier. Finished tasks
 * add a small flat bonus and a daily streak rewards consistency over bursts.
 */

import { SPECIES } from './species'
import type { Tree } from '../types'

export const KIND_WEIGHT: Record<PlantKind, number> = {
  grass: 1,
  pine: 1.6,
  blossom: 2.4,
  mythical: 3.6,
}

export const KIND_LABEL: Record<PlantKind, string> = {
  grass: 'Grass',
  pine: 'Pine',
  blossom: 'Blossom',
  mythical: 'Mythical',
}

export interface ScoreBreakdown {
  total: number
  treePoints: number
  taskPoints: number
  streakPoints: number
  /** Points earned in the last seven days. */
  weekly: number
  trees: number
  /** Dead trees standing in the wood: records of missed deadlines, worth 0. */
  dead: number
  completed: number
  streak: number
  kinds: Record<PlantKind, number>
}

/** Flat points a single tree adds. Falls back to the old formula for data
 * written before species values existed. */
export function pointsForTree(tree: Tree): number {
  const species = SPECIES[tree.variant]
  if (species) return species.points
  return Math.round(tree.importance * tree.importance * KIND_WEIGHT[tree.kind])
}

export function streakDays(dates: string[]): number {
  if (dates.length === 0) return 0
  const days = new Set(dates.map((date) => format(parseISO(date), 'yyyy-MM-dd')))
  let cursor = new Date()
  if (!days.has(format(cursor, 'yyyy-MM-dd'))) cursor = subDays(cursor, 1)
  let streak = 0
  while (days.has(format(cursor, 'yyyy-MM-dd'))) {
    streak += 1
    cursor = subDays(cursor, 1)
  }
  return streak
}

export function scoreFor(state: AppState): ScoreBreakdown {
  const kinds: Record<PlantKind, number> = { grass: 0, pine: 0, blossom: 0, mythical: 0 }
  const weekAgo = subDays(new Date(), 7).getTime()
  let treePoints = 0
  let weekly = 0
  let dead = 0

  for (const tree of state.trees) {
    // A dead tree is a record of a miss, not part of the wood's score.
    if (tree.variant === 'dead') {
      dead += 1
      continue
    }
    kinds[tree.kind] += 1
    const points = pointsForTree(tree)
    treePoints += points
    if (parseISO(tree.completedAt).getTime() >= weekAgo) weekly += points
  }

  const dates = state.tasks
    .filter((task) => task.completed && task.completedAt)
    .map((task) => task.completedAt as string)
  const completed = dates.length
  const streak = streakDays(dates)
  const taskPoints = completed * 10
  const streakPoints = streak * 15

  for (const task of state.tasks) {
    if (task.completed && task.completedAt && parseISO(task.completedAt).getTime() >= weekAgo) {
      weekly += 10
    }
  }

  return {
    total: treePoints + taskPoints + streakPoints,
    treePoints,
    taskPoints,
    streakPoints,
    weekly,
    trees: state.trees.length - dead,
    dead,
    completed,
    streak,
    kinds,
  }
}

/* ── Tiers ─────────────────────────────────────────────────────────────── */

export interface Tier {
  key: string
  name: string
  min: number
  color: string
  blurb: string
}

export const TIERS: Tier[] = [
  { key: 'seed', name: 'Seedling', min: 0, color: '#a8bf9a', blurb: 'A single sprout in the clearing' },
  { key: 'sapling', name: 'Sapling', min: 150, color: '#8fae82', blurb: 'Roots are finding their way' },
  { key: 'bloom', name: 'Blossom', min: 450, color: '#dd93a9', blurb: 'The garden is flowering' },
  { key: 'grove', name: 'Grove Keeper', min: 1000, color: '#c6a05c', blurb: 'A canopy worth guarding' },
  { key: 'sage', name: 'Blossom Sage', min: 2000, color: '#b58fc0', blurb: 'Others come to you for shade' },
  { key: 'legend', name: 'Eternal Hanami', min: 4000, color: '#8a76c4', blurb: 'Your spring never ends' },
]

export function tierFor(total: number): { tier: Tier; next: Tier | null; progress: number } {
  let tier = TIERS[0]
  for (const candidate of TIERS) {
    if (total >= candidate.min) tier = candidate
  }
  const index = TIERS.indexOf(tier)
  const next = TIERS[index + 1] ?? null
  const span = next ? next.min - tier.min : 1
  const progress = next ? Math.min(100, Math.round(((total - tier.min) / span) * 100)) : 100
  return { tier, next, progress }
}

/* ── Achievements ──────────────────────────────────────────────────────── */

export interface Achievement {
  key: string
  label: string
  description: string
  icon: LucideIcon
  earned: boolean
}

export function achievementsFor(
  state: AppState,
  score: ScoreBreakdown,
  extra: { rank?: number | null; factionName?: string | null } = {},
): Achievement[] {
  const categories = new Set(state.tasks.map((task) => task.categoryId)).size
  const rank = extra.rank ?? null
  const list: Achievement[] = [
    { key: 'first', label: 'First Bloom', description: 'Grow your first plant', icon: Sprout, earned: score.trees >= 1 },
    { key: 'grove', label: 'Grove', description: 'Ten plants standing', icon: Trees, earned: score.trees >= 10 },
    { key: 'orchard', label: 'Orchard', description: 'Twenty-five plants', icon: Cherry, earned: score.trees >= 25 },
    { key: 'elder', label: 'Elder Garden', description: 'Fifty plants', icon: Mountain, earned: score.trees >= 50 },
    { key: 'mythic', label: 'Mythmaker', description: 'Grow a mythical tree', icon: Gem, earned: score.kinds.mythical >= 1 },
    { key: 'combo3', label: 'Momentum', description: 'A 3-day completion streak', icon: Flame, earned: score.streak >= 3 },
    { key: 'combo7', label: 'Unbroken', description: 'A 7-day streak', icon: Zap, earned: score.streak >= 7 },
    { key: 'combo30', label: 'Season Keeper', description: 'A 30-day streak', icon: Moon, earned: score.streak >= 30 },
    { key: 'century', label: 'Centurion', description: 'Complete 100 tasks', icon: Medal, earned: score.completed >= 100 },
    { key: 'range', label: 'Well Rounded', description: 'Work across 5 categories', icon: Palette, earned: categories >= 5 },
    { key: 'crew', label: 'Kin', description: 'Belong to a faction', icon: Swords, earned: Boolean(extra.factionName) },
    { key: 'elite', label: 'Top Ten', description: 'Reach the global top ten', icon: Crown, earned: rank !== null && rank <= 10 },
  ]
  return list
}
