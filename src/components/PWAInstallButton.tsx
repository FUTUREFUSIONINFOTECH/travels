import React, {useEffect, useState} from 'react';
import {
  CheckCircle2,
  CloudOff,
  Download,
  RefreshCw,
  Share,
  Smartphone,
  Wifi,
  X,
} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {useOfflineSync} from '../hooks/useOfflineSync';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export function PWAInstallButton({variant = 'header'}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const isOnline = useOnlineStatus();
  const {pendingCount, isSyncing, lastSyncedAt, syncNow} = useOfflineSync();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  const iosModal = showIOSGuide ? (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => setShowIOSGuide(false)}
    >
      <div
        className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-4 text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--tg-primary)] text-white flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--tg-primary)]">Install TravelsGo</h3>
              <p className="text-[11px] text-[#64748B]">Add to your iPhone or iPad Home Screen</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            aria-label="Close install instructions"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ol className="space-y-2.5 text-xs text-[#334155] bg-slate-50 rounded-xl p-3.5 border border-slate-200/70">
          <li className="flex items-start gap-2">
            <span className="font-mono font-bold text-[var(--tg-accent)]">1.</span>
            <span>
              Tap the <Share className="inline w-3.5 h-3.5 text-[var(--tg-accent)] mx-0.5" />{' '}
              <strong>Share</strong> button in Safari&apos;s toolbar.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="font-mono font-bold text-[var(--tg-accent)]">2.</span>
            <span>
              Scroll down and select <strong>Add to Home Screen</strong>.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="font-mono font-bold text-[var(--tg-accent)]">3.</span>
            <span>
              Tap <strong>Add</strong> to launch TravelsGo like a native app.
            </span>
          </li>
        </ol>

        <button
          type="button"
          onClick={() => setShowIOSGuide(false)}
          className="w-full h-9 rounded-xl bg-[var(--tg-primary)] text-white text-xs font-semibold hover:bg-[#1E3356] cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  ) : null;

  if (variant === 'card') {
    return (
      <>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--tg-primary)] text-white flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[var(--tg-primary)]">
                  Offline Storage &amp; PWA App Mode
                </p>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  {isInstalled
                    ? 'Installed in standalone mode. Offline saves auto-sync once internet returns.'
                    : isInstallable
                      ? 'Install TravelsGo for offline bookings, OTPs & automatic cloud sync.'
                      : isIOS
                        ? 'Add TravelsGo to your iOS Home Screen via Safari Share menu.'
                        : 'Works offline automatically — all actions save locally and sync when connected.'}
                </p>
              </div>
            </div>

            {isInstalled ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold whitespace-nowrap shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Installed
              </span>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="h-9 px-3.5 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Install App
              </button>
            ) : isIOS ? (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="h-9 px-3.5 rounded-xl bg-[var(--tg-primary)] hover:bg-[#1E3356] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Share className="w-3.5 h-3.5" />
                Install on iOS
              </button>
            ) : null}
          </div>

          <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2 text-[#475569]">
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <CloudOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              )}
              <span>
                {isOnline ? 'Online' : 'Offline'} ·{' '}
                {pendingCount > 0
                  ? `${pendingCount} saved offline (waiting to sync)`
                  : 'All changes synced'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {lastSyncedAt && (
                <span className="text-[#64748B] font-mono text-[10px]">
                  Last sync:{' '}
                  {new Date(lastSyncedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              )}
              {isOnline && pendingCount > 0 && (
                <button
                  type="button"
                  onClick={() => void syncNow()}
                  disabled={isSyncing}
                  className="px-2.5 py-1 rounded-lg bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
        {iosModal}
      </>
    );
  }

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="h-9 px-3 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Install App</span>
        <span className="sm:hidden">Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[var(--tg-primary)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Share className="w-3.5 h-3.5 text-[var(--tg-accent)]" />
          <span className="hidden sm:inline">Install App</span>
          <span className="sm:hidden">Install</span>
        </button>
        {iosModal}
      </>
    );
  }

  return null;
}
