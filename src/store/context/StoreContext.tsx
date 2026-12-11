import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_STORE_SETTINGS,
  DEMO_BANNERS,
  DEMO_BRANDS,
  DEMO_CATEGORIES,
  DEMO_COLLECTIONS,
  DEMO_PRODUCTS,
  DEMO_PROMOTIONS,
} from '@shared/demoData';
import { fetchStorefrontBundle } from '@shared/storeService';
import type {
  Banner,
  Brand,
  Category,
  Collection,
  Product,
  Promotion,
  StoreSettings,
} from '@shared/types';

interface StoreContextValue {
  settings: StoreSettings;
  categories: Category[];
  brands: Brand[];
  collections: Collection[];
  banners: Banner[];
  promotions: Promotion[];
  products: Product[];
  loading: boolean;
  usingDemoFallback: boolean;
  refresh: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue>({
  settings: DEFAULT_STORE_SETTINGS,
  categories: DEMO_CATEGORIES,
  brands: DEMO_BRANDS,
  collections: DEMO_COLLECTIONS,
  banners: DEMO_BANNERS,
  promotions: DEMO_PROMOTIONS,
  products: DEMO_PRODUCTS,
  loading: true,
  usingDemoFallback: true,
  refresh: async () => {},
});

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [categories, setCategories] = useState<Category[]>(DEMO_CATEGORIES);
  const [brands, setBrands] = useState<Brand[]>(DEMO_BRANDS);
  const [collections, setCollections] = useState<Collection[]>(DEMO_COLLECTIONS);
  const [banners, setBanners] = useState<Banner[]>(DEMO_BANNERS);
  const [promotions, setPromotions] = useState<Promotion[]>(DEMO_PROMOTIONS);
  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [loading, setLoading] = useState(true);
  const [usingDemoFallback, setUsingDemoFallback] = useState(true);

  const load = async () => {
    setLoading(true);
    const bundle = await fetchStorefrontBundle();
    setSettings(bundle.settings);
    setCategories(bundle.categories);
    setBrands(bundle.brands);
    setCollections(bundle.collections);
    setBanners(bundle.banners);
    setPromotions(bundle.promotions);
    setProducts(bundle.products);
    setUsingDemoFallback(bundle.usingDemoFallback);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  // Aplica cores personalizáveis no DOM
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--brand-primary', settings.colors.primary);
    root.style.setProperty('--brand-secondary', settings.colors.secondary);
    root.style.setProperty('--brand-accent', settings.colors.accent);
    root.style.setProperty('--brand-surface', settings.colors.surface);
    document.title = `${settings.storeName} — Relógios e Acessórios em Moçambique`;
  }, [settings]);

  return (
    <StoreContext.Provider
      value={{
        settings,
        categories,
        brands,
        collections,
        banners,
        promotions,
        products,
        loading,
        usingDemoFallback,
        refresh: load,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}
