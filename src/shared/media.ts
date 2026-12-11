import type { MediaRef, Product } from './types.js';

export interface MediaUrlOptions {
  width?: number;
  quality?: number;
  format?: 'webp' | 'jpeg' | 'auto';
  fmt?: 'webp' | 'jpeg' | 'auto';
}

export function getMediaUrl(media?: MediaRef, options: MediaUrlOptions = {}): string {
  if (!media) {
    return '/api/media/fallback';
  }
  if (media.source === 'demo' && media.demoSlug) {
    return `/demo-assets/${encodeURIComponent(media.demoSlug)}.svg`;
  }
  if (media.source === 'drive' && media.driveFileId) {
    const params = new URLSearchParams();
    if (options.width) params.set('w', String(options.width));
    if (options.quality) params.set('q', String(options.quality));
    const fmt = options.fmt || options.format;
    if (fmt) params.set('fmt', fmt);
    const qs = params.toString();
    return `/api/media/drive/${encodeURIComponent(media.driveFileId)}${qs ? `?${qs}` : ''}`;
  }
  return '/api/media/fallback';
}

export function getPrimaryProductMedia(product: Product): MediaRef | undefined {
  if (!product.images || product.images.length === 0) return undefined;
  return (
    product.images.find((img) => img.isPrimary) ||
    [...product.images].sort((a, b) => a.order - b.order)[0]
  );
}

export function getOrderedProductMedia(product: Product): MediaRef[] {
  if (!product.images || product.images.length === 0) return [];
  return [...product.images].sort((a, b) => {
    if (a.isPrimary && !b.isPrimary) return -1;
    if (!a.isPrimary && b.isPrimary) return 1;
    return a.order - b.order;
  });
}
