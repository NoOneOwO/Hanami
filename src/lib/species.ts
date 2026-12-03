import type { PlantKind, TreeVariant } from '../types'

/**
 * Every plant in the forest is one of these species.
 *
 * The species decides three things: which sprite is drawn, how big it stands in
 * the scene, and exactly how many points it adds to your forest score. Values
 * are flat per tree (no hidden multipliers) so the score stays legible.
 */
export interface SpeciesInfo {
  key: TreeVariant
  label: string
  /** Scoring family — also what the arena groups your forest by. */
  family: PlantKind
  /** Flat points this tree adds to your forest score. */
  points: number
  /** Height relative to a standard tree in the scene. */
  size: number
  /** width / height, used to lay the sprite out without gaps. */
  aspect: number
  blurb: string
}

export const SPECIES: Record<TreeVariant, SpeciesInfo> = {
  grass: {
    key: 'grass',
    label: 'Green bush',
    family: 'grass',
    points: 2,
    size: 0.5,
    aspect: 1.7,
    blurb: 'The smallest finished task. A low round shrub at the edge of the path.',
  },
  sapling: {
    key: 'sapling',
    label: 'Sapling',
    family: 'grass',
    points: 6,
    size: 0.6,
    aspect: 0.55,
    blurb: 'A young shoot with room to grow.',
  },
  birch: {
    key: 'birch',
    label: 'Silver birch',
    family: 'pine',
    points: 12,
    size: 0.9,
    aspect: 0.5,
    blurb: 'Pale, quick and upright.',
  },
  round: {
    key: 'round',
    label: 'Roundwood',
    family: 'pine',
    points: 14,
    size: 0.8,
    aspect: 0.82,
    blurb: 'A steady broadleaf that fills the middle of the wood.',
  },
  pine: {
    key: 'pine',
    label: 'Pine',
    family: 'pine',
    points: 16,
    size: 0.95,
    aspect: 0.56,
    blurb: 'Evergreen, patient, always standing.',
  },
  bamboo: {
    key: 'bamboo',
    label: 'Bamboo',
    family: 'pine',
    points: 18,
    size: 0.92,
    aspect: 0.5,
    blurb: 'Grows fast, bends without breaking.',
  },
  cedar: {
    key: 'cedar',
    label: 'Cedar',
    family: 'pine',
    points: 22,
    size: 1.06,
    aspect: 0.46,
    blurb: 'A tall dark spire above the canopy.',
  },
  willow: {
    key: 'willow',
    label: 'Weeping willow',
    family: 'blossom',
    points: 26,
    size: 0.94,
    aspect: 1,
    blurb: 'Long branches, slow afternoons.',
  },
  maple: {
    key: 'maple',
    label: 'Maple',
    family: 'blossom',
    points: 28,
    size: 0.88,
    aspect: 0.92,
    blurb: 'The one tree that turns the whole wood warm.',
  },
  blossom: {
    key: 'blossom',
    label: 'Cherry blossom',
    family: 'blossom',
    points: 30,
    size: 0.9,
    aspect: 0.86,
    blurb: 'Hanami itself — the flower you sit under.',
  },
  oak: {
    key: 'oak',
    label: 'Oak',
    family: 'blossom',
    points: 34,
    size: 1,
    aspect: 0.98,
    blurb: 'Wide, heavy, and impossible to rush.',
  },
  redwood: {
    key: 'redwood',
    label: 'Redwood',
    family: 'blossom',
    points: 40,
    size: 1.2,
    aspect: 0.44,
    blurb: 'Years of work, visible from anywhere in the forest.',
  },
  mythical: {
    key: 'mythical',
    label: 'Mythical tree',
    family: 'mythical',
    points: 120,
    size: 1,
    aspect: 0.86,
    blurb: 'One a decade. It lights the whole glade.',
  },
  dead: {
    key: 'dead',
    label: 'Dead tree',
    family: 'grass',
    points: 0,
    size: 0.82,
    aspect: 0.78,
    blurb: 'A deadline that passed with the task still open. Finish the task and it comes back to life.',
  },
}

/** Cheapest first — the order used by the value legend. */
export const SPECIES_ORDER: TreeVariant[] = [
  'grass',
  'sapling',
  'birch',
  'round',
  'pine',
  'bamboo',
  'cedar',
  'willow',
  'maple',
  'blossom',
  'oak',
  'redwood',
  'mythical',
  'dead',
]

/**
 * Which species can grow from a given importance score. Each family has a pool,
 * so two 7/10 tasks no longer produce identical trees.
 */
export const SPECIES_POOL: Record<PlantKind, TreeVariant[]> = {
  grass: ['grass', 'sapling'],
  pine: ['birch', 'round', 'pine', 'bamboo', 'cedar'],
  blossom: ['willow', 'maple', 'blossom', 'oak', 'redwood'],
  mythical: ['mythical'],
}

export function speciesFor(family: PlantKind, seed: number): TreeVariant {
  const pool = SPECIES_POOL[family]
  return pool[Math.floor(seed * pool.length) % pool.length]
}

export function speciesInfo(variant: TreeVariant | string | undefined): SpeciesInfo {
  return SPECIES[(variant as TreeVariant) ?? 'round'] ?? SPECIES.round
}
