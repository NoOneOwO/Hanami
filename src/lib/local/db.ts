/**
 * Tiny IndexedDB wrapper shared by the local account directory and the
 * workspace store. Everything Hanami keeps lives here until a real backend
 * replaces it: accounts, profiles (with their avatars) and each user's garden.
 */

const DB_NAME = 'hanami'
const DB_VERSION = 3

export const STORE_USERS = 'users'
export const STORE_PROFILES = 'profiles'
export const STORE_WORKSPACES = 'workspaces'
export const STORE_META = 'meta'
export const STORE_FACTIONS = 'factions'

const STORES = [STORE_USERS, STORE_PROFILES, STORE_WORKSPACES, STORE_META, STORE_FACTIONS]

let dbPromise: Promise<IDBDatabase | null> | null = null

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null)
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        for (const store of STORES) {
          if (!db.objectStoreNames.contains(store)) db.createObjectStore(store)
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
      request.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return dbPromise
}

export function get<T>(store: string, key: string): Promise<T | null> {
  return openDb().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) return resolve(null)
        try {
          const request = db.transaction(store, 'readonly').objectStore(store).get(key)
          request.onsuccess = () => resolve((request.result as T | undefined) ?? null)
          request.onerror = () => resolve(null)
        } catch {
          resolve(null)
        }
      }),
  )
}

export function getAll<T>(store: string): Promise<T[]> {
  return openDb().then(
    (db) =>
      new Promise<T[]>((resolve) => {
        if (!db) return resolve([])
        try {
          const request = db.transaction(store, 'readonly').objectStore(store).getAll()
          request.onsuccess = () => resolve((request.result as T[]) ?? [])
          request.onerror = () => resolve([])
        } catch {
          resolve([])
        }
      }),
  )
}

export function put(store: string, key: string, value: unknown): Promise<void> {
  return openDb().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        if (!db) return resolve()
        try {
          const tx = db.transaction(store, 'readwrite')
          tx.objectStore(store).put(value, key)
          tx.oncomplete = () => resolve()
          tx.onerror = () => reject(tx.error ?? new Error('Could not write to local storage.'))
          tx.onabort = () => reject(tx.error ?? new Error('Could not write to local storage.'))
        } catch (error) {
          reject(error instanceof Error ? error : new Error('Could not write to local storage.'))
        }
      }),
  )
}

export function remove(store: string, key: string): Promise<void> {
  return openDb().then(
    (db) =>
      new Promise<void>((resolve) => {
        if (!db) return resolve()
        try {
          const tx = db.transaction(store, 'readwrite')
          tx.objectStore(store).delete(key)
          tx.oncomplete = () => resolve()
          tx.onerror = () => resolve()
        } catch {
          resolve()
        }
      }),
  )
}
