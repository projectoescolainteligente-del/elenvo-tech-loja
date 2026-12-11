import { Link } from 'react-router-dom';
import { getMediaUrl } from '@shared/media';
import { useStore } from '../context/StoreContext';

export function CategoryStrip() {
  const { categories, settings } = useStore();
  if (!settings.sections.showCategories || categories.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="flex items-end justify-between mb-8">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-gold-dark">
            Curadoria por Categoria
          </p>
          <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-obsidian mt-1">
            Explore a Nossa Selecção
          </h2>
        </div>
        <Link
          to="/catalogo"
          className="text-xs font-semibold uppercase tracking-[0.14em] text-obsidian hover:text-gold transition-colors border-b border-obsidian/30 pb-0.5"
        >
          Ver tudo
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 sm:gap-4">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            to={`/catalogo?categoria=${encodeURIComponent(cat.id)}`}
            className="group relative bg-white rounded-2xl border border-stone-200/80 overflow-hidden hover:border-gold/70 hover:shadow-luxury transition-all duration-300"
          >
            <div className="aspect-[4/5] bg-stoneSoft overflow-hidden">
              <img
                src={getMediaUrl(cat.image, { width: 420, fmt: 'webp' })}
                alt={cat.name}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="p-3 text-center">
              <h3 className="text-xs sm:text-[13px] font-semibold text-obsidian group-hover:text-gold-dark transition-colors line-clamp-1">
                {cat.name}
              </h3>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
