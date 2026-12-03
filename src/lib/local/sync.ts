export type SyncStatus = 'idle' | 'loading' | 'saving' | 'saved' | 'retrying' | 'offline'

export interface SyncSnapshot {
  status: SyncStatus
  pending: number
  lastSavedAt: string | null
  message: string | null
}

export const EMPTY_SYNC: SyncSnapshot = {
  status: 'idle',
  pending: 0,
  lastSavedAt: null,
  message: null,
}
