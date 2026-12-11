import { useState } from 'react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { HardDrive, Plus, Trash2 } from 'lucide-react';
import { db } from '@shared/firebase';
import { slugify } from '@shared/format';
import { getMediaUrl } from '@shared/media';
import type { MediaRef } from '@shared/types';
import { useAdmin } from '../context/AdminContext';
import { GoogleDrivePickerModal } from '../components/GoogleDrivePickerModal';

export function TaxonomyPage({ mode }: { mode: 'categories' | 'brands' | 'collections' }) {
  const { categories, brands, collections } = useAdmin();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [order, setOrder] = useState(1);
  const [specFields, setSpecFields] = useState('Movimento, Material, Garantia');
  const [media, setMedia] = useState<MediaRef[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

  const title =
    mode === 'categories' ? 'Categorias' : mode === 'brands' ? 'Marcas' : 'Colecções';

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !name.trim()) return;
    const slug = slugify(name);
    const id = slug || `${mode}_${Date.now()}`;

    if (mode === 'categories') {
      await setDoc(doc(db, 'categories', id), {
        id,
        slug,
        name: name.trim(),
        description: description.trim(),
        order: Number(order || categories.length + 1),
        active: true,
        image: media[0] || null,
        specTemplate: specFields
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
    } else if (mode === 'brands') {
      await setDoc(doc(db, 'brands', id), {
        id,
        slug,
        name: name.trim(),
        description: description.trim(),
        logo: media[0] || null,
        active: true,
      });
    } else {
      await setDoc(doc(db, 'collections', id), {
        id,
        slug,
        name: name.trim(),
        subtitle: subtitle.trim(),
        description: description.trim(),
        image: media[0] || null,
        featured: true,
        order: Number(order || collections.length + 1),
        active: true,
      });
    }

    setName('');
    setDescription('');
    setSubtitle('');
    setMedia([]);
  };

  const handleDelete = async (id: string) => {
    if (!db) return;
    if (!window.confirm('Remover este registo?')) return;
    await deleteDoc(doc(db, mode, id));
  };

  const items = mode === 'categories' ? categories : mode === 'brands' ? brands : collections;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl font-semibold text-white">{title}</h1>
        <p className="text-xs text-stone-400">Adicione, personalize ou remova {title.toLowerCase()}</p>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-[#18181C] border border-white/10 rounded-2xl p-5 space-y-4 text-xs"
      >
        <div className="grid sm:grid-cols-3 gap-3">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={`Nome da ${mode === 'categories' ? 'categoria' : mode === 'brands' ? 'marca' : 'colecção'}`}
            className="bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
          />
          {mode === 'collections' && (
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Subtítulo comercial"
              className="bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
            />
          )}
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descrição curta"
            className="bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
          />
          {mode !== 'brands' && (
            <input
              type="number"
              min={1}
              value={order}
              onChange={(e) => setOrder(Number(e.target.value))}
              placeholder="Ordem"
              className="bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
            />
          )}
        </div>

        {mode === 'categories' && (
          <div>
            <label className="block text-stone-400 mb-1">
              Campos técnicos sugeridos (separados por vírgula)
            </label>
            <input
              value={specFields}
              onChange={(e) => setSpecFields(e.target.value)}
              className="w-full bg-black/50 border border-white/15 rounded-xl px-3.5 py-2 text-white"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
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
            Guardar {title.slice(0, -1)}
          </button>
        </div>
      </form>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => {
          const img = 'image' in item ? item.image : 'logo' in item ? item.logo : undefined;
          return (
            <div
              key={item.id}
              className="bg-[#18181C] border border-white/10 rounded-2xl p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {img && (
                  <img
                    src={getMediaUrl(img, { width: 120 })}
                    alt={item.name}
                    className="w-12 h-12 rounded-xl object-cover bg-black/50 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{item.name}</p>
                  <p className="text-xs text-stone-400 truncate">{item.description}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(item.id)}
                className="p-2 rounded-lg text-red-400 hover:bg-red-500/20"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>

      <GoogleDrivePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        value={media}
        onChange={setMedia}
        multiple={false}
        defaultFolder={
          mode === 'categories' ? 'Categorias' : mode === 'collections' ? 'Colecções' : 'Identidade visual'
        }
      />
    </div>
  );
}
