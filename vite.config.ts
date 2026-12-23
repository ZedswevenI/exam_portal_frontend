import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  server: {
    port: 4300,
    host: '0.0.0.0',
    allowedHosts: true,
    proxy: {
      '/api': {
        target: loadEnv(mode, '.', 'DEV_API_TARGET').DEV_API_TARGET || 'http://127.0.0.1:4500',
        changeOrigin: true
      }
    }
  },
  preview: {
    allowedHosts: true
  }
}));
