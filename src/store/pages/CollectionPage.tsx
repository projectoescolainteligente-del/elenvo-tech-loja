import { useParams, Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export function CollectionPage() {
  const { slug } = useParams();
  const { collections, products } = useStore();

  const collection = collections.find((c) => c.slug === slug || c.id === slug);
  const items = products.filter(
    (p) => p.collectionId === collection?.id || p.collectionId === slug,
  );

  if (!collection) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-editorial text-3xl text-obsidian">Colecção não encontrada</h1>
        <Link
          to="/catalogo"
          className="inline-block px-6 py-3 rounded-full bg-obsidian text-white text-xs font-semibold uppercase tracking-widest"
        >
          Ver Catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="bg-obsidian text-white rounded-3xl p-8 sm:p-12 mb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          {collection.subtitle}
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl font-semibold mt-2">
          {collection.name}
        </h1>
        <p className="mt-3 text-sm text-stone-300 max-w-2xl">{collection.description}</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
