import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Search } from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  formatDateTime,
  formatPrice,
} from '@shared/format';
import type { Order, OrderStatus } from '@shared/types';
import { useAdmin } from '../context/AdminContext';
import { OrderDetailModal } from '../components/OrderDetailModal';

export function OrdersPage() {
  const { orders } = useAdmin();
  const [searchParams, setSearchParams] = useSearchParams();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Abrir encomenda directamente quando clicada a partir de notificação push
  useEffect(() => {
    const orderId = searchParams.get('orderId');
    if (orderId && orders.length > 0) {
      const found = orders.find((o) => o.id === orderId);
      if (found) setSelectedOrder(found);
    }
  }, [searchParams, orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (q) {
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerPhone.toLowerCase().includes(q) ||
          o.customerLocation.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, statusFilter, query]);

  const closeModal = () => {
    setSelectedOrder(null);
    if (searchParams.has('orderId')) {
      searchParams.delete('orderId');
      setSearchParams(searchParams);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-editorial text-3xl font-semibold text-white">Gestão de Encomendas</h1>
        <p className="text-xs text-stone-400">
          Actualização em tempo real • {orders.length} encomenda(s) registada(s)
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pesquisar por número ENC-, telefone ou localização..."
            className="w-full bg-[#18181C] border border-white/15 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white outline-none focus:border-gold"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-[#18181C] border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white outline-none"
        >
          <option value="all">Todos os estados</option>
          {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((s) => (
            <option key={s} value={s}>
              {ORDER_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-[#18181C] border border-white/10 rounded-2xl p-10 text-center text-xs text-stone-400">
            Nenhuma encomenda encontrada para os critérios actuais.
          </div>
        ) : (
          filtered.map((order) => (
            <div
              key={order.id}
              onClick={() => setSelectedOrder(order)}
              className="bg-[#18181C] border border-white/10 hover:border-gold/60 rounded-2xl p-4 cursor-pointer transition-colors"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{order.orderNumber}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        order.status === 'nova_encomenda'
                          ? 'bg-gold text-obsidian'
                          : order.status === 'entregue'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : order.status === 'cancelada'
                              ? 'bg-red-500/20 text-red-300'
                              : 'bg-white/10 text-stone-200'
                      }`}
                    >
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-black/50 border border-white/10 text-stone-300">
                      Pag.: {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                    </span>
                  </div>
                  <p className="text-xs text-stone-300">
                    Tel: <strong>{order.customerPhone}</strong> • {order.customerLocation}
                  </p>
                  <p className="text-[11px] text-stone-500">
                    {order.items.map((i) => `${i.quantity}× ${i.productName}`).join(', ')} •{' '}
                    {formatDateTime(order.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-base font-bold text-gold-light">
                    {formatPrice(order.total, order.currency)}
                  </span>
                  <button
                    type="button"
                    className="p-2 rounded-xl bg-white/5 hover:bg-gold hover:text-obsidian text-stone-300"
                    aria-label="Ver detalhes"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <OrderDetailModal order={selectedOrder} onClose={closeModal} />
    </div>
  );
}
