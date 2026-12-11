import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { formatPrice } from '@shared/format';
import { getMediaUrl, getPrimaryProductMedia } from '@shared/media';
import { resolveProductPrice } from '@shared/promotions';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';

export function SearchOverlay() {
  const { products, promotions, settings } = useStore();
  const { isSearchOpen, setIsSearchOpen } = useCart();
  const [term, setTerm] = useState('');
  const navigate = useNavigate();

  const matches = useMemo(() => {
    const q = term.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products
      .filter((p) => {
        const specsText = Object.values(p.specs || {}).join(' ').toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.brandName.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          specsText.includes(q)
        );
      })
      .slice(0, 8);
  }, [products, term]);

  if (!isSearchOpen) return null;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearchOpen(false);
    navigate(`/catalogo?q=${encodeURIComponent(term.trim())}`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start justify-center p-4 pt-12 sm:pt-20">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-fadeUp">
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center gap-3 px-5 py-4 border-b border-stone-200"
        >
          <Search className="w-5 h-5 text-gold-dark shrink-0" />
          <input
            type="search"
            autoFocus
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Pesquisar por relógio, marca, categoria, referência ou material..."
            className="flex-1 text-sm sm:text-base outline-none text-obsidian placeholder:text-stone-400"
          />
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            className="p-1.5 rounded-full hover:bg-stone-100 text-stone-500"
            aria-label="Fechar pesquisa"
          >
            <X className="w-5 h-5" />
          </button>
        </form>

        <div className="max-h-[65vh] overflow-y-auto p-4 divide-y divide-stone-100">
          {matches.length === 0 ? (
            <p className="text-center py-8 text-sm text-stone-500">
              Nenhum produto encontrado para &ldquo;{term}&rdquo;.
            </p>
          ) : (
            matches.map((p) => {
              const price = resolveProductPrice(p, promotions);
              return (
                <Link
                  key={p.id}
                  to={`/produto/${encodeURIComponent(p.slug)}`}
                  onClick={() => setIsSearchOpen(false)}
                  className="flex items-center gap-4 py-3 px-2 rounded-xl hover:bg-stoneSoft transition-colors"
                >
                  <img
                    src={getMediaUrl(getPrimaryProductMedia(p), { width: 160 })}
                    alt={p.name}
                    className="w-12 h-14 object-cover rounded-lg bg-stoneSoft"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] uppercase tracking-wider text-stone-500">
                      {p.brandName} • {p.categoryName}
                    </p>
                    <p className="text-sm font-semibold text-obsidian truncate">{p.name}</p>
                    <p className="text-[11px] text-stone-400">Ref: {p.sku}</p>
                  </div>
                  <span className="text-sm font-bold text-obsidian shrink-0">
                    {formatPrice(price.finalPrice, settings.currency)}
                  </span>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
