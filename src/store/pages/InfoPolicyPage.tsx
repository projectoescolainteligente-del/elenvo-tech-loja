import { useParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export function InfoPolicyPage() {
  const { slug } = useParams();
  const { settings } = useStore();

  const map: Record<string, { title: string; body: string }> = {
    entregas: { title: 'Política de Entregas', body: settings.policies.delivery },
    trocas: { title: 'Política de Trocas e Devoluções', body: settings.policies.returns },
    privacidade: { title: 'Política de Privacidade', body: settings.policies.privacy },
  };

  if (slug === 'faq') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="font-editorial text-4xl font-semibold text-obsidian">
          Perguntas Frequentes
        </h1>
        <div className="space-y-4">
          {settings.policies.faq.map((item, idx) => (
            <div key={idx} className="bg-white rounded-2xl border border-stone-200 p-6">
              <h2 className="font-semibold text-obsidian text-base">{item.question}</h2>
              <p className="mt-2 text-sm text-stone-600 leading-relaxed">{item.answer}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const content = map[slug || 'entregas'] || map.entregas;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white rounded-3xl border border-stone-200 p-8 sm:p-10 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
          {settings.storeName}
        </p>
        <h1 className="font-editorial text-4xl font-semibold text-obsidian">{content.title}</h1>
        <p className="text-sm sm:text-base text-stone-600 leading-relaxed whitespace-pre-line">
          {content.body}
        </p>
      </div>
    </div>
  );
}
