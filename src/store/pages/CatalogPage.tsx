import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { getAvailableStock } from '@shared/format';
import { resolveProductPrice } from '@shared/promotions';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export function CatalogPage() {
  const { products, categories, brands, promotions } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const q = searchParams.get('q') || '';
  const selectedCategory = searchParams.get('categoria') || '';
  const selectedBrand = searchParams.get('marca') || '';
  const selectedCollection = searchParams.get('colecao') || '';
  const selectedGender = searchParams.get('genero') || '';
  const selectedColor = searchParams.get('cor') || '';
  const selectedMaterial = searchParams.get('material') || '';
  const onlyAvailable = searchParams.get('disponivel') === 'true';
  const onlyPromos = searchParams.get('promocoes') === 'true';
  const onlyNew = searchParams.get('novidades') === 'true';
  const maxPrice = Number(searchParams.get('precoMax') || 0);
  const sortBy = searchParams.get('ordenar') || 'recentes';

  const setFilter = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(key);
    else next.set(key, value);
    setPage(1);
    setSearchParams(next);
  };

  const clearAll = () => {
    setPage(1);
    setSearchParams({});
  };

  const availableColors = useMemo(
    () => Array.from(new Set(products.flatMap((p) => p.colors || []))).sort(),
    [products],
  );
  const availableMaterials = useMemo(
    () => Array.from(new Set(products.map((p) => p.material).filter(Boolean))).sort(),
    [products],
  );

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = products.filter((p) => {
      if (term) {
        const specs = Object.values(p.specs || {}).join(' ').toLowerCase();
        const hit =
          p.name.toLowerCase().includes(term) ||
          p.brandName.toLowerCase().includes(term) ||
          p.categoryName.toLowerCase().includes(term) ||
          p.sku.toLowerCase().includes(term) ||
          p.material.toLowerCase().includes(term) ||
          specs.includes(term);
        if (!hit) return false;
      }
      if (selectedCategory && p.categoryId !== selectedCategory) return false;
      if (selectedBrand && p.brandId !== selectedBrand) return false;
      if (
        selectedCollection &&
        p.collectionId !== selectedCollection &&
        p.collectionName?.toLowerCase() !== selectedCollection.toLowerCase()
      ) {
        return false;
      }
      if (selectedGender && p.gender !== selectedGender) return false;
      if (selectedColor && !(p.colors || []).includes(selectedColor)) return false;
      if (selectedMaterial && p.material !== selectedMaterial) return false;
      if (onlyAvailable && getAvailableStock(p) <= 0) return false;
      if (onlyNew && !p.isNew) return false;

      const pricing = resolveProductPrice(p, promotions);
      if (onlyPromos && !pricing.hasDiscount) return false;
      if (maxPrice > 0 && pricing.finalPrice > maxPrice) return false;

      return true;
    });

    list.sort((a, b) => {
      const priceA = resolveProductPrice(a, promotions).finalPrice;
      const priceB = resolveProductPrice(b, promotions).finalPrice;
      if (sortBy === 'preco_asc') return priceA - priceB;
      if (sortBy === 'preco_desc') return priceB - priceA;
      if (sortBy === 'popularidade') return (b.salesCount || 0) - (a.salesCount || 0);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return list;
  }, [
    products,
    promotions,
    q,
    selectedCategory,
    selectedBrand,
    selectedCollection,
    selectedGender,
    selectedColor,
    selectedMaterial,
    onlyAvailable,
    onlyPromos,
    onlyNew,
    maxPrice,
    sortBy,
  ]);

  const visibleProducts = filtered.slice(0, page * pageSize);

  const filterPanel = (
    <div className="space-y-6 text-xs">
      <div className="flex items-center justify-between">
        <h3 className="font-bold uppercase tracking-[0.16em] text-obsidian">Filtros</h3>
        <button
          type="button"
          onClick={clearAll}
          className="text-gold-dark hover:underline font-medium"
        >
          Limpar tudo
        </button>
      </div>

      <div>
        <label className="block font-semibold uppercase tracking-wider text-stone-500 mb-2">
          Pesquisa rápida
        </label>
        <input
          type="search"
          value={q}
          onChange={(e) => setFilter('q', e.target.value || null)}
          placeholder="Nome, marca, ref..."
          className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white outline-none focus:border-gold"
        />
      </div>

      <div>
        <p className="font-semibold uppercase tracking-wider text-stone-500 mb-2">Categoria</p>
        <div className="space-y-1.5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() =>
                setFilter('categoria', selectedCategory === cat.id ? null : cat.id)
              }
              className={`w-full text-left px-3 py-1.5 rounded-lg transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-obsidian text-white font-semibold'
                  : 'hover:bg-stone-100 text-stone-700'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="font-semibold uppercase tracking-wider text-stone-500 mb-2">Marca</p>
        <select
          value={selectedBrand}
          onChange={(e) => setFilter('marca', e.target.value || null)}
          className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white outline-none"
        >
          <option value="">Todas as marcas</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <p className="font-semibold uppercase tracking-wider text-stone-500 mb-2">Género</p>
        <div className="flex flex-wrap gap-1.5">
          {(['masculino', 'feminino', 'unissexo'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setFilter('genero', selectedGender === g ? null : g)}
              className={`px-3 py-1.5 rounded-full border capitalize ${
                selectedGender === g
                  ? 'bg-obsidian text-white border-obsidian'
                  : 'border-stone-300 text-stone-700'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="font-semibold uppercase tracking-wider text-stone-500 mb-2">Cor</p>
        <div className="flex flex-wrap gap-1.5">
          {availableColors.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilter('cor', selectedColor === c ? null : c)}
              className={`px-2.5 py-1 rounded-full border ${
                selectedColor === c
                  ? 'bg-gold text-obsidian border-gold font-semibold'
                  : 'border-stone-300 text-stone-700'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="font-semibold uppercase tracking-wider text-stone-500 mb-2">Material</p>
        <select
          value={selectedMaterial}
          onChange={(e) => setFilter('material', e.target.value || null)}
          className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white outline-none"
        >
          <option value="">Todos os materiais</option>
          {availableMaterials.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div>
        <p className="font-semibold uppercase tracking-wider text-stone-500 mb-2">
          Preço Máximo ({maxPrice > 0 ? `${maxPrice} MT` : 'Sem limite'})
        </p>
        <input
          type="range"
          min={0}
          max={25000}
          step={500}
          value={maxPrice}
          onChange={(e) =>
            setFilter('precoMax', Number(e.target.value) > 0 ? e.target.value : null)
          }
          className="w-full accent-gold"
        />
      </div>

      <div className="space-y-2 pt-2 border-t border-stone-200">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setFilter('disponivel', e.target.checked ? 'true' : null)}
            className="rounded accent-obsidian"
          />
          <span>Apenas em stock</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyPromos}
            onChange={(e) => setFilter('promocoes', e.target.checked ? 'true' : null)}
            className="rounded accent-obsidian"
          />
          <span>Em promoção</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyNew}
            onChange={(e) => setFilter('novidades', e.target.checked ? 'true' : null)}
            className="rounded accent-obsidian"
          />
          <span>Apenas novidades</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-gold-dark">
            Catálogo Oficial
          </p>
          <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-obsidian mt-1">
            Relógios & Acessórios
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            {filtered.length} artigo(s) encontrado(s)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 bg-white text-xs font-semibold"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filtros
          </button>

          <select
            value={sortBy}
            onChange={(e) => setFilter('ordenar', e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-stone-300 bg-white text-xs font-semibold outline-none"
          >
            <option value="recentes">Mais recentes</option>
            <option value="popularidade">Mais populares</option>
            <option value="preco_asc">Preço crescente</option>
            <option value="preco_desc">Preço decrescente</option>
          </select>
        </div>
      </div>

      <div className="mt-8 grid lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3 bg-white p-6 rounded-2xl border border-stone-200/80 h-fit sticky top-24">
          {filterPanel}
        </aside>

        <div className="lg:col-span-9">
          {visibleProducts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center space-y-3">
              <p className="font-editorial text-2xl text-obsidian">Nenhum artigo corresponde</p>
              <p className="text-xs text-stone-500">
                Experimente ajustar os filtros ou limpar a pesquisa.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="px-6 py-2.5 rounded-full bg-obsidian text-white text-xs font-semibold uppercase tracking-wider"
              >
                Ver todo o catálogo
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
                {visibleProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {visibleProducts.length < filtered.length && (
                <div className="mt-10 text-center">
                  <button
                    type="button"
                    onClick={() => setPage((p) => p + 1)}
                    className="px-8 py-3.5 rounded-full border border-obsidian text-obsidian hover:bg-obsidian hover:text-white text-xs font-semibold uppercase tracking-[0.16em] transition-colors"
                  >
                    Carregar mais artigos
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Gaveta de filtros mobile */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 lg:hidden flex">
          <div className="bg-white w-80 max-w-full h-full p-6 overflow-y-auto">
            <div className="flex justify-end mb-4">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-2 rounded-full bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
