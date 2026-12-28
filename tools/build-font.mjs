// Writes media/font.js: the game's own lettering (smidge-festival/src/ui/font.ts) for the panels in VS Code.
// Run it again when a letter changes. It needs a Node that can read TypeScript (23.6 or newer):  node tools/build-font.mjs
import { writeFileSync } from 'node:fs';
import { buildFont } from '../smidge-festival/src/ui/font.ts';

const data = (bold) => Buffer.from(buildFont(bold)).toString('base64');
writeFileSync(new URL('../media/font.js', import.meta.url), `// Made by tools/build-font.mjs. Don't change it by hand.
// Our own pixel letters. They are sharp at 16, 24 and 32 pixels. They are inside this script, because panels may not load font files.
(function () {
  const fonts = { '100 500': '${data(false)}', '600 900': '${data(true)}' };
  for (const [weight, text] of Object.entries(fonts)) {
    try { document.fonts.add(new FontFace('Smidge', Uint8Array.from(atob(text), (c) => c.charCodeAt(0)), { weight })); } catch (error) { console.warn('The pixel letters did not load', error); }
  }
})();
`);
