import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { createApp } from '../server/app.js';
import { releaseExpiredReservations } from '../server/services/orderService.js';

const expressApp = createApp();

export const api = onRequest(
  {
    region: 'europe-west1',
    memory: '512MiB',
    timeoutSeconds: 60,
  },
  expressApp,
);

export const expireStockReservations = onSchedule(
  {
    schedule: 'every 10 minutes',
    region: 'europe-west1',
  },
  async () => {
    const count = await releaseExpiredReservations();
    console.log(`[Elenvo Tech] Reservas expiradas libertadas: ${count}`);
  },
);
