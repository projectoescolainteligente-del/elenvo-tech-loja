import { describe, expect, it } from 'vitest';
import {
  applyStockReservation,
  consolidateStockReservation,
  releaseStockReservation,
} from '../server/services/stockService';
import { DEMO_PRODUCTS } from '../src/shared/demoData';

describe('Gestão Transaccional de Stock (Reserva, Consolidação e Libertação)', () => {
  const product = DEMO_PRODUCTS[0]; // variant[0]: stock 6, reserved 1 (5 disponíveis)

  it('reserva stock disponível e impede reserva simultânea acima do limite', () => {
    const variantId = product.variants[0].id;
    const step1 = applyStockReservation(product, { variantId, quantity: 5 });
    expect(step1.updatedVariants[0].reservedStock).toBe(6);

    const depleted = {
      ...product,
      stock: step1.updatedStock,
      reservedStock: step1.updatedReserved,
      variants: step1.updatedVariants,
    };

    expect(() => applyStockReservation(depleted, { variantId, quantity: 1 })).toThrow(
      /Stock insuficiente/,
    );
  });

  it('consolida reserva na confirmação sem descontar stock duas vezes', () => {
    const variantId = product.variants[0].id;
    const reserved = applyStockReservation(product, { variantId, quantity: 2 });
    const afterReserve = {
      ...product,
      stock: reserved.updatedStock,
      reservedStock: reserved.updatedReserved,
      variants: reserved.updatedVariants,
    };

    // Stock físico inicial da variante era 6, reservado passou a 1+2=3
    const consolidated = consolidateStockReservation(afterReserve, { variantId, quantity: 2 });
    expect(consolidated.updatedVariants[0].stock).toBe(4);
    expect(consolidated.updatedVariants[0].reservedStock).toBe(1);
  });

  it('liberta unidades reservadas quando encomenda é cancelada ou expira', () => {
    const variantId = product.variants[0].id;
    const reserved = applyStockReservation(product, { variantId, quantity: 2 });
    const afterReserve = {
      ...product,
      stock: reserved.updatedStock,
      reservedStock: reserved.updatedReserved,
      variants: reserved.updatedVariants,
    };

    const released = releaseStockReservation(afterReserve, { variantId, quantity: 2 });
    expect(released.updatedVariants[0].stock).toBe(6);
    expect(released.updatedVariants[0].reservedStock).toBe(1);
  });
});
