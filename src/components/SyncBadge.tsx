import { AlertTriangle, Check, CloudOff, Loader2, RefreshCw } from 'lucide-react'
import { useStore } from '../store/AppStore'
import { cx } from '../lib/utils'
import type { SyncStatus } from '../lib/local/sync'

const LABEL: Record<SyncStatus, string> = {
  idle: 'All changes saved',
  loading: 'Loading your garden…',
  saving: 'Saving…',
  saved: 'Saved',
  retrying: 'Could not save on this device',
  offline: 'Offline · kept locally',
}

/**
 * Small, honest save indicator: "Saved" only appears after the change has
 * been written to this device's storage.
 */
export function SyncBadge({ compact = false }: { compact?: boolean }) {
  const { sync, retrySync } = useStore()
  const { status, pending, message } = sync
  const tone =
    status === 'retrying'
      ? 'text-rose-600'
      : status === 'offline'
        ? 'text-amber-700'
        : status === 'saved'
          ? 'text-emerald-700'
          : 'text-mist-500'

  const Icon =
    status === 'saving' || status === 'loading'
      ? Loader2
      : status === 'retrying' || status === 'offline'
        ? status === 'offline'
          ? CloudOff
          : AlertTriangle
        : Check

  return (
    <span
      className={cx('inline-flex items-center gap-1.5', compact ? 'text-[9.5px]' : 'text-[10.5px]')}
      title={message ?? (pending > 0 ? `${pending} change${pending === 1 ? '' : 's'} queued` : undefined)}
    >
      <Icon
        size={compact ? 10 : 11}
        className={cx(
          tone,
          (status === 'saving' || status === 'loading') && 'animate-spin',
        )}
      />
      <span className={cx('font-light', tone)}>{LABEL[status]}</span>
      {status === 'retrying' && (
        <button
          onClick={retrySync}
          className="inline-flex items-center gap-0.5 text-[10px] text-rose-700 underline decoration-dotted underline-offset-2 hover:text-rose-600"
        >
          <RefreshCw size={9} /> retry now
        </button>
      )}
    </span>
  )
}
