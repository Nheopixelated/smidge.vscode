// The picture of a whole theme, for the dashboard and Theme Studio: a tiny window in its colors, with Smidge in front.
// theme: { picture, worn }. The colors come from the add-on and are only ever used to paint squares.
(function () {
  const [WIDE, HIGH] = [420, 84]; // the card shows as much of it as fits
  window.themeCard = ({ picture: p, worn }) => {
    const view = document.createElement('canvas');
    Object.assign(view, { width: WIDE, height: HIGH });
    const c = view.getContext('2d');
    const r = (color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
    r(p.title, 0, 0, WIDE, 9);
    for (const x of [6, 12, 18]) r(p.names, x, 3, 3, 3);
    r(p.bar, 0, 9, 12, 66);
    [p.mark, p.names, p.names].forEach((color, i) => r(color, 3, 15 + i * 12, 6, 6));
    r(p.side, 12, 9, 36, 66);
    r(p.chosen, 12, 27, 36, 9);
    [[18, 21], [21, 18], [21, 12], [18, 24], [18, 15]].forEach(([x, w], i) => r(p.names, x, 18 + i * 12, w, 3));
    r(p.tabs, 48, 9, WIDE, 12);
    r(p.editor, 48, 9, 39, 12);
    r(p.mark, 48, 9, 39, 3);
    r(p.text, 54, 15, 24, 3);
    r(p.editor, 48, 21, WIDE, 54);
    const [word, name, text, note] = p.words;
    [[[54, 45, note]], [[54, 15, word], [72, 27, name], [102, 9, p.text]], [[60, 9, p.text], [72, 18, text], [93, 12, p.text]], [[60, 21, name], [84, 12, word]], [[54, 12, word], [69, 15, text]]]
      .forEach((line, i) => { for (const [x, w, color] of line) r(color, x, 27 + i * 9, w, 3); });
    r(p.status, 0, 75, WIDE, 9);
    r(p.button, 0, 75, 12, 9);
    const smidge = document.createElement('canvas');
    window.Mascot.portrait(smidge, worn);
    const node = document.createElement('span');
    node.className = 'mini';
    node.setAttribute('aria-hidden', 'true');
    node.append(view, smidge);
    return node;
  };
})();
