import { getAdminDb, isAdminSdkReady } from '../config/firebaseAdmin.js';

export async function recordAdminLog(params: {
  actorUid: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: string;
}): Promise<void> {
  if (!isAdminSdkReady()) return;
  try {
    const db = getAdminDb();
    const ref = db.collection('adminLogs').doc();
    await ref.set({
      id: ref.id,
      actorUid: params.actorUid,
      actorEmail: params.actorEmail,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      details: params.details || '',
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('[Audit] Falha ao gravar registo de actividade:', err);
  }
}
