import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { formatDateTime, getAvailableStock } from '@shared/format';
import { useAdmin } from '../context/AdminContext';

export function StockPage() {
  const { products, stockMovements, authedFetch } = useAdmin();
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [mode, setMode] = useState<'add' | 'remove' | 'set'>('add');
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState('');

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) return;
    setFeedback('');
    const res = await authedFetch('/api/admin/stock/adjust', {
      method: 'POST',
      body: JSON.stringify({
        productId: selectedProductId,
        variantId: selectedVariantId || undefined,
        mode,
        quantity: Number(quantity),
        reason,
      }),
    });
    const data = await res.json();
    if (!res.ok) setFeedback(data.error || 'Erro ao ajustar stock.');
    else setFeedback(`Stock actualizado para ${data.stock} unidade(s).`);
  };

  const handleExpireReservations = async () => {
    const res = await authedFetch('/api/admin/reservations/expire', { method: 'POST' });
    const data = await res.json();
    setFeedback(`Reservas expiradas libertadas: ${data.releasedCount ?? 0}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-white">Gestão de Stock</h1>
          <p className="text-xs text-stone-400">
            Reservas transaccionais, ajustes por variante e histórico de movimentos
          </p>
        </div>
        <button
          type="button"
          onClick={handleExpireReservations}
          className="px-4 py-2 rounded-xl border border-white/15 hover:border-gold text-xs text-stone-200 flex items-center gap-2"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Libertar Reservas Expiradas
        </button>
      </div>

      <form
        onSubmit={handleAdjust}
        className="bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-4 text-xs"
      >
        <h2 className="text-sm font-semibold text-white">Movimento / Ajuste Manual de Stock</h2>
        <div className="grid sm:grid-cols-4 gap-3">
          <select
            required
            value={selectedProductId}
            onChange={(e) => {
              setSelectedProductId(e.target.value);
              setSelectedVariantId('');
            }}
            className="bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
          >
            <option value="">Seleccionar Produto...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (Disp: {getAvailableStock(p)})
              </option>
            ))}
          </select>

          {selectedProduct && selectedProduct.variants?.length > 0 && (
            <select
              value={selectedVariantId}
              onChange={(e) => setSelectedVariantId(e.target.value)}
              className="bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
            >
              <option value="">Seleccionar Variante...</option>
              {selectedProduct.variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} (Stock: {v.stock})
                </option>
              ))}
            </select>
          )}

          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as 'add' | 'remove' | 'set')}
            className="bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
          >
            <option value="add">Adicionar unidades (+)</option>
            <option value="remove">Reduzir unidades (-)</option>
            <option value="set">Definir total exacto (=)</option>
          </select>

          <input
            type="number"
            min={0}
            required
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            className="bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Motivo (ex: Reposição de fornecedor, contagem física)"
            className="flex-1 min-w-[220px] bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gold text-obsidian font-bold"
          >
            Aplicar Movimento
          </button>
        </div>

        {feedback && <p className="text-gold-light font-medium">{feedback}</p>}
      </form>

      {/* Tabela resumo de stock actual */}
      <div className="bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-white">Situação Actual de Inventário</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {products.map((p) => {
            const avail = getAvailableStock(p);
            return (
              <div key={p.id} className="bg-black/40 border border-white/10 rounded-xl p-3 flex justify-between items-center">
                <div className="min-w-0 pr-2">
                  <p className="font-semibold text-white truncate">{p.name}</p>
                  <p className="text-stone-400">
                    Físico: {p.stock} • Reservado: {p.reservedStock || 0}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full font-bold ${
                    avail <= 0
                      ? 'bg-red-500/20 text-red-300'
                      : avail <= (p.lowStockThreshold || 3)
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {avail} disp.
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Histórico de movimentos */}
      <div className="bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-white">Histórico de Movimentos</h2>
        <div className="space-y-2 max-h-80 overflow-y-auto text-xs">
          {stockMovements.map((m) => (
            <div
              key={m.id}
              className="flex flex-wrap justify-between gap-2 bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5"
            >
              <div>
                <p className="text-white font-semibold">
                  {m.productName} {m.variantName ? `(${m.variantName})` : ''}
                </p>
                <p className="text-stone-400">
                  {m.type.toUpperCase()} • {m.reason} ({m.by})
                </p>
              </div>
              <div className="text-right">
                <p className={m.quantityDelta >= 0 ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                  {m.quantityDelta >= 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                </p>
                <p className="text-[10px] text-stone-500">{formatDateTime(m.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
