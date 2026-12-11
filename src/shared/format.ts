import type { AvailabilityStatus, CurrencyCode, OrderStatus, PaymentStatus, Product, ProductVariant } from './types.js';

export function formatPrice(amount: number, currency: CurrencyCode = 'MT'): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  const formatted = new Intl.NumberFormat('pt-MZ', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
    .format(safe)
    .replace(/,/g, '.');
  return `${formatted} ${currency}`;
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-MZ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function normalizeMozambiquePhone(raw: string): string {
  return raw.replace(/[^\d+]/g, '').trim();
}

export function isValidMozambiquePhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  // Aceita 82/83/84/85/86/87xxxxxxx (9 dígitos) ou com prefixo +258 / 258 (12 dígitos)
  if (digits.length === 9 && /^8[2-7]\d{7}$/.test(digits)) return true;
  if (digits.length === 12 && /^2588[2-7]\d{7}$/.test(digits)) return true;
  return digits.length >= 9 && digits.length <= 15;
}

export function getAvailableStock(product: Product, variant?: ProductVariant): number {
  if (variant) {
    return Math.max(0, (variant.stock || 0) - (variant.reservedStock || 0));
  }
  if (product.variants && product.variants.length > 0) {
    return product.variants.reduce(
      (sum, v) => sum + Math.max(0, (v.stock || 0) - (v.reservedStock || 0)),
      0,
    );
  }
  return Math.max(0, (product.stock || 0) - (product.reservedStock || 0));
}

export function getComputedAvailability(product: Product, variant?: ProductVariant): AvailabilityStatus {
  const available = getAvailableStock(product, variant);
  if (available <= 0) return 'esgotado';
  if (available <= (product.lowStockThreshold || 3)) return 'ultimas_unidades';
  return 'disponivel';
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  nova_encomenda: 'Nova encomenda',
  pendente: 'Pendente',
  confirmada: 'Confirmada',
  em_preparacao: 'Em preparação',
  em_distribuicao: 'Em distribuição',
  entregue: 'Entregue',
  cancelada: 'Cancelada',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pendente: 'Pendente',
  pago_parcialmente: 'Pago parcialmente',
  pago: 'Pago',
  reembolsado: 'Reembolsado',
};

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  disponivel: 'Disponível',
  ultimas_unidades: 'Últimas unidades',
  esgotado: 'Esgotado',
  por_encomenda: 'Por encomenda',
};

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}
