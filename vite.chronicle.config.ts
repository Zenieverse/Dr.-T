// ============================================================================
// STANDALONE STATIC BUILD CONFIG — ZENIEVERSE 2026 CHRONICLE
// Outputs a self-contained, zero-secret static site into `chronicle-dist/`
// suitable for GitHub Pages (`base: './'`). Copies only Chronicle images and
// deliberately excludes unrelated Dr. T public assets and Firebase env vars.
// ============================================================================

import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function finalizeChronicleBundle(outDirAbs: string): Plugin {
  return {
    name: 'zenieverse-chronicle-finalize',
    closeBundle() {
      const generatedHtml = path.join(outDirAbs, 'chronicle.html');
      const indexHtml = path.join(outDirAbs, 'index.html');
      if (fs.existsSync(generatedHtml)) {
        fs.renameSync(generatedHtml, indexHtml);
      }

      const srcAssetsDir = path.resolve(process.cwd(), 'public/assets/chronicle');
      const dstAssetsDir = path.join(outDirAbs, 'assets/chronicle');
      if (fs.existsSync(srcAssetsDir)) {
        fs.mkdirSync(dstAssetsDir, { recursive: true });
        for (const file of fs.readdirSync(srcAssetsDir)) {
          if (/\.(jpg|jpeg|png|webp|svg)$/i.test(file)) {
            fs.copyFileSync(path.join(srcAssetsDir, file), path.join(dstAssetsDir, file));
          }
        }
      }
    },
  };
}

const outDirAbs = path.resolve(process.cwd(), 'chronicle-dist');

export default defineConfig({
  base: './',
  publicDir: false,
  envPrefix: 'VITE_CHRONICLE_',
  plugins: [react(), tailwindcss(), finalizeChronicleBundle(outDirAbs)],
  build: {
    outDir: 'chronicle-dist',
    emptyOutDir: true,
    sourcemap: false,
    target: 'es2022',
    rollupOptions: {
      input: path.resolve(process.cwd(), 'chronicle.html'),
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/lucide-react')) {
            return 'ui-vendor';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
    hmr: false,
  },
});
