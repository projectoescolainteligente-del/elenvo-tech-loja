/* Service Worker dedicado ao Firebase Cloud Messaging (Admin PWA) */
/* eslint-disable no-undef */

importScripts('https://www.gstatic.com/firebasejs/11.4.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.4.0/firebase-messaging-compat.js');

// A configuração pública do cliente Firebase é injectada dinamicamente ou via query string do registo SW
const params = new URL(self.location.href).searchParams;
const apiKey = params.get('apiKey');
const projectId = params.get('projectId');
const messagingSenderId = params.get('messagingSenderId');
const appId = params.get('appId');

if (apiKey && projectId && messagingSenderId && appId) {
  firebase.initializeApp({
    apiKey,
    authDomain: params.get('authDomain') || `${projectId}.firebaseapp.com`,
    projectId,
    messagingSenderId,
    appId,
  });

  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    const data = payload.data || {};
    const title = payload.notification?.title || data.title || 'NOVA ENCOMENDA RECEBIDA';
    const body =
      payload.notification?.body ||
      data.body ||
      `Encomenda ${data.orderNumber || ''} recebida na loja.`;

    const url = data.orderId
      ? `/admin/encomendas?orderId=${encodeURIComponent(data.orderId)}`
      : '/admin/encomendas';

    self.registration.showNotification(title, {
      body,
      icon: '/icons/admin-192.svg',
      badge: '/icons/admin-192.svg',
      tag: data.orderId ? `order-${data.orderId}` : 'elenvo-admin',
      renotify: true,
      requireInteraction: true,
      vibrate: [200, 100, 200],
      data: { url, orderId: data.orderId || '' },
    });
  });
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/admin/encomendas';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.includes('/admin') && 'focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    }),
  );
});
