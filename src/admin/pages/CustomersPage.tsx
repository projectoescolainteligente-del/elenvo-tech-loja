import { useMemo, useState } from 'react';
import { Phone, Search } from 'lucide-react';
import { formatDateTime, formatPrice } from '@shared/format';
import { useAdmin } from '../context/AdminContext';

export function CustomersPage() {
  const { orders, settings } = useAdmin();
  const [query, setQuery] = useState('');

  const customers = useMemo(() => {
    const map = new Map<
      string,
      {
        phone: string;
        locations: Set<string>;
        orderCount: number;
        totalSpent: number;
        lastOrderAt: string;
        orderNumbers: string[];
      }
    >();

    for (const o of orders) {
      const key = o.customerPhone;
      const existing = map.get(key) || {
        phone: key,
        locations: new Set<string>(),
        orderCount: 0,
        totalSpent: 0,
        lastOrderAt: o.createdAt,
        orderNumbers: [],
      };
      existing.locations.add(o.customerLocation);
      existing.orderCount += 1;
      if (o.status !== 'cancelada') existing.totalSpent += o.total || 0;
      if (o.createdAt > existing.lastOrderAt) existing.lastOrderAt = o.createdAt;
      existing.orderNumbers.push(o.orderNumber);
      map.set(key, existing);
    }

    const q = query.trim().toLowerCase();
    return Array.from(map.values())
      .filter(
        (c) =>
          !q ||
          c.phone.toLowerCase().includes(q) ||
          Array.from(c.locations).some((l) => l.toLowerCase().includes(q)),
      )
      .sort((a, b) => b.totalSpent - a.totalSpent);
  }, [orders, query]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-editorial text-3xl font-semibold text-white">
          Clientes e Histórico de Encomendas
        </h1>
        <p className="text-xs text-stone-400">
          {customers.length} contacto(s) identificado(s) a partir das encomendas
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Pesquisar por telefone ou localização..."
          className="w-full bg-[#18181C] border border-white/15 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white outline-none focus:border-gold"
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {customers.map((c) => (
          <div
            key={c.phone}
            className="bg-[#18181C] border border-white/10 rounded-2xl p-4 space-y-2.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <p className="text-base font-bold text-white">{c.phone}</p>
              <a
                href={`tel:${c.phone}`}
                className="px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-300 flex items-center gap-1"
              >
                <Phone className="w-3 h-3" /> Ligar
              </a>
            </div>
            <p className="text-stone-400">
              Endereços: {Array.from(c.locations).join(' • ')}
            </p>
            <div className="flex justify-between pt-2 border-t border-white/10">
              <span className="text-stone-300">
                {c.orderCount} encomenda(s) • Última: {formatDateTime(c.lastOrderAt)}
              </span>
              <strong className="text-gold-light">
                {formatPrice(c.totalSpent, settings.currency)}
              </strong>
            </div>
            <p className="text-[11px] text-stone-500 truncate">
              Refs: {c.orderNumbers.join(', ')}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
