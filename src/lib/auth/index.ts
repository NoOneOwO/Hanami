/**
 * Hanami's own account system.
 *
 * Accounts, password hashes (PBKDF2-SHA256) and signed sessions (HS256 JWTs)
 * are kept in IndexedDB / localStorage on this device. Everything the UI needs
 * is behind these functions, so swapping the bodies for real HTTP calls to a
 * hosted backend later will not touch a single component.
 */

import { get, getAll, put, STORE_META, STORE_PROFILES, STORE_USERS } from '../local/db'
import { uid } from '../utils'
import {
  base64UrlEncode,
  decodeJwtExpiry,
  hashPassword,
  MIN_PASSWORD_LENGTH,
  randomBytes,
  signJwt,
  verifyJwt,
  verifyPassword,
} from './crypto'

const SESSION_KEY = 'hanami:session'
const SECRET_KEY = 'jwt-signing-secret'
const USERNAME_RE = /^[a-zA-Z0-9_]{3,24}$/
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export interface AuthUser {
  id: string
  username: string
  email: string
  displayName: string
  bio: string
  avatar: string | null
  createdAt: string
}

/** What another gardener is allowed to see. */
export interface PublicUser {
  id: string
  username: string
  displayName: string
  bio: string
  avatar: string | null
  createdAt: string
}

export interface Session {
  token: string
  expiresAt: number
  user: AuthUser
}

export interface ProfilePatch {
  username?: string
  displayName?: string
  bio?: string
  avatar?: string | null
}

interface UserRecord {
  id: string
  username: string
  usernameLower: string
  email: string
  emailLower: string
  passwordHash: string
  createdAt: string
}

interface ProfileRecord {
  id: string
  displayName: string
  bio: string
  avatar: string | null
  updatedAt: string
}

/* ── Session plumbing ──────────────────────────────────────────────────── */

const listeners = new Set<(session: Session | null) => void>()
let current: Session | null = null

function emit(session: Session | null): void {
  current = session
  listeners.forEach((listener) => listener(session))
}

export function onAuthChange(listener: (session: Session | null) => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function readToken(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY)
  } catch {
    return null
  }
}

function writeToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(SESSION_KEY, token)
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    /* storage disabled — the session simply will not survive a reload */
  }
}

let secretPromise: Promise<string> | null = null

/** A per-install signing secret. A hosted backend would own this instead. */
function signingSecret(): Promise<string> {
  if (!secretPromise) {
    secretPromise = (async () => {
      const stored = await get<string>(STORE_META, SECRET_KEY)
      if (stored) return stored
      const created = base64UrlEncode(randomBytes(32))
      await put(STORE_META, SECRET_KEY, created)
      return created
    })()
  }
  return secretPromise
}

async function startSession(record: UserRecord): Promise<Session> {
  const token = await signJwt(
    { sub: record.id, username: record.username, email: record.email },
    await signingSecret(),
  )
  writeToken(token)
  const session: Session = {
    token,
    expiresAt: decodeJwtExpiry(token) ?? Date.now(),
    user: await toAuthUser(record),
  }
  emit(session)
  return session
}

export async function restoreSession(): Promise<Session | null> {
  const token = readToken()
  if (!token) {
    emit(null)
    return null
  }
  const payload = await verifyJwt(token, await signingSecret())
  if (!payload) {
    writeToken(null)
    emit(null)
    return null
  }
  const record = await get<UserRecord>(STORE_USERS, payload.sub)
  if (!record) {
    writeToken(null)
    emit(null)
    return null
  }
  const session: Session = {
    token,
    expiresAt: payload.exp * 1000,
    user: await toAuthUser(record),
  }
  emit(session)
  return session
}

export async function signOut(): Promise<void> {
  writeToken(null)
  emit(null)
}

async function requireSession(): Promise<Session> {
  if (current) return current
  const restored = await restoreSession()
  if (!restored) throw new Error('Your session expired. Sign in again.')
  return restored
}

/* ── Mapping ───────────────────────────────────────────────────────────── */

async function toAuthUser(record: UserRecord): Promise<AuthUser> {
  const profile = await get<ProfileRecord>(STORE_PROFILES, record.id)
  return {
    id: record.id,
    username: record.username,
    email: record.email,
    displayName: profile?.displayName || record.username,
    bio: profile?.bio ?? '',
    avatar: profile?.avatar ?? null,
    createdAt: record.createdAt,
  }
}

function toPublicUser(record: UserRecord, profile: ProfileRecord | undefined): PublicUser {
  return {
    id: record.id,
    username: record.username,
    displayName: profile?.displayName || record.username,
    bio: profile?.bio ?? '',
    avatar: profile?.avatar ?? null,
    createdAt: record.createdAt,
  }
}

/* ── Accounts ──────────────────────────────────────────────────────────── */

export async function signUp(input: {
  username: string
  email: string
  password: string
}): Promise<Session> {
  const username = input.username.trim()
  const email = input.email.trim()
  if (!USERNAME_RE.test(username))
    throw new Error('Usernames are 3–24 letters, numbers or underscores.')
  if (!EMAIL_RE.test(email)) throw new Error('Enter a valid email address.')
  if (input.password.length < MIN_PASSWORD_LENGTH)
    throw new Error(`Passwords need at least ${MIN_PASSWORD_LENGTH} characters.`)

  const users = await getAll<UserRecord>(STORE_USERS)
  const usernameLower = username.toLowerCase()
  const emailLower = email.toLowerCase()
  if (users.some((user) => user.usernameLower === usernameLower))
    throw new Error('That username is already taken.')
  if (users.some((user) => user.emailLower === emailLower))
    throw new Error('An account with this email already exists.')

  const now = new Date().toISOString()
  const record: UserRecord = {
    id: uid(),
    username,
    usernameLower,
    email,
    emailLower,
    passwordHash: await hashPassword(input.password),
    createdAt: now,
  }
  await put(STORE_USERS, record.id, record)
  await put(STORE_PROFILES, record.id, {
    id: record.id,
    displayName: username,
    bio: '',
    avatar: null,
    updatedAt: now,
  })
  return startSession(record)
}

export async function signIn(identifier: string, password: string): Promise<Session> {
  const needle = identifier.trim().toLowerCase()
  if (!needle || !password) throw new Error('Enter your username or email and your password.')
  const users = await getAll<UserRecord>(STORE_USERS)
  const record = users.find(
    (user) => user.usernameLower === needle || user.emailLower === needle,
  )
  if (!record) throw new Error('That username and password do not match an account.')
  const valid = await verifyPassword(password, record.passwordHash)
  if (!valid) throw new Error('That username and password do not match an account.')
  return startSession(record)
}

export async function updateProfile(patch: ProfilePatch): Promise<AuthUser> {
  const session = await requireSession()
  const record = await get<UserRecord>(STORE_USERS, session.user.id)
  if (!record) throw new Error('This account no longer exists on this device.')

  let next = record
  if (patch.username !== undefined) {
    const username = patch.username.trim()
    if (!USERNAME_RE.test(username))
      throw new Error('Usernames are 3–24 letters, numbers or underscores.')
    const usernameLower = username.toLowerCase()
    if (usernameLower !== record.usernameLower) {
      const users = await getAll<UserRecord>(STORE_USERS)
      if (users.some((user) => user.id !== record.id && user.usernameLower === usernameLower))
        throw new Error('That username is already taken.')
    }
    next = { ...record, username, usernameLower }
    await put(STORE_USERS, next.id, next)
  }

  const existing = await get<ProfileRecord>(STORE_PROFILES, record.id)
  const profile: ProfileRecord = {
    id: record.id,
    displayName: existing?.displayName || record.username,
    bio: existing?.bio ?? '',
    avatar: existing?.avatar ?? null,
    updatedAt: new Date().toISOString(),
  }
  if (patch.displayName !== undefined) profile.displayName = patch.displayName.trim().slice(0, 48)
  if (patch.bio !== undefined) profile.bio = patch.bio.slice(0, 280)
  if (patch.avatar !== undefined) profile.avatar = patch.avatar
  await put(STORE_PROFILES, profile.id, profile)

  const refreshed = await startSession(next)
  return refreshed.user
}

/* ── Discovery ─────────────────────────────────────────────────────────── */

export async function searchUsers(query: string, excludeId?: string): Promise<PublicUser[]> {
  const [users, profiles] = await Promise.all([
    getAll<UserRecord>(STORE_USERS),
    getAll<ProfileRecord>(STORE_PROFILES),
  ])
  const byId = new Map(profiles.map((profile) => [profile.id, profile]))
  const needle = query.trim().toLowerCase()
  return users
    .filter((user) => user.id !== excludeId)
    .map((user) => toPublicUser(user, byId.get(user.id)))
    .filter(
      (user) =>
        !needle ||
        user.username.toLowerCase().includes(needle) ||
        user.displayName.toLowerCase().includes(needle),
    )
    .sort((a, b) => a.username.localeCompare(b.username))
    .slice(0, 30)
}

/** Everyone with an account, for leaderboards and faction pickers. */
export async function listUsers(): Promise<PublicUser[]> {
  const [users, profiles] = await Promise.all([
    getAll<UserRecord>(STORE_USERS),
    getAll<ProfileRecord>(STORE_PROFILES),
  ])
  const byId = new Map(profiles.map((profile) => [profile.id, profile]))
  return users
    .map((user) => toPublicUser(user, byId.get(user.id)))
    .sort((a, b) => a.username.localeCompare(b.username))
}

export async function getPublicUser(userId: string): Promise<PublicUser | null> {
  const [record, profile] = await Promise.all([
    get<UserRecord>(STORE_USERS, userId),
    get<ProfileRecord>(STORE_PROFILES, userId),
  ])
  return record ? toPublicUser(record, profile ?? undefined) : null
}
