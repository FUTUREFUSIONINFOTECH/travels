import React from 'react';
import {Check, Palette} from 'lucide-react';
import {
  APP_THEMES,
  type ActiveThemeConfig,
  resolveThemeColors,
} from '../utils/theme';

interface ThemePickerProps {
  theme: ActiveThemeConfig;
  onChange: (next: ActiveThemeConfig) => void;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

export function ThemePicker({
  theme,
  onChange,
  title = 'App Theme Color',
  subtitle = '16 curated mobility palettes or pick any custom brand color',
  compact = false,
}: ThemePickerProps) {
  const activeColors = resolveThemeColors(theme);

  return (
    <div className={compact ? 'space-y-2.5' : 'bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3'}>
      {!compact && (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-xl text-white flex items-center justify-center shrink-0"
              style={{backgroundColor: activeColors.accent}}
            >
              <Palette className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-[#111B2B]">{title}</h4>
              <p className="text-[11px] text-[#64748B]">{subtitle}</p>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-[#475569] shrink-0">
            {activeColors.name}
          </span>
        </div>
      )}

      <div className={compact ? 'grid grid-cols-4 gap-1.5' : 'grid grid-cols-2 sm:grid-cols-4 gap-2'}>
        {APP_THEMES.map((preset) => {
          const isSelected = theme.themeId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              title={preset.name}
              onClick={() =>
                onChange({
                  themeId: preset.id,
                  customAccentColor: preset.accent,
                })
              }
              className={`${
                compact
                  ? 'p-1.5 rounded-lg border flex flex-col items-center gap-1'
                  : 'p-2 rounded-xl border text-left flex items-center gap-2'
              } transition-colors cursor-pointer ${
                isSelected
                  ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900/15'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <span
                className={`${compact ? 'w-7 h-7 rounded-md' : 'w-6 h-6 rounded-lg'} shrink-0 flex items-center justify-center text-white border border-black/10`}
                style={{
                  background: `linear-gradient(135deg, ${preset.primary} 48%, ${preset.accent} 48%)`,
                }}
              >
                {isSelected && <Check className="w-3.5 h-3.5 drop-shadow-xs" />}
              </span>
              <span className={`${compact ? 'text-[9px] leading-tight text-center truncate w-full' : 'text-[11px] truncate'} font-semibold text-[#111B2B]`}>
                {compact ? preset.name.split(' ')[1] || preset.name : preset.name}
              </span>
            </button>
          );
        })}
      </div>

      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs text-[#475569] cursor-pointer">
          <input
            type="color"
            value={theme.customAccentColor || activeColors.accent}
            onChange={(e) =>
              onChange({
                themeId: 'custom',
                customAccentColor: e.target.value,
              })
            }
            aria-label="Pick custom app theme color"
            className="w-7 h-7 rounded-lg border border-slate-200 cursor-pointer p-0.5 bg-white"
          />
          <div>
            <span className="font-semibold text-[#111B2B] block text-[11px]">
              Custom Color
            </span>
            <span className="font-mono text-[10px] text-[#64748B]">
              {theme.themeId === 'custom'
                ? theme.customAccentColor.toUpperCase()
                : activeColors.accent.toUpperCase()}
            </span>
          </div>
        </label>

        {theme.themeId !== 'cobalt' && (
          <button
            type="button"
            onClick={() =>
              onChange({
                themeId: 'cobalt',
                customAccentColor: '#356AE6',
              })
            }
            className="text-[11px] font-semibold text-[#64748B] hover:text-[#111B2B] cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
