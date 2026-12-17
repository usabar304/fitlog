import { Cloud, CloudOff, RefreshCw, AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'

export function SyncStatusBadge() {
  const user = useAppStore((s) => s.user)
  const syncStatus = useAppStore((s) => s.syncStatus)
  const triggerSync = useAppStore((s) => s.triggerSync)

  if (!user) {
    return (
      <Link
        to="/account"
        className="flex items-center justify-between gap-2 px-3 py-2 mb-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-500"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Mode Tamu: data hanya tersimpan lokal.</span>
        </div>
        <span className="font-semibold underline shrink-0">Masuk</span>
      </Link>
    )
  }

  return (
    <div className="flex items-center justify-end mb-2">
      <button
        type="button"
        onClick={() => void triggerSync()}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-[11px] font-medium"
      >
        {syncStatus === 'syncing' && (
          <>
            <RefreshCw className="w-3 h-3 text-emerald-500 animate-spin" />
            <span className="text-emerald-500">Syncing...</span>
          </>
        )}
        {syncStatus === 'synced' && (
          <>
            <Cloud className="w-3 h-3 text-emerald-500" />
            <span className="text-neutral-500 dark:text-neutral-400">
              Synced
            </span>
          </>
        )}
        {syncStatus === 'offline' && (
          <>
            <CloudOff className="w-3 h-3 text-amber-500" />
            <span className="text-amber-500">Offline</span>
          </>
        )}
      </button>
    </div>
  )
}
