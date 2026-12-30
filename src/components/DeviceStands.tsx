import React from 'react';
import {Lock} from 'lucide-react';

interface MobileStandFrameProps {
  children: React.ReactNode;
  deviceLabel?: string;
}

export const MobileStandFrame: React.FC<MobileStandFrameProps> = ({
  children,
  deviceLabel,
}) => {
  return (
    <div className="w-full max-w-[430px] mx-auto flex flex-col items-center select-none sm:select-auto">
      {/* Smartphone Body — brushed obsidian chassis */}
      <div className="relative w-full rounded-[44px] bg-gradient-to-b from-[#1F2430] via-[#10131A] to-[#0B0D12] p-2.5 sm:p-3 border border-[#343B4D]/80 shadow-[0_28px_60px_-18px_rgba(15,23,42,0.5),inset_0_1px_0_rgba(255,255,255,0.12)]">
        {/* Side Hardware Buttons */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -left-[3px] top-24 w-[3px] h-8 rounded-l-sm bg-gradient-to-r from-[#1A1F2B] to-[#343C4F]"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -left-[3px] top-36 w-[3px] h-12 rounded-l-sm bg-gradient-to-r from-[#1A1F2B] to-[#343C4F]"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -right-[3px] top-28 w-[3px] h-14 rounded-r-sm bg-gradient-to-l from-[#1A1F2B] to-[#343C4F]"
        />

        {/* Dynamic Island / Front Camera */}
        <div className="flex items-center justify-center pb-2 pt-0.5">
          <div className="w-24 h-5 rounded-full bg-[#040507] border border-[#232938]/90 flex items-center justify-center gap-2 px-2 shadow-inner">
            <span className="w-8 h-1 rounded-full bg-[#242B3A]" />
            <span className="w-2 h-2 rounded-full bg-[#122038] ring-1 ring-[#354059]" />
          </div>
        </div>

        {/* Inner Mobile Screen */}
        <div className="w-full h-[680px] sm:h-[710px] rounded-[32px] overflow-hidden bg-[var(--tg-surface)] flex flex-col border border-black/50 shadow-inner">
          {children}
          {/* Home Indicator Bar */}
          <div className="bg-white border-t border-slate-100 py-1.5 flex justify-center shrink-0">
            <span className="w-28 h-1 rounded-full bg-slate-900/20" />
          </div>
        </div>
      </div>

      {/* Matte Black Weighted Mobile Stand Dock */}
      <div aria-hidden="true" className="flex flex-col items-center w-full">
        <div className="w-40 h-3 -mt-0.5 rounded-b-xl bg-gradient-to-b from-[#232836] to-[#11141C] border-x border-b border-[#3A4254]/80 shadow-sm z-10" />
        <div className="w-12 h-8 bg-gradient-to-r from-[#0C0F14] via-[#262C3A] to-[#0C0F14] border-x border-[#2E3545]" />
        <div className="w-52 h-4 rounded-t-lg rounded-b-2xl bg-gradient-to-b from-[#252B39] via-[#131720] to-[#080A0F] border border-[#353D4F]/80 shadow-[0_14px_28px_-6px_rgba(15,23,42,0.45)] flex items-center justify-center">
          {deviceLabel && (
            <span className="text-[9px] font-display font-semibold tracking-widest uppercase text-slate-400">
              {deviceLabel}
            </span>
          )}
        </div>
        <div className="w-60 h-2 rounded-full bg-slate-900/18 blur-[4px] mt-0.5" />
      </div>
    </div>
  );
};

interface MonitorStandFrameProps {
  children: React.ReactNode;
  brandLabel?: string;
  pageUrl?: string;
}

export const MonitorStandFrame: React.FC<MonitorStandFrameProps> = ({
  children,
  brandLabel,
  pageUrl,
}) => {
  return (
    <div className="w-full flex flex-col items-center">
      {/* Studio Desktop Monitor Display Housing */}
      <div className="w-full rounded-t-[20px] rounded-b-[14px] bg-gradient-to-b from-[#171A21] via-[#0C0E13] to-[#07080B] p-2.5 sm:p-3.5 border border-[#2A303E]/90 shadow-[0_28px_64px_-18px_rgba(15,23,42,0.48),inset_0_1px_0_rgba(255,255,255,0.1)]">
        {/* Top Bezel Camera */}
        <div className="flex items-center justify-center pb-2">
          <div className="w-2 h-2 rounded-full bg-[#1C212D] ring-1 ring-white/10" />
        </div>

        {/* Monitor Screen Viewport */}
        <div className="w-full rounded-[10px] overflow-hidden bg-[var(--tg-surface)] border border-black/60 flex flex-col lg:h-[660px] shadow-inner">
          {pageUrl && (
            <div className="bg-[#FAFBFC] border-b border-slate-200/80 px-4 py-2 flex items-center justify-between gap-4 shrink-0">
              <div aria-hidden="true" className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300/90" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300/90" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300/90" />
              </div>
              <div className="flex-1 max-w-md mx-auto bg-white border border-slate-200/80 rounded-lg px-3 py-1 flex items-center justify-center gap-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <Lock className="w-3 h-3 text-emerald-600 shrink-0" />
                <span className="font-mono text-[11px] text-[#475569] truncate">
                  {pageUrl}
                </span>
              </div>
              <div className="w-10 hidden sm:block" />
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">{children}</div>
        </div>

        {/* Bottom Matte Black Monitor Chin */}
        <div className="pt-2.5 pb-0.5 flex items-center justify-center relative">
          <span className="text-[10px] font-display font-semibold tracking-[0.14em] uppercase text-slate-400/90">
            {brandLabel || 'Display'}
          </span>
          <span
            aria-hidden="true"
            className="absolute right-3 w-3 h-1 rounded-full bg-[#242936]"
          />
        </div>
      </div>

      {/* Matte Black Monitor Stand Neck & Pedestal Base */}
      <div aria-hidden="true" className="flex flex-col items-center w-full">
        <div className="w-20 sm:w-28 h-10 sm:h-12 bg-gradient-to-r from-[#050608] via-[#1B1F29] to-[#050608] border-x border-[#252A36] relative overflow-hidden">
          <div className="h-2.5 w-full bg-black/80" />
        </div>
        <div className="w-28 sm:w-36 h-2 rounded-t-md bg-[#12151C] border-t border-x border-[#272D3A]" />
        <div className="w-64 sm:w-96 h-4 rounded-t-md rounded-b-xl bg-gradient-to-b from-[#1A1E28] via-[#0B0D12] to-[#040507] border-t border-x border-[#2C3240] shadow-[0_16px_32px_-6px_rgba(0,0,0,0.62)]" />
        <div className="w-72 sm:w-[26rem] h-2 rounded-full bg-black/22 blur-[5px] mt-0.5" />
      </div>
    </div>
  );
};
