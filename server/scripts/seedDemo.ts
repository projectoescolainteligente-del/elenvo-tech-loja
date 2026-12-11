import { getAdminDb, isAdminSdkReady } from '../config/firebaseAdmin.js';
import {
  DEFAULT_STORE_SETTINGS,
  DEMO_BANNERS,
  DEMO_BRANDS,
  DEMO_CATEGORIES,
  DEMO_COLLECTIONS,
  DEMO_PRODUCTS,
  DEMO_PROMOTIONS,
} from '../../src/shared/demoData.js';

export async function seedDemoCatalog() {
  if (!isAdminSdkReady()) {
    throw new Error(
      'Firebase Admin SDK não está configurado. Defina FIREBASE_SERVICE_ACCOUNT_JSON ou GOOGLE_APPLICATION_CREDENTIALS no .env antes de executar o seed.',
    );
  }

  const db = getAdminDb();
  const batch = db.batch();

  batch.set(db.collection('settings').doc('store'), DEFAULT_STORE_SETTINGS, { merge: true });

  for (const cat of DEMO_CATEGORIES) {
    batch.set(db.collection('categories').doc(cat.id), cat, { merge: true });
  }
  for (const brand of DEMO_BRANDS) {
    batch.set(db.collection('brands').doc(brand.id), brand, { merge: true });
  }
  for (const col of DEMO_COLLECTIONS) {
    batch.set(db.collection('collections').doc(col.id), col, { merge: true });
  }
  for (const banner of DEMO_BANNERS) {
    batch.set(db.collection('banners').doc(banner.id), banner, { merge: true });
  }
  for (const promo of DEMO_PROMOTIONS) {
    batch.set(db.collection('promotions').doc(promo.id), promo, { merge: true });
  }
  for (const prod of DEMO_PRODUCTS) {
    batch.set(db.collection('products').doc(prod.id), prod, { merge: true });
  }

  await batch.commit();

  return {
    seeded: true,
    counts: {
      categories: DEMO_CATEGORIES.length,
      brands: DEMO_BRANDS.length,
      collections: DEMO_COLLECTIONS.length,
      banners: DEMO_BANNERS.length,
      promotions: DEMO_PROMOTIONS.length,
      products: DEMO_PRODUCTS.length,
    },
  };
}

// Permite correr directamente via `npm run seed:demo`
if (process.argv[1]?.includes('seedDemo')) {
  seedDemoCatalog()
    .then((res) => {
      console.log('[Elenvo Tech] Catálogo demonstrativo carregado com sucesso:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Elenvo Tech] Falha no seed demonstrativo:', err.message);
      process.exit(1);
    });
}
