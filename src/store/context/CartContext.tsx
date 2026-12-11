import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, Product, ProductVariant } from '@shared/types';
import { resolveProductPrice } from '@shared/promotions';
import { getAvailableStock } from '@shared/format';
import { useStore } from './StoreContext';

const CART_STORAGE_KEY = 'elenvo_cart_v1';
const FAVORITES_STORAGE_KEY = 'elenvo_favorites_v1';

export interface DetailedCartItem {
  product: Product;
  variant?: ProductVariant;
  quantity: number;
  unitPrice: number;
  originalUnitPrice: number;
  discountAmount: number;
  lineTotal: number;
  availableStock: number;
}

interface QuickOrderTarget {
  product: Product;
  variant?: ProductVariant;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  detailedItems: DetailedCartItem[];
  favorites: string[];
  cartCount: number;
  subtotal: number;
  discountTotal: number;
  total: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  quickOrderTarget: QuickOrderTarget | null;
  openQuickOrder: (product: Product, variant?: ProductVariant, quantity?: number) => void;
  closeQuickOrder: () => void;
  addToCart: (product: Product, variant?: ProductVariant, quantity?: number) => void;
  updateQuantity: (productId: string, variantId: string | undefined, quantity: number) => void;
  removeFromCart: (productId: string, variantId?: string) => void;
  clearCart: () => void;
  toggleFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { products, promotions } = useStore();

  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickOrderTarget, setQuickOrderTarget] = useState<QuickOrderTarget | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignora restrições de armazenamento privado
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // ignora restrições de armazenamento privado
    }
  }, [favorites]);

  const detailedItems = useMemo<DetailedCartItem[]>(() => {
    const out: DetailedCartItem[] = [];
    for (const item of items) {
      const product = products.find((p) => p.id === item.productId);
      if (!product) continue;
      const variant = item.variantId
        ? product.variants?.find((v) => v.id === item.variantId)
        : undefined;
      const pricing = resolveProductPrice(product, promotions, variant);
      const availableStock = getAvailableStock(product, variant);
      out.push({
        product,
        variant,
        quantity: item.quantity,
        unitPrice: pricing.finalPrice,
        originalUnitPrice: pricing.originalPrice,
        discountAmount: pricing.discountAmount,
        lineTotal: pricing.finalPrice * item.quantity,
        availableStock,
      });
    }
    return out;
  }, [items, products, promotions]);

  const cartCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const subtotal = useMemo(
    () => detailedItems.reduce((sum, i) => sum + i.originalUnitPrice * i.quantity, 0),
    [detailedItems],
  );

  const discountTotal = useMemo(
    () => detailedItems.reduce((sum, i) => sum + i.discountAmount * i.quantity, 0),
    [detailedItems],
  );

  const total = useMemo(
    () => detailedItems.reduce((sum, i) => sum + i.lineTotal, 0),
    [detailedItems],
  );

  const addToCart = (product: Product, variant?: ProductVariant, quantity = 1) => {
    const available = getAvailableStock(product, variant);
    if (available <= 0) return;
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && i.variantId === variant?.id,
      );
      if (idx >= 0) {
        const next = [...prev];
        const nextQty = Math.min(available, next[idx].quantity + quantity);
        next[idx] = { ...next[idx], quantity: nextQty };
        return next;
      }
      return [
        ...prev,
        { productId: product.id, variantId: variant?.id, quantity: Math.min(available, quantity) },
      ];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (productId: string, variantId: string | undefined, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId, variantId);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.productId === productId && item.variantId === variantId
          ? { ...item, quantity: Math.min(25, quantity) }
          : item,
      ),
    );
  };

  const removeFromCart = (productId: string, variantId?: string) => {
    setItems((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variantId === variantId)),
    );
  };

  const clearCart = () => setItems([]);

  const toggleFavorite = (productId: string) => {
    setFavorites((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
  };

  const isFavorite = (productId: string) => favorites.includes(productId);

  const openQuickOrder = (product: Product, variant?: ProductVariant, quantity = 1) => {
    setQuickOrderTarget({ product, variant, quantity });
  };

  const closeQuickOrder = () => setQuickOrderTarget(null);

  return (
    <CartContext.Provider
      value={{
        items,
        detailedItems,
        favorites,
        cartCount,
        subtotal,
        discountTotal,
        total,
        isCartOpen,
        setIsCartOpen,
        isSearchOpen,
        setIsSearchOpen,
        quickOrderTarget,
        openQuickOrder,
        closeQuickOrder,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        toggleFavorite,
        isFavorite,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart deve ser usado dentro de CartProvider');
  return ctx;
}
