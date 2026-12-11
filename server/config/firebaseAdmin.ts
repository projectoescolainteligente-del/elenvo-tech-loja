import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { initializeApp, cert, getApps, applicationDefault, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getMessaging, type Messaging } from 'firebase-admin/messaging';
import { env } from './env.js';

let adminApp: App | null = null;
let adminAuth: Auth | null = null;
let adminDb: Firestore | null = null;
let adminMessaging: Messaging | null = null;

function hasCloudRuntimeOrAdc(): boolean {
  if (process.env.K_SERVICE || process.env.FUNCTION_TARGET || process.env.FUNCTION_NAME) {
    return true;
  }
  const winAdc = process.env.APPDATA
    ? path.join(process.env.APPDATA, 'gcloud', 'application_default_credentials.json')
    : '';
  const unixAdc = path.join(
    os.homedir(),
    '.config',
    'gcloud',
    'application_default_credentials.json',
  );
  return Boolean((winAdc && fs.existsSync(winAdc)) || fs.existsSync(unixAdc));
}

function initAdmin(): void {
  if (getApps().length > 0) {
    adminApp = getApps()[0];
  } else if (env.firebaseServiceAccountJson) {
    const parsed = JSON.parse(env.firebaseServiceAccountJson);
    adminApp = initializeApp({
      credential: cert(parsed),
      projectId: parsed.project_id || env.firebaseProjectId || undefined,
    });
  } else if (
    env.googleApplicationCredentials &&
    fs.existsSync(env.googleApplicationCredentials)
  ) {
    const parsed = JSON.parse(fs.readFileSync(env.googleApplicationCredentials, 'utf8'));
    adminApp = initializeApp({
      credential: cert(parsed),
      projectId: parsed.project_id || env.firebaseProjectId || undefined,
    });
  } else if (process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    adminApp = initializeApp({
      projectId: env.firebaseProjectId || 'elenvo-tech-local',
    });
  } else if (env.firebaseProjectId && hasCloudRuntimeOrAdc()) {
    try {
      adminApp = initializeApp({
        credential: applicationDefault(),
        projectId: env.firebaseProjectId,
      });
    } catch {
      adminApp = null;
    }
  }

  if (adminApp) {
    adminAuth = getAuth(adminApp);
    adminDb = getFirestore(adminApp);
    try {
      adminDb.settings({ ignoreUndefinedProperties: true });
    } catch {
      // ignora se settings já tiver sido aplicado em hot-reload
    }
    adminMessaging = getMessaging(adminApp);
  }
}

initAdmin();

export function isAdminSdkReady(): boolean {
  return Boolean(adminApp && adminDb && adminAuth);
}

export function getAdminAuth(): Auth {
  if (!adminAuth) {
    throw new Error(
      'Firebase Admin Auth não configurado. Defina FIREBASE_SERVICE_ACCOUNT_JSON ou GOOGLE_APPLICATION_CREDENTIALS.',
    );
  }
  return adminAuth;
}

export function getAdminDb(): Firestore {
  if (!adminDb) {
    throw new Error(
      'Firebase Admin Firestore não configurado. Defina FIREBASE_SERVICE_ACCOUNT_JSON ou GOOGLE_APPLICATION_CREDENTIALS.',
    );
  }
  return adminDb;
}

export function getAdminMessaging(): Messaging | null {
  return adminMessaging;
}
