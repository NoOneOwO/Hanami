import type { PlantKind, Tree, TreeVariant } from '../types'
import { SPECIES } from './species'

/**
 * A hand-tuned sample forest, for previewing what a grown wood looks like
 * without waiting months for it. Deterministic: the same forest every time.
 *
 * Nothing here is written to storage — it is a rendering fixture only.
 */

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Each band of the wood: how far back, how big, how many. */
const BANDS: Array<{ y: number; count: number; scale: number; pool: TreeVariant[]; clearing?: boolean }> = [
  { y: 54, count: 13, scale: 0.42, pool: ['pine', 'cedar', 'birch', 'round'] },
  { y: 64, count: 10, scale: 0.66, pool: ['pine', 'birch', 'cedar', 'round', 'bamboo', 'maple'] },
  { y: 73, count: 9, scale: 0.88, pool: ['blossom', 'willow', 'maple', 'oak', 'bamboo', 'redwood'] },
  { y: 83, count: 7, scale: 1.06, pool: ['blossom', 'oak', 'maple', 'willow', 'redwood'], clearing: true },
  { y: 84, count: 5, scale: 1.02, pool: ['sapling', 'blossom', 'oak', 'round', 'redwood'], clearing: true },
]

const MEADOW: Array<{ y: number; count: number }> = [
  { y: 68, count: 5 },
  { y: 78, count: 7 },
  { y: 88, count: 7 },
  { y: 95, count: 6 },
]

export function demoForest(): Tree[] {
  const rand = mulberry32(91731)
  const trees: Tree[] = []
  let index = 0

  const push = (variant: TreeVariant, x: number, y: number, scale: number, seed: number) => {
    const info = SPECIES[variant]
    index += 1
    trees.push({
      id: `demo-${index}`,
      taskId: `demo-task-${index}`,
      title: info.label,
      completedAt: new Date(Date.now() - index * 36 * 60 * 60 * 1000).toISOString(),
      x,
      y,
      scale,
      variant,
      kind: info.family as PlantKind,
      importance: variant === 'mythical' ? 10 : Math.round(2 + info.points / 8),
      seed,
    })
  }

  // One mythical tree, deliberately off-centre: a landmark to walk toward.
  push('mythical', 61, 76, 1.04, rand())

  const seen = new Set<TreeVariant>(['mythical'])
  for (const band of BANDS) {
    for (let i = 0; i < band.count; i += 1) {
      const slot = (i + 0.5) / band.count
      const jitter = (rand() - 0.5) * (100 / band.count) * 0.9
      let x = Math.min(97, Math.max(3, slot * 100 + jitter))
      // Keep a walking path open through the front of the wood.
      if (band.clearing && x > 40 && x < 60) x = x < 50 ? x - 14 : x + 14
      const missing = band.pool.filter((variant) => !seen.has(variant))
      const variant =
        band.y >= 71 && missing.length > 0 && rand() < 0.5
          ? missing[Math.floor(rand() * missing.length)]
          : band.pool[Math.floor(rand() * band.pool.length)]
      seen.add(variant)
      const scale = band.scale * (0.9 + rand() * 0.24)
      push(variant, x, band.y + (rand() - 0.5) * 5, scale, rand())
    }
  }

  // Two tasks here were never finished: bare, standing reminders.
  push('dead', 30, 66, 0.92, rand())
  push('dead', 74, 80, 1, rand())
  push('dead', 21, 91, 1.06, rand())

  // Ground cover, scattered wide and shallow.
  for (const row of MEADOW) {
    for (let i = 0; i < row.count; i += 1) {
      const slot = (i + 0.5) / row.count
      let x = Math.min(97, Math.max(3, slot * 100 + (rand() - 0.5) * (100 / row.count) * 0.9))
      if (x > 42 && x < 58) x = x < 50 ? x - 12 : x + 12
      push('grass', x, row.y + (rand() - 0.5) * 4, 0.8 + rand() * 0.5, rand())
    }
  }

  // A couple of saplings near the front, like recent small wins.
  push('sapling', 18, 88, 1, rand())
  push('sapling', 84, 92, 0.95, rand())

  return trees.sort((a, b) => a.y - b.y)
}

export const DEMO_FOREST = demoForest()
