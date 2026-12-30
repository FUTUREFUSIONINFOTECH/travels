export interface AppThemePreset {
  id: string;
  name: string;
  primary: string;
  primaryHover: string;
  accent: string;
  accentHover: string;
  surface: string;
}

export interface ActiveThemeConfig {
  themeId: string;
  customAccentColor: string;
}

export const APP_THEMES: AppThemePreset[] = [
  {
    id: 'cobalt',
    name: 'Midnight Cobalt',
    primary: '#14233C',
    primaryHover: '#1E3356',
    accent: '#356AE6',
    accentHover: '#2858CC',
    surface: '#F4F6FA',
  },
  {
    id: 'obsidian',
    name: 'Uber Obsidian',
    primary: '#09090B',
    primaryHover: '#18181B',
    accent: '#18181B',
    accentHover: '#27272A',
    surface: '#F4F4F5',
  },
  {
    id: 'lime',
    name: 'Cab Lime',
    primary: '#111827',
    primaryHover: '#1F2937',
    accent: '#65A30D',
    accentHover: '#4D7C0F',
    surface: '#F6F9F2',
  },
  {
    id: 'emerald',
    name: 'Emerald Safari',
    primary: '#064E3B',
    primaryHover: '#065F46',
    accent: '#059669',
    accentHover: '#047857',
    surface: '#F3F9F6',
  },
  {
    id: 'indigo',
    name: 'Royal Indigo',
    primary: '#1E1B4B',
    primaryHover: '#2E2A6E',
    accent: '#4F46E5',
    accentHover: '#4338CA',
    surface: '#F5F6FC',
  },
  {
    id: 'crimson',
    name: 'Crimson Express',
    primary: '#450A0A',
    primaryHover: '#611010',
    accent: '#DC2626',
    accentHover: '#B91C1C',
    surface: '#FCF6F6',
  },
  {
    id: 'amber',
    name: 'Taxi Gold',
    primary: '#1C1917',
    primaryHover: '#292524',
    accent: '#D97706',
    accentHover: '#B45309',
    surface: '#FCF9F3',
  },
  {
    id: 'teal',
    name: 'Teal Horizon',
    primary: '#134E4A',
    primaryHover: '#115E59',
    accent: '#0D9488',
    accentHover: '#0F766E',
    surface: '#F3FAF9',
  },
  {
    id: 'plum',
    name: 'Plum Luxe',
    primary: '#3B0764',
    primaryHover: '#510C85',
    accent: '#9333EA',
    accentHover: '#7E22CE',
    surface: '#FAF6FD',
  },
  {
    id: 'ocean',
    name: 'Sapphire Sky',
    primary: '#0F172A',
    primaryHover: '#1E293B',
    accent: '#0284C7',
    accentHover: '#0369A1',
    surface: '#F4F7FA',
  },
  {
    id: 'coral',
    name: 'Coral Pulse',
    primary: '#431407',
    primaryHover: '#5C1B0A',
    accent: '#EA580C',
    accentHover: '#C2410C',
    surface: '#FDF6F3',
  },
  {
    id: 'rose',
    name: 'Rose Velvet',
    primary: '#4C0519',
    primaryHover: '#6B0724',
    accent: '#E11D48',
    accentHover: '#BE123C',
    surface: '#FDF4F6',
  },
  {
    id: 'forest',
    name: 'Forest Pine',
    primary: '#052E16',
    primaryHover: '#084220',
    accent: '#15803D',
    accentHover: '#166534',
    surface: '#F3F8F5',
  },
  {
    id: 'cyan',
    name: 'Metro Cyan',
    primary: '#083344',
    primaryHover: '#0E495F',
    accent: '#0891B2',
    accentHover: '#0E7490',
    surface: '#F2F9FB',
  },
  {
    id: 'violet',
    name: 'Slate Violet',
    primary: '#1E1B2E',
    primaryHover: '#2E2946',
    accent: '#7C3AED',
    accentHover: '#6D28D9',
    surface: '#F7F5FC',
  },
  {
    id: 'bronze',
    name: 'Executive Bronze',
    primary: '#26211B',
    primaryHover: '#3A3229',
    accent: '#B45309',
    accentHover: '#92400E',
    surface: '#F9F7F4',
  },
];

const LS_THEME_KEY = 'travelsgo_theme_v1';

function hexToRgb(hex: string): {r: number; g: number; b: number} {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return {r: 53, g: 106, b: 230};
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(hexA: string, hexB: string, weightA: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightA));
  return rgbToHex(
    a.r * w + b.r * (1 - w),
    a.g * w + b.g * (1 - w),
    a.b * w + b.b * (1 - w),
  );
}

export function resolveThemeColors(config: ActiveThemeConfig): AppThemePreset {
  if (config.themeId === 'custom') {
    const accent = /^#[0-9a-f]{6}$/i.test(config.customAccentColor)
      ? config.customAccentColor
      : '#356AE6';
    return {
      id: 'custom',
      name: 'Custom Color',
      primary: mixHex('#0F172A', accent, 0.78),
      primaryHover: mixHex('#0F172A', accent, 0.68),
      accent,
      accentHover: mixHex('#000000', accent, 0.16),
      surface: mixHex('#FFFFFF', accent, 0.96),
    };
  }
  return APP_THEMES.find((t) => t.id === config.themeId) || APP_THEMES[0];
}

export function applyThemeToDocument(config: ActiveThemeConfig): AppThemePreset {
  const preset = resolveThemeColors(config);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    const accentRgb = hexToRgb(preset.accent);
    root.style.setProperty('--tg-primary', preset.primary);
    root.style.setProperty('--tg-primary-hover', preset.primaryHover);
    root.style.setProperty('--tg-accent', preset.accent);
    root.style.setProperty('--tg-accent-hover', preset.accentHover);
    root.style.setProperty(
      '--tg-accent-soft',
      `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.10)`,
    );
    root.style.setProperty(
      '--tg-accent-soft-border',
      `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.28)`,
    );
    root.style.setProperty('--tg-surface', preset.surface);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', preset.primary);
    }
    document.body.style.backgroundColor = preset.surface;
  }
  return preset;
}

export function saveThemeConfig(config: ActiveThemeConfig): void {
  try {
    localStorage.setItem(LS_THEME_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
  applyThemeToDocument(config);
}

export function loadSavedThemeConfig(): ActiveThemeConfig | null {
  try {
    const raw = localStorage.getItem(LS_THEME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveThemeConfig;
    if (parsed && typeof parsed.themeId === 'string') {
      return {
        themeId: parsed.themeId,
        customAccentColor: parsed.customAccentColor || '#356AE6',
      };
    }
  } catch {
    // Ignore parse error
  }
  return null;
}
