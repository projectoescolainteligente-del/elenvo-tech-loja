import { useEffect, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { Database, HardDrive, Save } from 'lucide-react';
import { db } from '@shared/firebase';
import type { CurrencyCode, MediaRef, StoreSettings } from '@shared/types';
import { useAdmin } from '../context/AdminContext';
import { GoogleDrivePickerModal } from '../components/GoogleDrivePickerModal';

export function SettingsPage() {
  const { settings, authedFetch } = useAdmin();
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [logoPickerOpen, setLogoPickerOpen] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;
    setSaving(true);
    setStatusMsg('');
    try {
      await setDoc(
        doc(db, 'settings', 'store'),
        { ...form, id: 'store', updatedAt: new Date().toISOString() },
        { merge: true },
      );
      setStatusMsg('Configurações da loja guardadas com sucesso!');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Erro ao guardar.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedDemo = async () => {
    setStatusMsg('A carregar dados demonstrativos iniciais no Firestore...');
    const res = await authedFetch('/api/admin/seed-demo', { method: 'POST' });
    const data = await res.json();
    if (!res.ok) setStatusMsg(data.error || 'Erro ao carregar seed.');
    else setStatusMsg(`Catálogo demonstrativo carregado (${data.counts?.products || 0} produtos).`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-white">
            Configurações Personalizáveis
          </h1>
          <p className="text-xs text-stone-400">
            Personalize nome, logótipo, cores, contactos, políticas e secções sem alterar código
          </p>
        </div>

        <button
          type="button"
          onClick={handleSeedDemo}
          className="px-4 py-2 rounded-xl border border-gold/40 text-gold-light text-xs font-semibold flex items-center gap-1.5"
        >
          <Database className="w-4 h-4" />
          Carregar Catálogo Demonstrativo
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        <div className="bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-white">Identidade Visual & Logótipo</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-stone-400 mb-1">Nome da Loja</label>
              <input
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Moeda</label>
              <select
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value as CurrencyCode })}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
              >
                <option value="MT">MT</option>
                <option value="MZN">MZN</option>
              </select>
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Expiração Reserva Stock (min)</label>
              <input
                type="number"
                min={5}
                value={form.reservationExpiryMinutes}
                onChange={(e) =>
                  setForm({ ...form, reservationExpiryMinutes: Number(e.target.value) })
                }
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(
              [
                ['Cor Principal', 'primary'],
                ['Cor Secundária', 'secondary'],
                ['Detalhes Dourados', 'accent'],
                ['Fundo Suave', 'surface'],
              ] as const
            ).map(([label, key]) => (
              <div key={key}>
                <label className="block text-stone-400 mb-1">{label}</label>
                <input
                  type="color"
                  value={form.colors[key]}
                  onChange={(e) =>
                    setForm({ ...form, colors: { ...form.colors, [key]: e.target.value } })
                  }
                  className="w-full h-10 rounded-xl bg-black/50 border border-white/15 p-1"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setLogoPickerOpen(true)}
            className="px-4 py-2 rounded-xl border border-gold/50 text-gold-light flex items-center gap-2"
          >
            <HardDrive className="w-4 h-4" />
            Alterar Logótipo no Google Drive
          </button>
        </div>

        <div className="bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-white">Contactos, Localização & Mensagens</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              value={form.contacts.phone}
              onChange={(e) =>
                setForm({ ...form, contacts: { ...form.contacts, phone: e.target.value } })
              }
              placeholder="Telefone"
              className="bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
            />
            <input
              value={form.contacts.email}
              onChange={(e) =>
                setForm({ ...form, contacts: { ...form.contacts, email: e.target.value } })
              }
              placeholder="E-mail"
              className="bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
            />
            <input
              value={form.businessHours}
              onChange={(e) => setForm({ ...form, businessHours: e.target.value })}
              placeholder="Horário de funcionamento"
              className="bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <input
              value={form.location.address}
              onChange={(e) =>
                setForm({ ...form, location: { ...form.location, address: e.target.value } })
              }
              placeholder="Endereço físico"
              className="bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
            />
            <input
              value={form.topBarMessages.join(' | ')}
              onChange={(e) =>
                setForm({
                  ...form,
                  topBarMessages: e.target.value
                    .split('|')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              placeholder="Mensagens da barra superior (separadas por | )"
              className="bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
            />
          </div>

          <textarea
            rows={2}
            value={form.deliveryInfo}
            onChange={(e) => setForm({ ...form, deliveryInfo: e.target.value })}
            placeholder="Informações de entrega"
            className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-white"
          />
        </div>

        <div className="bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-white">Secções da Página Inicial</h2>
          <div className="flex flex-wrap gap-4">
            {(
              [
                ['Barra Superior', 'showTopBar'],
                ['Banner Principal', 'showHero'],
                ['Categorias', 'showCategories'],
                ['Novidades', 'showNewArrivals'],
                ['Mais Vendidos', 'showBestSellers'],
                ['Promoções', 'showPromotions'],
                ['Colecções Exclusivas', 'showCollections'],
                ['Recomendados', 'showRecommended'],
                ['Sugestões de Presentes', 'showGiftSuggestions'],
                ['Em Destaque', 'showFeatured'],
              ] as const
            ).map(([label, key]) => (
              <label key={key} className="flex items-center gap-2 text-stone-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.sections[key]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      sections: { ...form.sections, [key]: e.target.checked },
                    })
                  }
                  className="accent-gold"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        {statusMsg && (
          <p className="text-gold-light bg-gold/10 border border-gold/30 rounded-xl p-3">
            {statusMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-gold text-obsidian font-bold flex items-center gap-2 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'A guardar...' : 'Guardar Todas as Configurações'}
        </button>
      </form>

      <GoogleDrivePickerModal
        open={logoPickerOpen}
        onClose={() => setLogoPickerOpen(false)}
        value={form.logo ? [form.logo] : []}
        onChange={(list: MediaRef[]) => setForm({ ...form, logo: list[0] })}
        multiple={false}
        defaultFolder="Identidade visual"
      />
    </div>
  );
}
