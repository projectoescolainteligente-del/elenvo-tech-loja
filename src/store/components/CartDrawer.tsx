import React, { useState } from 'react';
import { CheckCircle2, MapPin, Minus, Phone, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatPrice, isValidMozambiquePhone } from '@shared/format';
import { getMediaUrl, getPrimaryProductMedia } from '@shared/media';
import { submitOrder } from '@shared/storeService';
import type { Order } from '@shared/types';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';

export function CartDrawer() {
  const { settings } = useStore();
  const {
    detailedItems,
    isCartOpen,
    setIsCartOpen,
    subtotal,
    discountTotal,
    total,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<{ order: Order; message: string } | null>(null);

  if (!isCartOpen) return null;

  const handleClose = () => {
    setIsCartOpen(false);
    if (step === 'success') setStep('cart');
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isValidMozambiquePhone(phone)) {
      setError('Introduza um número de telefone válido de Moçambique.');
      return;
    }
    if (location.trim().length < 4) {
      setError('Indique a sua localização ou endereço de entrega.');
      return;
    }

    setSubmitting(true);
    try {
      const idempotencyKey = `cart_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const res = await submitOrder({
        customerPhone: phone,
        customerLocation: location,
        idempotencyKey,
        items: detailedItems.map((d) => ({
          productId: d.product.id,
          variantId: d.variant?.id,
          quantity: d.quantity,
        })),
      });
      clearCart();
      setConfirmed({ order: res.order, message: res.message });
      setStep('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registar encomenda.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end">
      <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl animate-fadeUp">
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-gold-dark" />
            <h2 className="font-editorial text-2xl font-semibold text-obsidian">
              {step === 'cart'
                ? 'O Seu Carrinho'
                : step === 'checkout'
                  ? 'Finalizar Encomenda'
                  : 'Encomenda Recebida'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-full hover:bg-stone-100 text-stone-600"
            aria-label="Fechar carrinho"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {step === 'success' && confirmed ? (
            <div className="text-center space-y-5 py-6">
              <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-stone-500">Referência</p>
                <p className="text-2xl font-bold text-obsidian mt-1">{confirmed.order.orderNumber}</p>
              </div>
              <p className="text-sm text-stone-700 bg-stoneSoft rounded-2xl p-4 leading-relaxed">
                {confirmed.message}
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="w-full bg-obsidian text-white hover:bg-gold hover:text-obsidian font-semibold text-xs uppercase tracking-[0.16em] py-3.5 rounded-xl transition-colors"
              >
                Continuar a Navegar
              </button>
            </div>
          ) : detailedItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
              <ShoppingBag className="w-12 h-12 text-stone-300" />
              <p className="font-editorial text-2xl text-obsidian">Carrinho vazio</p>
              <p className="text-xs text-stone-500 max-w-xs">
                Explore os nossos relógios e acessórios para adicionar artigos ao seu carrinho.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="mt-2 px-6 py-3 rounded-full bg-obsidian text-white text-xs font-semibold uppercase tracking-[0.14em]"
              >
                Explorar Catálogo
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-4">
              {detailedItems.map((item) => (
                <div
                  key={`${item.product.id}:${item.variant?.id || 'default'}`}
                  className="flex gap-3.5 pb-4 border-b border-stone-200/80"
                >
                  <img
                    src={getMediaUrl(getPrimaryProductMedia(item.product), { width: 200 })}
                    alt={item.product.name}
                    className="w-16 h-20 object-cover rounded-xl bg-stoneSoft"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] uppercase tracking-wider text-stone-500">
                      {item.product.brandName}
                    </p>
                    <p className="text-sm font-semibold text-obsidian truncate">
                      {item.product.name}
                    </p>
                    {item.variant && (
                      <p className="text-xs text-stone-500">{item.variant.name}</p>
                    )}

                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center border border-stone-300 rounded-lg">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.product.id, item.variant?.id, item.quantity - 1)
                          }
                          className="p-1.5 hover:bg-stone-100"
                          aria-label="Diminuir"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.product.id,
                              item.variant?.id,
                              Math.min(item.availableStock || 10, item.quantity + 1),
                            )
                          }
                          className="p-1.5 hover:bg-stone-100"
                          aria-label="Aumentar"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="text-sm font-bold text-obsidian">
                          {formatPrice(item.lineTotal, settings.currency)}
                        </p>
                        {item.discountAmount > 0 && (
                          <p className="text-[10px] text-emerald-700">
                            Poupa {formatPrice(item.discountAmount * item.quantity, settings.currency)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.product.id, item.variant?.id)}
                    className="p-1.5 text-stone-400 hover:text-red-600 self-start"
                    aria-label="Remover"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <form id="cart-checkout-form" onSubmit={handleCheckout} className="space-y-4">
              <div className="bg-stoneSoft rounded-2xl p-4 space-y-2 text-xs">
                <p className="font-semibold uppercase tracking-wider text-stone-600">
                  Resumo ({detailedItems.reduce((s, i) => s + i.quantity, 0)} artigos)
                </p>
                {detailedItems.map((i) => (
                  <div
                    key={`${i.product.id}:${i.variant?.id || 'd'}`}
                    className="flex justify-between text-stone-700"
                  >
                    <span className="truncate pr-2">
                      {i.quantity}× {i.product.name}
                    </span>
                    <strong className="shrink-0">
                      {formatPrice(i.lineTotal, settings.currency)}
                    </strong>
                  </div>
                ))}
              </div>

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
                    placeholder="Ex: 84 123 4567"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-stone-300 focus:border-gold outline-none text-sm"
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
                    rows={3}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Bairro, avenida/rua, número ou ponto de referência em Moçambique"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 focus:border-gold outline-none text-sm resize-none"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}
            </form>
          )}
        </div>

        {detailedItems.length > 0 && step !== 'success' && (
          <div className="p-6 border-t border-stone-200 bg-stoneSoft/60 space-y-3">
            <div className="space-y-1 text-xs text-stone-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal, settings.currency)}</span>
              </div>
              {discountTotal > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Descontos</span>
                  <span>−{formatPrice(discountTotal, settings.currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-obsidian pt-2 border-t border-stone-200">
                <span>Total</span>
                <span>{formatPrice(total, settings.currency)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full bg-obsidian hover:bg-gold hover:text-obsidian text-white font-semibold text-xs uppercase tracking-[0.16em] py-3.5 rounded-xl transition-colors"
                >
                  Finalizar Encomenda
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full text-xs font-semibold uppercase tracking-wider text-stone-600 py-2 hover:text-obsidian"
                >
                  Continuar a navegar
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3.5 rounded-xl border border-stone-300 text-xs font-semibold uppercase tracking-wider"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  form="cart-checkout-form"
                  disabled={submitting}
                  className="flex-1 bg-obsidian hover:bg-gold hover:text-obsidian disabled:opacity-50 text-white font-semibold text-xs uppercase tracking-[0.16em] py-3.5 rounded-xl transition-colors"
                >
                  {submitting ? 'A validar preços e stock...' : 'Confirmar Encomenda'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
