import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths so the built game can be hosted from any folder/subpath.
  base: './',
  build: {
    // Three.js plus the game code live in the main chunk (~1.1 MB raw / ~310 KB gzip);
    // that is expected for a self-contained game bundle.
    chunkSizeWarningLimit: 1500,
  },
});
