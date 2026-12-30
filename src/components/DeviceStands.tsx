import React from 'react';
import {Lock} from 'lucide-react';
import {useIsStandalonePWA} from '../hooks/useIsStandalonePWA';

interface MobileStandFrameProps {
  children: React.ReactNode;
  deviceLabel?: string;
  overlay?: React.ReactNode;
}

/**
 * Clean standalone smartphone bezel frame on desktop/tablet preview (>= 768px).
 * On real mobile viewports (< 768px) or mobile standalone PWAs, drops the fake
 * bezel, side buttons, Dynamic Island, and home indicator bar so the app fills
 * the real phone screen seamlessly like a native app.
 */
export const MobileStandFrame: React.FC<MobileStandFrameProps> = ({
  children,
  deviceLabel,
  overlay,
}) => {
  const {isNativeMobile, isStandalone} = useIsStandalonePWA();

  if (isNativeMobile) {
    return (
      <div className="w-full min-w-0 flex flex-col flex-1">
        <div
          className={`relative w-full bg-[var(--tg-surface)] flex flex-col overflow-hidden ${
            isStandalone
              ? 'min-h-[calc(100dvh-124px)] rounded-none border-y border-slate-200/80'
              : 'min-h-[calc(100dvh-180px)] rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.08)]'
          }`}
        >
          {children}
          {overlay}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[420px] mx-auto flex flex-col items-center">
      <div className="relative w-full rounded-[46px] bg-gradient-to-b from-[#232936] via-[#12161F] to-[#0A0D13] p-[10px] sm:p-[12px] border border-[#343C4F]/80 shadow-[0_32px_70px_-24px_rgba(15,23,42,0.52),0_10px_24px_-12px_rgba(15,23,42,0.35),inset_0_1px_0_rgba(255,255,255,0.14)]">
        {/* Side Hardware Buttons */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -left-[3px] top-28 w-[3px] h-9 rounded-l-sm bg-gradient-to-r from-[#1A1F2B] to-[#3A4357]"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -left-[3px] top-40 w-[3px] h-14 rounded-l-sm bg-gradient-to-r from-[#1A1F2B] to-[#3A4357]"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -right-[3px] top-32 w-[3px] h-16 rounded-r-sm bg-gradient-to-l from-[#1A1F2B] to-[#3A4357]"
        />

        {/* Dynamic Island / Front Camera */}
        <div className="flex items-center justify-center pb-2 pt-0.5">
          <div className="w-24 h-5 rounded-full bg-[#040507] border border-[#232938]/90 flex items-center justify-center gap-2 px-2 shadow-inner">
            <span className="w-8 h-1 rounded-full bg-[#242B3A]" />
            <span className="w-2 h-2 rounded-full bg-[#122038] ring-1 ring-[#354059]" />
          </div>
        </div>

        {/* Inner Mobile Screen */}
        <div className="relative w-full h-[690px] sm:h-[720px] rounded-[34px] overflow-hidden bg-[var(--tg-surface)] flex flex-col border border-black/50 shadow-inner">
          {children}
          {/* Home Indicator Bar */}
          <div className="bg-white border-t border-slate-100 py-1.5 flex justify-center shrink-0">
            <span className="w-28 h-1 rounded-full bg-slate-900/20" />
          </div>
          {overlay}
        </div>
      </div>

      {deviceLabel && (
        <p className="mt-3 text-xs font-medium text-[#64748B] tracking-wide">
          {deviceLabel}
        </p>
      )}
    </div>
  );
};

interface MonitorStandFrameProps {
  children: React.ReactNode;
  brandLabel?: string;
  pageUrl?: string;
  overlay?: React.ReactNode;
}

/**
 * Studio desktop monitor housing with stand, locked to a strict fixed medium size
 * across all menus on desktop/tablet (>= 768px).
 * On real mobile viewports (< 768px) or mobile standalone PWAs, drops the monitor
 * bezel, browser URL chrome, chin, neck, and pedestal base for clean native scrolling.
 */
export const MonitorStandFrame: React.FC<MonitorStandFrameProps> = ({
  children,
  brandLabel,
  pageUrl,
  overlay,
}) => {
  const {isNativeMobile, isStandalone} = useIsStandalonePWA();

  if (isNativeMobile) {
    return (
      <div className="w-full min-w-0 flex flex-col shrink-0">
        <div
          className={`relative w-full min-w-0 overflow-hidden bg-[var(--tg-surface)] flex flex-col ${
            isStandalone
              ? 'border-y border-slate-200/80 rounded-none'
              : 'rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.08)]'
          }`}
        >
          <div className="relative flex-1 min-w-0 overflow-x-hidden p-3 sm:p-4">
            {children}
          </div>
          {overlay}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1160px] mx-auto flex flex-col items-center shrink-0 min-w-0">
      {/* Studio Widescreen Desktop Monitor Display Housing — strict fixed size across all menus */}
      <div className="w-full rounded-t-[16px] rounded-b-[12px] bg-gradient-to-b from-[#1D222D] via-[#0F1218] to-[#080A0E] px-2 pt-2 pb-1.5 sm:px-2.5 sm:pt-2 sm:pb-2 border border-[#2F3647]/90 shadow-[0_24px_56px_-18px_rgba(15,23,42,0.5),inset_0_1px_0_rgba(255,255,255,0.12)] min-w-0 shrink-0">
        {/* Top Bezel Camera Dot */}
        <div className="flex items-center justify-center pb-1.5 shrink-0">
          <div className="w-1.5 h-1.5 rounded-full bg-[#242A38] ring-1 ring-white/10" />
        </div>

        {/* Monitor Screen Viewport — exact fixed medium desktop dimensions */}
        <div className="relative w-full h-[540px] lg:h-[560px] rounded-[6px] overflow-hidden bg-[var(--tg-surface)] border border-black/70 flex flex-col shadow-inner min-w-0 shrink-0">
          {pageUrl && (
            <div className="bg-[#FAFBFC] border-b border-slate-200/80 px-3.5 py-1.5 flex items-center justify-between gap-4 shrink-0 min-w-0">
              <div aria-hidden="true" className="flex items-center gap-1.5 shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F57]/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#FEBC2E]/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#28C840]/80" />
              </div>
              <div className="flex-1 max-w-md mx-auto bg-white border border-slate-200/80 rounded-md px-3 py-0.5 flex items-center justify-center gap-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] min-w-0">
                <Lock className="w-3 h-3 text-emerald-600 shrink-0" />
                <span className="font-mono text-[11px] text-[#475569] truncate">
                  {pageUrl}
                </span>
              </div>
              <div className="w-12 hidden sm:block shrink-0" />
            </div>
          )}

          <div className="relative flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden [scrollbar-gutter:stable] p-4 sm:p-5">
            {children}
          </div>
          {overlay}
        </div>

        {/* Slim Bottom Monitor Chin */}
        <div className="pt-1.5 pb-0.5 flex items-center justify-center relative shrink-0">
          <span className="text-[10px] font-display font-semibold tracking-[0.16em] uppercase text-slate-400/90">
            {brandLabel || 'Web Portal'}
          </span>
          <span
            aria-hidden="true"
            className="absolute right-3 w-1.5 h-1.5 rounded-full bg-emerald-400/80 shadow-[0_0_6px_rgba(52,211,153,0.75)]"
          />
        </div>
      </div>

      {/* Sleek Low-Profile Monitor Stand Neck & Wide Pedestal Base */}
      <div aria-hidden="true" className="flex flex-col items-center w-full shrink-0">
        <div className="w-24 sm:w-32 h-6 sm:h-8 bg-gradient-to-r from-[#0A0C10] via-[#272D3B] to-[#0A0C10] border-x border-[#2D3444] relative overflow-hidden">
          <div className="h-2 w-full bg-black/75" />
        </div>
        <div className="w-36 sm:w-48 h-1.5 rounded-t-sm bg-gradient-to-b from-[#232936] to-[#12161E] border-t border-x border-[#323A4C]" />
        <div className="w-60 sm:w-[22rem] h-2.5 sm:h-3 rounded-t-sm rounded-b-lg bg-gradient-to-b from-[#232936] via-[#11151C] to-[#06080B] border-t border-x border-[#343C4F] shadow-[0_14px_26px_-6px_rgba(0,0,0,0.55)]" />
        <div className="w-72 sm:w-[26rem] h-2 rounded-full bg-black/20 blur-[6px] mt-0.5" />
      </div>
    </div>
  );
};
