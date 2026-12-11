import { Download } from 'lucide-react';
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, formatPrice } from '@shared/format';
import { useAdmin } from '../context/AdminContext';

export function ReportsPage() {
  const { orders, settings } = useAdmin();

  const totalReceived = orders
    .filter((o) => o.status !== 'cancelada')
    .reduce((s, o) => s + (o.total || 0), 0);
  const confirmedPaid = orders
    .filter((o) => o.status !== 'cancelada' && (o.paymentStatus === 'pago' || o.status === 'entregue'))
    .reduce((s, o) => s + (o.total || 0), 0);

  const exportCsv = () => {
    const header = [
      'Numero',
      'Data',
      'Telefone',
      'Localizacao',
      'Estado',
      'Pagamento',
      'Total_MT',
    ].join(';');
    const rows = orders.map((o) =>
      [
        o.orderNumber,
        o.createdAt,
        o.customerPhone,
        `"${o.customerLocation.replace(/"/g, '""')}"`,
        ORDER_STATUS_LABELS[o.status],
        PAYMENT_STATUS_LABELS[o.paymentStatus],
        o.total,
      ].join(';'),
    );
    const blob = new Blob([`${header}\n${rows.join('\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `elenvo-relatorio-encomendas-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-white">Relatórios Comerciais</h1>
          <p className="text-xs text-stone-400">
            Separação entre encomendas recebidas e vendas efectivamente confirmadas
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="px-4 py-2.5 rounded-xl bg-gold text-obsidian text-xs font-bold flex items-center gap-1.5"
        >
          <Download className="w-4 h-4" />
          Exportar CSV
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-[#18181C] border border-white/10 rounded-2xl p-5">
          <p className="text-xs text-stone-400">Total Encomendas Recebidas</p>
          <p className="text-2xl font-bold text-gold-light mt-1">
            {formatPrice(totalReceived, settings.currency)}
          </p>
        </div>
        <div className="bg-[#18181C] border border-white/10 rounded-2xl p-5">
          <p className="text-xs text-stone-400">Vendas Realizadas (Pagas/Entregues)</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">
            {formatPrice(confirmedPaid, settings.currency)}
          </p>
        </div>
        <div className="bg-[#18181C] border border-white/10 rounded-2xl p-5">
          <p className="text-xs text-stone-400">Total de Encomendas</p>
          <p className="text-2xl font-bold text-white mt-1">{orders.length}</p>
        </div>
      </div>
    </div>
  );
}
