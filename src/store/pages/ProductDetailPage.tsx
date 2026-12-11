import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Zap,
  ZoomIn,
} from 'lucide-react';
import {
  AVAILABILITY_LABELS,
  formatPrice,
  getAvailableStock,
  getComputedAvailability,
} from '@shared/format';
import { getMediaUrl, getOrderedProductMedia } from '@shared/media';
import { resolveProductPrice } from '@shared/promotions';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { ProductCard } from '../components/ProductCard';

export function ProductDetailPage() {
  const { slug } = useParams();
  const { products, promotions, settings } = useStore();
  const { addToCart, openQuickOrder, isFavorite, toggleFavorite } = useCart();

  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug),
    [products, slug],
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-editorial text-3xl text-obsidian">Artigo não encontrado</h1>
        <Link
          to="/catalogo"
          className="inline-block px-6 py-3 rounded-full bg-obsidian text-white text-xs font-semibold uppercase tracking-widest"
        >
          Voltar ao Catálogo
        </Link>
      </div>
    );
  }

  const activeVariant =
    product.variants?.find((v) => v.id === selectedVariantId) || product.variants?.[0];
  const mediaList = getOrderedProductMedia(product);
  const currentMedia = mediaList[activeImageIdx % Math.max(1, mediaList.length)];
  const pricing = resolveProductPrice(product, promotions, activeVariant);
  const availableStock = getAvailableStock(product, activeVariant);
  const availability = getComputedAvailability(product, activeVariant);
  const isOut = availableStock <= 0;

  const related = products
    .filter((p) => p.id !== product.id && p.categoryId === product.categoryId)
    .slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-28 lg:pb-14">
      <nav className="text-xs text-stone-500 flex items-center gap-2 mb-6">
        <Link to="/" className="hover:text-obsidian">
          Início
        </Link>
        <span>/</span>
        <Link
          to={`/catalogo?categoria=${encodeURIComponent(product.categoryId)}`}
          className="hover:text-obsidian"
        >
          {product.categoryName}
        </Link>
        <span>/</span>
        <span className="text-obsidian font-medium truncate">{product.name}</span>
      </nav>

      <div className="grid lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Galeria + Ampliação */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-[4/5] bg-stoneSoft rounded-3xl overflow-hidden border border-stone-200 group">
            <img
              src={getMediaUrl(currentMedia, { width: zoomed ? 1600 : 1000, fmt: 'webp' })}
              alt={currentMedia?.alt || product.name}
              onClick={() => setZoomed((z) => !z)}
              className={`w-full h-full object-cover cursor-zoom-in transition-transform duration-500 ${
                zoomed ? 'scale-150 cursor-zoom-out' : 'group-hover:scale-105'
              }`}
            />

            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              className="absolute bottom-4 right-4 p-2.5 rounded-full bg-white/90 text-obsidian shadow-md hover:bg-obsidian hover:text-white transition-colors"
              aria-label="Ampliar imagem"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            {mediaList.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIdx((i) => (i - 1 + mediaList.length) % mediaList.length)
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/85 text-obsidian shadow"
                  aria-label="Foto anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx((i) => (i + 1) % mediaList.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/85 text-obsidian shadow"
                  aria-label="Próxima foto"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          {mediaList.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {mediaList.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-20 h-24 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                    idx === activeImageIdx ? 'border-gold shadow-md' : 'border-transparent opacity-70'
                  }`}
                >
                  <img
                    src={getMediaUrl(m, { width: 220, fmt: 'webp' })}
                    alt={m.alt}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Ficha Detalhada estilo Brew Watches */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
                {product.brandName}
              </span>
              <span className="text-xs text-stone-500">Ref: {activeVariant?.sku || product.sku}</span>
            </div>

            <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-obsidian mt-2 leading-tight">
              {product.name}
            </h1>

            <p className="mt-3 text-sm sm:text-base text-stone-600 leading-relaxed">
              {product.shortDescription}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pb-5 border-b border-stone-200">
            <span className="text-2xl sm:text-3xl font-bold text-obsidian">
              {formatPrice(pricing.finalPrice, settings.currency)}
            </span>
            {pricing.hasDiscount && (
              <>
                <span className="text-base text-stone-400 line-through">
                  {formatPrice(pricing.originalPrice, settings.currency)}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-gold/20 text-obsidian text-xs font-bold">
                  Poupe {pricing.discountPercent}%
                </span>
              </>
            )}
            <span
              className={`ml-auto px-3 py-1 rounded-full text-xs font-semibold ${
                isOut
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : availability === 'ultimas_unidades'
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {AVAILABILITY_LABELS[availability]}
              {!isOut ? ` (${availableStock} un.)` : ''}
            </span>
          </div>

          {/* Variantes */}
          {product.variants && product.variants.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-obsidian">
                Opção / Variante:{' '}
                <span className="text-stone-600 font-normal">{activeVariant?.name}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const vAvail = Math.max(0, (v.stock || 0) - (v.reservedStock || 0));
                  const selected = activeVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`px-4 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                        selected
                          ? 'border-obsidian bg-obsidian text-white'
                          : 'border-stone-300 bg-white text-obsidian hover:border-gold'
                      } ${vAvail <= 0 ? 'opacity-50' : ''}`}
                    >
                      {v.colorHex && (
                        <span
                          className="w-3 h-3 rounded-full border border-white/40"
                          style={{ backgroundColor: v.colorHex }}
                        />
                      )}
                      <span>{v.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantidade + Botões Principais */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="flex items-center border border-stone-300 rounded-xl bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-3 text-sm font-bold"
                >
                  −
                </button>
                <span className="px-3 text-sm font-semibold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, availableStock), q + 1))}
                  className="px-3.5 py-3 text-sm font-bold"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={isOut}
                onClick={() => openQuickOrder(product, activeVariant, quantity)}
                className="flex-1 bg-obsidian hover:bg-gold hover:text-obsidian disabled:opacity-40 text-white font-semibold text-xs sm:text-sm uppercase tracking-[0.16em] py-3.5 px-6 rounded-xl flex items-center justify-center gap-2 shadow-luxury transition-colors"
              >
                <Zap className="w-4 h-4" />
                {isOut ? 'Artigo Esgotado' : 'Encomendar Agora'}
              </button>

              <button
                type="button"
                onClick={() => toggleFavorite(product.id)}
                className={`p-3.5 rounded-xl border transition-colors ${
                  isFavorite(product.id)
                    ? 'bg-obsidian text-gold border-obsidian'
                    : 'bg-white text-obsidian border-stone-300 hover:border-gold'
                }`}
                aria-label="Favorito"
              >
                <Heart className={`w-5 h-5 ${isFavorite(product.id) ? 'fill-current' : ''}`} />
              </button>
            </div>

            {!isOut && (
              <button
                type="button"
                onClick={() => addToCart(product, activeVariant, quantity)}
                className="w-full border border-obsidian text-obsidian hover:bg-obsidian hover:text-white font-semibold text-xs uppercase tracking-[0.16em] py-3.5 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                Adicionar ao Carrinho
              </button>
            )}
          </div>

          {/* Descrição Completa */}
          <div className="pt-4 border-t border-stone-200 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-obsidian">
              Descrição do Produto
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">{product.fullDescription}</p>
          </div>

          {/* Especificações Técnicas */}
          {product.specs && Object.keys(product.specs).length > 0 && (
            <div className="pt-4 border-t border-stone-200">
              <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-obsidian mb-3">
                Especificações Técnicas
              </h2>
              <div className="bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100">
                {Object.entries(product.specs).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 px-4 py-2.5 text-xs sm:text-sm">
                    <span className="text-stone-500">{k}</span>
                    <span className="font-semibold text-obsidian text-right">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Garantia & Entrega */}
          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            <div className="bg-white rounded-2xl border border-stone-200 p-4 flex gap-3">
              <ShieldCheck className="w-5 h-5 text-gold-dark shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-obsidian">Garantia</p>
                <p className="text-xs text-stone-600 mt-0.5">{product.warranty}</p>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-4 flex gap-3">
              <Truck className="w-5 h-5 text-gold-dark shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-obsidian">Entrega</p>
                <p className="text-xs text-stone-600 mt-0.5">
                  {product.deliveryInfo || settings.deliveryInfo}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Produtos Relacionados */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-stone-200">
          <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-obsidian mb-6">
            Também Poderá Gostar
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Barra fixa móvel de encomenda */}
      {!isOut && (
        <div className="lg:hidden fixed bottom-16 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-stone-200 px-4 py-2.5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase text-stone-500 line-clamp-1">{product.name}</p>
            <p className="text-sm font-bold text-obsidian">
              {formatPrice(pricing.finalPrice * quantity, settings.currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openQuickOrder(product, activeVariant, quantity)}
            className="bg-obsidian text-gold-light font-bold text-xs uppercase tracking-wider px-5 py-3 rounded-xl flex items-center gap-1.5 shadow-md"
          >
            <Zap className="w-3.5 h-3.5" />
            Encomendar Agora
          </button>
        </div>
      )}
    </div>
  );
}
