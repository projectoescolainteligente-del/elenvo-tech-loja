import { HeroBanner } from '../components/HeroBanner';
import { CategoryStrip } from '../components/CategoryStrip';
import { CommercialSections } from '../components/CommercialSections';
import { ShieldCheck, Truck, Award } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function HomePage() {
  const { loading } = useStore();

  return (
    <div>
      <HeroBanner />

      {/* Barra de confiança minimalista */}
      <section className="border-b border-stone-200/80 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm">
          <div className="flex items-center gap-3">
            <Truck className="w-5 h-5 text-gold-dark shrink-0" />
            <div>
              <p className="font-semibold text-obsidian">Entrega em Moçambique</p>
              <p className="text-xs text-stone-500">Maputo no mesmo dia • Envio nacional</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-gold-dark shrink-0" />
            <div>
              <p className="font-semibold text-obsidian">Encomenda Sem Burocracia</p>
              <p className="text-xs text-stone-500">Apenas telefone e localização</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Award className="w-5 h-5 text-gold-dark shrink-0" />
            <div>
              <p className="font-semibold text-obsidian">Garantia Oficial</p>
              <p className="text-xs text-stone-500">12 meses nos mecanismos de relojoaria</p>
            </div>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-80 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
      ) : (
        <>
          <CategoryStrip />
          <CommercialSections />
        </>
      )}
    </div>
  );
}
