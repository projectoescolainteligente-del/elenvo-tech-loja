import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { getMediaUrl } from '@shared/media';
import { useStore } from '../context/StoreContext';

export function HeroBanner() {
  const { banners, settings } = useStore();
  const heroBanners = banners.filter((b) => b.active && b.placement === 'hero');
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (heroBanners.length <= 1) return;
    const id = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % heroBanners.length);
    }, 7000);
    return () => clearInterval(id);
  }, [heroBanners.length]);

  if (!settings.sections.showHero || heroBanners.length === 0) return null;

  const current = heroBanners[activeIdx % heroBanners.length];

  return (
    <section className="relative bg-obsidian text-white overflow-hidden">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-12 min-h-[500px] sm:min-h-[580px] items-center">
        <div className="lg:col-span-6 px-6 sm:px-10 py-14 sm:py-20 z-10 relative">
          {current.badgeText && (
            <span className="inline-flex items-center px-3 py-1 rounded-full border border-gold/40 bg-gold/10 text-gold-light text-[10px] sm:text-xs font-semibold tracking-[0.2em] uppercase mb-5">
              {current.badgeText}
            </span>
          )}

          <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.06] tracking-tight text-white">
            {current.title}
          </h1>

          <p className="mt-5 text-sm sm:text-base text-stone-300 max-w-lg leading-relaxed">
            {current.subtitle}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to={current.ctaUrl || '/catalogo'}
              className="inline-flex items-center gap-2.5 bg-gold hover:bg-gold-light text-obsidian font-semibold text-xs sm:text-sm tracking-[0.14em] uppercase px-7 py-3.5 rounded-full transition-all shadow-gold"
            >
              <span>{current.ctaLabel || 'Explorar Colecção'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/catalogo?novidades=true"
              className="inline-flex items-center gap-2 border border-white/25 hover:border-gold text-white hover:text-gold-light text-xs sm:text-sm tracking-[0.14em] uppercase px-6 py-3.5 rounded-full transition-colors"
            >
              Ver Novidades
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 relative h-[320px] sm:h-[420px] lg:h-[580px] overflow-hidden">
          <img
            src={getMediaUrl(current.image, { width: 1400, fmt: 'webp' })}
            alt={current.title}
            className="w-full h-full object-cover object-center transition-transform duration-700 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-obsidian via-obsidian/20 to-transparent lg:block hidden" />
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-transparent lg:hidden" />
        </div>
      </div>

      {heroBanners.length > 1 && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-3 z-20">
          <button
            type="button"
            onClick={() =>
              setActiveIdx((prev) => (prev - 1 + heroBanners.length) % heroBanners.length)
            }
            className="p-1.5 rounded-full bg-black/50 text-white/80 hover:text-gold border border-white/15"
            aria-label="Banner anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex gap-2">
            {heroBanners.map((b, i) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setActiveIdx(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === activeIdx % heroBanners.length ? 'w-7 bg-gold' : 'w-2 bg-white/40'
                }`}
                aria-label={`Ir para banner ${i + 1}`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => setActiveIdx((prev) => (prev + 1) % heroBanners.length)}
            className="p-1.5 rounded-full bg-black/50 text-white/80 hover:text-gold border border-white/15"
            aria-label="Próximo banner"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );
}
