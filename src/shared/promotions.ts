import type { Product, ProductVariant, Promotion } from './types.js';

export interface ResolvedPrice {
  originalPrice: number;
  finalPrice: number;
  discountAmount: number;
  discountPercent: number;
  hasDiscount: boolean;
  appliedPromotion?: Promotion;
}

export function isPromotionActive(promo: Promotion, now: Date = new Date()): boolean {
  if (!promo.active) return false;
  const start = new Date(promo.startAt).getTime();
  const end = new Date(promo.endAt).getTime();
  const current = now.getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return false;
  return current >= start && current <= end;
}

export function resolveProductPrice(
  product: Product,
  promotions: Promotion[] = [],
  variant?: ProductVariant,
  now: Date = new Date(),
): ResolvedPrice {
  const basePrice =
    variant?.priceOverride && variant.priceOverride > 0 ? variant.priceOverride : product.price;

  let bestFinal =
    product.promoPrice && product.promoPrice > 0 && product.promoPrice < basePrice
      ? product.promoPrice
      : basePrice;

  let appliedPromotion: Promotion | undefined;

  for (const promo of promotions) {
    if (!isPromotionActive(promo, now)) continue;
    const applies =
      promo.scope === 'store' ||
      (promo.scope === 'product' && promo.targetIds.includes(product.id)) ||
      (promo.scope === 'brand' && promo.targetIds.includes(product.brandId)) ||
      (promo.scope === 'category' && promo.targetIds.includes(product.categoryId)) ||
      (promo.scope === 'collection' &&
        Boolean(product.collectionId && promo.targetIds.includes(product.collectionId)));

    if (!applies) continue;

    let candidate = basePrice;
    if (promo.discountType === 'percentage') {
      candidate = Math.max(0, Math.round(basePrice * (1 - promo.discountValue / 100)));
    } else {
      candidate = Math.max(0, Math.round(basePrice - promo.discountValue));
    }

    if (candidate < bestFinal) {
      bestFinal = candidate;
      appliedPromotion = promo;
    }
  }

  const discountAmount = Math.max(0, basePrice - bestFinal);
  const discountPercent =
    basePrice > 0 && discountAmount > 0 ? Math.round((discountAmount / basePrice) * 100) : 0;

  return {
    originalPrice: basePrice,
    finalPrice: bestFinal,
    discountAmount,
    discountPercent,
    hasDiscount: discountAmount > 0,
    appliedPromotion,
  };
}
