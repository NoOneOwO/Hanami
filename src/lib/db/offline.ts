import type { AppState } from '../../types'
import type { Op } from './ops'

/**
 * Local durability layer: a read cache of the last workspace pulled from
 * PostgreSQL, plus a persistent outbox of writes that have not been confirmed
 * yet. Supabase remains the source of truth; this only keeps the garden alive
 * offline and protects queued writes across reloads.
 */

const DB_NAME = 'hanami'
const DB_VERSION = 1
const CACHE = 'workspace-cache'
const OUTBOX = 'outbox'

export interface QueueItem {
  id: string
  key: string
  op: Op
}

let dbPromise: Promise<IDBDatabase | null> | null = null

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null)
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(CACHE)) db.createObjectStore(CACHE)
        if (!db.objectStoreNames.contains(OUTBOX)) db.createObjectStore(OUTBOX)
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return dbPromise
}

function read<T>(store: string, key: string): Promise<T | null> {
  return openDb().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) return resolve(null)
        try {
          const tx = db.transaction(store, 'readonly')
          const req = tx.objectStore(store).get(key)
          req.onsuccess = () => resolve((req.result as T | undefined) ?? null)
          req.onerror = () => resolve(null)
        } catch {
          resolve(null)
        }
      }),
  )
}

function write(store: string, key: string, value: unknown): Promise<void> {
  return openDb().then(
    (db) =>
      new Promise<void>((resolve) => {
        if (!db) return resolve()
        try {
          const tx = db.transaction(store, 'readwrite')
          tx.objectStore(store).put(value, key)
          tx.oncomplete = () => resolve()
          tx.onerror = () => resolve()
          tx.onabort = () => resolve()
        } catch {
          resolve()
        }
      }),
  )
}

export interface CachedWorkspace {
  state: AppState
  savedAt: string
}

export function readCache(userId: string): Promise<CachedWorkspace | null> {
  return read<CachedWorkspace>(CACHE, userId)
}

export function writeCache(userId: string, state: AppState): Promise<void> {
  return write(CACHE, userId, { state, savedAt: new Date().toISOString() })
}

export function readOutbox(userId: string): Promise<QueueItem[]> {
  return read<QueueItem[]>(OUTBOX, userId).then((items) => (Array.isArray(items) ? items : []))
}

export function writeOutbox(userId: string, items: QueueItem[]): Promise<void> {
  return write(OUTBOX, userId, items)
}
