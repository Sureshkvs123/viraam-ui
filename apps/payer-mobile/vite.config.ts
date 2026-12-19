import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: __dirname,
  plugins: [react()],
  server: {
    port: 5101,
    host: true,
    allowedHosts: true,
    hmr: process.env.VIRAAM_PREVIEW ? { clientPort: 443 } : undefined,
  },
});
