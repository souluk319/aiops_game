import { defineConfig } from "vite";

export default defineConfig({
  build: {
    // ponytail: Phaser is the engine bundle; split it only if startup time becomes a measured problem.
    chunkSizeWarningLimit: 1400,
  },
});
