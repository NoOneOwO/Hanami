import type { ImportanceLevel, PlantKind } from '../types'

/**
 * The Importance Score (1–10) is independent of the effort/time/difficulty
 * classification. It has two jobs: it colours the task card, and it decides
 * which plant grows in the forest once the task is completed.
 */

export const IMPORTANCE_MIN = 1
export const IMPORTANCE_MAX = 10

export const LEVEL_LABEL: Record<ImportanceLevel, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  insane: 'Insane',
}

export const LEVEL_HINT: Record<ImportanceLevel, string> = {
  easy: 'Small, low-stakes work. Grows grass.',
  medium: 'Everyday progress. Grows a pine.',
  hard: 'Deep, demanding work. Grows a cherry blossom.',
  insane: 'A defining task. Grows the mythical tree.',
}

/** Blossom-spring palette: sage → gold → rose → violet. */
export const LEVEL_COLOR: Record<ImportanceLevel, string> = {
  easy: '#8fae82',
  medium: '#d4a95f',
  hard: '#d98fa4',
  insane: '#9a86c4',
}

export const LEVEL_SOFT: Record<ImportanceLevel, string> = {
  easy: 'rgba(143,174,130,0.16)',
  medium: 'rgba(212,169,95,0.16)',
  hard: 'rgba(217,143,164,0.16)',
  insane: 'rgba(154,134,196,0.18)',
}

export const PLANT_LABEL: Record<PlantKind, string> = {
  grass: 'Grass',
  pine: 'Pine tree',
  blossom: 'Cherry blossom tree',
  mythical: 'Mythical tree',
}

export function clampImportance(value: unknown): number {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return 5
  return Math.min(IMPORTANCE_MAX, Math.max(IMPORTANCE_MIN, n))
}

export function importanceLevel(score: number): ImportanceLevel {
  const n = clampImportance(score)
  if (n >= 10) return 'insane'
  if (n >= 7) return 'hard'
  if (n >= 4) return 'medium'
  return 'easy'
}

export function levelLabel(score: number): string {
  return LEVEL_LABEL[importanceLevel(score)]
}

export function levelColor(score: number): string {
  return LEVEL_COLOR[importanceLevel(score)]
}

/** 1–3 grass · 4–6 pine · 7–9 cherry blossom · 10 mythical. */
export function plantKindFor(score: number): PlantKind {
  const n = clampImportance(score)
  if (n >= 10) return 'mythical'
  if (n >= 7) return 'blossom'
  if (n >= 4) return 'pine'
  return 'grass'
}

export const IMPORTANCE_SCALE = Array.from({ length: IMPORTANCE_MAX }, (_, i) => i + 1)
