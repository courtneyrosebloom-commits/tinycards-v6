/**
 * Per-profile hex theme engine.
 *
 * Takes the user's hex color, extracts its hue (and blends its saturation)
 * in HSL space, and regenerates the app's brand ramp as CSS custom
 * properties. Semantic status colors (gold/green/orange/red) are untouched —
 * they never read from these variables.
 */
import type { Settings } from './types';

export const DEFAULT_THEME_HEX = '#4F46E5';

const HEX_RE = /^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;

export function isValidHex(value: string): boolean {
  return HEX_RE.test(value.trim());
}

export function normalizeHex(value: string): string {
  const trimmed = value.trim().replace(/^#/, '');
  const full =
    trimmed.length === 3
      ? trimmed
          .split('')
          .map((c) => c + c)
          .join('')
      : trimmed;
  return '#' + full.toUpperCase();
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const n = normalizeHex(hex).slice(1);
  return {
    r: parseInt(n.slice(0, 2), 16),
    g: parseInt(n.slice(2, 4), 16),
    b: parseInt(n.slice(4, 6), 16),
  };
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return { h: h * 360, s: s * 100, l: l * 100 };
}

/**
 * Resolved theme ramp. Shades preserve the original ramp's lightness curve so
 * surfaces and contrast stay exactly where the design put them.
 */
export interface ThemeShades {
  50: string;
  100: string;
  200: string;
  300: string;
  400: string;
  500: string;
  600: string;
  700: string;
  800: string;
  900: string;
}

export function buildThemeShades(hex: string): ThemeShades {
  const { r, g, b } = hexToRgb(hex);
  const { h, s } = rgbToHsl(r, g, b);
  // Blend the user's saturation across the ramp, then scale per step the way
  // the original brand ramp does (bolder mid tones, softer edges).
  const baseSat = Math.max(18, Math.min(92, s));
  const satFor: Record<keyof ThemeShades, number> = {
    50: baseSat * 0.55,
    100: baseSat * 0.58,
    200: baseSat * 0.66,
    300: baseSat * 0.74,
    400: baseSat * 0.86,
    500: Math.max(40, baseSat * 0.94),
    600: Math.max(42, baseSat * 0.96),
    700: Math.max(44, baseSat),
    800: baseSat * 0.94,
    900: baseSat * 0.82,
  };
  const lightness: Record<keyof ThemeShades, number> = {
    50: 96,
    100: 91.5,
    200: 83,
    300: 74,
    400: 64,
    500: 48,
    600: 41,
    700: 34,
    800: 30,
    900: 24,
  };
  const out = {} as ThemeShades;
  for (const step of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const) {
    out[step] = `hsl(${h.toFixed(1)} ${satFor[step].toFixed(1)}% ${lightness[step].toFixed(1)}%)`;
  }
  return out;
}

export function applyTheme(hex: string | undefined): void {
  const root = document.documentElement;
  const valid = hex && isValidHex(hex) ? normalizeHex(hex) : DEFAULT_THEME_HEX;
  const shades = buildThemeShades(valid);
  for (const [step, color] of Object.entries(shades)) {
    root.style.setProperty(`--brand-${step}`, color);
  }
  root.style.setProperty('--theme-hex', valid);
}

export function settingsThemeHex(settings: Pick<Settings, 'themeHex'> | undefined | null): string | undefined {
  const v = settings?.themeHex?.trim();
  return v && isValidHex(v) ? normalizeHex(v) : undefined;
}
