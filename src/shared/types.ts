export type CurrencyCode = 'MZN' | 'MT';

export type OrderStatus =
  | 'nova_encomenda'
  | 'pendente'
  | 'confirmada'
  | 'em_preparacao'
  | 'em_distribuicao'
  | 'entregue'
  | 'cancelada';

export type PaymentStatus = 'pendente' | 'pago_parcialmente' | 'pago' | 'reembolsado';

export type StockState = 'reserved' | 'consolidated' | 'released';

export type AvailabilityStatus = 'disponivel' | 'ultimas_unidades' | 'esgotado' | 'por_encomenda';

export type GenderTarget = 'masculino' | 'feminino' | 'unissexo';

export interface MediaRef {
  id: string;
  source: 'drive' | 'demo';
  driveFileId?: string;
  demoSlug?: string;
  fileName: string;
  mimeType: string;
  alt: string;
  order: number;
  isPrimary: boolean;
  folderCategory?: string;
}

export interface ProductVariant {
  id: string;
  name: string;
  sku: string;
  colorName?: string;
  colorHex?: string;
  size?: string;
  priceOverride?: number;
  stock: number;
  reservedStock: number;
  imageId?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brandId: string;
  brandName: string;
  categoryId: string;
  categoryName: string;
  collectionId?: string;
  collectionName?: string;
  gender: GenderTarget;
  shortDescription: string;
  fullDescription: string;
  sku: string;
  price: number;
  promoPrice?: number | null;
  discountPercent?: number;
  stock: number;
  reservedStock: number;
  lowStockThreshold: number;
  colors: string[];
  sizes: string[];
  variants: ProductVariant[];
  material: string;
  specs: Record<string, string>;
  warranty: string;
  deliveryInfo?: string;
  images: MediaRef[];
  published: boolean;
  isNew: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isExclusive: boolean;
  isGiftSuggestion: boolean;
  isRecommended: boolean;
  availability: AvailabilityStatus;
  salesCount: number;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image?: MediaRef;
  order: number;
  active: boolean;
  specTemplate: string[];
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  description: string;
  logo?: MediaRef;
  active: boolean;
}

export interface Collection {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  image?: MediaRef;
  featured: boolean;
  order: number;
  active: boolean;
}

export type PromotionScope = 'product' | 'brand' | 'category' | 'collection' | 'store';
export type DiscountType = 'percentage' | 'fixed';

export interface Promotion {
  id: string;
  title: string;
  description?: string;
  scope: PromotionScope;
  targetIds: string[];
  discountType: DiscountType;
  discountValue: number;
  startAt: string;
  endAt: string;
  bannerImage?: MediaRef;
  active: boolean;
  createdAt: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaUrl: string;
  badgeText?: string;
  image?: MediaRef;
  order: number;
  active: boolean;
  placement: 'hero' | 'campaign';
}

export interface OrderItem {
  productId: string;
  productName: string;
  brandName: string;
  sku: string;
  variantId?: string;
  variantName?: string;
  quantity: number;
  unitPrice: number;
  originalUnitPrice: number;
  discountAmount: number;
  subtotal: number;
  image?: MediaRef;
}

export interface OrderHistoryEntry {
  at: string;
  by: string;
  action: string;
  fromStatus?: OrderStatus;
  toStatus?: OrderStatus;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerPhone: string;
  customerLocation: string;
  customerName?: string;
  customerNote?: string;
  items: OrderItem[];
  subtotal: number;
  discountTotal: number;
  total: number;
  currency: CurrencyCode;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  stockState: StockState;
  reservationExpiresAt?: string;
  internalNotes: string;
  history: OrderHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  variantId?: string;
  variantName?: string;
  type: 'entrada' | 'saida' | 'ajuste' | 'reserva' | 'libertacao' | 'consolidacao';
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  orderId?: string;
  orderNumber?: string;
  reason: string;
  by: string;
  createdAt: string;
}

export interface AdminNotification {
  id: string;
  type: 'nova_encomenda' | 'stock_reduzido' | 'stock_esgotado' | 'sistema';
  title: string;
  body: string;
  orderId?: string;
  orderNumber?: string;
  productId?: string;
  read: boolean;
  createdAt: string;
}

export interface AdminUser {
  uid: string;
  email: string;
  displayName: string;
  role: 'owner' | 'manager';
  active: boolean;
  fcmTokens?: string[];
  createdAt: string;
}

export interface AdminLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: string;
  createdAt: string;
}

export interface DriveAsset {
  id: string;
  driveFileId: string;
  name: string;
  mimeType: string;
  folderName: string;
  folderId?: string;
  sizeBytes?: number;
  published: boolean;
  createdBy: string;
  createdAt: string;
}

export interface HomepageSectionsConfig {
  showTopBar: boolean;
  showHero: boolean;
  showCategories: boolean;
  showNewArrivals: boolean;
  showBestSellers: boolean;
  showPromotions: boolean;
  showCollections: boolean;
  showRecommended: boolean;
  showGiftSuggestions: boolean;
  showFeatured: boolean;
}

export interface StoreSettings {
  id: string;
  storeName: string;
  tagline: string;
  logo?: MediaRef;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    surface: string;
  };
  currency: CurrencyCode;
  topBarMessages: string[];
  contacts: {
    phone: string;
    whatsapp?: string;
    email: string;
  };
  location: {
    city: string;
    country: string;
    address: string;
  };
  businessHours: string;
  deliveryInfo: string;
  socialLinks: {
    instagram?: string;
    facebook?: string;
    tiktok?: string;
  };
  policies: {
    about: string;
    delivery: string;
    returns: string;
    privacy: string;
    faq: Array<{ question: string; answer: string }>;
  };
  reservationExpiryMinutes: number;
  sections: HomepageSectionsConfig;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  variantId?: string;
  quantity: number;
}
