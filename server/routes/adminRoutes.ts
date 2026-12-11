import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { google } from 'googleapis';
import { env } from '../config/env.js';
import { getAdminDb, isAdminSdkReady } from '../config/firebaseAdmin.js';
import { requireAdminAuth, type AuthenticatedAdminRequest } from '../middleware/auth.js';
import {
  createOAuthClient,
  ensureLojaFolderStructure,
  getDriveClient,
  getDriveConnectionStatus,
  getOptimizedDriveImage,
  getUnavailableImageSvg,
  listAuthorizedDriveFiles,
  registerDriveAssetsWhitelist,
  saveDriveRefreshToken,
  uploadFileToDrive,
} from '../services/driveService.js';
import { releaseExpiredReservations, updateOrderAdminState } from '../services/orderService.js';
import { computeAvailabilityFromCounts } from '../services/stockService.js';
import { createAndPushAdminNotification } from '../services/notificationService.js';
import { recordAdminLog } from '../services/auditService.js';
import { seedDemoCatalog } from '../scripts/seedDemo.js';
import type { Product, StockMovement } from '../../src/shared/types.js';

export const adminRoutes = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Apenas ficheiros de imagem são permitidos.'));
  },
});

function signOAuthState(payload: { uid: string; email: string; exp: number }): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', env.tokenEncryptionKey)
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifyOAuthState(state: string): { uid: string; email: string; exp: number } | null {
  const [body, sig] = state.split('.');
  if (!body || !sig) return null;
  const expected = crypto
    .createHmac('sha256', env.tokenEncryptionKey)
    .update(body)
    .digest('base64url');
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getRequestAppOrigin(req: { headers: Record<string, string | string[] | undefined> }): string {
  if (process.env.VERCEL === '1') {
    const proto = String(req.headers['x-forwarded-proto'] || 'https');
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
    if (host) return `${proto}://${host}`;
  }
  return env.appOrigin;
}

function getOAuthRedirectUri(req: { headers: Record<string, string | string[] | undefined> }): string {
  if (process.env.VERCEL === '1') {
    return `${getRequestAppOrigin(req)}/api/admin/drive/oauth/callback`;
  }
  return env.googleRedirectUri;
}

// Callback OAuth do Google Drive (validado via HMAC state assinado)
adminRoutes.get('/drive/oauth/callback', async (req, res) => {
  const code = String(req.query.code || '');
  const state = String(req.query.state || '');
  const stateData = verifyOAuthState(state);
  const appOrigin = getRequestAppOrigin(req);

  if (!code || !stateData) {
    res.status(400).send('Pedido OAuth inválido ou expirado. Volte ao painel administrativo e tente novamente.');
    return;
  }

  try {
    const oauth2 = createOAuthClient(getOAuthRedirectUri(req));
    if (!oauth2) {
      res.status(503).send('Credenciais Google OAuth não configuradas no servidor.');
      return;
    }

    const { tokens } = await oauth2.getToken(code);
    if (!tokens.refresh_token) {
      res.redirect(`${appOrigin}/admin/drive?error=no_refresh_token`);
      return;
    }

    oauth2.setCredentials(tokens);
    let googleEmail = stateData.email;
    try {
      const oauth2Api = google.oauth2({ version: 'v2', auth: oauth2 });
      const me = await oauth2Api.userinfo.get();
      if (me.data.email) googleEmail = me.data.email;
    } catch {
      // ignora se scope userinfo não estiver disponível
    }

    await saveDriveRefreshToken(tokens.refresh_token, googleEmail);
    await ensureLojaFolderStructure();
    await recordAdminLog({
      actorUid: stateData.uid,
      actorEmail: stateData.email,
      action: 'connect_google_drive',
      entityType: 'drive',
      entityId: googleEmail,
    });

    res.redirect(`${appOrigin}/admin/drive?connected=1`);
  } catch (err) {
    console.error('[Drive OAuth Callback]', err);
    res.redirect(`${appOrigin}/admin/drive?error=oauth_failed`);
  }
});

// Todas as rotas abaixo exigem Firebase ID Token válido de administrador
adminRoutes.use(requireAdminAuth);

adminRoutes.get('/me', (req: AuthenticatedAdminRequest, res) => {
  res.json({ admin: req.adminUser });
});

adminRoutes.patch('/orders/:id', async (req: AuthenticatedAdminRequest, res) => {
  try {
    const updated = await updateOrderAdminState({
      orderId: String(req.params.id),
      status: req.body?.status,
      paymentStatus: req.body?.paymentStatus,
      internalNotes: req.body?.internalNotes,
      actorUid: req.adminUser!.uid,
      actorEmail: req.adminUser!.email,
    });
    res.json({ order: updated });
  } catch (err: unknown) {
    const status = (err as { statusCode?: number })?.statusCode || 500;
    res.status(status).json({ error: (err as Error).message });
  }
});

adminRoutes.post('/reservations/expire', async (_req, res) => {
  try {
    const releasedCount = await releaseExpiredReservations();
    res.json({ releasedCount });
  } catch (err: unknown) {
    res.status(500).json({ error: (err as Error).message });
  }
});

adminRoutes.post('/stock/adjust', async (req: AuthenticatedAdminRequest, res) => {
  const { productId, variantId, mode, quantity, reason } = req.body || {};
  const qty = Number(quantity);

  if (!productId || !Number.isInteger(qty) || qty < 0) {
    res.status(400).json({ error: 'Produto ou quantidade inválida para ajuste de stock.' });
    return;
  }

  try {
    const db = getAdminDb();
    const nowIso = new Date().toISOString();
    let alertInfo: { productId: string; name: string; available: number } | null = null;

    const result = await db.runTransaction(async (tx) => {
      const pRef = db.collection('products').doc(String(productId));
      const snap = await tx.get(pRef);
      if (!snap.exists) {
        throw Object.assign(new Error('Produto não encontrado.'), { statusCode: 404 });
      }
      const product = { ...snap.data(), id: snap.id } as Product;
      const variants = [...(product.variants || [])];
      let prevStock = product.stock;
      let nextStock = product.stock;
      let variantName: string | undefined;

      if (variantId && variants.length > 0) {
        const idx = variants.findIndex((v) => v.id === variantId);
        if (idx === -1) {
          throw Object.assign(new Error('Variante não encontrada.'), { statusCode: 404 });
        }
        const v = { ...variants[idx] };
        prevStock = v.stock || 0;
        variantName = v.name;
        if (mode === 'add') v.stock = prevStock + qty;
        else if (mode === 'remove') v.stock = Math.max(v.reservedStock || 0, prevStock - qty);
        else v.stock = Math.max(v.reservedStock || 0, qty);

        variants[idx] = v;
        nextStock = variants.reduce((s, item) => s + (item.stock || 0), 0);
      } else {
        if (mode === 'add') nextStock = prevStock + qty;
        else if (mode === 'remove') nextStock = Math.max(product.reservedStock || 0, prevStock - qty);
        else nextStock = Math.max(product.reservedStock || 0, qty);
      }

      const reserved = variantId
        ? variants.reduce((s, item) => s + (item.reservedStock || 0), 0)
        : product.reservedStock || 0;

      const availability = computeAvailabilityFromCounts(
        nextStock,
        reserved,
        product.lowStockThreshold || 3,
      );
      const availableTotal = Math.max(0, nextStock - reserved);
      if (availableTotal <= (product.lowStockThreshold || 3)) {
        alertInfo = { productId: product.id, name: product.name, available: availableTotal };
      }

      tx.update(pRef, {
        stock: nextStock,
        variants,
        availability,
        updatedAt: nowIso,
      });

      const movRef = db.collection('stockMovements').doc();
      const movType: StockMovement['type'] =
        mode === 'add' ? 'entrada' : mode === 'remove' ? 'saida' : 'ajuste';

      tx.set(movRef, {
        id: movRef.id,
        productId: product.id,
        productName: product.name,
        variantId: variantId || undefined,
        variantName,
        type: movType,
        quantityDelta: nextStock - prevStock,
        previousStock: prevStock,
        newStock: nextStock,
        reason: String(reason || 'Ajuste manual no painel administrativo').slice(0, 200),
        by: req.adminUser!.email,
        createdAt: nowIso,
      } satisfies StockMovement);

      return { stock: nextStock, availability, variants };
    });

    if (alertInfo) {
      const info = alertInfo as { productId: string; name: string; available: number };
      await createAndPushAdminNotification({
        type: info.available <= 0 ? 'stock_esgotado' : 'stock_reduzido',
        title: info.available <= 0 ? 'PRODUTO ESGOTADO' : 'STOCK REDUZIDO',
        body:
          info.available <= 0
            ? `${info.name} está sem unidades disponíveis.`
            : `${info.name} tem apenas ${info.available} unidade(s) restante(s).`,
        productId: info.productId,
      });
    }

    await recordAdminLog({
      actorUid: req.adminUser!.uid,
      actorEmail: req.adminUser!.email,
      action: `stock_${mode || 'set'}`,
      entityType: 'product',
      entityId: String(productId),
      details: `Novo stock total: ${result.stock}`,
    });

    res.json(result);
  } catch (err: unknown) {
    const status = (err as { statusCode?: number })?.statusCode || 500;
    res.status(status).json({ error: (err as Error).message });
  }
});

adminRoutes.post('/fcm/token', async (req: AuthenticatedAdminRequest, res) => {
  const token = String(req.body?.token || '').trim();
  if (!token || token.length < 20) {
    res.status(400).json({ error: 'Token FCM inválido.' });
    return;
  }

  try {
    const db = getAdminDb();
    const adminRef = db.collection('admins').doc(req.adminUser!.uid);
    const snap = await adminRef.get();
    const existing: string[] = snap.exists ? snap.data()?.fcmTokens || [] : [];
    const merged = Array.from(new Set([...existing, token])).slice(-10);

    await adminRef.set({ fcmTokens: merged, updatedAt: new Date().toISOString() }, { merge: true });
    res.json({ ok: true, tokenCount: merged.length });
  } catch (err: unknown) {
    res.status(500).json({ error: (err as Error).message });
  }
});

adminRoutes.get('/drive/status', async (_req, res) => {
  const status = await getDriveConnectionStatus();
  res.json(status);
});

adminRoutes.get('/drive/oauth/url', (req: AuthenticatedAdminRequest, res) => {
  const oauth2 = createOAuthClient(getOAuthRedirectUri(req));
  if (!oauth2) {
    res.status(503).json({
      error:
        'GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET não estão definidos no backend (.env).',
    });
    return;
  }

  const state = signOAuthState({
    uid: req.adminUser!.uid,
    email: req.adminUser!.email,
    exp: Date.now() + 10 * 60_000,
  });

  const url = oauth2.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: [
      'https://www.googleapis.com/auth/drive.file',
      'https://www.googleapis.com/auth/drive.readonly',
      'https://www.googleapis.com/auth/userinfo.email',
    ],
    state,
  });

  res.json({ url });
});

adminRoutes.get('/drive/picker-token', async (_req, res) => {
  try {
    const { oauth2 } = await getDriveClient();
    const tokenRes = await oauth2.getAccessToken();
    if (!tokenRes.token) {
      res.status(500).json({ error: 'Não foi possível obter token temporário para o Google Picker.' });
      return;
    }
    res.json({ accessToken: tokenRes.token });
  } catch (err: unknown) {
    res.status(400).json({ error: (err as Error).message });
  }
});

adminRoutes.post('/drive/setup-folders', async (req: AuthenticatedAdminRequest, res) => {
  try {
    const folders = await ensureLojaFolderStructure();
    await recordAdminLog({
      actorUid: req.adminUser!.uid,
      actorEmail: req.adminUser!.email,
      action: 'setup_drive_folders',
      entityType: 'drive',
      entityId: folders['Loja Virtual'] || 'root',
    });
    res.json({ folders });
  } catch (err: unknown) {
    res.status(400).json({ error: (err as Error).message });
  }
});

adminRoutes.get('/drive/files', async (req, res) => {
  try {
    const folderId = req.query.folderId ? String(req.query.folderId) : undefined;
    const files = await listAuthorizedDriveFiles(folderId);
    res.json({ files });
  } catch (err: unknown) {
    res.status(400).json({ error: (err as Error).message });
  }
});

adminRoutes.post(
  '/drive/upload',
  upload.single('file'),
  async (req: AuthenticatedAdminRequest, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'Nenhum ficheiro de imagem enviado.' });
      return;
    }
    try {
      const folderId = req.body?.folderId ? String(req.body.folderId) : undefined;
      const folderName = String(req.body?.folderName || 'Produtos');
      const asset = await uploadFileToDrive({
        buffer: req.file.buffer,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        folderId,
        folderName,
        actorUid: req.adminUser!.uid,
      });
      await recordAdminLog({
        actorUid: req.adminUser!.uid,
        actorEmail: req.adminUser!.email,
        action: 'upload_drive_image',
        entityType: 'driveAsset',
        entityId: asset.driveFileId,
        details: `${asset.name} (${folderName})`,
      });
      res.status(201).json({ asset });
    } catch (err: unknown) {
      res.status(400).json({ error: (err as Error).message });
    }
  },
);

adminRoutes.post('/drive/register', async (req: AuthenticatedAdminRequest, res) => {
  const files = Array.isArray(req.body?.files) ? req.body.files : [];
  if (files.length === 0) {
    res.status(400).json({ error: 'Lista de ficheiros vazia.' });
    return;
  }
  try {
    const assets = await registerDriveAssetsWhitelist(files, req.adminUser!.uid);
    res.json({ assets });
  } catch (err: unknown) {
    res.status(500).json({ error: (err as Error).message });
  }
});

adminRoutes.get('/drive/preview/:fileId', async (req, res) => {
  const fileId = String(req.params.fileId || '').trim();
  if (!/^[a-zA-Z0-9_-]{10,120}$/.test(fileId)) {
    res.status(400).setHeader('Content-Type', 'image/svg+xml').send(getUnavailableImageSvg());
    return;
  }
  try {
    const asset = await getOptimizedDriveImage({
      driveFileId: fileId,
      width: 600,
      quality: 80,
      preferWebp: true,
      skipWhitelist: true,
    });
    res.setHeader('Content-Type', asset.contentType);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(asset.buffer);
  } catch {
    res.setHeader('Content-Type', 'image/svg+xml').send(getUnavailableImageSvg());
  }
});

adminRoutes.post('/seed-demo', async (req: AuthenticatedAdminRequest, res) => {
  if (!isAdminSdkReady()) {
    res.status(503).json({ error: 'Firebase Admin não configurado.' });
    return;
  }
  try {
    const summary = await seedDemoCatalog();
    await recordAdminLog({
      actorUid: req.adminUser!.uid,
      actorEmail: req.adminUser!.email,
      action: 'seed_demo_catalog',
      entityType: 'system',
      entityId: 'demo',
    });
    res.json(summary);
  } catch (err: unknown) {
    res.status(500).json({ error: (err as Error).message });
  }
});
