import { describe, expect, it } from 'vitest';
import { isPromotionActive, resolveProductPrice } from '../src/shared/promotions';
import { DEMO_PRODUCTS } from '../src/shared/demoData';
import type { Promotion } from '../src/shared/types';

describe('Motor de Promoções e Preços (Elenvo Tech)', () => {
  const baseWatch = DEMO_PRODUCTS[0]; // price: 8900, promoPrice: 7450

  it('aplica preço promocional do produto quando não há campanha melhor', () => {
    const res = resolveProductPrice(baseWatch, []);
    expect(res.originalPrice).toBe(8900);
    expect(res.finalPrice).toBe(7450);
    expect(res.hasDiscount).toBe(true);
    expect(res.discountPercent).toBe(16);
  });

  it('aplica promoção activa por categoria ou loja quando resulta em maior desconto', () => {
    const promo: Promotion = {
      id: 'p1',
      title: 'Campanha Loja 30%',
      scope: 'store',
      targetIds: [],
      discountType: 'percentage',
      discountValue: 30,
      startAt: '2026-01-01T00:00:00.000Z',
      endAt: '2028-01-01T00:00:00.000Z',
      active: true,
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    const res = resolveProductPrice(baseWatch, [promo], undefined, new Date('2026-06-01T00:00:00Z'));
    expect(res.finalPrice).toBe(6230);
    expect(res.discountPercent).toBe(30);
    expect(res.appliedPromotion?.id).toBe('p1');
  });

  it('ignora promoções expiradas ou agendadas para o futuro', () => {
    const expired: Promotion = {
      id: 'p-exp',
      title: 'Expirada',
      scope: 'store',
      targetIds: [],
      discountType: 'percentage',
      discountValue: 50,
      startAt: '2025-01-01T00:00:00.000Z',
      endAt: '2025-12-31T23:59:59.000Z',
      active: true,
      createdAt: '2025-01-01T00:00:00.000Z',
    };
    expect(isPromotionActive(expired, new Date('2026-06-01T00:00:00Z'))).toBe(false);
    const res = resolveProductPrice(baseWatch, [expired], undefined, new Date('2026-06-01T00:00:00Z'));
    expect(res.finalPrice).toBe(7450);
  });
});
