import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, updateDoc, writeBatch } from 'firebase/firestore';
import { BellRing, CheckCheck, Volume2, VolumeX } from 'lucide-react';
import { db } from '@shared/firebase';
import { formatDateTime } from '@shared/format';
import { useAdmin } from '../context/AdminContext';

export function NotificationsPage() {
  const {
    notifications,
    unreadNotifications,
    soundEnabled,
    setSoundEnabled,
    enablePushNotifications,
  } = useAdmin();
  const navigate = useNavigate();
  const [pushStatus, setPushStatus] = useState('');

  const handleActivatePush = async () => {
    const res = await enablePushNotifications();
    setPushStatus(res.message);
  };

  const handleOpenNotification = async (id: string, orderId?: string) => {
    if (db) {
      await updateDoc(doc(db, 'notifications', id), { read: true }).catch(() => {});
    }
    if (orderId) {
      navigate(`/admin/encomendas?orderId=${encodeURIComponent(orderId)}`);
    }
  };

  const markAllRead = async () => {
    if (!db) return;
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    const batch = writeBatch(db);
    unread.forEach((n) => batch.update(doc(db!, 'notifications', n.id), { read: true }));
    await batch.commit();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-white">
            Notificações em Tempo Real
          </h1>
          <p className="text-xs text-stone-400">
            {unreadNotifications} notificação(ões) por ler • Firebase Cloud Messaging
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="px-3.5 py-2 rounded-xl border border-white/15 text-xs text-stone-200 flex items-center gap-1.5"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-gold" /> : <VolumeX className="w-4 h-4 text-stone-400" />}
            {soundEnabled ? 'Som Activo' : 'Som Silenciado'}
          </button>

          <button
            type="button"
            onClick={handleActivatePush}
            className="px-4 py-2 rounded-xl bg-gold text-obsidian text-xs font-bold flex items-center gap-1.5"
          >
            <BellRing className="w-4 h-4" />
            Activar Push neste Telemóvel
          </button>

          {unreadNotifications > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="px-3.5 py-2 rounded-xl border border-white/15 text-xs text-stone-300 flex items-center gap-1.5"
            >
              <CheckCheck className="w-4 h-4" />
              Marcar tudo como lido
            </button>
          )}
        </div>
      </div>

      {pushStatus && (
        <p className="text-xs text-gold-light bg-gold/10 border border-gold/30 rounded-xl p-3">
          {pushStatus}
        </p>
      )}

      <div className="space-y-2.5">
        {notifications.length === 0 ? (
          <div className="bg-[#18181C] border border-white/10 rounded-2xl p-10 text-center text-xs text-stone-400">
            Ainda não existem notificações registadas.
          </div>
        ) : (
          notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => handleOpenNotification(n.id, n.orderId)}
              className={`w-full text-left rounded-2xl p-4 border transition-colors ${
                n.read
                  ? 'bg-[#18181C] border-white/10 text-stone-300'
                  : 'bg-gold/10 border-gold/50 text-white'
              }`}
            >
              <div className="flex justify-between items-start gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-gold-light">
                  {n.title}
                </p>
                <span className="text-[10px] text-stone-400 shrink-0">
                  {formatDateTime(n.createdAt)}
                </span>
              </div>
              <p className="text-xs mt-1 leading-relaxed">{n.body}</p>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
