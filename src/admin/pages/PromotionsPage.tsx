import { useState } from 'react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { Plus, Trash2 } from 'lucide-react';
import { db } from '@shared/firebase';
import { isPromotionActive } from '@shared/promotions';
import type { DiscountType, Promotion, PromotionScope } from '@shared/types';
import { useAdmin } from '../context/AdminContext';

export function PromotionsPage() {
  const { promotions, products, categories, brands, collections } = useAdmin();
  const [title, setTitle] = useState('');
  const [scope, setScope] = useState<PromotionScope>('store');
  const [targetIds, setTargetIds] = useState<string[]>([]);
  const [discountType, setDiscountType] = useState<DiscountType>('percentage');
  const [discountValue, setDiscountValue] = useState(15);
  const [startAt, setStartAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [endAt, setEndAt] = useState(() =>
    new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 16),
  );

  const targetOptions =
    scope === 'product'
      ? products.map((p) => ({ id: p.id, name: p.name }))
      : scope === 'brand'
        ? brands.map((b) => ({ id: b.id, name: b.name }))
        : scope === 'category'
          ? categories.map((c) => ({ id: c.id, name: c.name }))
          : scope === 'collection'
            ? collections.map((c) => ({ id: c.id, name: c.name }))
            : [];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;
    const id = `promo_${Date.now()}`;
    const promo: Promotion = {
      id,
      title: title.trim(),
      scope,
      targetIds: scope === 'store' ? [] : targetIds,
      discountType,
      discountValue: Number(discountValue),
      startAt: new Date(startAt).toISOString(),
      endAt: new Date(endAt).toISOString(),
      active: true,
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'promotions', id), promo);
    setTitle('');
    setTargetIds([]);
  };

  const handleDelete = async (id: string) => {
    if (!db) return;
    await deleteDoc(doc(db, 'promotions', id));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl font-semibold text-white">Gestão de Promoções</h1>
        <p className="text-xs text-stone-400">
          Campanhas agendadas por produto, marca, categoria, colecção ou toda a loja
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-4 text-xs"
      >
        <div className="grid sm:grid-cols-3 gap-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nome da campanha (ex: Especial Fim de Semana)"
            className="bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
          />
          <select
            value={scope}
            onChange={(e) => {
              setScope(e.target.value as PromotionScope);
              setTargetIds([]);
            }}
            className="bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
          >
            <option value="store">Toda a loja</option>
            <option value="product">Produtos individuais</option>
            <option value="category">Categorias</option>
            <option value="brand">Marcas</option>
            <option value="collection">Colecções</option>
          </select>
          <div className="flex gap-2">
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as DiscountType)}
              className="bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
            >
              <option value="percentage">%</option>
              <option value="fixed">MT fixo</option>
            </select>
            <input
              type="number"
              min={1}
              required
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
              className="flex-1 bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
            />
          </div>
        </div>

        {targetOptions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {targetOptions.map((opt) => {
              const checked = targetIds.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setTargetIds((prev) =>
                      checked ? prev.filter((x) => x !== opt.id) : [...prev, opt.id],
                    )
                  }
                  className={`px-3 py-1.5 rounded-full border ${
                    checked
                      ? 'bg-gold text-obsidian border-gold font-semibold'
                      : 'border-white/15 text-stone-300'
                  }`}
                >
                  {opt.name}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-stone-400 mb-1">Início</label>
            <input
              type="datetime-local"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-stone-400 mb-1">Término</label>
            <input
              type="datetime-local"
              value={endAt}
              onChange={(e) => setEndAt(e.target.value)}
              className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-white"
            />
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-gold text-obsidian font-bold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Criar Campanha Promocional
        </button>
      </form>

      <div className="space-y-2.5">
        {promotions.map((p) => {
          const activeNow = isPromotionActive(p);
          return (
            <div
              key={p.id}
              className="bg-[#18181C] border border-white/10 rounded-2xl p-4 flex items-center justify-between gap-3 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-sm">{p.title}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      activeNow ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-stone-400'
                    }`}
                  >
                    {activeNow ? 'Activa Agora' : 'Agendada / Expirada'}
                  </span>
                </div>
                <p className="text-stone-400 mt-0.5">
                  Âmbito: {p.scope} • Desconto:{' '}
                  {p.discountType === 'percentage' ? `${p.discountValue}%` : `${p.discountValue} MT`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(p.id)}
                className="p-2 rounded-lg text-red-400 hover:bg-red-500/20"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
