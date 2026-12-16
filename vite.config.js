import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths so the built game can be hosted from any folder/subpath.
  base: './',
  build: {
    // Three.js is bundled into the main chunk; this is expected for a small game.
    chunkSizeWarningLimit: 900,
  },
});
