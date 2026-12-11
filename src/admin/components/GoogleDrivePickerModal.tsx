import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  FolderOpen,
  HardDrive,
  ImagePlus,
  RefreshCw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { getMediaUrl } from '@shared/media';
import type { MediaRef } from '@shared/types';
import { useAdmin } from '../context/AdminContext';

declare global {
  interface GooglePickerDoc {
    id: string;
    name: string;
    mimeType: string;
  }

  interface GooglePickerCallbackData {
    action: string;
    docs?: GooglePickerDoc[];
  }

  interface GooglePickerBuilder {
    addView: (view: unknown) => GooglePickerBuilder;
    enableFeature: (feat: unknown) => GooglePickerBuilder;
    setOAuthToken: (token: string) => GooglePickerBuilder;
    setDeveloperKey: (key: string) => GooglePickerBuilder;
    setCallback: (cb: (data: GooglePickerCallbackData) => void) => GooglePickerBuilder;
    build: () => { setVisible: (v: boolean) => void };
  }

  interface Window {
    gapi?: {
      load: (api: string, cb: () => void) => void;
    };
    google?: {
      picker?: {
        PickerBuilder: new () => GooglePickerBuilder;
        ViewId: { DOCS_IMAGES: unknown };
        Feature: { MULTISELECT_ENABLED: unknown };
        Action: { PICKED: string };
      };
    };
  }
}

interface DriveFileRow {
  id: string;
  name: string;
  mimeType: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  value: MediaRef[];
  onChange: (next: MediaRef[]) => void;
  multiple?: boolean;
  defaultFolder?: string;
}

export function GoogleDrivePickerModal({
  open,
  onClose,
  value,
  onChange,
  multiple = true,
  defaultFolder = 'Produtos/Relógios',
}: Props) {
  const { authedFetch } = useAdmin();
  const [status, setStatus] = useState<{
    oauthConfigured: boolean;
    connected: boolean;
    connectedEmail?: string;
    folderStructure?: Record<string, string>;
  } | null>(null);
  const [selectedFolderKey, setSelectedFolderKey] = useState(defaultFolder);
  const [driveFiles, setDriveFiles] = useState<DriveFileRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<MediaRef[]>(value);

  useEffect(() => {
    if (open) {
      setDraft(value);
      void loadStatus();
    }
  }, [open, value]);

  const loadStatus = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authedFetch('/api/admin/drive/status');
      const data = await res.json();
      setStatus(data);
      if (data.connected) {
        const folderId = data.folderStructure?.[selectedFolderKey];
        await loadFiles(folderId);
      }
    } catch {
      setError('Não foi possível consultar o estado do Google Drive.');
    } finally {
      setLoading(false);
    }
  };

  const loadFiles = async (folderId?: string) => {
    setLoading(true);
    try {
      const qs = folderId ? `?folderId=${encodeURIComponent(folderId)}` : '';
      const res = await authedFetch(`/api/admin/drive/files${qs}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao listar ficheiros');
      setDriveFiles(
        (data.files || []).filter((f: DriveFileRow) => f.mimeType?.startsWith('image/')),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar pastas do Google Drive.');
    } finally {
      setLoading(false);
    }
  };

  const handleConnectGoogle = async () => {
    const res = await authedFetch('/api/admin/drive/oauth/url');
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Credenciais OAuth Google não configuradas no backend.');
      return;
    }
    window.location.href = data.url;
  };

  const handleOpenGooglePicker = async () => {
    setError('');
    const pickerApiKey = import.meta.env.VITE_GOOGLE_PICKER_API_KEY;
    if (!pickerApiKey) {
      setError(
        'Defina VITE_GOOGLE_PICKER_API_KEY no .env para abrir o Google Picker oficial. Pode continuar a usar o explorador de pastas abaixo.',
      );
      return;
    }

    try {
      const tokenRes = await authedFetch('/api/admin/drive/picker-token');
      const tokenData = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.accessToken) {
        throw new Error(tokenData.error || 'Token do Google Picker indisponível.');
      }

      if (!window.gapi) {
        await new Promise<void>((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://apis.google.com/js/api.js';
          s.onload = () => resolve();
          s.onerror = () => reject(new Error('Falha ao carregar Google Picker API.'));
          document.head.appendChild(s);
        });
      }

      window.gapi!.load('picker', () => {
        if (!window.google?.picker) {
          setError('Google Picker API não inicializada.');
          return;
        }
        const builder = new window.google.picker.PickerBuilder()
          .addView(window.google.picker.ViewId.DOCS_IMAGES)
          .setOAuthToken(tokenData.accessToken)
          .setDeveloperKey(pickerApiKey)
          .setCallback(async (data) => {
            if (data.action === window.google!.picker!.Action.PICKED && data.docs) {
              const picked = data.docs.map((d) => ({
                driveFileId: d.id,
                name: d.name,
                mimeType: d.mimeType,
                folderName: selectedFolderKey,
              }));
              await authedFetch('/api/admin/drive/register', {
                method: 'POST',
                body: JSON.stringify({ files: picked }),
              });
              picked.forEach((f) => addFileToDraft(f.driveFileId, f.name, f.mimeType));
            }
          });

        if (multiple) {
          builder.enableFeature(window.google.picker.Feature.MULTISELECT_ENABLED);
        }
        (builder.build() as { setVisible: (v: boolean) => void }).setVisible(true);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao abrir Google Picker.');
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setError('');
    try {
      const folderId = status?.folderStructure?.[selectedFolderKey];
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('folderName', selectedFolderKey);
        if (folderId) fd.append('folderId', folderId);

        const res = await authedFetch('/api/admin/drive/upload', {
          method: 'POST',
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Erro no envio para o Google Drive.');
        addFileToDraft(data.asset.driveFileId, data.asset.name, data.asset.mimeType);
      }
      await loadFiles(folderId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar imagem.');
    } finally {
      setUploading(false);
    }
  };

  const addFileToDraft = (driveFileId: string, name: string, mimeType: string) => {
    setDraft((prev) => {
      if (prev.some((m) => m.driveFileId === driveFileId)) return prev;
      const newRef: MediaRef = {
        id: `drv_${driveFileId}`,
        source: 'drive',
        driveFileId,
        fileName: name,
        mimeType: mimeType || 'image/jpeg',
        alt: name.replace(/\.[^.]+$/, ''),
        order: prev.length,
        isPrimary: prev.length === 0,
        folderCategory: selectedFolderKey,
      };
      return multiple ? [...prev, newRef] : [newRef];
    });
  };

  const setPrimary = (id: string) => {
    setDraft((prev) => prev.map((m) => ({ ...m, isPrimary: m.id === id })));
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    setDraft((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next.map((m, i) => ({ ...m, order: i }));
    });
  };

  const removeItem = (id: string) => {
    setDraft((prev) => {
      const filtered = prev.filter((m) => m.id !== id);
      if (filtered.length > 0 && !filtered.some((m) => m.isPrimary)) {
        filtered[0].isPrimary = true;
      }
      return filtered.map((m, i) => ({ ...m, order: i }));
    });
  };

  const handleConfirm = async () => {
    const driveItems = draft
      .filter((m) => m.source === 'drive' && m.driveFileId)
      .map((m) => ({
        driveFileId: m.driveFileId!,
        name: m.fileName,
        mimeType: m.mimeType,
        folderName: m.folderCategory || selectedFolderKey,
      }));
    if (driveItems.length > 0) {
      await authedFetch('/api/admin/drive/register', {
        method: 'POST',
        body: JSON.stringify({ files: driveItems }),
      }).catch(() => {});
    }
    onChange(draft);
    onClose();
  };

  if (!open) return null;

  const folderKeys = status?.folderStructure
    ? Object.keys(status.folderStructure)
    : ['Produtos/Relógios', 'Produtos/Colares', 'Produtos/Pulseiras', 'Produtos/Anéis', 'Produtos/Conjuntos', 'Banners', 'Categorias', 'Colecções', 'Identidade visual'];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="bg-[#18181C] border border-white/15 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <HardDrive className="w-5 h-5 text-gold" />
            <div>
              <h3 className="font-semibold text-white text-base">
                Seleccionar imagens do Google Drive
              </h3>
              <p className="text-xs text-stone-400">
                Armazenamento privado exclusivo no Google Drive do proprietário
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 text-stone-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Estado de ligação e acções */}
          <div className="bg-black/40 border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <p className="text-stone-400">Estado da Conta Google Drive:</p>
              {status?.connected ? (
                <p className="text-emerald-400 font-semibold mt-0.5">
                  Ligado ({status.connectedEmail || 'Conta autorizada'})
                </p>
              ) : status?.oauthConfigured ? (
                <p className="text-amber-400 font-semibold mt-0.5">
                  Credenciais prontas — falta ligar a conta Google
                </p>
              ) : (
                <p className="text-red-400 font-semibold mt-0.5">
                  Não configurado — defina GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET no .env
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {!status?.connected && status?.oauthConfigured && (
                <button
                  type="button"
                  onClick={handleConnectGoogle}
                  className="px-4 py-2 rounded-xl bg-gold text-obsidian text-xs font-bold"
                >
                  Ligar Conta Google
                </button>
              )}
              {status?.connected && (
                <>
                  <button
                    type="button"
                    onClick={handleOpenGooglePicker}
                    className="px-3.5 py-2 rounded-xl bg-white text-obsidian text-xs font-bold flex items-center gap-1.5"
                  >
                    <ImagePlus className="w-4 h-4" />
                    Abrir Google Picker
                  </button>
                  <label className="px-3.5 py-2 rounded-xl bg-gold text-obsidian text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    {uploading ? 'A carregar...' : 'Carregar para o Drive'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple={multiple}
                      onChange={handleUpload}
                      className="hidden"
                      disabled={uploading}
                    />
                  </label>
                </>
              )}
            </div>
          </div>

          {error && (
            <div className="bg-red-950/60 border border-red-500/40 text-red-200 text-xs rounded-xl p-3">
              {error}
            </div>
          )}

          {/* Pré-visualização e ordenação das imagens seleccionadas */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gold-light mb-3">
              Imagens associadas ({draft.length}) — defina a fotografia principal e a sequência
            </h4>
            {draft.length === 0 ? (
              <p className="text-xs text-stone-500 border border-dashed border-white/15 rounded-2xl p-6 text-center">
                Nenhuma imagem seleccionada ainda. Seleccione do Google Drive ou carregue novas fotos.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {draft.map((media, idx) => (
                  <div
                    key={media.id}
                    className={`rounded-2xl overflow-hidden border bg-black/40 ${
                      media.isPrimary ? 'border-gold' : 'border-white/10'
                    }`}
                  >
                    <div className="aspect-square bg-black/60 relative">
                      <img
                        src={
                          media.source === 'drive' && media.driveFileId
                            ? `/api/admin/drive/preview/${encodeURIComponent(media.driveFileId)}`
                            : getMediaUrl(media, { width: 320 })
                        }
                        alt={media.alt}
                        className="w-full h-full object-cover"
                      />
                      {media.isPrimary && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-gold text-obsidian text-[10px] font-bold">
                          Principal
                        </span>
                      )}
                    </div>
                    <div className="p-2 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => setPrimary(media.id)}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-gold"
                        title="Definir como principal"
                      >
                        <Star className={`w-3.5 h-3.5 ${media.isPrimary ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, -1)}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-stone-300"
                        title="Mover para trás"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 1)}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-stone-300"
                        title="Mover para frente"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(media.id)}
                        className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400"
                        title="Remover"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Navegação por pastas autorizadas do Drive */}
          {status?.connected && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-gold" />
                  <select
                    value={selectedFolderKey}
                    onChange={(e) => {
                      const nextKey = e.target.value;
                      setSelectedFolderKey(nextKey);
                      void loadFiles(status.folderStructure?.[nextKey]);
                    }}
                    className="bg-black/50 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white outline-none"
                  >
                    {folderKeys.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => loadFiles(status.folderStructure?.[selectedFolderKey])}
                  className="text-xs text-stone-400 hover:text-white flex items-center gap-1"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  Actualizar pasta
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {driveFiles.map((file) => {
                  const isPicked = draft.some((m) => m.driveFileId === file.id);
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => addFileToDraft(file.id, file.name, file.mimeType)}
                      className={`group relative rounded-xl overflow-hidden border text-left ${
                        isPicked ? 'border-gold' : 'border-white/10 hover:border-white/40'
                      }`}
                    >
                      <img
                        src={`/api/admin/drive/preview/${encodeURIComponent(file.id)}`}
                        alt={file.name}
                        loading="lazy"
                        className="aspect-square w-full object-cover bg-black/50"
                      />
                      {isPicked && (
                        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-gold text-obsidian flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                      <p className="p-1.5 text-[10px] text-stone-300 truncate bg-black/70">
                        {file.name}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-white/10 flex justify-end gap-3 bg-black/40">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-white/15 text-xs text-stone-300"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-5 py-2 rounded-xl bg-gold text-obsidian text-xs font-bold"
          >
            Aplicar Imagens
          </button>
        </div>
      </div>
    </div>
  );
}
