import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const demoBuild = mode === 'demo';

  return {
    plugins: [
      react(),
      {
        name: 'local-demo-route',
        configureServer(server) {
          server.middlewares.use((request, _response, next) => {
            const [pathname, query] = (request.url ?? '').split('?', 2);
            if (pathname === '/demo') request.url = `/demo.html${query ? `?${query}` : ''}`;
            next();
          });
        },
      },
    ],
    build: {
      outDir: demoBuild ? 'dist-demo' : 'dist',
      modulePreload: false,
      rollupOptions: {
        input: demoBuild ? 'demo.html' : 'index.html',
      },
    },
    server: {
      host: '0.0.0.0',
      allowedHosts: ['.lhr.life'],
    },
  };
});
