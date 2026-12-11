import { useState } from 'react';
import { Check, Copy, ExternalLink, Phone, X } from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  formatDateTime,
  formatPrice,
} from '@shared/format';
import { getMediaUrl } from '@shared/media';
import type { Order, OrderStatus, PaymentStatus } from '@shared/types';
import { useAdmin } from '../context/AdminContext';

interface Props {
  order: Order | null;
  onClose: () => void;
}

export function OrderDetailModal({ order, onClose }: Props) {
  const { authedFetch } = useAdmin();
  const [status, setStatus] = useState<OrderStatus>(order?.status || 'nova_encomenda');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(
    order?.paymentStatus || 'pendente',
  );
  const [internalNotes, setInternalNotes] = useState(order?.internalNotes || '');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  if (!order) return null;

  const handleCopyPhone = async () => {
    await navigator.clipboard.writeText(order.customerPhone);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await authedFetch(`/api/admin/orders/${encodeURIComponent(order.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, paymentStatus, internalNotes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao actualizar encomenda.');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao guardar alterações.');
    } finally {
      setSaving(false);
    }
  };

  const cleanWaPhone = order.customerPhone.replace(/\D/g, '');
  const waNumber = cleanWaPhone.startsWith('258') ? cleanWaPhone : `258${cleanWaPhone}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="bg-[#18181C] border border-white/15 rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
              Detalhes da Encomenda
            </p>
            <h3 className="text-xl font-bold text-white">{order.orderNumber}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 text-stone-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm">
          {/* Cliente e Acções Directas */}
          <div className="bg-black/40 border border-white/10 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-stone-400">Telefone do Cliente</p>
                <p className="text-base font-bold text-white">{order.customerPhone}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`tel:${order.customerPhone}`}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Ligar
                </a>
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
                <a
                  href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                    `Olá! Da Elenvo Tech sobre a sua encomenda ${order.orderNumber}.`,
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl border border-white/15 hover:border-gold text-stone-200 text-xs font-semibold flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Contacto WhatsApp
                </a>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-white/10 text-xs">
              <div>
                <p className="text-stone-400">Localização / Entrega</p>
                <p className="text-white font-medium mt-0.5">{order.customerLocation}</p>
              </div>
              <div>
                <p className="text-stone-400">Data e Hora</p>
                <p className="text-white font-medium mt-0.5">{formatDateTime(order.createdAt)}</p>
              </div>
            </div>
          </div>

          {/* Produtos encomendados */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Produtos Encomendados
            </p>
            <div className="space-y-2">
              {order.items.map((item, i) => (
                <div
                  key={`${item.productId}-${i}`}
                  className="flex items-center gap-3 bg-black/40 border border-white/10 rounded-xl p-3"
                >
                  <img
                    src={getMediaUrl(item.image, { width: 160 })}
                    alt={item.productName}
                    className="w-12 h-14 rounded-lg object-cover bg-black/50"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{item.productName}</p>
                    <p className="text-xs text-stone-400">
                      Qtd: {item.quantity} {item.variantName ? `• ${item.variantName}` : ''} • Ref:{' '}
                      {item.sku}
                    </p>
                  </div>
                  <p className="text-sm font-bold text-gold-light">
                    {formatPrice(item.subtotal, order.currency)}
                  </p>
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center pt-2 px-1">
              <span className="text-xs text-stone-400">
                Estado do Stock:{' '}
                <strong className="text-stone-200 uppercase">{order.stockState}</strong>
              </span>
              <span className="text-lg font-bold text-white">
                Total: {formatPrice(order.total, order.currency)}
              </span>
            </div>
          </div>

          {/* Controlo de Estado & Pagamento */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
                Estado da Encomenda
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold"
              >
                {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {ORDER_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
                Estado do Pagamento
              </label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold"
              >
                {(Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]).map((p) => (
                  <option key={p} value={p}>
                    {PAYMENT_STATUS_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
              Observações Internas
            </label>
            <textarea
              rows={3}
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              placeholder="Registe detalhes de contacto, endereço exacto ou forma de pagamento combinada..."
              className="w-full bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold resize-none"
            />
          </div>

          {/* Histórico de Alterações */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-2">
              Histórico de Alterações
            </p>
            <div className="space-y-1.5 max-h-36 overflow-y-auto text-xs text-stone-400">
              {(order.history || []).map((h, idx) => (
                <div key={idx} className="flex justify-between gap-2 bg-black/30 px-3 py-2 rounded-lg">
                  <span>
                    <strong className="text-stone-200">{h.action}</strong> ({h.by})
                  </span>
                  <span className="shrink-0">{formatDateTime(h.at)}</span>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-300 bg-red-950/60 border border-red-500/40 rounded-xl p-3">
              {error}
            </p>
          )}
        </div>

        <div className="px-6 py-4 border-t border-white/10 bg-black/40 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-white/15 text-xs text-stone-300"
          >
            Fechar
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-5 py-2.5 rounded-xl bg-gold text-obsidian text-xs font-bold disabled:opacity-50"
          >
            {saving ? 'A guardar...' : 'Guardar Alterações'}
          </button>
        </div>
      </div>
    </div>
  );
}
