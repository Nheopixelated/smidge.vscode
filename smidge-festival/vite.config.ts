import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// The finished game is one plain script, so it also runs inside smidge.vscode
// and by double-clicking index.html. Browsers refuse "module" scripts there.
const plainScript: Plugin = {
  name: 'plain-script',
  enforce: 'post',
  transformIndexHtml: {
    order: 'post',
    // The same line ends on every computer. On Windows some came out doubled, and Git no longer saw the page as text
    handler: (html) => html.replace(/\r+\n/g, '\n').replace(/<script type="module" crossorigin/g, '<script defer').replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"')
  }
};

// Other people's work inside the game. Their licences have to travel along: [name, where its text is]
const LIBRARIES = [
  ...['react', 'react-dom', 'scheduler', 'three'].map((name) => [name, `node_modules/${name}/LICENSE`]),
  ['earcut (a part of three)', 'licences/earcut.txt'] // three has a copy of it (3.0.2), but not its licence
];
const licences: Plugin = {
  name: 'licences',
  generateBundle() {
    const texts = LIBRARIES.map(([name, file]) => `${name}\n\n${readFileSync(new URL(file, import.meta.url), 'utf8').replace(/\r\n/g, '\n').trim()}`);
    this.emitFile({ type: 'asset', fileName: 'LICENSES.txt', source: `Smidge Festival uses these open source libraries.\n\n${texts.join(`\n\n${'-'.repeat(60)}\n\n`)}\n` });
  }
};

export default defineConfig({
  base: './',
  plugins: [react(), plainScript, licences],
  build: {
    outDir: '../media/festival', // the extension smidge.vscode picks it up from here
    emptyOutDir: true,
    modulePreload: false,
    cssCodeSplit: false, // one separate style file: VS Code blocks styles hidden inside scripts
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: { format: 'iife', entryFileNames: 'festival.js', assetFileNames: 'festival[extname]' }
    }
  }
});
