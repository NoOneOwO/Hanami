import type { AppState } from '../types'
import { normalizeState } from './defaults'

/**
 * Legacy reader for the previous local-only version. Supabase is now the source
 * of truth; this module exists only to rescue data from an old browser store.
 */
const DB_NAME = 'nocturne'
const STORE = 'app'
const KEY = 'state'
const LS_KEY = 'nocturne:state'

let dbPromise: Promise<IDBDatabase | null> | null = null

function openDB(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null)
    try {
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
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

function readLocal(): AppState | null {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return null
    return normalizeState(JSON.parse(raw))
  } catch {
    return null
  }
}

export async function loadState(): Promise<AppState | null> {
  const db = await openDB()
  if (db) {
    const fromDb = await new Promise<AppState | null>((resolve) => {
      try {
        const tx = db.transaction(STORE, 'readonly')
        const req = tx.objectStore(STORE).get(KEY)
        req.onsuccess = () => resolve(req.result ? normalizeState(req.result) : null)
        req.onerror = () => resolve(null)
      } catch {
        resolve(null)
      }
    })
    if (fromDb) return fromDb
  }
  return readLocal()
}
