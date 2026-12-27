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

export default defineConfig({
  base: './',
  plugins: [react(), plainScript],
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
