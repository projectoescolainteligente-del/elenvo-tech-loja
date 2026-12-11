import React, { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, Phone, ShieldCheck, X } from 'lucide-react';
import { formatPrice, isValidMozambiquePhone } from '@shared/format';
import { getMediaUrl, getPrimaryProductMedia } from '@shared/media';
import { resolveProductPrice } from '@shared/promotions';
import { submitOrder } from '@shared/storeService';
import type { Order } from '@shared/types';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';

export function QuickOrderModal() {
  const { promotions, settings } = useStore();
  const { quickOrderTarget, closeQuickOrder } = useCart();

  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [qty, setQty] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<{ order: Order; message: string } | null>(null);

  useEffect(() => {
    if (quickOrderTarget) {
      setQty(quickOrderTarget.quantity || 1);
      setError('');
      setConfirmed(null);
    }
  }, [quickOrderTarget]);

  if (!quickOrderTarget) return null;

  const { product, variant } = quickOrderTarget;
  const pricing = resolveProductPrice(product, promotions, variant);
  const total = pricing.finalPrice * qty;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isValidMozambiquePhone(phone)) {
      setError('Introduza um número de telefone válido (ex: 84 123 4567).');
      return;
    }
    if (location.trim().length < 4) {
      setError('Indique a localização ou endereço para entrega.');
      return;
    }

    setSubmitting(true);
    try {
      const idempotencyKey = `qo_${product.id}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const res = await submitOrder({
        customerPhone: phone,
        customerLocation: location,
        idempotencyKey,
        items: [{ productId: product.id, variantId: variant?.id, quantity: qty }],
      });
      setConfirmed({ order: res.order, message: res.message });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao confirmar encomenda.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-fadeUp max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-gold-dark">
              Encomenda Directa • Sem Conta
            </p>
            <h3 className="font-editorial text-2xl font-semibold text-obsidian">
              {confirmed ? 'Encomenda Confirmada' : 'Finalizar Encomenda Rápida'}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeQuickOrder}
            className="p-2 rounded-full hover:bg-stone-100 text-stone-600"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmed ? (
          <div className="p-6 sm:p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-stone-500">
                Referência da Encomenda
              </p>
              <p className="text-2xl font-bold text-obsidian mt-1">{confirmed.order.orderNumber}</p>
            </div>

            <p className="text-sm text-stone-700 leading-relaxed bg-stoneSoft rounded-2xl p-4">
              {confirmed.message}
            </p>

            <div className="text-left text-xs text-stone-600 bg-stone-50 rounded-xl p-4 space-y-1.5 border border-stone-200">
              <div className="flex justify-between">
                <span>Telefone:</span>
                <strong className="text-obsidian">{confirmed.order.customerPhone}</strong>
              </div>
              <div className="flex justify-between">
                <span>Localização:</span>
                <strong className="text-obsidian">{confirmed.order.customerLocation}</strong>
              </div>
              <div className="flex justify-between">
                <span>Total estimado:</span>
                <strong className="text-obsidian">
                  {formatPrice(confirmed.order.total, confirmed.order.currency)}
                </strong>
              </div>
            </div>

            <button
              type="button"
              onClick={closeQuickOrder}
              className="w-full bg-obsidian text-white hover:bg-gold hover:text-obsidian font-semibold text-xs uppercase tracking-[0.16em] py-3.5 rounded-xl transition-colors"
            >
              Continuar na Loja
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Resumo do artigo */}
            <div className="flex gap-4 items-center bg-stoneSoft p-3.5 rounded-2xl border border-stone-200/70">
              <img
                src={getMediaUrl(getPrimaryProductMedia(product), { width: 220, fmt: 'webp' })}
                alt={product.name}
                className="w-16 h-20 object-cover rounded-xl bg-white"
              />
              <div className="flex-1 min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-stone-500">
                  {product.brandName}
                </p>
                <p className="text-sm font-semibold text-obsidian truncate">{product.name}</p>
                {variant && <p className="text-xs text-stone-600">{variant.name}</p>}
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-sm font-bold text-obsidian">
                    {formatPrice(pricing.finalPrice, settings.currency)}
                  </span>
                  {pricing.hasDiscount && (
                    <span className="text-xs text-stone-400 line-through">
                      {formatPrice(pricing.originalPrice, settings.currency)}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center border border-stone-300 rounded-xl bg-white">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="px-2.5 py-1.5 text-sm font-bold"
                >
                  −
                </button>
                <span className="px-2 text-xs font-semibold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(10, q + 1))}
                  className="px-2.5 py-1.5 text-sm font-bold"
                >
                  +
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-obsidian mb-1.5">
                  Número de Telefone *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Ex: 84 123 4567 ou +258 84..."
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-stone-300 focus:border-gold focus:ring-2 focus:ring-gold/20 outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-obsidian mb-1.5">
                  Localização ou Endereço de Entrega *
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                  <textarea
                    required
                    rows={2}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Ex: Maputo, Bairro Sommerschield, Av. Kenneth Kaunda nº 120"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 focus:border-gold focus:ring-2 focus:ring-gold/20 outline-none text-sm resize-none"
                  />
                </div>
              </div>
            </div>

            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}

            <div className="pt-2 border-t border-stone-200 flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-stone-500">Total a confirmar</span>
              <span className="text-lg font-bold text-obsidian">
                {formatPrice(total, settings.currency)}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-obsidian hover:bg-gold hover:text-obsidian disabled:opacity-50 text-white font-semibold text-xs sm:text-sm uppercase tracking-[0.16em] py-4 rounded-xl transition-all shadow-lg"
            >
              {submitting ? 'A registar encomenda...' : 'Confirmar Encomenda'}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-stone-500">
              <ShieldCheck className="w-3.5 h-3.5 text-gold-dark" />
              Sem pagamento online automático • Confirmação por chamada antes da entrega
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
