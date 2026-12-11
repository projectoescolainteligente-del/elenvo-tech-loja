import type { StoreSettings } from './types.js';

export function hexToRgbTuple(hex: string, fallback: string): string {
  const clean = (hex || '').trim().replace('#', '');
  let r: number;
  let g: number;
  let b: number;

  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    r = parseInt(clean[0] + clean[0], 16);
    g = parseInt(clean[1] + clean[1], 16);
    b = parseInt(clean[2] + clean[2], 16);
  } else if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  } else {
    return fallback;
  }

  return `${r} ${g} ${b}`;
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const tuple = hexToRgbTuple(hex, '0 0 0').split(' ').map(Number);
  const r = tuple[0] / 255;
  const g = tuple[1] / 255;
  const b = tuple[2] / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToHex(h: number, s: number, l: number): string {
  const sNorm = Math.max(0, Math.min(100, s)) / 100;
  const lNorm = Math.max(0, Math.min(100, l)) / 100;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = lNorm - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

export function applyStoreColorsToDocument(colors: StoreSettings['colors']): void {
  const root = document.documentElement;
  root.style.setProperty('--brand-primary', colors.primary);
  root.style.setProperty('--brand-secondary', colors.secondary);
  root.style.setProperty('--brand-accent', colors.accent);
  root.style.setProperty('--brand-surface', colors.surface);

  root.style.setProperty('--brand-primary-rgb', hexToRgbTuple(colors.primary, '10 10 11'));
  root.style.setProperty('--brand-secondary-rgb', hexToRgbTuple(colors.secondary, '250 250 248'));
  root.style.setProperty('--brand-accent-rgb', hexToRgbTuple(colors.accent, '197 160 89'));
  root.style.setProperty('--brand-surface-rgb', hexToRgbTuple(colors.surface, '243 242 239'));
}
