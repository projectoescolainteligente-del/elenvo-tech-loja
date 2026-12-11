import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { getMediaUrl } from '@shared/media';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';

export function Header() {
  const { settings, categories, usingDemoFallback } = useStore();
  const { cartCount, favorites, setIsCartOpen, setIsSearchOpen } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 -ml-2 text-obsidian hover:text-gold transition-colors"
            aria-label="Abrir menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link to="/" className="flex items-center gap-2.5 group">
            {settings.logo ? (
              <img
                src={getMediaUrl(settings.logo, { width: 240 })}
                alt={settings.storeName}
                className="h-8 sm:h-9 w-auto object-contain"
              />
            ) : (
              <span className="font-editorial text-2xl sm:text-3xl font-semibold tracking-[0.12em] uppercase text-obsidian">
                {settings.storeName}
              </span>
            )}
          </Link>

          {usingDemoFallback && (
            <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase bg-amber-100 text-amber-900 border border-amber-200">
              Modo Demo
            </span>
          )}
        </div>

        <nav className="hidden lg:flex items-center gap-7 text-xs font-semibold tracking-[0.14em] uppercase text-stone-700">
          <NavLink
            to="/catalogo"
            className={({ isActive }) =>
              `hover:text-obsidian transition-colors ${isActive ? 'text-obsidian border-b border-gold pb-1' : ''}`
            }
          >
            Catálogo
          </NavLink>
          {categories.slice(0, 4).map((cat) => (
            <Link
              key={cat.id}
              to={`/catalogo?categoria=${encodeURIComponent(cat.id)}`}
              className="hover:text-obsidian transition-colors"
            >
              {cat.name}
            </Link>
          ))}
          <Link to="/catalogo?promocoes=true" className="text-gold-dark hover:text-gold transition-colors">
            Promoções
          </Link>
        </nav>

        <div className="flex items-center gap-1 sm:gap-3">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="p-2 text-obsidian hover:text-gold transition-colors"
            aria-label="Pesquisar produtos"
          >
            <Search className="w-5 h-5" />
          </button>

          <Link
            to="/favoritos"
            className="relative p-2 text-obsidian hover:text-gold transition-colors"
            aria-label="Favoritos"
          >
            <Heart className="w-5 h-5" />
            {favorites.length > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-gold text-white text-[10px] font-bold flex items-center justify-center">
                {favorites.length}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative p-2 text-obsidian hover:text-gold transition-colors"
            aria-label="Carrinho de compras"
          >
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-obsidian text-gold-light text-[10px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Gaveta mobile */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-stone-200 bg-white px-5 py-5 space-y-4 animate-fadeUp">
          <div className="flex flex-col space-y-3 text-sm font-medium text-obsidian">
            <Link
              to="/catalogo"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 border-b border-stone-100"
            >
              Todo o Catálogo
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/catalogo?categoria=${encodeURIComponent(cat.id)}`}
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 border-b border-stone-100 flex justify-between items-center"
              >
                <span>{cat.name}</span>
                <span className="text-xs text-stone-400">Ver</span>
              </Link>
            ))}
            <Link
              to="/catalogo?promocoes=true"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 text-gold-dark font-semibold"
            >
              Campanhas & Promoções
            </Link>
            <Link
              to="/info/entregas"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 text-stone-600"
            >
              Entregas & Garantias
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
