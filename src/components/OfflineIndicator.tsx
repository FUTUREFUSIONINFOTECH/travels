import React from 'react';
import {CheckCircle2, RefreshCw, WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {useOfflineSync} from '../hooks/useOfflineSync';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const {pendingCount, isSyncing, justSyncedCount, syncNow} = useOfflineSync();

  if (isOnline && pendingCount === 0 && !isSyncing && justSyncedCount === 0) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[max(1rem,calc(env(safe-area-inset-bottom)+0.75rem))] sm:bottom-4 left-1/2 -translate-x-1/2 z-50 px-3.5 sm:px-4 py-2.5 rounded-xl bg-[var(--tg-primary)] text-white text-xs font-medium shadow-lg border border-white/15 flex items-center gap-2.5 max-w-[calc(100vw-1.5rem)] sm:max-w-[94vw]"
    >
      {!isOnline ? (
        <>
          <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            Offline mode — changes save locally
            {pendingCount > 0
              ? ` (${pendingCount} queued for auto-sync)`
              : ' & auto-sync when online'}
            .
          </span>
        </>
      ) : isSyncing || pendingCount > 0 ? (
        <>
          <RefreshCw className="w-4 h-4 text-sky-400 animate-spin shrink-0" />
          <span>
            Internet back — syncing {pendingCount} offline update
            {pendingCount === 1 ? '' : 's'}...
          </span>
          {!isSyncing && pendingCount > 0 && (
            <button
              type="button"
              onClick={() => void syncNow()}
              className="ml-1 px-2 py-0.5 rounded-md bg-white/15 hover:bg-white/25 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
            >
              Sync now
            </button>
          )}
        </>
      ) : (
        <>
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Synced {justSyncedCount} offline update
            {justSyncedCount === 1 ? '' : 's'} automatically.
          </span>
        </>
      )}
    </div>
  );
}
