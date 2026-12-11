import { getAdminDb, getAdminMessaging, isAdminSdkReady } from '../config/firebaseAdmin.js';
import type { AdminNotification } from '../../src/shared/types.js';

export async function createAndPushAdminNotification(params: {
  type: AdminNotification['type'];
  title: string;
  body: string;
  orderId?: string;
  orderNumber?: string;
  productId?: string;
}): Promise<AdminNotification | null> {
  if (!isAdminSdkReady()) return null;

  const db = getAdminDb();
  const ref = db.collection('notifications').doc();
  const notification: AdminNotification = {
    id: ref.id,
    type: params.type,
    title: params.title,
    body: params.body,
    orderId: params.orderId,
    orderNumber: params.orderNumber,
    productId: params.productId,
    read: false,
    createdAt: new Date().toISOString(),
  };

  await ref.set(notification);

  const messaging = getAdminMessaging();
  if (!messaging) return notification;

  try {
    const adminsSnap = await db.collection('admins').where('active', '==', true).get();
    const tokens = new Set<string>();
    for (const docSnap of adminsSnap.docs) {
      const data = docSnap.data();
      if (Array.isArray(data.fcmTokens)) {
        for (const t of data.fcmTokens) {
          if (typeof t === 'string' && t.length > 20) tokens.add(t);
        }
      }
    }

    if (tokens.size === 0) return notification;

    const tokenList = Array.from(tokens);
    const response = await messaging.sendEachForMulticast({
      tokens: tokenList,
      notification: {
        title: params.title,
        body: params.body,
      },
      data: {
        type: params.type,
        title: params.title,
        body: params.body,
        orderId: params.orderId || '',
        orderNumber: params.orderNumber || '',
        productId: params.productId || '',
      },
      webpush: {
        headers: { Urgency: 'high' },
        fcmOptions: {
          link: params.orderId
            ? `/admin/encomendas?orderId=${encodeURIComponent(params.orderId)}`
            : '/admin/notificacoes',
        },
      },
    });

    // Limpeza automática de tokens inválidos/expirados
    const invalidTokens: string[] = [];
    response.responses.forEach((r, idx) => {
      if (!r.success) {
        const code = r.error?.code;
        if (
          code === 'messaging/registration-token-not-registered' ||
          code === 'messaging/invalid-registration-token'
        ) {
          invalidTokens.push(tokenList[idx]);
        }
      }
    });

    if (invalidTokens.length > 0) {
      for (const docSnap of adminsSnap.docs) {
        const existing: string[] = docSnap.data().fcmTokens || [];
        const filtered = existing.filter((t) => !invalidTokens.includes(t));
        if (filtered.length !== existing.length) {
          await docSnap.ref.update({ fcmTokens: filtered });
        }
      }
    }
  } catch (err) {
    console.warn('[FCM] Erro ao enviar notificação push:', err);
  }

  return notification;
}
