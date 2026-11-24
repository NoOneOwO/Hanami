import type { Task, Tree, TreeVariant } from '../types'
import { clampImportance, plantKindFor } from './importance'
import { uid } from './utils'

export interface Milestone {
  key: string
  min: number
  label: string
  description: string
}

export const MILESTONES: Milestone[] = [
  { key: 'seed', min: 1, label: 'First Sprout', description: 'Your first cherry sapling takes root.' },
  { key: 'grove', min: 5, label: 'Quiet Grove', description: 'Five trees now breathe together.' },
  { key: 'bloom', min: 10, label: 'First Bloom', description: 'A flowering cherry joins your garden.' },
  { key: 'wood', min: 20, label: 'Blossom Grove', description: 'Twenty tasks completed. The garden is alive.' },
  { key: 'sanctuary', min: 35, label: 'Spring Sanctuary', description: 'A deep, diverse garden of your own making.' },
  { key: 'legend', min: 60, label: 'Elder Garden', description: 'Ancient blossoms join the canopy.' },
]

interface VariantRule {
  variant: TreeVariant
  min: number
}

const VARIANT_RULES: VariantRule[] = [
  { variant: 'round', min: 2 },
  { variant: 'pine', min: 3 },
  { variant: 'blossom', min: 10 },
  { variant: 'willow', min: 20 },
  { variant: 'birch', min: 30 },
  { variant: 'redwood', min: 50 },
]

export function pickVariant(totalTrees: number, seed: number): TreeVariant {
  if (totalTrees < 1) return 'sapling'
  const available = VARIANT_RULES.filter((r) => totalTrees >= r.min).map((r) => r.variant)
  const pool: TreeVariant[] = ['round', ...available]
  return pool[Math.floor(seed * pool.length) % pool.length]
}

/**
 * One completed task grows exactly one plant, and the plant family comes from
 * the task's Importance Score: 1–3 grass, 4–6 pine, 7–9 cherry blossom, 10 the
 * mythical tree. Placement uses a golden-ratio spread so the landscape fills
 * evenly, with a little seeded jitter for organic depth.
 */
export function makeTree(task: Task, completedAt: string, index: number): Tree {
  const seed = Math.random()
  const importance = clampImportance(task.importance)
  const kind = plantKindFor(importance)
  const golden = (index * 137.508) % 100
  const x = 5 + ((golden + (seed - 0.5) * 7 + 100) % 90)
  const depth = ((index * 41) % 100) / 100

  // Grass sits low in the meadow; trees stand at varying depth.
  const y = kind === 'grass' ? 82 + depth * 10 : 58 + depth * 26
  const baseScale =
    kind === 'grass' ? 0.55 + (importance - 1) * 0.12
    : kind === 'pine' ? 0.62 + (importance - 4) * 0.17
    : kind === 'blossom' ? 0.78 + (importance - 7) * 0.17
    : 1.2
  const scale = baseScale + seed * 0.06

  const variant: TreeVariant =
    kind === 'grass' ? 'grass'
    : kind === 'pine' ? 'pine'
    : kind === 'blossom' ? 'blossom'
    : 'mythical'

  return {
    id: uid(),
    taskId: task.id,
    title: task.title,
    completedAt,
    x,
    y,
    scale,
    variant,
    kind,
    importance,
    seed,
  }
}

export function nextMilestone(count: number): Milestone | null {
  return MILESTONES.find((m) => m.min > count) ?? null
}

export function earnedMilestones(count: number): Milestone[] {
  return MILESTONES.filter((m) => count >= m.min)
}

export const TREE_LABEL: Record<TreeVariant, string> = {
  sapling: 'Cherry sapling',
  round: 'Young cherry',
  pine: 'Pine tree',
  blossom: 'Cherry blossom tree',
  willow: 'Weeping cherry',
  birch: 'Silver birch',
  redwood: 'Elder cherry',
  grass: 'Grass',
  mythical: 'Mythical tree',
}

/** Forest statistics grouped by the four importance families. */
export interface ForestCounts {
  grass: number
  pine: number
  blossom: number
  mythical: number
  points: number
  highest: number
}

export function forestCounts(trees: Tree[], completedScores: number[] = []): ForestCounts {
  const counts: ForestCounts = { grass: 0, pine: 0, blossom: 0, mythical: 0, points: 0, highest: 0 }
  for (const tree of trees) {
    const kind = tree.kind ?? plantKindFor(tree.importance ?? 5)
    counts[kind] += 1
  }
  for (const score of completedScores) {
    const n = clampImportance(score)
    counts.points += n
    counts.highest = Math.max(counts.highest, n)
  }
  return counts
}
