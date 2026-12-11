import { useEffect, useState } from 'react';
import { FolderPlus, HardDrive, RefreshCw } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { GoogleDrivePickerModal } from '../components/GoogleDrivePickerModal';
import type { MediaRef } from '@shared/types';

export function DriveManagerPage() {
  const { authedFetch } = useAdmin();
  const [status, setStatus] = useState<{
    oauthConfigured: boolean;
    connected: boolean;
    connectedEmail?: string;
    folderStructure?: Record<string, string>;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<MediaRef[]>([]);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const res = await authedFetch('/api/admin/drive/status');
      const data = await res.json();
      setStatus(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  const handleConnect = async () => {
    const res = await authedFetch('/api/admin/drive/oauth/url');
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error || 'Erro ao iniciar OAuth Google.');
      return;
    }
    window.location.href = data.url;
  };

  const handleSetupFolders = async () => {
    setLoading(true);
    setMessage('');
    try {
      const res = await authedFetch('/api/admin/drive/setup-folders', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage('Estrutura de pastas "Loja Virtual" verificada e sincronizada no Google Drive!');
      await loadStatus();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Erro ao criar pastas.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-white">
            Google Drive & Media
          </h1>
          <p className="text-xs text-stone-400">
            Fonte única e privada de armazenamento permanente das imagens da loja
          </p>
        </div>
        <button
          type="button"
          onClick={loadStatus}
          className="px-3.5 py-2 rounded-xl border border-white/15 text-xs text-stone-300 flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      <div className="bg-[#18181C] border border-white/10 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gold/15 border border-gold/40 text-gold flex items-center justify-center">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">
                {status?.connected
                  ? `Ligado: ${status.connectedEmail || 'Conta Google Pro'}`
                  : status?.oauthConfigured
                    ? 'Pronto para ligar conta Google'
                    : 'Configuração de credenciais Google pendente'}
              </p>
              <p className="text-xs text-stone-400">
                Apenas imagens seleccionadas e publicadas são servidas pelo proxy seguro /api/media/drive/:id
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {status?.oauthConfigured && !status.connected && (
              <button
                type="button"
                onClick={handleConnect}
                className="px-4 py-2.5 rounded-xl bg-gold text-obsidian text-xs font-bold"
              >
                Ligar Conta Google
              </button>
            )}
            {status?.connected && (
              <>
                <button
                  type="button"
                  onClick={handleSetupFolders}
                  className="px-4 py-2.5 rounded-xl border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5"
                >
                  <FolderPlus className="w-4 h-4 text-gold" />
                  Organizar Pastas
                </button>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-gold text-obsidian text-xs font-bold"
                >
                  Seleccionar imagens do Google Drive
                </button>
              </>
            )}
          </div>
        </div>

        {message && (
          <p className="text-xs text-gold-light bg-gold/10 border border-gold/30 rounded-xl p-3">
            {message}
          </p>
        )}

        {status?.folderStructure && (
          <div className="pt-3 border-t border-white/10">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-2">
              Pastas Autorizadas no Google Drive
            </p>
            <div className="grid sm:grid-cols-3 gap-2 text-xs">
              {Object.entries(status.folderStructure).map(([name, id]) => (
                <div key={name} className="bg-black/40 border border-white/10 rounded-xl px-3 py-2 flex justify-between">
                  <span className="text-stone-200">{name}</span>
                  <span className="text-[10px] text-stone-500 font-mono truncate max-w-[100px]">
                    {id}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <GoogleDrivePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        value={selectedMedia}
        onChange={setSelectedMedia}
      />
    </div>
  );
}
