import { describe, expect, it } from 'vitest';
import { hexToHsl, hexToRgbTuple, hslToHex } from '../src/shared/theme';

describe('Conversão Dinâmica de Cores do Tema', () => {
  it('converte cores HEX de 6 e 3 dígitos para tuplos RGB para variáveis CSS Tailwind', () => {
    expect(hexToRgbTuple('#C5A059', '0 0 0')).toBe('197 160 89');
    expect(hexToRgbTuple('#0a0a0b', '0 0 0')).toBe('10 10 11');
    expect(hexToRgbTuple('#fff', '0 0 0')).toBe('255 255 255');
    expect(hexToRgbTuple('invalido', '10 10 11')).toBe('10 10 11');
  });

  it('converte bidirecionalmente entre HEX e HSL para o selector livre de espectro', () => {
    const hsl = hexToHsl('#2563EB');
    expect(hsl.h).toBeGreaterThan(210);
    expect(hsl.h).toBeLessThan(230);
    const hexBack = hslToHex(hsl.h, hsl.s, hsl.l);
    expect(hexBack).toMatch(/^#[0-9A-F]{6}$/);
  });
});
