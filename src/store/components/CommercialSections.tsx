import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getMediaUrl } from '@shared/media';
import { resolveProductPrice } from '@shared/promotions';
import type { Product } from '@shared/types';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';

function ProductRail({
  eyebrow,
  title,
  ctaTo,
  items,
}: {
  eyebrow: string;
  title: string;
  ctaTo: string;
  items: Product[];
}) {
  if (items.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="flex items-end justify-between mb-6 sm:mb-8">
        <div>
          <p className="text-[10px] sm:text-[11px] font-semibold tracking-[0.2em] uppercase text-gold-dark">
            {eyebrow}
          </p>
          <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-obsidian mt-1">
            {title}
          </h2>
        </div>
        <Link
          to={ctaTo}
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-obsidian hover:text-gold-dark transition-colors"
        >
          <span>Ver todos</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 2 colunas em telemóveis, 4 colunas em computadores */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
        {items.slice(0, 4).map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}

export function CommercialSections() {
  const { products, collections, promotions, settings } = useStore();

  const newArrivals = products.filter((p) => p.isNew);
  const bestSellers = [...products].sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0));
  const onSale = products.filter((p) => resolveProductPrice(p, promotions).hasDiscount);
  const recommended = products.filter((p) => p.isRecommended);
  const gifts = products.filter((p) => p.isGiftSuggestion);
  const featured = products.filter((p) => p.isFeatured);

  return (
    <div>
      {settings.sections.showNewArrivals && (
        <ProductRail
          eyebrow="Recém-chegados"
          title="Novidades"
          ctaTo="/catalogo?novidades=true"
          items={newArrivals}
        />
      )}

      {settings.sections.showCollections && collections.length > 0 && (
        <section className="bg-obsidian text-white py-14 sm:py-20 my-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-gold">
                  Assinatura Elenvo
                </p>
                <h2 className="font-editorial text-3xl sm:text-5xl font-semibold mt-1">
                  Colecções Exclusivas
                </h2>
              </div>
              <Link
                to="/catalogo"
                className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-light hover:text-white transition-colors"
              >
                Explorar todas as peças →
              </Link>
            </div>

            <div className="grid md:grid-cols-3 gap-5 sm:gap-6">
              {collections.map((col) => (
                <Link
                  key={col.id}
                  to={`/coleccao/${encodeURIComponent(col.slug)}`}
                  className="group relative rounded-2xl overflow-hidden bg-charcoal border border-white/10 hover:border-gold/60 transition-all"
                >
                  <div className="aspect-[4/3] overflow-hidden">
                    <img
                      src={getMediaUrl(col.image, { width: 800, fmt: 'webp' })}
                      alt={col.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                  </div>
                  <div className="p-6">
                    <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-gold">
                      {col.subtitle}
                    </p>
                    <h3 className="font-editorial text-2xl font-semibold mt-1">{col.name}</h3>
                    <p className="mt-2 text-xs sm:text-sm text-stone-400 line-clamp-2">
                      {col.description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {settings.sections.showBestSellers && (
        <ProductRail
          eyebrow="Preferidos em Moçambique"
          title="Mais Vendidos"
          ctaTo="/catalogo?ordenar=popularidade"
          items={bestSellers}
        />
      )}

      {settings.sections.showPromotions && (
        <ProductRail
          eyebrow="Oportunidades Limitadas"
          title="Produtos em Promoção"
          ctaTo="/catalogo?promocoes=true"
          items={onSale}
        />
      )}

      {settings.sections.showGiftSuggestions && (
        <ProductRail
          eyebrow="Estojos & Conjuntos"
          title="Sugestões de Presentes"
          ctaTo="/catalogo?categoria=conjuntos"
          items={gifts}
        />
      )}

      {settings.sections.showRecommended && (
        <ProductRail
          eyebrow="Seleccionados para Si"
          title="Produtos Recomendados"
          ctaTo="/catalogo"
          items={recommended}
        />
      )}

      {settings.sections.showFeatured && (
        <ProductRail
          eyebrow="Alta Procura"
          title="Produtos em Destaque"
          ctaTo="/catalogo"
          items={featured}
        />
      )}
    </div>
  );
}
