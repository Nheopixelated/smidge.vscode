import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// The finished game is one plain script, so it also runs inside the Cursed Arcade
// and by double-clicking index.html. Browsers refuse "module" scripts there.
const plainScript: Plugin = {
  name: 'plain-script',
  enforce: 'post',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => html.replace(/<script type="module" crossorigin/g, '<script defer').replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"')
  }
};

// Other people's work inside the game. Their licences have to travel along
const LIBRARIES = ['react', 'react-dom', 'scheduler', 'three'];
const licences: Plugin = {
  name: 'licences',
  generateBundle() {
    const texts = LIBRARIES.map((name) => `${name}\n\n${readFileSync(new URL(`node_modules/${name}/LICENSE`, import.meta.url), 'utf8').replace(/\r\n/g, '\n').trim()}`);
    this.emitFile({ type: 'asset', fileName: 'LICENSES.txt', source: `Smidge Festival uses these open source libraries.\n\n${texts.join(`\n\n${'-'.repeat(60)}\n\n`)}\n` });
  }
};

export default defineConfig({
  base: './',
  plugins: [react(), plainScript, licences],
  build: {
    outDir: '../media/festival', // the Cursed Arcade extension picks it up from here
    emptyOutDir: true,
    modulePreload: false,
    cssCodeSplit: false, // one separate style file: VS Code blocks styles hidden inside scripts
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: { format: 'iife', entryFileNames: 'festival.js', assetFileNames: 'festival[extname]' }
    }
  }
});
