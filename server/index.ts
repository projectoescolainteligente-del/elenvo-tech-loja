import { createApp } from './app.js';
import { env } from './config/env.js';
import { releaseExpiredReservations } from './services/orderService.js';

const app = createApp();

app.listen(env.port, () => {
  console.log(`[Elenvo Tech API] Servidor seguro a escutar em http://localhost:${env.port}`);
});

// Verifica reservas expiradas a cada 5 minutos quando o servidor Node estiver activo
setInterval(() => {
  releaseExpiredReservations().catch((err) => {
    console.warn('[Reservas] Erro ao libertar reservas expiradas:', err);
  });
}, 5 * 60_000);
