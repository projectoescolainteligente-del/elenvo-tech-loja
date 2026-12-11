import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';

vi.hoisted(() => {
  process.env.GOOGLE_APPLICATION_CREDENTIALS = '__unit_test_isolated__';
  process.env.FIREBASE_SERVICE_ACCOUNT_JSON = '';
});

import { createApp } from '../server/app';
import { decryptToken, encryptToken, getUnavailableImageSvg } from '../server/services/driveService';
import { getMediaUrl } from '../src/shared/media';

describe('Segurança de Media & Google Drive Proxy', () => {
  const app = createApp();

  it('encripta e desencripta tokens Google Drive com AES-256-GCM sem alterar o conteúdo', () => {
    const sampleToken = '1//0gFakeRefreshTokenExampleForUnitTesting';
    const encrypted = encryptToken(sampleToken);
    expect(encrypted).not.toContain(sampleToken);
    expect(encrypted.split(':').length).toBe(3);
    expect(decryptToken(encrypted)).toBe(sampleToken);
  });

  it('gera URLs seguros via proxy backend para ficheiros Drive com redimensionamento e WebP', () => {
    const url = getMediaUrl(
      {
        id: 'drv_1',
        source: 'drive',
        driveFileId: '1AbCdEfGhIjKlMnOpQrStUvWxYz',
        fileName: 'relogio.jpg',
        mimeType: 'image/jpeg',
        alt: 'Relógio',
        order: 0,
        isPrimary: true,
      },
      { width: 640, fmt: 'webp' },
    );
    expect(url).toBe('/api/media/drive/1AbCdEfGhIjKlMnOpQrStUvWxYz?w=640&fmt=webp');
  });

  it('serve imagem SVG de fallback quando solicitada em /api/media/fallback', async () => {
    const res = await request(app).get('/api/media/fallback');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('image/svg+xml');
    const bodyText = res.text || (Buffer.isBuffer(res.body) ? res.body.toString('utf8') : String(res.body));
    expect(bodyText).toContain('ELENVO TECH');
    expect(getUnavailableImageSvg()).toContain('Imagem temporariamente indisponível');
  });
});
