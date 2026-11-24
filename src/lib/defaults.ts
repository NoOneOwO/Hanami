import type { AppState, Category, Priority, Settings } from '../types'
import { clampImportance, plantKindFor } from './importance'

/** Tasks saved before the 1–10 score existed keep their old priority meaning. */
const IMPORTANCE_FROM_PRIORITY: Record<Priority, number> = { low: 2, medium: 5, high: 8 }

/** 2: cherry-blossom spring theme (accent names and palette changed). */
export const APP_VERSION = 2

const ACCENTS = ['blossom', 'sage', 'rose', 'peach', 'lavender'] as const

/** Night-theme category hues, repainted in the spring palette. */
const LEGACY_COLORS: Record<string, string> = {
  '#a78bfa': '#c9b2d8',
  '#7dd3fc': '#9fbccb',
  '#6ee7b7': '#a2bd97',
  '#f9a8d4': '#e9a3b6',
  '#fcd34d': '#e8c27f',
  '#c4b5fd': '#c6b2d6',
  '#93c5fd': '#a9c3cc',
  '#fda4af': '#d59aa4',
  '#bef264': '#bfc99b',
  '#fdba74': '#efb49b',
  '#cbd5e1': '#cbbdaf',
}

function resolveAccent(value: unknown, fallback: Settings['accent']): Settings['accent'] {
  if (value === 'mint') return 'sage'
  if (value === 'sky') return 'peach'
  return (ACCENTS as readonly string[]).includes(String(value))
    ? (value as Settings['accent'])
    : fallback
}

export const CATEGORY_COLORS = [
  '#e9a3b6',
  '#a2bd97',
  '#d8a38f',
  '#c9b2d8',
  '#e8c27f',
  '#f0b7a4',
  '#9fbccb',
  '#d9a0a8',
  '#bfc99b',
  '#e6bfa0',
]

export const CATEGORY_ICONS = [
  'BookOpen',
  'Code2',
  'User',
  'HeartPulse',
  'Briefcase',
  'FolderKanban',
  'Wallet',
  'Sparkles',
  'Palette',
  'Leaf',
  'Music',
  'Plane',
  'Coffee',
  'Camera',
  'GraduationCap',
]

/**
 * Fixed uuids keep the first-run seed idempotent: two tabs opening at once
 * cannot create duplicate categories.
 */
export const DEFAULT_CATEGORIES: Category[] = [
  { id: '11111111-1111-4111-8111-111111111101', name: 'Study', color: '#c9b2d8', icon: 'GraduationCap' },
  { id: '11111111-1111-4111-8111-111111111102', name: 'Programming', color: '#9fbccb', icon: 'Code2' },
  { id: '11111111-1111-4111-8111-111111111103', name: 'Personal', color: '#e9a3b6', icon: 'User' },
  { id: '11111111-1111-4111-8111-111111111104', name: 'Health & Fitness', color: '#a2bd97', icon: 'HeartPulse' },
  { id: '11111111-1111-4111-8111-111111111105', name: 'Work', color: '#e8c27f', icon: 'Briefcase' },
  { id: '11111111-1111-4111-8111-111111111106', name: 'Projects', color: '#d8a38f', icon: 'FolderKanban' },
  { id: '11111111-1111-4111-8111-111111111107', name: 'Finance', color: '#bfc99b', icon: 'Wallet' },
  { id: '11111111-1111-4111-8111-111111111108', name: 'Other', color: '#c7b6a6', icon: 'Sparkles' },
]

export const DEFAULT_SETTINGS: Settings = {
  name: '',
  reducedMotion: false,
  particles: true,
  accent: 'blossom',
  notificationsEnabled: false,
}

export function createInitialState(): AppState {
  return {
    version: APP_VERSION,
    tasks: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    trees: [],
    settings: { ...DEFAULT_SETTINGS },
  }
}

/** Coerce whatever is stored (older or partial payloads) into a valid state. */
export function normalizeState(raw: unknown): AppState {
  const base = createInitialState()
  if (!raw || typeof raw !== 'object') return base
  const s = raw as Partial<AppState>
  const categories =
    Array.isArray(s.categories) && s.categories.length > 0
      ? s.categories.map((c) => ({
          id: String(c.id),
          name: String(c.name),
          color: LEGACY_COLORS[String(c.color)] ?? String(c.color ?? '#e9a3b6'),
          icon: String(c.icon ?? 'Sparkles'),
          custom: Boolean(c.custom),
        }))
      : base.categories
  const tasks = Array.isArray(s.tasks)
          ? s.tasks.map((t) => ({
          ...t,
          description: t.description ?? '',
          priority: t.priority ?? 'medium',
          importance: clampImportance(
            t.importance ?? IMPORTANCE_FROM_PRIORITY[(t.priority ?? 'medium') as Priority] ?? 5,
          ),
        reminders: Array.isArray(t.reminders) ? t.reminders : [],
        notes: Array.isArray(t.notes) ? t.notes : [],
        history: Array.isArray(t.history) ? t.history : [],
        postponed: t.postponed ?? 0,
        originalDeadline: t.originalDeadline ?? t.deadline ?? null,
      }))
    : []
  const storedSettings = (s.settings ?? {}) as Partial<Settings>
  // Saves written before the spring theme keep their tasks but adopt the new
  // blossom accent once, so the app opens in its intended palette.
  const beforeSpringTheme = typeof s.version !== 'number' || s.version < 2
  return {
    version: APP_VERSION,
    tasks: tasks as AppState['tasks'],
    categories,
    trees: Array.isArray(s.trees)
      ? (s.trees as AppState['trees']).map((tree) => {
          const importance = clampImportance(tree.importance ?? 5)
          const kind = tree.kind ?? plantKindFor(importance)
          return { ...tree, importance, kind }
        })
      : [],
    settings: {
      ...base.settings,
      ...storedSettings,
      accent: beforeSpringTheme
        ? base.settings.accent
        : resolveAccent(storedSettings.accent, base.settings.accent),
    },
  }
}
