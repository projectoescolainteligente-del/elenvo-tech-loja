import type { NextFunction, Request, Response } from 'express';
import { getAdminAuth, getAdminDb, isAdminSdkReady } from '../config/firebaseAdmin.js';
import { env } from '../config/env.js';

export interface AuthenticatedAdminRequest extends Request {
  adminUser?: {
    uid: string;
    email: string;
    role: 'owner' | 'manager';
  };
}

export async function requireAdminAuth(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (!isAdminSdkReady()) {
    res.status(503).json({
      error:
        'Firebase Admin SDK não está configurado no servidor. Configure as credenciais no ficheiro .env.',
    });
    return;
  }

  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!token) {
    res.status(401).json({ error: 'Token de autenticação em falta.' });
    return;
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(token, true);
    const email = (decoded.email || '').toLowerCase();
    const db = getAdminDb();

    const adminDoc = await db.collection('admins').doc(decoded.uid).get();
    if (adminDoc.exists) {
      const data = adminDoc.data();
      if (!data?.active) {
        res.status(403).json({ error: 'Conta administrativa desactivada.' });
        return;
      }
      req.adminUser = {
        uid: decoded.uid,
        email: email || data.email || '',
        role: data.role === 'owner' ? 'owner' : 'manager',
      };
      next();
      return;
    }

    // Bootstrap automático seguro apenas para e-mails explicitamente listados em ADMIN_EMAILS no servidor
    if (email && env.adminEmails.includes(email)) {
      await db
        .collection('admins')
        .doc(decoded.uid)
        .set({
          uid: decoded.uid,
          email,
          displayName: decoded.name || email.split('@')[0],
          role: 'owner',
          active: true,
          fcmTokens: [],
          createdAt: new Date().toISOString(),
        });
      req.adminUser = { uid: decoded.uid, email, role: 'owner' };
      next();
      return;
    }

    res.status(403).json({
      error: 'Acesso negado. Este utilizador não tem privilégios administrativos.',
    });
  } catch (err) {
    console.warn('[Auth] Token inválido ou expirado:', err);
    res.status(401).json({ error: 'Sessão inválida ou expirada. Inicie sessão novamente.' });
  }
}
