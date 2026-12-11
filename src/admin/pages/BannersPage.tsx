import { useState } from 'react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { HardDrive, Plus, Trash2 } from 'lucide-react';
import { db } from '@shared/firebase';
import { getMediaUrl } from '@shared/media';
import type { Banner, MediaRef } from '@shared/types';
import { useAdmin } from '../context/AdminContext';
import { GoogleDrivePickerModal } from '../components/GoogleDrivePickerModal';

export function BannersPage() {
  const { banners } = useAdmin();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Explorar Colecção');
  const [ctaUrl, setCtaUrl] = useState('/catalogo');
  const [badgeText, setBadgeText] = useState('');
  const [order, setOrder] = useState(1);
  const [media, setMedia] = useState<MediaRef[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;
    const id = `banner_${Date.now()}`;
    const payload: Banner = {
      id,
      title: title.trim(),
      subtitle: subtitle.trim(),
      ctaLabel: ctaLabel.trim(),
      ctaUrl: ctaUrl.trim(),
      badgeText: badgeText.trim(),
      order: Number(order || banners.length + 1),
      active: true,
      placement: 'hero',
      image: media[0],
    };
    await setDoc(doc(db, 'banners', id), payload);
    setTitle('');
    setSubtitle('');
    setBadgeText('');
    setMedia([]);
  };

  const handleDelete = async (id: string) => {
    if (!db) return;
    await deleteDoc(doc(db, 'banners', id));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl font-semibold text-white">Banners Promocionais</h1>
        <p className="text-xs text-stone-400">
          Configure os banners rotativos da página inicial com imagens do Google Drive
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-4 text-xs"
      >
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título comercial do banner *"
            className="bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
          />
          <input
            value={badgeText}
            onChange={(e) => setBadgeText(e.target.value)}
            placeholder="Etiqueta superior (ex: NOVA COLECÇÃO)"
            className="bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
          />
        </div>
        <textarea
          rows={2}
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder="Descrição curta"
          className="w-full bg-black/50 border border-white/15 rounded-xl px-3.5 py-2 text-white"
        />
        <div className="grid sm:grid-cols-3 gap-3">
          <input
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            placeholder="Texto do botão"
            className="bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
          />
          <input
            value={ctaUrl}
            onChange={(e) => setCtaUrl(e.target.value)}
            placeholder="Link destino (ex: /catalogo)"
            className="bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
          />
          <input
            type="number"
            min={1}
            value={order}
            onChange={(e) => setOrder(Number(e.target.value))}
            placeholder="Ordem"
            className="bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
          />
        </div>

        <div className="flex flex-wrap justify-between items-center gap-3">
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="px-4 py-2 rounded-xl border border-gold/50 text-gold-light flex items-center gap-2"
          >
            <HardDrive className="w-4 h-4" />
            Seleccionar imagens do Google Drive ({media.length})
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gold text-obsidian font-bold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Publicar Banner
          </button>
        </div>
      </form>

      <div className="grid sm:grid-cols-2 gap-4">
        {banners.map((b) => (
          <div
            key={b.id}
            className="bg-[#18181C] border border-white/10 rounded-2xl overflow-hidden flex flex-col"
          >
            {b.image && (
              <img
                src={getMediaUrl(b.image, { width: 640 })}
                alt={b.title}
                className="h-36 w-full object-cover bg-black/50"
              />
            )}
            <div className="p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-white">{b.title}</p>
                <p className="text-xs text-stone-400 mt-1">{b.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(b.id)}
                className="p-2 rounded-lg text-red-400 hover:bg-red-500/20"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <GoogleDrivePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        value={media}
        onChange={setMedia}
        multiple={false}
        defaultFolder="Banners"
      />
    </div>
  );
}
