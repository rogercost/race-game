import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths so the built game can be hosted from any folder/subpath.
  base: './',
  build: {
    // Three.js plus the inlined Rapier WASM physics engine (~5 MB raw / ~1.8 MB gzip)
    // live in the main chunk; that is expected for a self-contained game bundle.
    chunkSizeWarningLimit: 5200,
  },
});
