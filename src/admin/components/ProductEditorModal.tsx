import React, { useEffect, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { HardDrive, Plus, Trash2, X } from 'lucide-react';
import { db } from '@shared/firebase';
import { slugify } from '@shared/format';
import { getMediaUrl } from '@shared/media';
import type { GenderTarget, MediaRef, Product, ProductVariant } from '@shared/types';
import { useAdmin } from '../context/AdminContext';
import { GoogleDrivePickerModal } from './GoogleDrivePickerModal';

interface Props {
  open: boolean;
  onClose: () => void;
  editingProduct: Product | null;
}

export function ProductEditorModal({ open, onClose, editingProduct }: Props) {
  const { categories, brands, collections } = useAdmin();

  const [name, setName] = useState('');
  const [brandId, setBrandId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [collectionId, setCollectionId] = useState('');
  const [gender, setGender] = useState<GenderTarget>('masculino');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState(0);
  const [promoPrice, setPromoPrice] = useState<string>('');
  const [stock, setStock] = useState(0);
  const [lowStockThreshold, setLowStockThreshold] = useState(3);
  const [material, setMaterial] = useState('');
  const [colorsInput, setColorsInput] = useState('');
  const [sizesInput, setSizesInput] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [fullDescription, setFullDescription] = useState('');
  const [warranty, setWarranty] = useState('12 meses de garantia oficial Elenvo Tech.');
  const [specs, setSpecs] = useState<Array<{ key: string; value: string }>>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [images, setImages] = useState<MediaRef[]>([]);
  const [published, setPublished] = useState(true);
  const [isNew, setIsNew] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isExclusive, setIsExclusive] = useState(false);
  const [isGiftSuggestion, setIsGiftSuggestion] = useState(false);
  const [isRecommended, setIsRecommended] = useState(true);
  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingProduct) {
      setName(editingProduct.name);
      setBrandId(editingProduct.brandId);
      setCategoryId(editingProduct.categoryId);
      setCollectionId(editingProduct.collectionId || '');
      setGender(editingProduct.gender || 'unissexo');
      setSku(editingProduct.sku);
      setPrice(editingProduct.price);
      setPromoPrice(editingProduct.promoPrice ? String(editingProduct.promoPrice) : '');
      setStock(editingProduct.stock);
      setLowStockThreshold(editingProduct.lowStockThreshold || 3);
      setMaterial(editingProduct.material || '');
      setColorsInput((editingProduct.colors || []).join(', '));
      setSizesInput((editingProduct.sizes || []).join(', '));
      setShortDescription(editingProduct.shortDescription || '');
      setFullDescription(editingProduct.fullDescription || '');
      setWarranty(editingProduct.warranty || '');
      setSpecs(
        Object.entries(editingProduct.specs || {}).map(([key, value]) => ({ key, value })),
      );
      setVariants(editingProduct.variants || []);
      setImages(editingProduct.images || []);
      setPublished(editingProduct.published);
      setIsNew(editingProduct.isNew);
      setIsFeatured(editingProduct.isFeatured);
      setIsBestSeller(editingProduct.isBestSeller);
      setIsExclusive(editingProduct.isExclusive);
      setIsGiftSuggestion(editingProduct.isGiftSuggestion);
      setIsRecommended(editingProduct.isRecommended);
    } else {
      const firstCat = categories[0];
      setName('');
      setBrandId(brands[0]?.id || '');
      setCategoryId(firstCat?.id || '');
      setCollectionId('');
      setGender('masculino');
      setSku(`ELV-${Math.floor(1000 + Math.random() * 9000)}`);
      setPrice(5500);
      setPromoPrice('');
      setStock(5);
      setLowStockThreshold(2);
      setMaterial('Aço Inoxidável 316L');
      setColorsInput('Preto, Dourado');
      setSizesInput('40mm');
      setShortDescription('');
      setFullDescription('');
      setWarranty('12 meses de garantia oficial Elenvo Tech.');
      setSpecs((firstCat?.specTemplate || ['Movimento', 'Material']).map((k) => ({ key: k, value: '' })));
      setVariants([]);
      setImages([]);
      setPublished(true);
      setIsNew(true);
      setIsFeatured(false);
      setIsBestSeller(false);
      setIsExclusive(false);
      setIsGiftSuggestion(false);
      setIsRecommended(true);
    }
    setError('');
  }, [open, editingProduct, categories, brands]);

  const handleCategoryChange = (newCatId: string) => {
    setCategoryId(newCatId);
    const cat = categories.find((c) => c.id === newCatId);
    if (cat?.specTemplate && !editingProduct) {
      setSpecs(cat.specTemplate.map((key) => ({ key, value: '' })));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) {
      setError('Firebase Firestore não configurado.');
      return;
    }
    setSaving(true);
    setError('');

    try {
      const nowIso = new Date().toISOString();
      const id = editingProduct?.id || `prod_${Date.now()}`;
      const brand = brands.find((b) => b.id === brandId);
      const cat = categories.find((c) => c.id === categoryId);
      const col = collections.find((c) => c.id === collectionId);

      const parsedPromo = promoPrice ? Number(promoPrice) : null;
      const computedStock =
        variants.length > 0
          ? variants.reduce((s, v) => s + Number(v.stock || 0), 0)
          : Number(stock || 0);
      const computedReserved =
        variants.length > 0
          ? variants.reduce((s, v) => s + Number(v.reservedStock || 0), 0)
          : editingProduct?.reservedStock || 0;
      const available = Math.max(0, computedStock - computedReserved);

      const specsRecord: Record<string, string> = {};
      specs.forEach((s) => {
        if (s.key.trim() && s.value.trim()) specsRecord[s.key.trim()] = s.value.trim();
      });

      const payload: Product = {
        id,
        slug: editingProduct?.slug || `${slugify(name)}-${id.slice(-4)}`,
        name: name.trim(),
        brandId,
        brandName: brand?.name || 'Elenvo Horology',
        categoryId,
        categoryName: cat?.name || 'Relógios',
        collectionId: col?.id || '',
        collectionName: col?.name || '',
        gender,
        shortDescription: shortDescription.trim(),
        fullDescription: fullDescription.trim(),
        sku: sku.trim(),
        price: Number(price),
        promoPrice: parsedPromo && parsedPromo < Number(price) ? parsedPromo : null,
        discountPercent:
          parsedPromo && parsedPromo < Number(price)
            ? Math.round(((Number(price) - parsedPromo) / Number(price)) * 100)
            : 0,
        stock: computedStock,
        reservedStock: computedReserved,
        lowStockThreshold: Number(lowStockThreshold || 3),
        colors: colorsInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        sizes: sizesInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        variants,
        material: material.trim(),
        specs: specsRecord,
        warranty: warranty.trim(),
        images,
        published,
        isNew,
        isFeatured,
        isBestSeller,
        isExclusive,
        isGiftSuggestion,
        isRecommended,
        availability:
          available <= 0
            ? 'esgotado'
            : available <= Number(lowStockThreshold || 3)
              ? 'ultimas_unidades'
              : 'disponivel',
        salesCount: editingProduct?.salesCount || 0,
        createdAt: editingProduct?.createdAt || nowIso,
        updatedAt: nowIso,
      };

      await setDoc(doc(db, 'products', id), payload, { merge: true });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao guardar produto.');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="bg-[#18181C] border border-white/15 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">
            {editingProduct ? `Editar: ${editingProduct.name}` : 'Novo Produto'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 text-stone-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          {/* Botão Google Drive obrigatório */}
          <div className="bg-black/40 border border-white/10 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-white">Fotografias do Produto (Google Drive)</p>
                <p className="text-stone-400">
                  Guarde e seleccione as fotos directamente do seu Google Drive privado.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDriveModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-gold text-obsidian font-bold flex items-center gap-2"
              >
                <HardDrive className="w-4 h-4" />
                Seleccionar imagens do Google Drive
              </button>
            </div>
            {images.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pt-1">
                {images.map((m) => (
                  <div key={m.id} className="relative w-16 h-20 rounded-xl overflow-hidden border border-white/15 shrink-0">
                    <img
                      src={getMediaUrl(m, { width: 200 })}
                      alt={m.alt}
                      className="w-full h-full object-cover"
                    />
                    {m.isPrimary && (
                      <span className="absolute bottom-0 inset-x-0 bg-gold text-obsidian text-[9px] font-bold text-center">
                        Principal
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-stone-400 mb-1">Nome do Produto *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white outline-none focus:border-gold"
              />
            </div>
            <div>
              <label className="block text-stone-400 mb-1">SKU / Referência *</label>
              <input
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white outline-none focus:border-gold"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-stone-400 mb-1">Categoria</label>
              <select
                value={categoryId}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Marca</label>
              <select
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
              >
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Colecção</label>
              <select
                value={collectionId}
                onChange={(e) => setCollectionId(e.target.value)}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
              >
                <option value="">Sem colecção</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Género</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as GenderTarget)}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
              >
                <option value="masculino">Masculino</option>
                <option value="feminino">Feminino</option>
                <option value="unissexo">Unissexo</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-stone-400 mb-1">Preço Normal (MT) *</label>
              <input
                type="number"
                min={0}
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Preço Promocional (MT)</label>
              <input
                type="number"
                min={0}
                value={promoPrice}
                onChange={(e) => setPromoPrice(e.target.value)}
                placeholder="Opcional"
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Stock Disponível</label>
              <input
                type="number"
                min={0}
                disabled={variants.length > 0}
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Alerta Stock Mínimo</label>
              <input
                type="number"
                min={0}
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(Number(e.target.value))}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-stone-400 mb-1">Material</label>
              <input
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Cores (separadas por vírgula)</label>
              <input
                value={colorsInput}
                onChange={(e) => setColorsInput(e.target.value)}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Tamanhos (separados por vírgula)</label>
              <input
                value={sizesInput}
                onChange={(e) => setSizesInput(e.target.value)}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-stone-400 mb-1">Descrição Curta</label>
              <textarea
                rows={2}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Garantia</label>
              <textarea
                rows={2}
                value={warranty}
                onChange={(e) => setWarranty(e.target.value)}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-stone-400 mb-1">Descrição Completa</label>
            <textarea
              rows={3}
              value={fullDescription}
              onChange={(e) => setFullDescription(e.target.value)}
              className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-white"
            />
          </div>

          {/* Especificações técnicas dinâmicas por categoria */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <p className="font-semibold text-white">Especificações Técnicas</p>
              <button
                type="button"
                onClick={() => setSpecs((prev) => [...prev, { key: '', value: '' }])}
                className="text-gold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Adicionar Campo
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {specs.map((sp, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    placeholder="Característica (ex: Movimento)"
                    value={sp.key}
                    onChange={(e) =>
                      setSpecs((prev) =>
                        prev.map((row, idx) => (idx === i ? { ...row, key: e.target.value } : row)),
                      )
                    }
                    className="w-1/2 bg-black/50 border border-white/15 rounded-xl px-2.5 py-2 text-white"
                  />
                  <input
                    placeholder="Valor (ex: Miyota)"
                    value={sp.value}
                    onChange={(e) =>
                      setSpecs((prev) =>
                        prev.map((row, idx) =>
                          idx === i ? { ...row, value: e.target.value } : row,
                        ),
                      )
                    }
                    className="w-1/2 bg-black/50 border border-white/15 rounded-xl px-2.5 py-2 text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setSpecs((prev) => prev.filter((_, idx) => idx !== i))}
                    className="text-red-400 px-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Variantes */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <p className="font-semibold text-white">Variantes (opcional)</p>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      id: `var_${Date.now()}`,
                      name: 'Nova Variante',
                      sku: `${sku}-V${prev.length + 1}`,
                      stock: 3,
                      reservedStock: 0,
                    },
                  ])
                }
                className="text-gold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Adicionar Variante
              </button>
            </div>
            {variants.map((v, idx) => (
              <div key={v.id} className="grid grid-cols-12 gap-2 items-center">
                <input
                  value={v.name}
                  placeholder="Nome"
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row)),
                    )
                  }
                  className="col-span-5 bg-black/50 border border-white/15 rounded-xl px-2.5 py-2 text-white"
                />
                <input
                  value={v.sku}
                  placeholder="SKU"
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, sku: e.target.value } : row)),
                    )
                  }
                  className="col-span-4 bg-black/50 border border-white/15 rounded-xl px-2.5 py-2 text-white"
                />
                <input
                  type="number"
                  min={0}
                  value={v.stock}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, stock: Number(e.target.value) } : row,
                      ),
                    )
                  }
                  className="col-span-2 bg-black/50 border border-white/15 rounded-xl px-2.5 py-2 text-white"
                />
                <button
                  type="button"
                  onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 text-red-400 flex justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Indicadores comerciais */}
          <div className="flex flex-wrap gap-4 pt-2 border-t border-white/10">
            {[
              ['Publicado na Loja', published, setPublished],
              ['Novidade', isNew, setIsNew],
              ['Destaque', isFeatured, setIsFeatured],
              ['Mais Vendido', isBestSeller, setIsBestSeller],
              ['Exclusivo', isExclusive, setIsExclusive],
              ['Sugestão Presente', isGiftSuggestion, setIsGiftSuggestion],
              ['Recomendado', isRecommended, setIsRecommended],
            ].map(([label, val, setter]) => (
              <label key={label as string} className="flex items-center gap-2 cursor-pointer text-stone-200">
                <input
                  type="checkbox"
                  checked={val as boolean}
                  onChange={(e) => (setter as (v: boolean) => void)(e.target.checked)}
                  className="accent-gold"
                />
                <span>{label as string}</span>
              </label>
            ))}
          </div>

          {error && (
            <p className="text-red-300 bg-red-950/60 border border-red-500/40 rounded-xl p-3">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-white/15 text-stone-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-gold text-obsidian font-bold disabled:opacity-50"
            >
              {saving ? 'A guardar...' : 'Guardar Produto'}
            </button>
          </div>
        </form>
      </div>

      <GoogleDrivePickerModal
        open={driveModalOpen}
        onClose={() => setDriveModalOpen(false)}
        value={images}
        onChange={setImages}
        multiple
      />
    </div>
  );
}
