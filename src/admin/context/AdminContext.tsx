import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  limit,
} from 'firebase/firestore';
import { getToken, onMessage } from 'firebase/messaging';
import {
  auth,
  db,
  getFirebaseMessagingSafe,
  getMessagingServiceWorkerUrl,
  isFirebaseConfigured,
} from '@shared/firebase';
import { DEFAULT_STORE_SETTINGS } from '@shared/demoData';
import type {
  AdminNotification,
  Banner,
  Brand,
  Category,
  Collection,
  Order,
  Product,
  Promotion,
  StockMovement,
  StoreSettings,
} from '@shared/types';

interface AdminContextValue {
  user: User | null;
  authLoading: boolean;
  adminVerified: boolean;
  authError: string;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  authedFetch: (url: string, init?: RequestInit) => Promise<Response>;
  orders: Order[];
  products: Product[];
  categories: Category[];
  brands: Brand[];
  collections: Collection[];
  promotions: Promotion[];
  banners: Banner[];
  notifications: AdminNotification[];
  stockMovements: StockMovement[];
  settings: StoreSettings;
  unreadNotifications: number;
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
  enablePushNotifications: () => Promise<{ ok: boolean; message: string }>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

function playNotificationChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // navegador pode bloquear som sem interacção prévia
  }
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [adminVerified, setAdminVerified] = useState(false);
  const [authError, setAuthError] = useState('');

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    () => localStorage.getItem('elenvo_admin_sound') !== 'false',
  );

  const authedFetch = async (url: string, init: RequestInit = {}) => {
    const token = auth?.currentUser ? await auth.currentUser.getIdToken() : '';
    const headers = new Headers(init.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(url, { ...init, headers });
  };

  useEffect(() => {
    localStorage.setItem('elenvo_admin_sound', String(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }

    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthError('');
      if (!u) {
        setAdminVerified(false);
        setAuthLoading(false);
        return;
      }
      try {
        const res = await authedFetch('/api/admin/me');
        if (res.ok) {
          setAdminVerified(true);
        } else {
          const data = await res.json().catch(() => ({}));
          setAuthError(data.error || 'Sem permissões de administrador.');
          setAdminVerified(false);
        }
      } catch {
        setAuthError('Não foi possível validar a sessão administrativa com o servidor.');
        setAdminVerified(false);
      } finally {
        setAuthLoading(false);
      }
    });
  }, []);

  // Subscrições em tempo real no Firestore após autenticação administrativa validada
  useEffect(() => {
    if (!adminVerified || !db) return;

    let initialOrdersLoaded = false;

    const unsubs = [
      onSnapshot(
        query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(200)),
        (snap) => {
          const list = snap.docs.map((d) => ({ ...d.data(), id: d.id } as Order));
          if (initialOrdersLoaded && soundEnabled) {
            const added = snap.docChanges().some((c) => c.type === 'added');
            if (added) playNotificationChime();
          }
          initialOrdersLoaded = true;
          setOrders(list);
        },
      ),
      onSnapshot(
        query(collection(db, 'products'), orderBy('createdAt', 'desc')),
        (snap) => setProducts(snap.docs.map((d) => ({ ...d.data(), id: d.id } as Product))),
      ),
      onSnapshot(
        query(collection(db, 'categories'), orderBy('order', 'asc')),
        (snap) => setCategories(snap.docs.map((d) => ({ ...d.data(), id: d.id } as Category))),
      ),
      onSnapshot(collection(db, 'brands'), (snap) =>
        setBrands(snap.docs.map((d) => ({ ...d.data(), id: d.id } as Brand))),
      ),
      onSnapshot(
        query(collection(db, 'collections'), orderBy('order', 'asc')),
        (snap) => setCollections(snap.docs.map((d) => ({ ...d.data(), id: d.id } as Collection))),
      ),
      onSnapshot(collection(db, 'promotions'), (snap) =>
        setPromotions(snap.docs.map((d) => ({ ...d.data(), id: d.id } as Promotion))),
      ),
      onSnapshot(
        query(collection(db, 'banners'), orderBy('order', 'asc')),
        (snap) => setBanners(snap.docs.map((d) => ({ ...d.data(), id: d.id } as Banner))),
      ),
      onSnapshot(
        query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(80)),
        (snap) =>
          setNotifications(
            snap.docs.map((d) => ({ ...d.data(), id: d.id } as AdminNotification)),
          ),
      ),
      onSnapshot(
        query(collection(db, 'stockMovements'), orderBy('createdAt', 'desc'), limit(120)),
        (snap) =>
          setStockMovements(snap.docs.map((d) => ({ ...d.data(), id: d.id } as StockMovement))),
      ),
      onSnapshot(doc(db, 'settings', 'store'), (snap) => {
        if (snap.exists()) {
          setSettings({ ...DEFAULT_STORE_SETTINGS, ...snap.data(), id: 'store' } as StoreSettings);
        }
      }),
    ];

    return () => unsubs.forEach((u) => u());
  }, [adminVerified, soundEnabled]);

  // Listener FCM em primeiro plano
  useEffect(() => {
    if (!adminVerified) return;
    let unsub: (() => void) | undefined;
    getFirebaseMessagingSafe().then((messaging) => {
      if (!messaging) return;
      unsub = onMessage(messaging, () => {
        if (soundEnabled) playNotificationChime();
      });
    });
    return () => unsub?.();
  }, [adminVerified, soundEnabled]);

  const login = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase Auth não configurado.');
    setAuthError('');
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
  };

  const enablePushNotifications = async (): Promise<{ ok: boolean; message: string }> => {
    if (!('Notification' in window)) {
      return { ok: false, message: 'Este navegador não suporta notificações push.' };
    }
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') {
      return { ok: false, message: 'Permissão de notificações recusada pelo utilizador.' };
    }
    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
    if (!vapidKey) {
      return {
        ok: false,
        message: 'Defina VITE_FIREBASE_VAPID_KEY no ficheiro .env para activar o Firebase Cloud Messaging.',
      };
    }

    const messaging = await getFirebaseMessagingSafe();
    if (!messaging) {
      return { ok: false, message: 'Firebase Messaging não suportado neste dispositivo/navegador.' };
    }

    const registration = await navigator.serviceWorker.register(getMessagingServiceWorkerUrl());
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });
    if (!token) {
      return { ok: false, message: 'Não foi possível gerar o token FCM.' };
    }

    const res = await authedFetch('/api/admin/fcm/token', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
    if (!res.ok) {
      return { ok: false, message: 'Falha ao registar o token no servidor.' };
    }
    return { ok: true, message: 'Notificações push activadas com sucesso neste dispositivo!' };
  };

  const unreadNotifications = notifications.filter((n) => !n.read).length;

  return (
    <AdminContext.Provider
      value={{
        user,
        authLoading,
        adminVerified,
        authError,
        login,
        logout,
        authedFetch,
        orders,
        products,
        categories,
        brands,
        collections,
        promotions,
        banners,
        notifications,
        stockMovements,
        settings,
        unreadNotifications,
        soundEnabled,
        setSoundEnabled,
        enablePushNotifications,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin deve ser usado dentro de AdminProvider');
  return ctx;
}
