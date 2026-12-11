import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  appOrigin: process.env.APP_ORIGIN || 'http://localhost:5173',
  tokenEncryptionKey:
    process.env.TOKEN_ENCRYPTION_KEY || 'dev-only-insecure-key-replace-in-production-32ch',

  firebaseProjectId:
    process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '',
  firebaseServiceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '',
  googleApplicationCredentials: process.env.GOOGLE_APPLICATION_CREDENTIALS || '',

  adminEmails: (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),

  googleClientId: process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  googleRedirectUri:
    process.env.GOOGLE_REDIRECT_URI || 'http://localhost:4000/api/admin/drive/oauth/callback',
  googleDriveRefreshToken: process.env.GOOGLE_DRIVE_REFRESH_TOKEN || '',

  driveCacheTtlSeconds: Number(process.env.DRIVE_CACHE_TTL_SECONDS || 1800),
  driveMaxCacheItems: Number(process.env.DRIVE_MAX_CACHE_ITEMS || 250),

  orderRateLimitWindowMs: Number(process.env.ORDER_RATE_LIMIT_WINDOW_MS || 60_000),
  orderRateLimitMax: Number(process.env.ORDER_RATE_LIMIT_MAX || 8),
};
