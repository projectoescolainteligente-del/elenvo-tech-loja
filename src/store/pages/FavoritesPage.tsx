import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { ProductCard } from '../components/ProductCard';

export function FavoritesPage() {
  const { products } = useStore();
  const { favorites } = useCart();

  const favProducts = products.filter((p) => favorites.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-gold-dark">
        Lista Pessoal
      </p>
      <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-obsidian mt-1 mb-8">
        Os Seus Favoritos
      </h1>

      {favProducts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center space-y-4">
          <Heart className="w-10 h-10 text-stone-300 mx-auto" />
          <p className="font-editorial text-2xl text-obsidian">Ainda não guardou favoritos</p>
          <p className="text-xs text-stone-500">
            Toque no ícone de coração em qualquer relógio ou acessório para guardar aqui.
          </p>
          <Link
            to="/catalogo"
            className="inline-block px-6 py-3 rounded-full bg-obsidian text-white text-xs font-semibold uppercase tracking-widest"
          >
            Explorar Catálogo
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {favProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
