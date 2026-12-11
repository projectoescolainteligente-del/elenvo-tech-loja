import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  DollarSign,
  PackageX,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import { formatPrice, getAvailableStock, ORDER_STATUS_LABELS } from '@shared/format';
import { useAdmin } from '../context/AdminContext';

export function DashboardPage() {
  const { orders, products, settings } = useAdmin();

  const metrics = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);

    const todayOrders = orders.filter((o) => o.createdAt.startsWith(todayStr));
    const pendingOrders = orders.filter(
      (o) => o.status === 'nova_encomenda' || o.status === 'pendente',
    );
    const confirmedOrders = orders.filter((o) =>
      ['confirmada', 'em_preparacao', 'em_distribuicao'].includes(o.status),
    );
    const deliveredOrders = orders.filter((o) => o.status === 'entregue');
    const cancelledOrders = orders.filter((o) => o.status === 'cancelada');
    const pendingPayments = orders.filter(
      (o) => o.status !== 'cancelada' && (o.paymentStatus === 'pendente' || o.paymentStatus === 'pago_parcialmente'),
    );

    // Separação rigorosa entre encomendas recebidas e vendas efectivamente realizadas
    const totalReceivedValue = orders
      .filter((o) => o.status !== 'cancelada')
      .reduce((s, o) => s + (o.total || 0), 0);

    const confirmedSalesValue = orders
      .filter((o) => o.status !== 'cancelada' && (o.paymentStatus === 'pago' || o.status === 'entregue'))
      .reduce((s, o) => s + (o.total || 0), 0);

    const availableProducts = products.filter((p) => getAvailableStock(p) > 0);
    const outOfStockProducts = products.filter((p) => getAvailableStock(p) <= 0);
    const lowStockProducts = products.filter((p) => {
      const av = getAvailableStock(p);
      return av > 0 && av <= (p.lowStockThreshold || 3);
    });

    const topSellers = [...products]
      .sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0))
      .slice(0, 5);

    // Série dos últimos 7 dias para gráfico de barras
    const last7Days: Array<{ label: string; received: number; confirmed: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86_400_000);
      const isoDay = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString('pt-MZ', { weekday: 'short' });
      const dayOrders = orders.filter((o) => o.createdAt.startsWith(isoDay) && o.status !== 'cancelada');
      last7Days.push({
        label: dayLabel,
        received: dayOrders.reduce((s, o) => s + (o.total || 0), 0),
        confirmed: dayOrders
          .filter((o) => o.paymentStatus === 'pago' || o.status === 'entregue')
          .reduce((s, o) => s + (o.total || 0), 0),
      });
    }

    return {
      todayCount: todayOrders.length,
      pendingCount: pendingOrders.length,
      confirmedCount: confirmedOrders.length,
      deliveredCount: deliveredOrders.length,
      cancelledCount: cancelledOrders.length,
      pendingPaymentsCount: pendingPayments.length,
      totalReceivedValue,
      confirmedSalesValue,
      availableCount: availableProducts.length,
      outOfStockCount: outOfStockProducts.length,
      lowStockCount: lowStockProducts.length,
      topSellers,
      last7Days,
    };
  }, [orders, products]);

  const maxDayVal = Math.max(
    1,
    ...metrics.last7Days.map((d) => Math.max(d.received, d.confirmed)),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-white">Dashboard Comercial</h1>
          <p className="text-xs text-stone-400">
            Resumo operacional em tempo real • {settings.storeName}
          </p>
        </div>
        <Link
          to="/admin/encomendas"
          className="px-4 py-2 rounded-xl bg-gold text-obsidian text-xs font-bold flex items-center gap-1.5"
        >
          Ver Encomendas <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Separação clara: Encomendas Recebidas vs Vendas Confirmadas */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-400">
            <span>Vendas Confirmadas / Pagas</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400">
            {formatPrice(metrics.confirmedSalesValue, settings.currency)}
          </p>
          <p className="text-[11px] text-stone-500">Valor efectivamente realizado</p>
        </div>

        <div className="bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-400">
            <span>Valor de Encomendas Recebidas</span>
            <TrendingUp className="w-4 h-4 text-gold" />
          </div>
          <p className="text-2xl font-bold text-gold-light">
            {formatPrice(metrics.totalReceivedValue, settings.currency)}
          </p>
          <p className="text-[11px] text-stone-500">Total bruto pedido (excl. canceladas)</p>
        </div>

        <div className="bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-400">
            <span>Encomendas Hoje / Pendentes</span>
            <ShoppingCart className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-white">
            {metrics.todayCount} <span className="text-sm font-normal text-stone-400">hoje</span> ·{' '}
            <span className="text-amber-400">{metrics.pendingCount}</span>{' '}
            <span className="text-sm font-normal text-stone-400">pend.</span>
          </p>
          <p className="text-[11px] text-stone-500">
            {metrics.pendingPaymentsCount} com pagamento pendente
          </p>
        </div>

        <div className="bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-400">
            <span>Inventário & Stock</span>
            <AlertTriangle className="w-4 h-4 text-red-400" />
          </div>
          <p className="text-2xl font-bold text-white">
            {metrics.availableCount}{' '}
            <span className="text-xs font-normal text-stone-400">disp.</span>
          </p>
          <p className="text-[11px] text-stone-400">
            <span className="text-amber-400">{metrics.lowStockCount} stock reduzido</span> •{' '}
            <span className="text-red-400">{metrics.outOfStockCount} esgotados</span>
          </p>
        </div>
      </div>

      {/* Estados das Encomendas */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Confirmadas / Em curso', value: metrics.confirmedCount, icon: Clock, cls: 'text-sky-400' },
          { label: 'Entregues', value: metrics.deliveredCount, icon: CheckCircle2, cls: 'text-emerald-400' },
          { label: 'Pagamentos Pendentes', value: metrics.pendingPaymentsCount, icon: DollarSign, cls: 'text-amber-400' },
          { label: 'Canceladas', value: metrics.cancelledCount, icon: PackageX, cls: 'text-red-400' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-[#18181C] border border-white/10 rounded-2xl p-4 flex items-center gap-3">
              <Icon className={`w-5 h-5 ${card.cls} shrink-0`} />
              <div>
                <p className="text-xl font-bold text-white">{card.value}</p>
                <p className="text-[11px] text-stone-400">{card.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Gráfico últimos 7 dias + Produtos mais vendidos */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              Desempenho Últimos 7 Dias (Recebido vs Confirmado)
            </h2>
            <div className="flex gap-3 text-[10px]">
              <span className="flex items-center gap-1 text-gold-light">
                <span className="w-2.5 h-2.5 rounded-sm bg-gold inline-block" /> Recebido
              </span>
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Confirmado
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
            {metrics.last7Days.map((day, idx) => (
              <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end">
                <div className="w-full flex items-end justify-center gap-1 h-32">
                  <div
                    className="w-3 bg-gold/85 rounded-t"
                    style={{ height: `${Math.max(4, (day.received / maxDayVal) * 100)}%` }}
                    title={`Recebido: ${formatPrice(day.received, settings.currency)}`}
                  />
                  <div
                    className="w-3 bg-emerald-500 rounded-t"
                    style={{ height: `${Math.max(4, (day.confirmed / maxDayVal) * 100)}%` }}
                    title={`Confirmado: ${formatPrice(day.confirmed, settings.currency)}`}
                  />
                </div>
                <span className="text-[10px] text-stone-400 capitalize">{day.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-white">Produtos Mais Vendidos</h2>
          {metrics.topSellers.length === 0 ? (
            <p className="text-xs text-stone-500">Sem produtos registados ainda.</p>
          ) : (
            <div className="space-y-2.5">
              {metrics.topSellers.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{p.name}</p>
                    <p className="text-stone-400">{p.salesCount || 0} vendido(s)</p>
                  </div>
                  <span className="font-bold text-gold-light shrink-0">
                    {formatPrice(p.price, settings.currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Últimas encomendas em tempo real */}
      <div className="bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Encomendas Recentes</h2>
          <Link to="/admin/encomendas" className="text-xs text-gold hover:underline">
            Gerir todas
          </Link>
        </div>
        <div className="space-y-2">
          {orders.slice(0, 5).map((o) => (
            <div
              key={o.id}
              className="flex flex-wrap items-center justify-between gap-2 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-xs"
            >
              <div>
                <p className="font-bold text-white">
                  {o.orderNumber} — <span className="font-normal text-stone-300">{o.customerPhone}</span>
                </p>
                <p className="text-stone-400">{o.customerLocation}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 rounded-full bg-white/10 text-stone-200">
                  {ORDER_STATUS_LABELS[o.status]}
                </span>
                <span className="font-bold text-gold-light">
                  {formatPrice(o.total, o.currency)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
