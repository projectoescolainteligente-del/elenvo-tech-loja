import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { AdminApp } from './AdminApp';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  });
}

createRoot(document.getElementById('admin-root')!).render(
  <StrictMode>
    <AdminApp />
  </StrictMode>,
);
