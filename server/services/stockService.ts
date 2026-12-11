import type { OrderItem, Product, ProductVariant } from '../../src/shared/types.js';

export interface StockPlanResult {
  updatedStock: number;
  updatedReserved: number;
  updatedVariants: ProductVariant[];
  availability: Product['availability'];
  lowStockAlert: boolean;
  outOfStockAlert: boolean;
}

export function computeAvailabilityFromCounts(
  stock: number,
  reservedStock: number,
  lowStockThreshold: number,
): Product['availability'] {
  const available = Math.max(0, stock - reservedStock);
  if (available <= 0) return 'esgotado';
  if (available <= lowStockThreshold) return 'ultimas_unidades';
  return 'disponivel';
}

export function applyStockReservation(
  product: Product,
  item: Pick<OrderItem, 'variantId' | 'quantity'>,
): StockPlanResult {
  const qty = Math.max(1, Math.floor(item.quantity));
  const variants = [...(product.variants || [])];

  if (item.variantId && variants.length > 0) {
    const idx = variants.findIndex((v) => v.id === item.variantId);
    if (idx === -1) {
      throw new Error(`Variante selecionada não encontrada para ${product.name}.`);
    }
    const variant = { ...variants[idx] };
    const available = (variant.stock || 0) - (variant.reservedStock || 0);
    if (available < qty) {
      throw new Error(
        `Stock insuficiente para ${product.name} (${variant.name}). Disponível: ${Math.max(0, available)}.`,
      );
    }
    variant.reservedStock = (variant.reservedStock || 0) + qty;
    variants[idx] = variant;

    const totalStock = variants.reduce((s, v) => s + (v.stock || 0), 0);
    const totalReserved = variants.reduce((s, v) => s + (v.reservedStock || 0), 0);
    const availableTotal = Math.max(0, totalStock - totalReserved);
    const threshold = product.lowStockThreshold || 3;

    return {
      updatedStock: totalStock,
      updatedReserved: totalReserved,
      updatedVariants: variants,
      availability: computeAvailabilityFromCounts(totalStock, totalReserved, threshold),
      lowStockAlert: availableTotal > 0 && availableTotal <= threshold,
      outOfStockAlert: availableTotal <= 0,
    };
  }

  const available = (product.stock || 0) - (product.reservedStock || 0);
  if (available < qty) {
    throw new Error(
      `Stock insuficiente para ${product.name}. Disponível: ${Math.max(0, available)}.`,
    );
  }
  const updatedReserved = (product.reservedStock || 0) + qty;
  const availableTotal = Math.max(0, (product.stock || 0) - updatedReserved);
  const threshold = product.lowStockThreshold || 3;

  return {
    updatedStock: product.stock,
    updatedReserved,
    updatedVariants: variants,
    availability: computeAvailabilityFromCounts(product.stock, updatedReserved, threshold),
    lowStockAlert: availableTotal > 0 && availableTotal <= threshold,
    outOfStockAlert: availableTotal <= 0,
  };
}

export function consolidateStockReservation(
  product: Product,
  item: Pick<OrderItem, 'variantId' | 'quantity'>,
): StockPlanResult {
  const qty = Math.max(1, Math.floor(item.quantity));
  const variants = [...(product.variants || [])];
  const threshold = product.lowStockThreshold || 3;

  if (item.variantId && variants.length > 0) {
    const idx = variants.findIndex((v) => v.id === item.variantId);
    if (idx !== -1) {
      const variant = { ...variants[idx] };
      variant.stock = Math.max(0, (variant.stock || 0) - qty);
      variant.reservedStock = Math.max(0, (variant.reservedStock || 0) - qty);
      variants[idx] = variant;

      const totalStock = variants.reduce((s, v) => s + (v.stock || 0), 0);
      const totalReserved = variants.reduce((s, v) => s + (v.reservedStock || 0), 0);
      const availableTotal = Math.max(0, totalStock - totalReserved);

      return {
        updatedStock: totalStock,
        updatedReserved: totalReserved,
        updatedVariants: variants,
        availability: computeAvailabilityFromCounts(totalStock, totalReserved, threshold),
        lowStockAlert: availableTotal > 0 && availableTotal <= threshold,
        outOfStockAlert: availableTotal <= 0,
      };
    }
  }

  const updatedStock = Math.max(0, (product.stock || 0) - qty);
  const updatedReserved = Math.max(0, (product.reservedStock || 0) - qty);
  const availableTotal = Math.max(0, updatedStock - updatedReserved);

  return {
    updatedStock,
    updatedReserved,
    updatedVariants: variants,
    availability: computeAvailabilityFromCounts(updatedStock, updatedReserved, threshold),
    lowStockAlert: availableTotal > 0 && availableTotal <= threshold,
    outOfStockAlert: availableTotal <= 0,
  };
}

export function releaseStockReservation(
  product: Product,
  item: Pick<OrderItem, 'variantId' | 'quantity'>,
): StockPlanResult {
  const qty = Math.max(1, Math.floor(item.quantity));
  const variants = [...(product.variants || [])];
  const threshold = product.lowStockThreshold || 3;

  if (item.variantId && variants.length > 0) {
    const idx = variants.findIndex((v) => v.id === item.variantId);
    if (idx !== -1) {
      const variant = { ...variants[idx] };
      variant.reservedStock = Math.max(0, (variant.reservedStock || 0) - qty);
      variants[idx] = variant;

      const totalStock = variants.reduce((s, v) => s + (v.stock || 0), 0);
      const totalReserved = variants.reduce((s, v) => s + (v.reservedStock || 0), 0);
      const availableTotal = Math.max(0, totalStock - totalReserved);

      return {
        updatedStock: totalStock,
        updatedReserved: totalReserved,
        updatedVariants: variants,
        availability: computeAvailabilityFromCounts(totalStock, totalReserved, threshold),
        lowStockAlert: availableTotal > 0 && availableTotal <= threshold,
        outOfStockAlert: availableTotal <= 0,
      };
    }
  }

  const updatedReserved = Math.max(0, (product.reservedStock || 0) - qty);
  const availableTotal = Math.max(0, (product.stock || 0) - updatedReserved);

  return {
    updatedStock: product.stock,
    updatedReserved,
    updatedVariants: variants,
    availability: computeAvailabilityFromCounts(product.stock, updatedReserved, threshold),
    lowStockAlert: availableTotal > 0 && availableTotal <= threshold,
    outOfStockAlert: availableTotal <= 0,
  };
}
