/**
 * Factions and the arena.
 *
 * A faction is a small crew of gardeners: one owner, invited friends, its own
 * inner standings, a wall and a shared power score. Everything is stored locally
 * for now, alongside accounts and gardens.
 */

import { getAll, get, put, remove, STORE_FACTIONS } from './local/db'
import { listUsers, type PublicUser } from './auth'
import { loadWorkspace } from './local/workspace'
import { scoreFor, type ScoreBreakdown } from './score'
import { uid } from './utils'

export interface WallPost {
  id: string
  authorId: string
  text: string
  createdAt: string
}

export interface Faction {
  id: string
  name: string
  tag: string
  emblem: string
  color: string
  motto: string
  ownerId: string
  memberIds: string[]
  invites: string[]
  open: boolean
  createdAt: string
  wall: WallPost[]
}

export interface FactionLite {
  id: string
  name: string
  tag: string
  emblem: string
  color: string
}

export interface Standing {
  user: PublicUser
  breakdown: ScoreBreakdown
  faction: FactionLite | null
  rank: number
}

export interface FactionSummary {
  faction: Faction
  power: number
  weekly: number
  members: Standing[]
  rank: number
}

export interface FactionInput {
  name: string
  tag: string
  emblem: string
  color: string
  motto: string
  open: boolean
}

export const FACTION_COLORS = ['#d98fa4', '#a2bd97', '#c6a05c', '#9fbccb', '#b58fc0', '#d8a38f']

/** Emblem keys — rendered as Lucide icons, never as emoji. */
export const FACTION_EMBLEMS = [
  'blossom',
  'swords',
  'moon',
  'tea',
  'fox',
  'dragon',
  'leaf',
  'spark',
  'dove',
  'mountain',
] as const

/** Factions created before emblems became icons still store an emoji. */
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

export function normalizeEmblem(value: string | undefined): string {
  if (!value) return 'blossom'
  const key = LEGACY_EMBLEMS[value] ?? value
  return (FACTION_EMBLEMS as readonly string[]).includes(key) ? key : 'blossom'
}

const NAME_RE = /^[\p{L}0-9 '&.-]{3,32}$/u
const TAG_RE = /^[A-Z0-9]{2,5}$/

function lite(faction: Faction): FactionLite {
  return {
    id: faction.id,
    name: faction.name,
    tag: faction.tag,
    emblem: faction.emblem,
    color: faction.color,
  }
}

function requireOwner(faction: Faction, actorId: string): void {
  if (faction.ownerId !== actorId) throw new Error('Only the faction leader can do that.')
}

function sanitize(input: FactionInput): FactionInput {
  const name = input.name.trim()
  const tag = input.tag.trim().toUpperCase()
  if (!NAME_RE.test(name)) throw new Error('Faction names are 3–32 characters.')
  if (!TAG_RE.test(tag)) throw new Error('Tags are 2–5 letters or numbers.')
  return {
    name,
    tag,
    emblem: normalizeEmblem(input.emblem),
    color: input.color || FACTION_COLORS[0],
    motto: input.motto.trim().slice(0, 90),
    open: Boolean(input.open),
  }
}

/* ── Storage ───────────────────────────────────────────────────────────── */

export async function listFactions(): Promise<Faction[]> {
  const factions = await getAll<Faction>(STORE_FACTIONS)
  return factions.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export async function getFaction(id: string): Promise<Faction | null> {
  return get<Faction>(STORE_FACTIONS, id)
}

export async function factionOf(userId: string): Promise<Faction | null> {
  const factions = await listFactions()
  return factions.find((faction) => faction.memberIds.includes(userId)) ?? null
}

export async function invitesFor(userId: string): Promise<Faction[]> {
  const factions = await listFactions()
  return factions.filter(
    (faction) => faction.invites.includes(userId) && !faction.memberIds.includes(userId),
  )
}

async function save(faction: Faction): Promise<void> {
  await put(STORE_FACTIONS, faction.id, faction)
}

/* ── Mutations ─────────────────────────────────────────────────────────── */

export async function createFaction(userId: string, input: FactionInput): Promise<Faction> {
  if (await factionOf(userId)) throw new Error('You are already in a faction. Leave it first.')
  const clean = sanitize(input)
  const factions = await listFactions()
  if (factions.some((faction) => faction.tag === clean.tag))
    throw new Error('That faction tag is already taken.')
  if (factions.some((faction) => faction.name.toLowerCase() === clean.name.toLowerCase()))
    throw new Error('A faction with that name already exists.')

  const faction: Faction = {
    ...clean,
    id: uid(),
    ownerId: userId,
    memberIds: [userId],
    invites: [],
    createdAt: new Date().toISOString(),
    wall: [],
  }
  await save(faction)
  return faction
}

export async function updateFaction(
  actorId: string,
  factionId: string,
  input: FactionInput,
): Promise<Faction> {
  const faction = await getFaction(factionId)
  if (!faction) throw new Error('That faction no longer exists.')
  requireOwner(faction, actorId)
  const clean = sanitize(input)
  const factions = await listFactions()
  if (factions.some((f) => f.id !== factionId && f.tag === clean.tag))
    throw new Error('That faction tag is already taken.')
  const next: Faction = { ...faction, ...clean }
  await save(next)
  return next
}

export async function joinFaction(userId: string, factionId: string): Promise<Faction> {
  const faction = await getFaction(factionId)
  if (!faction) throw new Error('That faction no longer exists.')
  if (faction.memberIds.includes(userId)) return faction
  if (!faction.open && !faction.invites.includes(userId))
    throw new Error('This faction is invite-only. Ask its leader for an invite.')
  const current = await factionOf(userId)
  if (current) throw new Error(`Leave ${current.name} before joining another faction.`)
  const next: Faction = {
    ...faction,
    memberIds: [...faction.memberIds, userId],
    invites: faction.invites.filter((id) => id !== userId),
  }
  await save(next)
  return next
}

export async function leaveFaction(userId: string): Promise<void> {
  const faction = await factionOf(userId)
  if (!faction) return
  if (faction.ownerId === userId && faction.memberIds.length > 1)
    throw new Error('Hand the faction to another member, or disband it.')
  if (faction.ownerId === userId) {
    await remove(STORE_FACTIONS, faction.id)
    return
  }
  await save({ ...faction, memberIds: faction.memberIds.filter((id) => id !== userId) })
}

export async function disbandFaction(actorId: string, factionId: string): Promise<void> {
  const faction = await getFaction(factionId)
  if (!faction) return
  requireOwner(faction, actorId)
  await remove(STORE_FACTIONS, factionId)
}

export async function inviteMember(
  actorId: string,
  factionId: string,
  targetId: string,
): Promise<Faction> {
  const faction = await getFaction(factionId)
  if (!faction) throw new Error('That faction no longer exists.')
  requireOwner(faction, actorId)
  if (targetId === actorId) throw new Error('You are already in this faction.')
  if (faction.memberIds.includes(targetId)) throw new Error('They are already a member.')
  if (faction.invites.includes(targetId)) throw new Error('They already have an invite.')
  const next: Faction = { ...faction, invites: [...faction.invites, targetId] }
  await save(next)
  return next
}

export async function cancelInvite(
  actorId: string,
  factionId: string,
  targetId: string,
): Promise<Faction> {
  const faction = await getFaction(factionId)
  if (!faction) throw new Error('That faction no longer exists.')
  requireOwner(faction, actorId)
  const next: Faction = { ...faction, invites: faction.invites.filter((id) => id !== targetId) }
  await save(next)
  return next
}

export async function acceptInvite(userId: string, factionId: string): Promise<Faction> {
  return joinFaction(userId, factionId)
}

export async function declineInvite(userId: string, factionId: string): Promise<void> {
  const faction = await getFaction(factionId)
  if (!faction) return
  await save({ ...faction, invites: faction.invites.filter((id) => id !== userId) })
}

export async function removeMember(
  actorId: string,
  factionId: string,
  targetId: string,
): Promise<Faction> {
  const faction = await getFaction(factionId)
  if (!faction) throw new Error('That faction no longer exists.')
  requireOwner(faction, actorId)
  if (targetId === faction.ownerId) throw new Error('The leader cannot be removed.')
  const next: Faction = { ...faction, memberIds: faction.memberIds.filter((id) => id !== targetId) }
  await save(next)
  return next
}

export async function transferLeadership(
  actorId: string,
  factionId: string,
  targetId: string,
): Promise<Faction> {
  const faction = await getFaction(factionId)
  if (!faction) throw new Error('That faction no longer exists.')
  requireOwner(faction, actorId)
  if (!faction.memberIds.includes(targetId)) throw new Error('They are not in this faction.')
  const next: Faction = { ...faction, ownerId: targetId }
  await save(next)
  return next
}

export async function postToWall(userId: string, factionId: string, text: string): Promise<Faction> {
  const faction = await getFaction(factionId)
  if (!faction) throw new Error('That faction no longer exists.')
  if (!faction.memberIds.includes(userId)) throw new Error('Only members can post here.')
  const body = text.trim().slice(0, 280)
  if (!body) throw new Error('Write something first.')
  const next: Faction = {
    ...faction,
    wall: [...faction.wall, { id: uid(), authorId: userId, text: body, createdAt: new Date().toISOString() }].slice(-100),
  }
  await save(next)
  return next
}

export async function deleteWallPost(
  actorId: string,
  factionId: string,
  postId: string,
): Promise<Faction> {
  const faction = await getFaction(factionId)
  if (!faction) throw new Error('That faction no longer exists.')
  const post = faction.wall.find((item) => item.id === postId)
  if (!post) return faction
  if (post.authorId !== actorId && faction.ownerId !== actorId)
    throw new Error('You can only remove your own posts.')
  const next: Faction = { ...faction, wall: faction.wall.filter((item) => item.id !== postId) }
  await save(next)
  return next
}

/* ── Leaderboards ──────────────────────────────────────────────────────── */

async function standingsFor(users: PublicUser[], factions: Faction[]): Promise<Standing[]> {
  const membership = new Map<string, Faction>()
  for (const faction of factions) {
    for (const id of faction.memberIds) membership.set(id, faction)
  }
  const rows = await Promise.all(
    users.map(async (user) => {
      const state = await loadWorkspace(user.id)
      const faction = membership.get(user.id) ?? null
      return {
        user,
        breakdown: scoreFor(state),
        faction: faction ? lite(faction) : null,
        rank: 0,
      } satisfies Standing
    }),
  )
  rows.sort((a, b) => b.breakdown.total - a.breakdown.total)
  return rows.map((row, index) => ({ ...row, rank: index + 1 }))
}

/** Everyone with an account, ranked by forest score. */
export async function globalBoard(): Promise<Standing[]> {
  const [users, factions] = await Promise.all([listUsers(), listFactions()])
  return standingsFor(users, factions)
}

export async function factionStandings(faction: Faction): Promise<Standing[]> {
  const users = await listUsers()
  const members = users.filter((user) => faction.memberIds.includes(user.id))
  const rows = await standingsFor(members, [faction])
  return rows
}

/** All factions ranked by combined power, with their member standings. */
export async function factionRankings(): Promise<FactionSummary[]> {
  const [users, factions] = await Promise.all([listUsers(), listFactions()])
  const allStandings = await standingsFor(users, factions)
  const summaries = factions.map((faction) => {
    const members = allStandings
      .filter((row) => faction.memberIds.includes(row.user.id))
      .sort((a, b) => b.breakdown.total - a.breakdown.total)
      .map((row, index) => ({ ...row, rank: index + 1 }))
    return {
      faction,
      power: members.reduce((sum, row) => sum + row.breakdown.total, 0),
      weekly: members.reduce((sum, row) => sum + row.breakdown.weekly, 0),
      members,
      rank: 0,
    } satisfies FactionSummary
  })
  summaries.sort((a, b) => b.power - a.power)
  return summaries.map((summary, index) => ({ ...summary, rank: index + 1 }))
}

export async function memberBreakdown(userId: string) {
  const state = await loadWorkspace(userId)
  return { state, breakdown: scoreFor(state) }
}
