import { defineConfig } from 'vite';

// Served from the root of the custom domain: https://vanshagarwal.tech/
export default defineConfig({
  base: '/',
  build: {
    outDir: 'dist',
    target: 'es2020',
    assetsInlineLimit: 0,
  },
});
