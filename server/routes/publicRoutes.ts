import { Router } from 'express';
import { env } from '../config/env.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { createOrderWithServerValidation } from '../services/orderService.js';
import {
  getOptimizedDriveImage,
  getUnavailableImageSvg,
} from '../services/driveService.js';

export const publicRoutes = Router();

const orderLimiter = createRateLimiter({
  windowMs: env.orderRateLimitWindowMs,
  max: env.orderRateLimitMax,
  keyGenerator: (req) => {
    const phone = String(req.body?.customerPhone || '').replace(/\D/g, '').slice(-9);
    const ip = req.ip || req.socket.remoteAddress || 'anon';
    return `${ip}:${phone}`;
  },
  message: 'Aguarde um momento antes de submeter uma nova encomenda.',
});

publicRoutes.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'elenvo-tech-api',
    timestamp: new Date().toISOString(),
  });
});

publicRoutes.post('/orders', orderLimiter, async (req, res) => {
  try {
    const result = await createOrderWithServerValidation(req.body || {});
    res.status(201).json(result);
  } catch (err: unknown) {
    const status = (err as { statusCode?: number })?.statusCode || 500;
    const message =
      err instanceof Error ? err.message : 'Erro interno ao processar a encomenda.';
    res.status(status).json({ error: message });
  }
});

publicRoutes.get('/media/fallback', (_req, res) => {
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.status(200).send(getUnavailableImageSvg());
});

publicRoutes.get('/media/drive/:fileId', async (req, res) => {
  const fileId = String(req.params.fileId || '').trim();
  if (!/^[a-zA-Z0-9_-]{10,120}$/.test(fileId)) {
    res.status(400).setHeader('Content-Type', 'image/svg+xml').send(getUnavailableImageSvg());
    return;
  }

  const width = req.query.w ? Number(req.query.w) : undefined;
  const quality = req.query.q ? Number(req.query.q) : undefined;
  const fmt = String(req.query.fmt || 'auto').toLowerCase();
  const accept = String(req.headers.accept || '');
  const preferWebp = fmt === 'webp' || (fmt === 'auto' && accept.includes('image/webp'));

  try {
    const asset = await getOptimizedDriveImage({
      driveFileId: fileId,
      width,
      quality,
      preferWebp,
    });

    if (req.headers['if-none-match'] === asset.etag) {
      res.status(304).end();
      return;
    }

    res.setHeader('Content-Type', asset.contentType);
    res.setHeader('ETag', asset.etag);
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.setHeader('Vary', 'Accept');
    res.status(200).send(asset.buffer);
  } catch (err: unknown) {
    const status = (err as { statusCode?: number })?.statusCode;
    if (status === 403 || status === 429) {
      res.status(status).json({ error: (err as Error).message });
      return;
    }
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.status(200).send(getUnavailableImageSvg());
  }
});
