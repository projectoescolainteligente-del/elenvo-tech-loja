import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { google, type drive_v3 } from 'googleapis';
import { env } from '../config/env.js';
import { getAdminDb, isAdminSdkReady } from '../config/firebaseAdmin.js';
import type { DriveAsset } from '../../src/shared/types.js';

type SharpFactory = (input: Buffer) => {
  rotate: () => ReturnType<SharpFactory>;
  resize: (opts: { width: number; withoutEnlargement: boolean }) => ReturnType<SharpFactory>;
  webp: (opts: { quality: number }) => { toBuffer: () => Promise<Buffer> };
  jpeg: (opts: { quality: number; mozjpeg: boolean }) => { toBuffer: () => Promise<Buffer> };
};

let cachedSharp: SharpFactory | null | undefined;

async function getSharp(): Promise<SharpFactory | null> {
  if (cachedSharp !== undefined) return cachedSharp;
  try {
    const mod = await import('sharp');
    cachedSharp = (mod.default || mod) as unknown as SharpFactory;
  } catch {
    cachedSharp = null;
  }
  return cachedSharp;
}

interface CachedMedia {
  buffer: Buffer;
  contentType: string;
  etag: string;
  expiresAt: number;
}

export const DRIVE_FOLDER_TREE = {
  root: 'Loja Virtual',
  subfolders: {
    produtos: {
      name: 'Produtos',
      children: [
        'Relógios',
        'Colares',
        'Pulseiras',
        'Anéis',
        'Conjuntos',
        'Outros acessórios',
      ],
    },
    banners: 'Banners',
    categorias: 'Categorias',
    coleccoes: 'Colecções',
    identidade: 'Identidade visual',
  },
} as const;

const mediaCache = new Map<string, CachedMedia>();
const driveRateWindow: number[] = [];

function checkDriveQuotaBudget(): boolean {
  const now = Date.now();
  while (driveRateWindow.length > 0 && now - driveRateWindow[0] > 60_000) {
    driveRateWindow.shift();
  }
  if (driveRateWindow.length >= 240) {
    return false;
  }
  driveRateWindow.push(now);
  return true;
}

function getCipherKey(): Buffer {
  return crypto.createHash('sha256').update(env.tokenEncryptionKey).digest();
}

export function encryptToken(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getCipherKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptToken(payload: string): string {
  const [ivHex, tagHex, dataHex] = payload.split(':');
  if (!ivHex || !tagHex || !dataHex) throw new Error('Token encriptado inválido');
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getCipherKey(),
    Buffer.from(ivHex, 'hex'),
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]).toString('utf8');
}

export function createOAuthClient(redirectUriOverride?: string) {
  if (!env.googleClientId || !env.googleClientSecret) {
    return null;
  }
  return new google.auth.OAuth2(
    env.googleClientId,
    env.googleClientSecret,
    redirectUriOverride || env.googleRedirectUri,
  );
}

export async function getStoredDriveRefreshToken(): Promise<string | null> {
  if (env.googleDriveRefreshToken) {
    return env.googleDriveRefreshToken;
  }
  if (!isAdminSdkReady()) return null;
  const snap = await getAdminDb().collection('systemSecrets').doc('googleDrive').get();
  if (!snap.exists) return null;
  const encrypted = snap.data()?.encryptedRefreshToken;
  if (!encrypted || typeof encrypted !== 'string') return null;
  try {
    return decryptToken(encrypted);
  } catch {
    return null;
  }
}

export async function saveDriveRefreshToken(
  refreshToken: string,
  ownerEmail?: string,
): Promise<void> {
  if (!isAdminSdkReady()) {
    throw new Error('Firebase Admin não configurado para guardar token do Google Drive.');
  }
  await getAdminDb()
    .collection('systemSecrets')
    .doc('googleDrive')
    .set(
      {
        encryptedRefreshToken: encryptToken(refreshToken),
        connectedEmail: ownerEmail || '',
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );
}

export async function getDriveClient(): Promise<{
  drive: drive_v3.Drive;
  oauth2: InstanceType<typeof google.auth.OAuth2>;
}> {
  const oauth2 = createOAuthClient();
  if (!oauth2) {
    throw new Error(
      'Credenciais Google OAuth (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) não configuradas.',
    );
  }
  const refreshToken = await getStoredDriveRefreshToken();
  if (!refreshToken) {
    throw new Error(
      'Conta Google Drive ainda não ligada. Ligue a sua conta Google no painel administrativo.',
    );
  }
  oauth2.setCredentials({ refresh_token: refreshToken });
  const drive = google.drive({ version: 'v3', auth: oauth2 });
  return { drive, oauth2 };
}

export async function getDriveConnectionStatus(): Promise<{
  oauthConfigured: boolean;
  connected: boolean;
  connectedEmail?: string;
  folderStructure?: Record<string, string>;
}> {
  const oauthConfigured = Boolean(env.googleClientId && env.googleClientSecret);
  if (!oauthConfigured) {
    return { oauthConfigured: false, connected: false };
  }
  const refreshToken = await getStoredDriveRefreshToken();
  if (!refreshToken) {
    return { oauthConfigured: true, connected: false };
  }
  let connectedEmail = '';
  let folderStructure: Record<string, string> | undefined;
  if (isAdminSdkReady()) {
    const snap = await getAdminDb().collection('systemSecrets').doc('googleDrive').get();
    connectedEmail = snap.data()?.connectedEmail || '';
    folderStructure = snap.data()?.folderStructure || undefined;
  }
  return {
    oauthConfigured: true,
    connected: true,
    connectedEmail,
    folderStructure,
  };
}

async function ensureFolder(
  drive: drive_v3.Drive,
  name: string,
  parentId?: string,
): Promise<string> {
  const escaped = name.replace(/'/g, "\\'");
  const qParts = [
    `name = '${escaped}'`,
    `mimeType = 'application/vnd.google-apps.folder'`,
    `trashed = false`,
  ];
  if (parentId) qParts.push(`'${parentId}' in parents`);

  const listRes = await drive.files.list({
    q: qParts.join(' and '),
    fields: 'files(id, name)',
    pageSize: 5,
  });

  const existing = listRes.data.files?.[0];
  if (existing?.id) return existing.id;

  const created = await drive.files.create({
    requestBody: {
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: parentId ? [parentId] : undefined,
    },
    fields: 'id',
  });
  if (!created.data.id) throw new Error(`Falha ao criar pasta ${name} no Google Drive.`);
  return created.data.id;
}

export async function ensureLojaFolderStructure(): Promise<Record<string, string>> {
  const { drive } = await getDriveClient();
  const rootId = await ensureFolder(drive, DRIVE_FOLDER_TREE.root);
  const produtosId = await ensureFolder(drive, DRIVE_FOLDER_TREE.subfolders.produtos.name, rootId);

  const map: Record<string, string> = {
    'Loja Virtual': rootId,
    Produtos: produtosId,
    Banners: await ensureFolder(drive, DRIVE_FOLDER_TREE.subfolders.banners, rootId),
    Categorias: await ensureFolder(drive, DRIVE_FOLDER_TREE.subfolders.categorias, rootId),
    Colecções: await ensureFolder(drive, DRIVE_FOLDER_TREE.subfolders.coleccoes, rootId),
    'Identidade visual': await ensureFolder(drive, DRIVE_FOLDER_TREE.subfolders.identidade, rootId),
  };

  for (const child of DRIVE_FOLDER_TREE.subfolders.produtos.children) {
    map[`Produtos/${child}`] = await ensureFolder(drive, child, produtosId);
  }

  if (isAdminSdkReady()) {
    await getAdminDb()
      .collection('systemSecrets')
      .doc('googleDrive')
      .set({ folderStructure: map, updatedAt: new Date().toISOString() }, { merge: true });
  }

  return map;
}

export async function listAuthorizedDriveFiles(folderId?: string) {
  const { drive } = await getDriveClient();
  const qParts = [`trashed = false`, `(mimeType contains 'image/' or mimeType = 'application/vnd.google-apps.folder')`];
  if (folderId) {
    qParts.push(`'${folderId}' in parents`);
  }
  const res = await drive.files.list({
    q: qParts.join(' and '),
    fields: 'files(id, name, mimeType, size, modifiedTime, parents, imageMediaMetadata)',
    orderBy: 'folder,modifiedTime desc',
    pageSize: 60,
  });
  return res.data.files || [];
}

export async function uploadFileToDrive(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  folderId?: string;
  folderName: string;
  actorUid: string;
}): Promise<DriveAsset> {
  const { drive } = await getDriveClient();

  const created = await drive.files.create({
    requestBody: {
      name: params.fileName,
      parents: params.folderId ? [params.folderId] : undefined,
    },
    media: {
      mimeType: params.mimeType,
      body: Readable.from(params.buffer),
    },
    fields: 'id, name, mimeType, size',
  });

  const driveFileId = created.data.id;
  if (!driveFileId) throw new Error('Falha ao carregar imagem para o Google Drive.');

  const asset: DriveAsset = {
    id: driveFileId,
    driveFileId,
    name: created.data.name || params.fileName,
    mimeType: created.data.mimeType || params.mimeType,
    folderName: params.folderName,
    folderId: params.folderId,
    sizeBytes: Number(created.data.size || params.buffer.length),
    published: true,
    createdBy: params.actorUid,
    createdAt: new Date().toISOString(),
  };

  if (isAdminSdkReady()) {
    await getAdminDb().collection('driveAssets').doc(driveFileId).set(asset, { merge: true });
  }

  return asset;
}

export async function registerDriveAssetsWhitelist(
  files: Array<{ driveFileId: string; name: string; mimeType: string; folderName?: string }>,
  actorUid: string,
): Promise<DriveAsset[]> {
  if (!isAdminSdkReady()) return [];
  const db = getAdminDb();
  const saved: DriveAsset[] = [];

  for (const file of files) {
    const asset: DriveAsset = {
      id: file.driveFileId,
      driveFileId: file.driveFileId,
      name: file.name,
      mimeType: file.mimeType || 'image/jpeg',
      folderName: file.folderName || 'Loja Virtual',
      published: true,
      createdBy: actorUid,
      createdAt: new Date().toISOString(),
    };
    await db.collection('driveAssets').doc(file.driveFileId).set(asset, { merge: true });
    saved.push(asset);
  }
  return saved;
}

export async function isDriveFileAuthorizedForPublic(driveFileId: string): Promise<boolean> {
  if (!isAdminSdkReady()) return false;
  const db = getAdminDb();

  // Verifica registo explícito na whitelist de ficheiros autorizados
  const assetSnap = await db.collection('driveAssets').doc(driveFileId).get();
  if (assetSnap.exists && assetSnap.data()?.published === true) {
    return true;
  }

  // Fallback: verifica se alguma entidade publicada referencia este driveFileId
  const [productsSnap, bannersSnap] = await Promise.all([
    db.collection('products').where('published', '==', true).get(),
    db.collection('banners').where('active', '==', true).get(),
  ]);

  for (const docSnap of productsSnap.docs) {
    const imgs = docSnap.data()?.images;
    if (Array.isArray(imgs) && imgs.some((img) => img?.driveFileId === driveFileId)) {
      return true;
    }
  }
  for (const docSnap of bannersSnap.docs) {
    if (docSnap.data()?.image?.driveFileId === driveFileId) {
      return true;
    }
  }

  return false;
}

export async function getOptimizedDriveImage(params: {
  driveFileId: string;
  width?: number;
  quality?: number;
  preferWebp: boolean;
  skipWhitelist?: boolean;
}): Promise<{ buffer: Buffer; contentType: string; etag: string }> {
  const safeWidth =
    params.width && params.width >= 100 && params.width <= 2000 ? Math.round(params.width) : 0;
  const safeQuality =
    params.quality && params.quality >= 40 && params.quality <= 95 ? Math.round(params.quality) : 82;
  const format = params.preferWebp ? 'webp' : 'jpeg';
  const cacheKey = `${params.driveFileId}:${safeWidth}:${safeQuality}:${format}`;

  const cached = mediaCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      buffer: cached.buffer,
      contentType: cached.contentType,
      etag: cached.etag,
    };
  }

  if (!params.skipWhitelist) {
    const allowed = await isDriveFileAuthorizedForPublic(params.driveFileId);
    if (!allowed) {
      throw Object.assign(new Error('Imagem não autorizada ou não publicada.'), { statusCode: 403 });
    }
  }

  if (!checkDriveQuotaBudget()) {
    throw Object.assign(new Error('Limite temporário de pedidos à API do Drive atingido.'), {
      statusCode: 429,
    });
  }

  const { drive } = await getDriveClient();
  const response = await drive.files.get(
    { fileId: params.driveFileId, alt: 'media' },
    { responseType: 'arraybuffer' },
  );

  const rawBuffer = Buffer.from(response.data as ArrayBuffer);
  const sharp = await getSharp();

  let outputBuffer: Buffer = rawBuffer;
  let contentType = String(response.headers?.['content-type'] || 'image/jpeg');

  if (sharp) {
    let pipeline = sharp(rawBuffer).rotate();
    if (safeWidth > 0) {
      pipeline = pipeline.resize({ width: safeWidth, withoutEnlargement: true });
    }
    outputBuffer = params.preferWebp
      ? await pipeline.webp({ quality: safeQuality }).toBuffer()
      : await pipeline.jpeg({ quality: safeQuality, mozjpeg: true }).toBuffer();
    contentType = params.preferWebp ? 'image/webp' : 'image/jpeg';
  }

  const etag = `"${crypto.createHash('sha1').update(outputBuffer).digest('hex')}"`;

  // Controlo LRU simples do cache em memória
  if (mediaCache.size >= env.driveMaxCacheItems) {
    const oldestKey = mediaCache.keys().next().value;
    if (oldestKey) mediaCache.delete(oldestKey);
  }
  mediaCache.set(cacheKey, {
    buffer: outputBuffer,
    contentType,
    etag,
    expiresAt: Date.now() + env.driveCacheTtlSeconds * 1000,
  });

  return { buffer: outputBuffer, contentType, etag };
}

export function getUnavailableImageSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 720" fill="none">
    <rect width="600" height="720" fill="#141416"/>
    <circle cx="300" cy="330" r="84" stroke="#C5A059" stroke-opacity="0.45" stroke-width="3"/>
    <path d="M300 282V330L334 350" stroke="#C5A059" stroke-width="4" stroke-linecap="round"/>
    <text x="300" y="470" text-anchor="middle" fill="#D6D3D1" font-family="Arial, sans-serif" font-size="16" letter-spacing="2">ELENVO TECH</text>
    <text x="300" y="500" text-anchor="middle" fill="#78716C" font-family="Arial, sans-serif" font-size="13">Imagem temporariamente indisponível</text>
  </svg>`;
}
