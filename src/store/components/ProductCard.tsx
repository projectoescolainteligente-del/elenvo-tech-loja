import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Zap } from 'lucide-react';
import { AVAILABILITY_LABELS, formatPrice, getAvailableStock, getComputedAvailability } from '@shared/format';
import { getMediaUrl, getPrimaryProductMedia } from '@shared/media';
import { resolveProductPrice } from '@shared/promotions';
import type { Product } from '@shared/types';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { promotions, settings } = useStore();
  const { isFavorite, toggleFavorite, addToCart, openQuickOrder } = useCart();

  const pricing = resolveProductPrice(product, promotions);
  const availableStock = getAvailableStock(product);
  const availability = getComputedAvailability(product);
  const isOut = availableStock <= 0;
  const primaryMedia = getPrimaryProductMedia(product);
  const fav = isFavorite(product.id);

  // Etiquetas discretas e elegantes
  const badges: Array<{ label: string; tone: string }> = [];
  if (isOut) {
    badges.push({ label: 'ESGOTADO', tone: 'bg-stone-900/90 text-stone-200' });
  } else {
    if (pricing.hasDiscount) {
      badges.push({ label: `-${pricing.discountPercent}%`, tone: 'bg-gold text-obsidian' });
    }
    if (product.isNew) {
      badges.push({ label: 'NOVO', tone: 'bg-obsidian/90 text-white' });
    } else if (product.isBestSeller) {
      badges.push({ label: 'MAIS VENDIDO', tone: 'bg-white/95 text-obsidian border border-stone-200' });
    } else if (availability === 'ultimas_unidades') {
      badges.push({ label: 'ÚLTIMAS UNIDADES', tone: 'bg-amber-900/90 text-amber-100' });
    } else if (product.isExclusive) {
      badges.push({ label: 'EXCLUSIVO', tone: 'bg-obsidian/90 text-gold-light' });
    }
  }

  const defaultVariant = product.variants && product.variants.length > 0 ? product.variants[0] : undefined;

  return (
    <article className="group bg-white rounded-2xl border border-stone-200/80 overflow-hidden flex flex-col hover:border-gold/60 hover:shadow-luxury transition-all duration-300">
      <div className="relative aspect-[4/5] bg-stoneSoft overflow-hidden">
        <Link to={`/produto/${encodeURIComponent(product.slug)}`} className="block w-full h-full">
          <img
            src={getMediaUrl(primaryMedia, { width: 640, fmt: 'webp' })}
            alt={product.name}
            loading="lazy"
            className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
              isOut ? 'opacity-65 grayscale-[30%]' : ''
            }`}
          />
        </Link>

        {/* Etiquetas no canto superior esquerdo */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 max-w-[75%]">
          {badges.slice(0, 2).map((badge) => (
            <span
              key={badge.label}
              className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold tracking-[0.12em] uppercase shadow-sm ${badge.tone}`}
            >
              {badge.label}
            </span>
          ))}
        </div>

        {/* Botão de Favoritos */}
        <button
          type="button"
          onClick={() => toggleFavorite(product.id)}
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-colors ${
            fav
              ? 'bg-obsidian text-gold border border-gold'
              : 'bg-white/85 text-obsidian hover:bg-obsidian hover:text-white'
          }`}
          aria-label={fav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
        >
          <Heart className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
        </button>

        {/* Acção rápida desktop */}
        {!isOut && (
          <div className="hidden sm:flex absolute inset-x-3 bottom-3 gap-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
            <button
              type="button"
              onClick={() => openQuickOrder(product, defaultVariant, 1)}
              className="flex-1 bg-obsidian hover:bg-gold hover:text-obsidian text-white text-[11px] font-semibold tracking-[0.12em] uppercase py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-lg transition-colors"
            >
              <Zap className="w-3.5 h-3.5" />
              Encomenda Rápida
            </button>
            <button
              type="button"
              onClick={() => addToCart(product, defaultVariant, 1)}
              className="w-10 bg-white/95 hover:bg-obsidian hover:text-white text-obsidian rounded-xl flex items-center justify-center shadow-lg transition-colors"
              aria-label="Adicionar ao carrinho"
            >
              <ShoppingBag className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500 line-clamp-1">
            {product.brandName}
          </p>
          <Link
            to={`/produto/${encodeURIComponent(product.slug)}`}
            className="mt-0.5 block text-xs sm:text-sm font-semibold text-obsidian hover:text-gold-dark transition-colors line-clamp-2 leading-snug"
          >
            {product.name}
          </Link>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-sm sm:text-base font-bold text-obsidian">
              {formatPrice(pricing.finalPrice, settings.currency)}
            </span>
            {pricing.hasDiscount && (
              <span className="text-[11px] sm:text-xs text-stone-400 line-through">
                {formatPrice(pricing.originalPrice, settings.currency)}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-[10px] font-medium ${
                isOut
                  ? 'text-red-600'
                  : availability === 'ultimas_unidades'
                    ? 'text-amber-700'
                    : 'text-emerald-700'
              }`}
            >
              {AVAILABILITY_LABELS[availability]}
            </span>

            {!isOut && (
              <button
                type="button"
                onClick={() => openQuickOrder(product, defaultVariant, 1)}
                className="sm:hidden inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-obsidian bg-stoneSoft hover:bg-gold/25 px-2.5 py-1.5 rounded-lg transition-colors"
              >
                <Zap className="w-3 h-3 text-gold-dark" />
                Encomendar
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
