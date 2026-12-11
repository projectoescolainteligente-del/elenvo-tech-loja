import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

function adminSpaRewritePlugin(): Plugin {
  const rewriteMiddleware = (
    req: { url?: string },
    _res: unknown,
    next: () => void,
  ) => {
    const url = req.url || '';
    const pathname = url.split('?')[0];
    if (
      (pathname === '/admin' || pathname.startsWith('/admin/')) &&
      !pathname.includes('.')
    ) {
      req.url = '/admin/index.html';
    }
    next();
  };

  return {
    name: 'admin-spa-rewrite',
    configureServer(server) {
      server.middlewares.use(rewriteMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewriteMiddleware);
    },
  };
}

export default defineConfig({
  plugins: [react(), adminSpaRewritePlugin()],
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, 'src/shared'),
      '@store': path.resolve(__dirname, 'src/store'),
      '@admin': path.resolve(__dirname, 'src/admin'),
    },
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        admin: path.resolve(__dirname, 'admin/index.html'),
      },
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-firebase': [
            'firebase/app',
            'firebase/auth',
            'firebase/firestore',
            'firebase/messaging',
          ],
          'vendor-icons': ['lucide-react'],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
