import crypto from 'node:crypto';
import { getAdminDb, isAdminSdkReady } from '../config/firebaseAdmin.js';
import { formatPrice, isValidMozambiquePhone, normalizeMozambiquePhone } from '../../src/shared/format.js';
import { resolveProductPrice } from '../../src/shared/promotions.js';
import { getPrimaryProductMedia } from '../../src/shared/media.js';
import { DEMO_PRODUCTS, DEMO_PROMOTIONS, DEFAULT_STORE_SETTINGS } from '../../src/shared/demoData.js';
import type {
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
  Product,
  Promotion,
  StockMovement,
  StoreSettings,
} from '../../src/shared/types.js';
import {
  applyStockReservation,
  consolidateStockReservation,
  releaseStockReservation,
} from './stockService.js';
import { createAndPushAdminNotification } from './notificationService.js';
import { recordAdminLog } from './auditService.js';

export interface CreateOrderInput {
  customerPhone: string;
  customerLocation: string;
  customerName?: string;
  customerNote?: string;
  idempotencyKey?: string;
  items: Array<{
    productId: string;
    variantId?: string;
    quantity: number;
  }>;
}

export function validateCreateOrderInput(input: CreateOrderInput): {
  phone: string;
  location: string;
} {
  const phone = normalizeMozambiquePhone(String(input.customerPhone || ''));
  const location = String(input.customerLocation || '').trim();

  if (!phone || !isValidMozambiquePhone(phone)) {
    throw Object.assign(
      new Error('Introduza um número de telefone válido de Moçambique (ex: 84 123 4567).'),
      { statusCode: 400 },
    );
  }
  if (!location || location.length < 4 || location.length > 260) {
    throw Object.assign(
      new Error('Indique a sua localização ou endereço de entrega (mínimo 4 caracteres).'),
      { statusCode: 400 },
    );
  }
  if (!Array.isArray(input.items) || input.items.length === 0 || input.items.length > 30) {
    throw Object.assign(new Error('Seleccione pelo menos um produto válido para encomendar.'), {
      statusCode: 400,
    });
  }

  for (const item of input.items) {
    if (!item.productId || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 25) {
      throw Object.assign(new Error('Quantidade inválida num dos produtos seleccionados.'), {
        statusCode: 400,
      });
    }
  }

  return { phone, location };
}

export function formatOrderNumber(seq: number): string {
  return `ENC-${String(seq).padStart(6, '0')}`;
}

export async function createOrderWithServerValidation(
  input: CreateOrderInput,
): Promise<{ order: Order; message: string; validatedByServer: boolean }> {
  const { phone, location } = validateCreateOrderInput(input);
  const now = new Date();
  const nowIso = now.toISOString();

  // Caso o servidor ainda esteja sem Firebase Admin configurado (modo demonstração local inicial)
  if (!isAdminSdkReady()) {
    const orderItems: OrderItem[] = [];
    let subtotal = 0;
    let discountTotal = 0;

    for (const reqItem of input.items) {
      const product = DEMO_PRODUCTS.find((p) => p.id === reqItem.productId);
      if (!product || !product.published) {
        throw Object.assign(new Error('Produto indisponível no catálogo.'), { statusCode: 404 });
      }
      const variant = reqItem.variantId
        ? product.variants.find((v) => v.id === reqItem.variantId)
        : undefined;
      const pricing = resolveProductPrice(product, DEMO_PROMOTIONS, variant, now);
      const lineSubtotal = pricing.finalPrice * reqItem.quantity;
      const lineDiscount = pricing.discountAmount * reqItem.quantity;

      orderItems.push({
        productId: product.id,
        productName: product.name,
        brandName: product.brandName,
        sku: variant?.sku || product.sku,
        variantId: variant?.id,
        variantName: variant?.name,
        quantity: reqItem.quantity,
        unitPrice: pricing.finalPrice,
        originalUnitPrice: pricing.originalPrice,
        discountAmount: pricing.discountAmount,
        subtotal: lineSubtotal,
        image: getPrimaryProductMedia(product),
      });
      subtotal += pricing.originalPrice * reqItem.quantity;
      discountTotal += lineDiscount;
    }

    const demoOrder: Order = {
      id: `demo-${crypto.randomUUID()}`,
      orderNumber: `ENC-DEMO-${Math.floor(100 + Math.random() * 900)}`,
      customerPhone: phone,
      customerLocation: location,
      customerName: input.customerName?.trim() || '',
      customerNote: input.customerNote?.trim() || '',
      items: orderItems,
      subtotal,
      discountTotal,
      total: Math.max(0, subtotal - discountTotal),
      currency: DEFAULT_STORE_SETTINGS.currency,
      status: 'nova_encomenda',
      paymentStatus: 'pendente',
      stockState: 'reserved',
      internalNotes: 'Modo demonstração (Firebase Admin ainda não configurado no .env).',
      history: [
        {
          at: nowIso,
          by: 'cliente',
          action: 'Encomenda registada (modo demonstração)',
          toStatus: 'nova_encomenda',
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    return {
      order: demoOrder,
      message:
        'Encomenda recebida com sucesso! A nossa equipa entrará em contacto consigo para confirmar a disponibilidade, o pagamento e a entrega.',
      validatedByServer: true,
    };
  }

  const db = getAdminDb();

  // Prevenção de encomendas duplicadas por idempotencyKey
  if (input.idempotencyKey) {
    const dupSnap = await db
      .collection('orders')
      .where('idempotencyKey', '==', input.idempotencyKey)
      .limit(1)
      .get();
    if (!dupSnap.empty) {
      const existing = dupSnap.docs[0].data() as Order;
      return {
        order: existing,
        message:
          'Encomenda recebida com sucesso! A nossa equipa entrará em contacto consigo para confirmar a disponibilidade, o pagamento e a entrega.',
        validatedByServer: true,
      };
    }
  }

  // Carrega promoções activas e definições da loja antes da transacção
  const [promoSnap, settingsSnap] = await Promise.all([
    db.collection('promotions').where('active', '==', true).get(),
    db.collection('settings').doc('store').get(),
  ]);

  const activePromos = promoSnap.docs.map((d) => ({ ...d.data(), id: d.id } as Promotion));
  const settings = settingsSnap.exists
    ? ({ ...DEFAULT_STORE_SETTINGS, ...settingsSnap.data() } as StoreSettings)
    : DEFAULT_STORE_SETTINGS;

  const expiryMinutes = settings.reservationExpiryMinutes || 45;
  const reservationExpiresAt = new Date(now.getTime() + expiryMinutes * 60_000).toISOString();

  const lowStockAlerts: Array<{ productId: string; productName: string; remaining: number }> = [];

  const createdOrder = await db.runTransaction(async (tx) => {
    const counterRef = db.collection('counters').doc('orders');
    const counterSnap = await tx.get(counterRef);
    const nextSeq = (counterSnap.exists ? Number(counterSnap.data()?.seq || 0) : 0) + 1;

    // Ler todos os produtos envolvidos na encomenda dentro da transacção
    const uniqueProductIds = Array.from(new Set(input.items.map((i) => i.productId)));
    const productDocs = new Map<string, Product>();

    for (const pid of uniqueProductIds) {
      const pRef = db.collection('products').doc(pid);
      const pSnap = await tx.get(pRef);
      if (!pSnap.exists) {
        throw Object.assign(new Error('Um dos produtos seleccionados já não existe.'), {
          statusCode: 404,
        });
      }
      const pData = { ...pSnap.data(), id: pSnap.id } as Product;
      if (!pData.published) {
        throw Object.assign(
          new Error(`O artigo "${pData.name}" não se encontra disponível para encomenda.`),
          { statusCode: 400 },
        );
      }
      productDocs.set(pid, pData);
    }

    const orderItems: OrderItem[] = [];
    let subtotal = 0;
    let discountTotal = 0;

    for (const reqItem of input.items) {
      const product = productDocs.get(reqItem.productId)!;
      const variant = reqItem.variantId
        ? product.variants?.find((v) => v.id === reqItem.variantId)
        : undefined;

      if (reqItem.variantId && !variant) {
        throw Object.assign(
          new Error(`Variante inválida para o produto "${product.name}".`),
          { statusCode: 400 },
        );
      }

      // Reserva atómica de stock (impede 2 clientes de reservarem a última unidade)
      const stockPlan = applyStockReservation(product, {
        variantId: reqItem.variantId,
        quantity: reqItem.quantity,
      });

      const updatedProduct: Product = {
        ...product,
        stock: stockPlan.updatedStock,
        reservedStock: stockPlan.updatedReserved,
        variants: stockPlan.updatedVariants,
        availability: stockPlan.availability,
        updatedAt: nowIso,
      };
      productDocs.set(product.id, updatedProduct);

      if (stockPlan.lowStockAlert || stockPlan.outOfStockAlert) {
        lowStockAlerts.push({
          productId: product.id,
          productName: product.name,
          remaining: Math.max(0, stockPlan.updatedStock - stockPlan.updatedReserved),
        });
      }

      // Preço sempre recalculado no servidor (nunca confiar no cliente!)
      const pricing = resolveProductPrice(product, activePromos, variant, now);
      const lineSubtotal = pricing.finalPrice * reqItem.quantity;
      const lineDiscount = pricing.discountAmount * reqItem.quantity;

      orderItems.push({
        productId: product.id,
        productName: product.name,
        brandName: product.brandName,
        sku: variant?.sku || product.sku,
        variantId: variant?.id,
        variantName: variant?.name,
        quantity: reqItem.quantity,
        unitPrice: pricing.finalPrice,
        originalUnitPrice: pricing.originalPrice,
        discountAmount: pricing.discountAmount,
        subtotal: lineSubtotal,
        image: getPrimaryProductMedia(product),
      });

      subtotal += pricing.originalPrice * reqItem.quantity;
      discountTotal += lineDiscount;
    }

    const orderNumber = formatOrderNumber(nextSeq);
    const orderRef = db.collection('orders').doc();
    const total = Math.max(0, subtotal - discountTotal);

    const order: Order & { idempotencyKey?: string } = {
      id: orderRef.id,
      orderNumber,
      customerPhone: phone,
      customerLocation: location,
      customerName: input.customerName?.trim().slice(0, 80) || '',
      customerNote: input.customerNote?.trim().slice(0, 300) || '',
      items: orderItems,
      subtotal,
      discountTotal,
      total,
      currency: settings.currency || 'MT',
      status: 'nova_encomenda',
      paymentStatus: 'pendente',
      stockState: 'reserved',
      reservationExpiresAt,
      internalNotes: '',
      history: [
        {
          at: nowIso,
          by: 'cliente',
          action: 'Encomenda submetida pelo cliente e stock reservado',
          toStatus: 'nova_encomenda',
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
      ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
    };

    tx.set(counterRef, { seq: nextSeq, updatedAt: nowIso }, { merge: true });

    for (const [pid, updatedProduct] of productDocs.entries()) {
      tx.update(db.collection('products').doc(pid), {
        stock: updatedProduct.stock,
        reservedStock: updatedProduct.reservedStock,
        variants: updatedProduct.variants,
        availability: updatedProduct.availability,
        updatedAt: nowIso,
      });
    }

    for (const item of orderItems) {
      const movRef = db.collection('stockMovements').doc();
      const movement: StockMovement = {
        id: movRef.id,
        productId: item.productId,
        productName: item.productName,
        variantId: item.variantId,
        variantName: item.variantName,
        type: 'reserva',
        quantityDelta: -item.quantity,
        previousStock: productDocs.get(item.productId)?.stock || 0,
        newStock: productDocs.get(item.productId)?.stock || 0,
        orderId: order.id,
        orderNumber: order.orderNumber,
        reason: `Reserva automática da encomenda ${order.orderNumber}`,
        by: 'sistema',
        createdAt: nowIso,
      };
      tx.set(movRef, movement);
    }

    tx.set(orderRef, order);
    return order;
  });

  // Notificações FCM em tempo real para o proprietário (sem bloquear o retorno caso FCM falhe)
  const firstItem = createdOrder.items[0];
  const itemSummary =
    createdOrder.items.length > 1
      ? `${firstItem.productName} (+${createdOrder.items.length - 1})`
      : firstItem.productName;
  const totalQty = createdOrder.items.reduce((s, i) => s + i.quantity, 0);

  await createAndPushAdminNotification({
    type: 'nova_encomenda',
    title: 'NOVA ENCOMENDA RECEBIDA',
    body: `Encomenda: ${createdOrder.orderNumber} • Produto: ${itemSummary} • Qtd: ${totalQty} • Total: ${formatPrice(createdOrder.total, createdOrder.currency)} • Localização: ${createdOrder.customerLocation}`,
    orderId: createdOrder.id,
    orderNumber: createdOrder.orderNumber,
  });

  for (const alert of lowStockAlerts) {
    await createAndPushAdminNotification({
      type: alert.remaining <= 0 ? 'stock_esgotado' : 'stock_reduzido',
      title: alert.remaining <= 0 ? 'PRODUTO ESGOTADO' : 'STOCK REDUZIDO',
      body:
        alert.remaining <= 0
          ? `${alert.productName} ficou sem unidades disponíveis após reserva.`
          : `${alert.productName} tem apenas ${alert.remaining} unidade(s) disponível(eis).`,
      productId: alert.productId,
    });
  }

  return {
    order: createdOrder,
    message:
      'Encomenda recebida com sucesso! A nossa equipa entrará em contacto consigo para confirmar a disponibilidade, o pagamento e a entrega.',
    validatedByServer: true,
  };
}

const CONSOLIDATE_STATUSES: OrderStatus[] = [
  'confirmada',
  'em_preparacao',
  'em_distribuicao',
  'entregue',
];

export async function updateOrderAdminState(params: {
  orderId: string;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  internalNotes?: string;
  actorUid: string;
  actorEmail: string;
}): Promise<Order> {
  const db = getAdminDb();
  const nowIso = new Date().toISOString();

  const updatedOrder = await db.runTransaction(async (tx) => {
    const orderRef = db.collection('orders').doc(params.orderId);
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists) {
      throw Object.assign(new Error('Encomenda não encontrada.'), { statusCode: 404 });
    }

    const order = { ...orderSnap.data(), id: orderSnap.id } as Order;
    const nextStatus = params.status || order.status;
    const nextPaymentStatus = params.paymentStatus || order.paymentStatus;
    let nextStockState = order.stockState;

    const shouldConsolidate =
      CONSOLIDATE_STATUSES.includes(nextStatus) && order.stockState === 'reserved';
    const shouldRelease = nextStatus === 'cancelada' && order.stockState === 'reserved';

    if (shouldConsolidate || shouldRelease) {
      const uniqueIds = Array.from(new Set(order.items.map((i) => i.productId)));
      const productDocs = new Map<string, Product>();

      for (const pid of uniqueIds) {
        const pSnap = await tx.get(db.collection('products').doc(pid));
        if (pSnap.exists) {
          productDocs.set(pid, { ...pSnap.data(), id: pSnap.id } as Product);
        }
      }

      for (const item of order.items) {
        const product = productDocs.get(item.productId);
        if (!product) continue;

        const prevStock = product.stock;
        const plan = shouldConsolidate
          ? consolidateStockReservation(product, item)
          : releaseStockReservation(product, item);

        productDocs.set(product.id, {
          ...product,
          stock: plan.updatedStock,
          reservedStock: plan.updatedReserved,
          variants: plan.updatedVariants,
          availability: plan.availability,
          salesCount: shouldConsolidate
            ? (product.salesCount || 0) + item.quantity
            : product.salesCount,
          updatedAt: nowIso,
        });

        const movRef = db.collection('stockMovements').doc();
        tx.set(movRef, {
          id: movRef.id,
          productId: product.id,
          productName: product.name,
          variantId: item.variantId,
          variantName: item.variantName,
          type: shouldConsolidate ? 'consolidacao' : 'libertacao',
          quantityDelta: shouldConsolidate ? -item.quantity : item.quantity,
          previousStock: prevStock,
          newStock: plan.updatedStock,
          orderId: order.id,
          orderNumber: order.orderNumber,
          reason: shouldConsolidate
            ? `Consolidação de venda da encomenda ${order.orderNumber}`
            : `Libertação de reserva por cancelamento de ${order.orderNumber}`,
          by: params.actorEmail,
          createdAt: nowIso,
        } satisfies StockMovement);
      }

      for (const [pid, updatedProduct] of productDocs.entries()) {
        tx.update(db.collection('products').doc(pid), {
          stock: updatedProduct.stock,
          reservedStock: updatedProduct.reservedStock,
          variants: updatedProduct.variants,
          availability: updatedProduct.availability,
          salesCount: updatedProduct.salesCount,
          updatedAt: nowIso,
        });
      }

      nextStockState = shouldConsolidate ? 'consolidated' : 'released';
    }

    const historyEntry = {
      at: nowIso,
      by: params.actorEmail,
      action:
        params.status && params.status !== order.status
          ? `Estado alterado para ${params.status}`
          : params.paymentStatus && params.paymentStatus !== order.paymentStatus
            ? `Pagamento alterado para ${params.paymentStatus}`
            : 'Observações actualizadas',
      fromStatus: order.status,
      toStatus: nextStatus,
    };

    const nextOrder: Order = {
      ...order,
      status: nextStatus,
      paymentStatus: nextPaymentStatus,
      stockState: nextStockState,
      internalNotes:
        params.internalNotes !== undefined ? params.internalNotes : order.internalNotes,
      history: [...(order.history || []), historyEntry],
      updatedAt: nowIso,
    };

    tx.update(orderRef, {
      status: nextOrder.status,
      paymentStatus: nextOrder.paymentStatus,
      stockState: nextOrder.stockState,
      internalNotes: nextOrder.internalNotes,
      history: nextOrder.history,
      updatedAt: nextOrder.updatedAt,
    });

    return nextOrder;
  });

  await recordAdminLog({
    actorUid: params.actorUid,
    actorEmail: params.actorEmail,
    action: `update_order:${updatedOrder.status}`,
    entityType: 'order',
    entityId: updatedOrder.id,
    details: `${updatedOrder.orderNumber} (${updatedOrder.paymentStatus})`,
  });

  return updatedOrder;
}

export async function releaseExpiredReservations(): Promise<number> {
  if (!isAdminSdkReady()) return 0;
  const db = getAdminDb();
  const nowIso = new Date().toISOString();

  const expiredSnap = await db
    .collection('orders')
    .where('stockState', '==', 'reserved')
    .where('reservationExpiresAt', '<=', nowIso)
    .limit(50)
    .get();

  let releasedCount = 0;

  for (const docSnap of expiredSnap.docs) {
    const order = docSnap.data() as Order;
    if (order.status !== 'nova_encomenda' && order.status !== 'pendente') continue;

    await updateOrderAdminState({
      orderId: docSnap.id,
      status: 'cancelada',
      internalNotes: `${order.internalNotes ? `${order.internalNotes}\n` : ''}[Sistema] Reserva expirada automaticamente.`,
      actorUid: 'system',
      actorEmail: 'sistema@elenvotech.co.mz',
    });
    releasedCount += 1;
  }

  return releasedCount;
}
