import { useState } from 'react';
import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Edit2, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { db } from '@shared/firebase';
import { formatPrice, getAvailableStock } from '@shared/format';
import { getMediaUrl, getPrimaryProductMedia } from '@shared/media';
import type { Product } from '@shared/types';
import { useAdmin } from '../context/AdminContext';
import { ProductEditorModal } from '../components/ProductEditorModal';

export function ProductsPage() {
  const { products, settings } = useAdmin();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [query, setQuery] = useState('');

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.sku.toLowerCase().includes(query.toLowerCase()) ||
      p.brandName.toLowerCase().includes(query.toLowerCase()),
  );

  const togglePublish = async (product: Product) => {
    if (!db) return;
    await updateDoc(doc(db, 'products', product.id), {
      published: !product.published,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDelete = async (product: Product) => {
    if (!db) return;
    if (!window.confirm(`Eliminar definitivamente "${product.name}"?`)) return;
    await deleteDoc(doc(db, 'products', product.id));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-white">Catálogo de Produtos</h1>
          <p className="text-xs text-stone-400">{products.length} artigo(s) registado(s)</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-gold text-obsidian text-xs font-bold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Novo Produto
        </button>
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Filtrar por nome, marca ou referência SKU..."
        className="w-full max-w-md bg-[#18181C] border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white outline-none focus:border-gold"
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((p) => {
          const avail = getAvailableStock(p);
          return (
            <div
              key={p.id}
              className="bg-[#18181C] border border-white/10 rounded-2xl p-4 flex gap-3.5 items-start"
            >
              <img
                src={getMediaUrl(getPrimaryProductMedia(p), { width: 180 })}
                alt={p.name}
                className="w-16 h-20 rounded-xl object-cover bg-black/50 shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-[10px] uppercase tracking-wider text-stone-400">
                  {p.brandName} • {p.sku}
                </p>
                <p className="text-sm font-semibold text-white truncate">{p.name}</p>
                <p className="text-xs font-bold text-gold-light">
                  {formatPrice(p.promoPrice || p.price, settings.currency)}
                </p>
                <p className="text-[11px] text-stone-400">
                  Disp.: <strong className="text-white">{avail}</strong> • Reservado:{' '}
                  {p.reservedStock || 0}
                </p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(p);
                      setModalOpen(true);
                    }}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-gold hover:text-obsidian text-white"
                    title="Editar"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePublish(p)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-stone-200"
                    title={p.published ? 'Ocultar da loja' : 'Publicar na loja'}
                  >
                    {p.published ? <Eye className="w-3.5 h-3.5 text-emerald-400" /> : <EyeOff className="w-3.5 h-3.5 text-stone-400" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-red-500/20 text-red-400"
                    title="Eliminar"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <ProductEditorModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingProduct={editing}
      />
    </div>
  );
}
