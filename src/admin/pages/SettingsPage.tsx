import { useEffect, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { Database, HardDrive, Palette, RotateCcw, Save } from 'lucide-react';
import { db } from '@shared/firebase';
import { DEFAULT_STORE_SETTINGS } from '@shared/demoData';
import { hexToHsl, hslToHex } from '@shared/theme';
import type { CurrencyCode, MediaRef, StoreSettings } from '@shared/types';
import { useAdmin } from '../context/AdminContext';
import { GoogleDrivePickerModal } from '../components/GoogleDrivePickerModal';

type ColorKey = keyof StoreSettings['colors'];

const COLOR_SLOTS: Array<{ key: ColorKey; label: string; hint: string }> = [
  {
    key: 'primary',
    label: 'Cor Principal',
    hint: 'Cabeçalho escuro, banners, rodapé, textos principais e botões',
  },
  {
    key: 'secondary',
    label: 'Fundo das Páginas',
    hint: 'Cor de fundo geral das páginas e barra de navegação',
  },
  {
    key: 'accent',
    label: 'Cor de Destaque',
    hint: 'Detalhes dourados/acento, etiquetas, ícones e realces',
  },
  {
    key: 'surface',
    label: 'Superfície & Cartões',
    hint: 'Fundos suaves de produtos, filtros e caixas de resumo',
  },
];

const THEME_PRESETS: Array<{
  name: string;
  colors: StoreSettings['colors'];
}> = [
  {
    name: 'Nocturne Ouro (Padrão)',
    colors: { primary: '#0A0A0B', secondary: '#FAFAF8', accent: '#C5A059', surface: '#F3F2EF' },
  },
  {
    name: 'Azul Safira Real',
    colors: { primary: '#0F2442', secondary: '#F8FAFC', accent: '#2563EB', surface: '#E8EEF5' },
  },
  {
    name: 'Esmeralda Imperial',
    colors: { primary: '#062C22', secondary: '#F6FBF9', accent: '#059669', surface: '#E4F1EC' },
  },
  {
    name: 'Borgonha & Champanhe',
    colors: { primary: '#3A0D1A', secondary: '#FDF9FA', accent: '#C58B59', surface: '#F5EAEE' },
  },
  {
    name: 'Roxo Ametista',
    colors: { primary: '#1E1136', secondary: '#FAF8FD', accent: '#8B5CF6', surface: '#EFEAF8' },
  },
  {
    name: 'Terracota & Areia',
    colors: { primary: '#2D1D16', secondary: '#FCF9F5', accent: '#C2592B', surface: '#F3EAE3' },
  },
  {
    name: 'Minimalista Puro',
    colors: { primary: '#111111', secondary: '#FFFFFF', accent: '#52525B', surface: '#F4F4F5' },
  },
  {
    name: 'Grafite & Cobre',
    colors: { primary: '#1F242D', secondary: '#F7F8FA', accent: '#D97706', surface: '#EAEDF2' },
  },
];

const SWATCH_PALETTE = [
  '#0A0A0B', '#1E293B', '#0F2442', '#062C22', '#3A0D1A', '#2D1D16',
  '#C5A059', '#D97706', '#E11D48', '#7C3AED', '#2563EB', '#059669',
  '#0891B2', '#65A30D', '#EA580C', '#DB2777', '#4F46E5', '#52525B',
  '#FFFFFF', '#FAFAF8', '#F3F2EF', '#E2E8F0', '#FEF3C7', '#FCE7F3',
];

export function SettingsPage() {
  const { settings, authedFetch } = useAdmin();
  const [form, setForm] = useState<StoreSettings>(settings);
  const [activeSlot, setActiveSlot] = useState<ColorKey>('primary');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [logoPickerOpen, setLogoPickerOpen] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const setColorValue = (key: ColorKey, hex: string) => {
    setForm((prev) => ({
      ...prev,
      colors: { ...prev.colors, [key]: hex },
    }));
  };

  const activeHex = form.colors[activeSlot] || '#0A0A0B';
  const activeHsl = hexToHsl(activeHex);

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
      setStatusMsg('Configurações e cores da loja guardadas! Já estão activas em todas as páginas da vitrine.');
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
            Personalize nome, logótipo, cores das páginas, contactos, políticas e secções sem alterar código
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
        <div className="bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Palette className="w-4 h-4 text-gold" />
              Identidade Visual, Cores da Loja & Logótipo
            </h2>
            <button
              type="button"
              onClick={() => setForm({ ...form, colors: { ...DEFAULT_STORE_SETTINGS.colors } })}
              className="text-[11px] text-stone-400 hover:text-gold flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Repor Cores Padrão
            </button>
          </div>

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

          {/* Predefinições rápidas de temas */}
          <div className="space-y-2">
            <p className="text-stone-400 font-semibold uppercase tracking-wider text-[10px]">
              Paletas Prontas (1 clique)
            </p>
            <div className="flex flex-wrap gap-2">
              {THEME_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => setForm({ ...form, colors: { ...preset.colors } })}
                  className="px-3 py-2 rounded-xl bg-black/50 border border-white/15 hover:border-gold flex items-center gap-2 text-stone-200 transition-colors"
                >
                  <span className="flex -space-x-1">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/30"
                      style={{ backgroundColor: preset.colors.primary }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/30"
                      style={{ backgroundColor: preset.colors.accent }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/30"
                      style={{ backgroundColor: preset.colors.secondary }}
                    />
                  </span>
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 4 Áreas de cor da loja + Selector Universal Livre */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {COLOR_SLOTS.map((slot) => {
              const selected = activeSlot === slot.key;
              const val = form.colors[slot.key];
              return (
                <div
                  key={slot.key}
                  onClick={() => setActiveSlot(slot.key)}
                  className={`rounded-2xl p-3 border cursor-pointer transition-all space-y-2 ${
                    selected
                      ? 'bg-gold/10 border-gold shadow-sm'
                      : 'bg-black/40 border-white/15 hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{slot.label}</span>
                    <label className="relative cursor-pointer" title="Abrir selector nativo de cor">
                      <input
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(val) ? val : '#0A0A0B'}
                        onChange={(e) => {
                          setActiveSlot(slot.key);
                          setColorValue(slot.key, e.target.value.toUpperCase());
                        }}
                        className="w-9 h-7 rounded-lg cursor-pointer bg-transparent border border-white/25 p-0.5"
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={val}
                    onFocus={() => setActiveSlot(slot.key)}
                    onChange={(e) => setColorValue(slot.key, e.target.value)}
                    placeholder="#000000"
                    className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 font-mono text-white uppercase outline-none focus:border-gold"
                  />
                  <p className="text-[10px] text-stone-400 leading-snug">{slot.hint}</p>
                </div>
              );
            })}
          </div>

          {/* Selector Espectro Completo (Matiz, Saturação, Luminosidade + 24 cores) */}
          <div className="grid lg:grid-cols-12 gap-5 bg-black/40 border border-white/10 rounded-2xl p-4">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-white">
                  Selector Livre de Espectro Total —{' '}
                  <span className="text-gold-light">
                    {COLOR_SLOTS.find((s) => s.key === activeSlot)?.label}
                  </span>
                </p>
                <span className="font-mono text-stone-300">{activeHex}</span>
              </div>

              <div className="space-y-2.5">
                <div>
                  <div className="flex justify-between text-[11px] text-stone-400 mb-1">
                    <span>Cor / Matiz (todas as cores do espectro)</span>
                    <span>{activeHsl.h}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={activeHsl.h}
                    onChange={(e) =>
                      setColorValue(
                        activeSlot,
                        hslToHex(Number(e.target.value), Math.max(25, activeHsl.s), activeHsl.l),
                      )
                    }
                    className="w-full h-3 rounded-full appearance-none cursor-pointer"
                    style={{
                      background:
                        'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
                    }}
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-stone-400 mb-1">
                    <span>Intensidade / Saturação</span>
                    <span>{activeHsl.s}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={activeHsl.s}
                    onChange={(e) =>
                      setColorValue(
                        activeSlot,
                        hslToHex(activeHsl.h, Number(e.target.value), activeHsl.l),
                      )
                    }
                    className="w-full h-2.5 rounded-full appearance-none cursor-pointer bg-white/15 accent-gold"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-stone-400 mb-1">
                    <span>Clareza / Luminosidade (Preto ↔ Branco)</span>
                    <span>{activeHsl.l}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={activeHsl.l}
                    onChange={(e) =>
                      setColorValue(
                        activeSlot,
                        hslToHex(activeHsl.h, activeHsl.s, Number(e.target.value)),
                      )
                    }
                    className="w-full h-2.5 rounded-full appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #000000, ${hslToHex(activeHsl.h, Math.max(50, activeHsl.s), 50)}, #ffffff)`,
                    }}
                  />
                </div>
              </div>

              <div className="pt-1">
                <p className="text-[10px] uppercase tracking-wider text-stone-400 mb-2">
                  Paleta Rápida (24 tonalidades)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SWATCH_PALETTE.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => setColorValue(activeSlot, swatch)}
                      className={`w-6 h-6 rounded-lg border transition-transform hover:scale-110 ${
                        activeHex.toUpperCase() === swatch
                          ? 'border-white ring-2 ring-gold scale-110'
                          : 'border-white/25'
                      }`}
                      style={{ backgroundColor: swatch }}
                      title={swatch}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Pré-visualização ao vivo das páginas da loja */}
            <div className="lg:col-span-5 space-y-2">
              <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">
                Pré-visualização ao Vivo das Páginas
              </p>
              <div
                className="rounded-2xl overflow-hidden border border-white/15 shadow-xl"
                style={{ backgroundColor: form.colors.secondary }}
              >
                <div
                  className="px-3 py-1.5 text-[10px] font-semibold text-center"
                  style={{
                    backgroundColor: form.colors.primary,
                    color: form.colors.accent,
                  }}
                >
                  {form.storeName} — Entregas em Moçambique
                </div>
                <div
                  className="px-3 py-2 flex items-center justify-between border-b border-black/10"
                  style={{ backgroundColor: form.colors.secondary, color: form.colors.primary }}
                >
                  <span className="font-editorial font-bold text-sm">{form.storeName}</span>
                  <span className="text-[10px] font-semibold">Catálogo • Carrinho</span>
                </div>
                <div
                  className="p-4 space-y-2"
                  style={{ backgroundColor: form.colors.primary, color: '#FFFFFF' }}
                >
                  <span
                    className="inline-block px-2 py-0.5 rounded-full text-[9px] font-bold"
                    style={{
                      backgroundColor: form.colors.accent,
                      color: form.colors.primary,
                    }}
                  >
                    NOVA COLECÇÃO
                  </span>
                  <p className="font-editorial text-lg leading-tight">
                    Precisão que Define Presença
                  </p>
                </div>
                <div className="p-3 grid grid-cols-2 gap-2">
                  <div
                    className="rounded-xl p-2.5 space-y-1.5 border border-black/10"
                    style={{ backgroundColor: form.colors.surface, color: form.colors.primary }}
                  >
                    <p className="text-[10px] font-bold truncate">Relógio Chrono</p>
                    <p className="text-xs font-extrabold">7.450 {form.currency}</p>
                    <span
                      className="block text-center py-1 rounded-lg text-[9px] font-bold text-white"
                      style={{ backgroundColor: form.colors.primary }}
                    >
                      Encomendar
                    </span>
                  </div>
                  <div
                    className="rounded-xl p-2.5 space-y-1.5 border border-black/10"
                    style={{ backgroundColor: form.colors.surface, color: form.colors.primary }}
                  >
                    <p className="text-[10px] font-bold truncate">Conjunto Gold</p>
                    <p className="text-xs font-extrabold">10.500 {form.currency}</p>
                    <span
                      className="block text-center py-1 rounded-lg text-[9px] font-bold"
                      style={{
                        backgroundColor: form.colors.accent,
                        color: form.colors.primary,
                      }}
                    >
                      Promoção
                    </span>
                  </div>
                </div>
              </div>
            </div>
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
