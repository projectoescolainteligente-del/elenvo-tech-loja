import { Link, useLocation } from 'react-router-dom';
import { Grid, Heart, Home, Search, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';

export function MobileBottomNav() {
  const { pathname } = useLocation();
  const { cartCount, favorites, setIsCartOpen, setIsSearchOpen } = useCart();

  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 px-2 pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 h-16 items-center">
        <Link
          to="/"
          className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold ${
            pathname === '/' ? 'text-obsidian' : 'text-stone-500'
          }`}
        >
          <Home className={`w-5 h-5 ${pathname === '/' ? 'text-gold-dark' : ''}`} />
          <span>Início</span>
        </Link>

        <Link
          to="/catalogo"
          className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold ${
            pathname.startsWith('/catalogo') ? 'text-obsidian' : 'text-stone-500'
          }`}
        >
          <Grid className={`w-5 h-5 ${pathname.startsWith('/catalogo') ? 'text-gold-dark' : ''}`} />
          <span>Catálogo</span>
        </Link>

        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          className="flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-stone-500"
        >
          <Search className="w-5 h-5" />
          <span>Pesquisa</span>
        </button>

        <Link
          to="/favoritos"
          className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-semibold ${
            pathname === '/favoritos' ? 'text-obsidian' : 'text-stone-500'
          }`}
        >
          <Heart className={`w-5 h-5 ${pathname === '/favoritos' ? 'text-gold-dark' : ''}`} />
          <span>Favoritos</span>
          {favorites.length > 0 && (
            <span className="absolute top-1.5 right-4 w-4 h-4 rounded-full bg-gold text-white text-[9px] font-bold flex items-center justify-center">
              {favorites.length}
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="relative flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-stone-500"
        >
          <ShoppingBag className="w-5 h-5" />
          <span>Carrinho</span>
          {cartCount > 0 && (
            <span className="absolute top-1.5 right-3.5 w-4 h-4 rounded-full bg-obsidian text-gold-light text-[9px] font-bold flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </button>
      </div>
    </nav>
  );
}
