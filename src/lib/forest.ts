import type { Task, Tree, TreeVariant } from '../types'
import { clampImportance, plantKindFor } from './importance'
import { SPECIES, speciesFor } from './species'
import { uid } from './utils'

export interface Milestone {
  key: string
  min: number
  label: string
  description: string
}

export const MILESTONES: Milestone[] = [
  { key: 'seed', min: 1, label: 'First Sprout', description: 'One small tree stands where there was nothing.' },
  { key: 'grove', min: 5, label: 'Quiet Grove', description: 'Five trees now share the same light.' },
  { key: 'bloom', min: 12, label: 'First Bloom', description: 'A flowering tree joins the wood.' },
  { key: 'wood', min: 25, label: 'Open Wood', description: 'Twenty-five trees. The horizon starts to change.' },
  { key: 'sanctuary', min: 40, label: 'Deep Wood', description: 'Forty trees, layered front to back.' },
  { key: 'legend', min: 60, label: 'Elder Forest', description: 'An old forest with a canopy of its own.' },
  { key: 'eternal', min: 100, label: 'Hanami Eternal', description: 'A hundred trees. This is a place now.' },
]

/**
 * One completed task grows exactly one plant, and the plant family comes from
 * the task's Importance Score: 1–3 meadow, 4–6 evergreens, 7–9 blossom trees,
 * 10 the mythical tree. Each family has a pool of species, so the wood fills
 * with variety instead of one repeated sprite.
 *
 * Placement spreads across depth bands: trees are seeded onto a far-to-near
 * line with a golden-ratio x offset, which keeps the scene layered instead of
 * clumping and never needs a physics pass.
 */
export function makeTree(task: Task, completedAt: string, index: number): Tree {
  const seed = Math.random()
  const speciesSeed = Math.random()
  const importance = clampImportance(task.importance)
  const kind = plantKindFor(importance)
  const variant = speciesFor(kind, speciesSeed)

  // Golden-ratio spread for x, and a second offset for depth, so consecutive
  // trees never land on top of each other.
  const goldenX = (index * 137.508) % 100
  const x = Math.min(97, Math.max(3, 3 + ((goldenX + (seed - 0.5) * 5 + 100) % 94)))
  const depth = ((index * 0.61803398875) % 1 + 1) % 1
  const jitter = (seed - 0.5) * 4

  const grass = kind === 'grass'
  const y = grass ? 72 + depth * 22 + jitter : 52 + depth * 38 + jitter
  const scale = grass ? 0.75 + seed * 0.35 : 0.62 + depth * 0.52 + seed * 0.04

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

/**
 * A missed deadline leaves something behind: a bare, dead tree where a living
 * one would have stood. It costs nothing and can be revived — completing the
 * task later turns it back into the species it was always meant to be.
 */
export function makeDeadTree(
  task: Task,
  plantedAt: string,
  index: number,
  seed = Math.random(),
): Tree {
  const goldenX = (index * 137.508) % 100
  const x = Math.min(95, Math.max(5, 5 + ((goldenX + (seed - 0.5) * 6 + 100) % 90)))
  const depth = (((index * 0.61803398875) % 1) + 1) % 1
  return {
    id: uid(),
    taskId: task.id,
    title: task.title,
    completedAt: plantedAt,
    x,
    y: 56 + depth * 28 + (seed - 0.5) * 3,
    scale: 0.86 + seed * 0.3,
    variant: 'dead',
    kind: 'grass',
    importance: clampImportance(task.importance),
    seed,
  }
}

export function isDeadTree(tree: Tree): boolean {
  return tree.variant === 'dead'
}

export function nextMilestone(count: number): Milestone | null {
  return MILESTONES.find((m) => m.min > count) ?? null
}

export function earnedMilestones(count: number): Milestone[] {
  return MILESTONES.filter((m) => count >= m.min)
}

export const TREE_LABEL: Record<TreeVariant, string> = Object.fromEntries(
  Object.entries(SPECIES).map(([key, info]) => [key, info.label]),
) as Record<TreeVariant, string>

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
    // Dead trees are not part of the wood's value — they are a record only.
    if (tree.variant === 'dead') continue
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
