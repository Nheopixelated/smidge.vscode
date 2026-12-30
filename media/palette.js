// Puts the colors from Theme Studio on a panel while it is open. The first picture already has them, from a <style> in the page.
// Only these CSS variables can be set, and only to a plain color. They are the ones in src/palette.js.
(function () {
  const NAMES = {
    dashboard: ['--side', '--bg', '--panel', '--well', '--line', '--purple', '--text', '--heading', '--soft', '--faint', '--cyan', '--gold',
      '--main', '--main-hover', '--on-main', '--raised', '--raised-hover', '--on-raised', '--tab', '--focus', '--input-line', '--hint',
      '--progress', '--green', '--red', '--pink', '--pink-hover', '--pink-shadow',
      '--button-line', '--hover-line', '--link-hover', '--code-text', '--trouble', '--tab-text', '--tab-hover', '--tabs-line', '--divider', '--done', '--limit'],
    companion: ['--plum', '--drop', '--muted', '--cream', '--raised', '--on', '--paper', '--paper-ink', '--gold', '--ink', '--gold-hover', '--gold-light', '--gold-edge',
      '--off', '--knob', '--stage-line', '--outline']
  };
  // A color that is not in the list goes back to the original
  function paint(node, sheet, colors) {
    for (const name of NAMES[sheet]) {
      const color = colors && Object.hasOwn(colors, name) ? colors[name] : '';
      if (typeof color === 'string' && /^#[0-9a-f]{6}$/.test(color)) node.style.setProperty(name, color);
      else node.style.removeProperty(name);
    }
  }
  window.paintPalette = paint;

  const { place } = document.body.dataset;
  if (place === 'studio') return; // there only the preview is painted
  const sheet = place === 'mascot' ? 'companion' : 'dashboard';
  window.addEventListener('message', ({ data }) => {
    if (data?.type !== 'palette') return;
    paint(document.documentElement, sheet, data[sheet]);
    document.getElementById('first-colors')?.remove(); // it may be older than this message
  });
})();
