import { defineConfig } from 'vite';

// The repo is served at https://vansh-agarwal.github.io/Portfolio/
export default defineConfig({
  base: '/Portfolio/',
  build: {
    outDir: 'dist',
    target: 'es2020',
    assetsInlineLimit: 0,
  },
});
