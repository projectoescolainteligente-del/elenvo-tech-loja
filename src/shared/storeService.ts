import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import {
  DEFAULT_STORE_SETTINGS,
  DEMO_BANNERS,
  DEMO_BRANDS,
  DEMO_CATEGORIES,
  DEMO_COLLECTIONS,
  DEMO_PRODUCTS,
  DEMO_PROMOTIONS,
} from './demoData';
import type {
  Banner,
  Brand,
  Category,
  Collection,
  Order,
  Product,
  Promotion,
  StoreSettings,
} from './types';

export interface CatalogBundle {
  settings: StoreSettings;
  categories: Category[];
  brands: Brand[];
  collections: Collection[];
  banners: Banner[];
  promotions: Promotion[];
  products: Product[];
  usingDemoFallback: boolean;
}

export async function fetchStorefrontBundle(): Promise<CatalogBundle> {
  if (!isFirebaseConfigured || !db) {
    return {
      settings: DEFAULT_STORE_SETTINGS,
      categories: DEMO_CATEGORIES,
      brands: DEMO_BRANDS,
      collections: DEMO_COLLECTIONS,
      banners: DEMO_BANNERS,
      promotions: DEMO_PROMOTIONS,
      products: DEMO_PRODUCTS,
      usingDemoFallback: true,
    };
  }

  try {
    const [
      settingsSnap,
      catSnap,
      brandSnap,
      colSnap,
      bannerSnap,
      promoSnap,
      prodSnap,
    ] = await Promise.all([
      getDoc(doc(db, 'settings', 'store')),
      getDocs(query(collection(db, 'categories'), where('active', '==', true), orderBy('order', 'asc'))),
      getDocs(query(collection(db, 'brands'), where('active', '==', true))),
      getDocs(query(collection(db, 'collections'), where('active', '==', true), orderBy('order', 'asc'))),
      getDocs(query(collection(db, 'banners'), where('active', '==', true), orderBy('order', 'asc'))),
      getDocs(query(collection(db, 'promotions'), where('active', '==', true))),
      getDocs(query(collection(db, 'products'), where('published', '==', true), orderBy('createdAt', 'desc'))),
    ]);

    const settings = settingsSnap.exists()
      ? ({ ...DEFAULT_STORE_SETTINGS, ...settingsSnap.data(), id: 'store' } as StoreSettings)
      : DEFAULT_STORE_SETTINGS;

    const categories = catSnap.docs.map((d) => ({ ...d.data(), id: d.id } as Category));
    const brands = brandSnap.docs.map((d) => ({ ...d.data(), id: d.id } as Brand));
    const collections = colSnap.docs.map((d) => ({ ...d.data(), id: d.id } as Collection));
    const banners = bannerSnap.docs.map((d) => ({ ...d.data(), id: d.id } as Banner));
    const promotions = promoSnap.docs.map((d) => ({ ...d.data(), id: d.id } as Promotion));
    const products = prodSnap.docs.map((d) => ({ ...d.data(), id: d.id } as Product));

    const hasRemoteCatalog = products.length > 0 || categories.length > 0;
    if (!hasRemoteCatalog) {
      return {
        settings,
        categories: DEMO_CATEGORIES,
        brands: DEMO_BRANDS,
        collections: DEMO_COLLECTIONS,
        banners: DEMO_BANNERS,
        promotions: DEMO_PROMOTIONS,
        products: DEMO_PRODUCTS,
        usingDemoFallback: true,
      };
    }

    return {
      settings,
      categories,
      brands,
      collections,
      banners,
      promotions,
      products,
      usingDemoFallback: false,
    };
  } catch (err) {
    console.warn('[Elenvo] Erro ao ler Firestore, a usar catálogo demonstrativo local:', err);
    return {
      settings: DEFAULT_STORE_SETTINGS,
      categories: DEMO_CATEGORIES,
      brands: DEMO_BRANDS,
      collections: DEMO_COLLECTIONS,
      banners: DEMO_BANNERS,
      promotions: DEMO_PROMOTIONS,
      products: DEMO_PRODUCTS,
      usingDemoFallback: true,
    };
  }
}

export interface CreateOrderPayload {
  customerPhone: string;
  customerLocation: string;
  customerName?: string;
  customerNote?: string;
  idempotencyKey: string;
  items: Array<{
    productId: string;
    variantId?: string;
    quantity: number;
  }>;
}

export interface CreateOrderResponse {
  order: Order;
  message: string;
  validatedByServer: boolean;
}

export async function submitOrder(payload: CreateOrderPayload): Promise<CreateOrderResponse> {
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || 'Não foi possível registar a sua encomenda. Tente novamente.');
  }
  return data as CreateOrderResponse;
}
