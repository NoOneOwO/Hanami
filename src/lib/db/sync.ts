import { executeOp, opKey, type Op } from './ops'
import { writeOutbox, type QueueItem } from './offline'
import { uid } from '../utils'

export type SyncStatus = 'idle' | 'loading' | 'saving' | 'saved' | 'retrying' | 'offline'

export interface SyncSnapshot {
  status: SyncStatus
  pending: number
  lastSavedAt: string | null
  message: string | null
}

/**
 * Sequential write queue with exponential backoff. Writes are persisted to
 * IndexedDB before they are attempted, so a reload or a lost connection cannot
 * silently drop a change. A request is only reported as saved once PostgreSQL
 * has acknowledged it.
 */
export class SyncEngine {
  private items: QueueItem[] = []
  private flushing = false
  private attempts = 0
  private timer: number | null = null
  private disposed = false
  private lastSavedAt: string | null = null
  private lastError: string | null = null
  private refreshAfterDrain = false

  constructor(
    private readonly userId: string,
    private readonly onChange: (snapshot: SyncSnapshot) => void,
    private readonly onDrained?: () => void,
  ) {}

  start(items: QueueItem[]): void {
    this.items = items
    // When writes queued offline finally land, the caller pulls a fresh copy.
    this.refreshAfterDrain = items.length > 0
    if (!navigator.onLine) {
      this.emit('offline')
      return
    }
    this.emit(items.length > 0 ? 'saving' : 'idle')
    void this.flush()
  }

  enqueue(op: Op): void {
    if (this.disposed) return
    const key = opKey(op)
    const existing = this.items.findIndex((item) => item.key === key)
    // Never rewrite the item currently being executed.
    const canCoalesce = existing >= 0 && !(existing === 0 && this.flushing)
    if (canCoalesce) {
      this.items[existing] = { ...this.items[existing], op }
    } else {
      this.items.push({ id: uid(), key, op })
    }
    void writeOutbox(this.userId, this.items)
    this.emit('saving')
    void this.flush()
  }

  pendingCount(): number {
    return this.items.length
  }

  retryNow(): void {
    if (this.disposed) return
    this.attempts = 0
    this.lastError = null
    if (this.timer !== null) {
      window.clearTimeout(this.timer)
      this.timer = null
    }
    if (!navigator.onLine) {
      this.emit('offline')
      return
    }
    this.emit('saving')
    void this.flush()
  }

  handleOffline(): void {
    if (this.disposed) return
    if (this.timer !== null) {
      window.clearTimeout(this.timer)
      this.timer = null
    }
    this.emit('offline')
  }

  handleOnline(): void {
    if (this.disposed) return
    this.retryNow()
  }

  dispose(): void {
    this.disposed = true
    if (this.timer !== null) window.clearTimeout(this.timer)
  }

  private emit(status?: SyncStatus): void {
    if (this.disposed) return
    this.onChange({
      status: status ?? this.statusForQueue(),
      pending: this.items.length,
      lastSavedAt: this.lastSavedAt,
      message: this.lastError,
    })
  }

  private statusForQueue(): SyncStatus {
    if (!navigator.onLine) return 'offline'
    if (this.lastError) return 'retrying'
    return this.items.length > 0 ? 'saving' : this.lastSavedAt ? 'saved' : 'idle'
  }

  private scheduleRetry(): void {
    if (this.timer !== null) return
    const delay = Math.min(20_000, 1_000 * 2 ** Math.min(this.attempts - 1, 5))
    this.timer = window.setTimeout(() => {
      this.timer = null
      void this.flush()
    }, delay)
  }

  private async flush(): Promise<void> {
    if (this.disposed || this.flushing) return
    if (!navigator.onLine) {
      this.emit('offline')
      return
    }
    this.flushing = true
    try {
      while (this.items.length > 0) {
        const item = this.items[0]
        try {
          await executeOp(item.op, this.userId)
        } catch (error) {
          this.attempts += 1
          this.lastError = error instanceof Error ? error.message : 'Could not reach the database.'
          this.emit('retrying')
          this.scheduleRetry()
          return
        }
        this.items.shift()
        this.attempts = 0
        this.lastError = null
        this.lastSavedAt = new Date().toISOString()
        await writeOutbox(this.userId, this.items)
        this.emit(this.items.length > 0 ? 'saving' : 'saved')
      }
    } finally {
      this.flushing = false
    }
    if (this.items.length > 0 && this.timer === null) void this.flush()
    if (this.items.length === 0 && this.refreshAfterDrain) {
      this.refreshAfterDrain = false
      this.onDrained?.()
    }
  }
}
