import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: ['@feedback/contracts'],
  },
  build: {
    commonjsOptions: {
      include: [/node_modules/, /packages[/\\]contracts/],
    },
  },
  server: {
    proxy: {
      '/feedback': 'http://localhost:3000',
    },
  },
});
