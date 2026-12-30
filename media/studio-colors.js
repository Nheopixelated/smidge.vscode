// Theme Studio, part 1 of 4: sums with colors, the lists of colors, and the box where you change one of them.
// studio-boards.js has the previews, studio-themes.js the tab Themes, and studio.js puts the page together. They share one object, window.Studio.
(function () {
  const S = window.Studio = {};
  const vscode = acquireVsCodeApi();
  S.send = (name, more) => vscode.postMessage({ type: 'studio', do: name, ...more });

  const el = S.el = (tag, props, ...children) => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props || {})) {
      if (value === undefined || value === null || value === false) continue;
      if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else if (key === 'class') node.className = value;
      else if (key === 'value' || key === 'checked') node[key] = value;
      else node.setAttribute(key, value === true ? '' : value);
    }
    for (const child of children.flat(Infinity)) if (child || child === 0) node.append(child);
    return node;
  };
  const write = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const name = (node, text) => { if (node.getAttribute('aria-label') !== text) node.setAttribute('aria-label', text); };
  // A button that can't be pressed now. The browser takes the keyboard away from a disabled button, and you would start at the top of the page
  // again after every Save. So the one you are on only says that it is off, and is really disabled when you leave it
  S.off = (node, off) => {
    const held = off && document.activeElement === node;
    node.disabled = off && !held;
    node.toggleAttribute('data-held', held);
    if (held) node.setAttribute('aria-disabled', 'true');
    else node.removeAttribute('aria-disabled');
  };
  document.addEventListener('focusout', ({ target }) => { if (target.matches?.('[data-held]') && document.activeElement !== target) S.off(target, true); }); // not when only the window changes
  document.addEventListener('click', (e) => { if (e.target.closest?.('[data-held]')) { e.preventDefault(); e.stopPropagation(); } }, true);
  const plural = S.plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  // ---------- Sums with colors: '#rrggbb', or '#rrggbbaa' where a color may be see-through ----------
  // '#abc', 'ABC' and '#AABBCC' become '#aabbcc'. Everything that is no color code is null. The add-on checks it again
  const read = S.read = (text, clear) => {
    const found = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(String(text).trim());
    if (!found) return null;
    const digits = found[1].length < 5 ? [...found[1]].map((d) => d + d).join('') : found[1];
    return digits.length === 8 && !clear ? null : `#${digits.toLowerCase()}`;
  };
  const two = (n) => Math.round(n).toString(16).padStart(2, '0');
  // How VS Code writes its colors into a page: '#1e1e1e' or 'rgba(255, 255, 255, 0.1)'
  S.fromCss = (text) => {
    const found = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+)(%?))?\s*\)$/.exec(text.trim());
    if (!found) return read(text, true);
    const solid = found[4] === undefined ? 1 : Number(found[4]) / (found[5] ? 100 : 1);
    return `#${found.slice(1, 4).map((n) => two(Math.min(255, Number(n)))).join('')}${solid < 1 ? two(solid * 255) : ''}`;
  };
  const parts = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const solid = S.solid = (color) => (color.length === 9 ? parseInt(color.slice(7), 16) / 255 : 1);
  const over = S.over = (front, back) => {
    const [a, f, b] = [solid(front), parts(front), parts(back)];
    return `#${f.map((c, i) => two(c * a + b[i] * (1 - a))).join('')}`;
  };
  const light = S.light = (color) => {
    const [r, g, b] = parts(color).map((n) => n / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  S.contrast = (a, b) => {
    const [low, high] = [light(a), light(b)].sort((m, n) => m - n);
    return (high + 0.05) / (low + 0.05);
  };
  function hsl(color) {
    const [r, g, b] = parts(color).map((n) => n / 255);
    const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
    const [l, d] = [(max + min) / 2, max - min];
    const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [Math.round(h * 60) % 360, `${Math.round((d ? d / (1 - Math.abs(2 * l - 1)) : 0) * 100)}%`, `${Math.round(l * 100)}%`];
  }
  const percent = (color) => `${Math.round(solid(color) * 100)}%`;

  // ---------- A list of colors ----------
  // what: { id, items, now, own, follows, change, back, alpha, reads, note } where the functions answer for one color id.
  // Rows of a closed group are only made when you open it
  S.List = class {
    constructor(what) {
      Object.assign(this, what);
      this.byId = new Map(this.items.map((item) => [item.id, item]));
      this.rows = [];
      this.groups = [];
      this.hard = new Set();
    }

    // All colors in groups that fold. choose: which items. The first group is open, so you see what a group is
    folded(items, open = 1) {
      const names = [...new Set(items.map((item) => item.group))];
      const node = el('div', { class: 'groups', onclick: (e) => this.pressed(e) });
      const groups = names.map((name, i) => {
        const own = items.filter((item) => item.group === name);
        const g = { name, items: own, list: el('ul', { class: 'colors' }), tins: el('span', { class: 'tins', 'aria-hidden': 'true' }, own.slice(0, 12).map(() => el('i'))), count: el('span', { class: 'count' }), was: '' };
        g.node = el('details', { class: 'group', open: i < open, 'data-group': name, ontoggle: () => { if (g.node.open) this.fill(g); } }, el('summary', null, el('b', null, name), g.count, g.tins), g.list);
        if (i < open) this.fill(g);
        return g;
      });
      node.append(...groups.map((g) => g.node));
      this.groups.push(...groups);
      return { node, groups };
    }
    flat(items) {
      const list = el('ul', { class: 'colors', onclick: (e) => this.pressed(e) });
      this.fill({ items, list });
      return list;
    }
    fill(g) {
      if (g.list.firstChild) return;
      for (const item of g.items) {
        const r = { item, was: null, swatch: el('i'), mark: el('span', { class: 'mark' }), value: el('span', { class: 'value' }) };
        r.pick = el('button', { class: 'pick', 'aria-expanded': 'false' }, el('span', { class: 'swatch', 'aria-hidden': 'true' }, r.swatch), el('span', { class: 'name' }, item.name), r.mark, r.value);
        r.node = el('li', { 'data-id': item.id }, r.pick);
        this.rows.push(r);
        g.list.append(r.node);
        this.showRow(r);
      }
    }
    pressed(e) {
      const pick = e.target.closest?.('.pick');
      const r = pick && this.rows.find((x) => x.pick === pick);
      if (r) editor.toggle(this, r);
    }

    // Only what really changed is written into the page
    show() {
      for (const r of this.rows) this.showRow(r);
      for (const g of this.groups) {
        const colors = g.items.slice(0, 12).map((item) => this.now(item.id) ?? '');
        const own = g.items.filter((item) => this.own(item.id)).length;
        const hard = g.items.some((item) => this.hard.has(item.id));
        const text = [colors, own, hard].join();
        if (g.was === text) continue;
        g.was = text;
        colors.forEach((color, i) => { g.tins.children[i].style.backgroundColor = color; });
        write(g.count, [own && `${own} yours`, hard && 'hard to read'].filter(Boolean).join(', '));
      }
    }
    showRow(r) {
      const { id } = r.item;
      const color = this.now(id);
      const [own, follows, hard] = [this.own(id), this.follows(id), this.hard.has(id)];
      const text = [color, own, follows, hard].join();
      if (r.was === text) return;
      r.was = text;
      r.swatch.style.backgroundColor = color ?? '';
      r.pick.classList.toggle('own', own);
      r.pick.classList.toggle('none', !color);
      write(r.value, !color ? 'not set' : solid(color) < 1 ? `${color.slice(0, 7)} ${percent(color)}` : color);
      write(r.mark, hard ? 'hard to read' : own ? 'yours' : follows ? 'follows' : '');
      r.mark.classList.toggle('hard', hard);
    }

    // Opens the group and the box of one color, and brings it into view
    jump(id, focus = true) {
      const { group } = this.byId.get(id);
      let r = this.rows.find((x) => x.item.id === id && x.node.offsetParent);
      if (!r) {
        const g = this.groups.find((x) => x.name === group && x.node.offsetParent && x.items.some((item) => item.id === id));
        if (!g) return;
        g.node.open = true;
        this.fill(g);
        r = this.rows.find((x) => x.item.id === id && g.list.contains(x.node));
        r.node.hidden = false;
      }
      editor.open(this, r);
      r.node.scrollIntoView({ block: 'center' });
      if (focus) r.pick.focus({ preventScroll: true });
    }

    // Shows only what fits the words. Empty shows everything again
    search(groups, words) {
      const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
      let found = 0;
      for (const g of groups) {
        if (wanted.length) this.fill(g);
        let some = false;
        for (const li of g.list.children) {
          const item = this.byId.get(li.dataset.id);
          const all = `${item.name} ${item.id} ${item.group} ${item.help ?? ''}`.toLowerCase();
          li.hidden = !wanted.every((word) => all.includes(word));
          if (!li.hidden) { some = true; found++; }
        }
        if (wanted.length) g.closed ??= !g.node.open;
        g.node.hidden = wanted.length > 0 && !some;
        g.node.open = wanted.length ? true : g.closed === undefined ? g.node.open : !g.closed;
        if (!wanted.length) delete g.closed;
      }
      return found;
    }
  };

  // ---------- The box where you change one color. There is only one, and it moves to the color you open ----------
  const editor = S.editor = (() => {
    const box = {};
    let [list, r] = [null, null];
    let wrong = '';
    const id = () => r.item.id;
    // What the color picker gives has no see-through part, so that stays as it was
    const put = (rgb, part = solid(list.now(id()) ?? '#000000')) => {
      wrong = '';
      list.change(id(), list.alpha(id()) === 'no' || part >= 1 ? rgb : rgb + two(part * 255));
    };
    // While you type, only a whole code counts. The last good color stays until then
    function typed(value, done) {
      const color = read(value, list.alpha(id()) !== 'no');
      if (color && (done || value.trim().replace('#', '').length >= 6)) {
        wrong = '';
        list.change(id(), color);
      } else if (done || !/^\s*#?[0-9a-f]{0,8}\s*$/i.test(value)) {
        wrong = `This is not a color code that fits here, so ${list.now(id()) ?? 'nothing'} stays. Use # and six signs from 0 to 9 and a to f, like #ffc95c.`;
      } else return;
      show(done);
    }
    box.picker = el('input', { type: 'color', oninput: (e) => put(e.target.value) });
    box.hex = el('input', { type: 'text', class: 'hex', maxlength: 20, spellcheck: 'false', autocomplete: 'off', 'aria-describedby': 'color-note', oninput: (e) => typed(e.target.value, false), onchange: (e) => typed(e.target.value, true) });
    box.numbers = el('p', { class: 'numbers' });
    box.clear = el('input', { type: 'range', min: 0, max: 100, step: 1, oninput: (e) => put((list.now(id()) ?? '#000000').slice(0, 7), Number(e.target.value) / 100) });
    box.much = el('span', { class: 'much', 'aria-hidden': 'true' }); // the slider says it itself
    box.clearRow = el('label', { class: 'clear' }, 'How solid', box.clear, box.much);
    box.copy = el('button', { 'data-do': 'copy', onclick: () => { S.send('copy', { color: list.now(id()) }); S.say('Copied.'); } }, 'Copy');
    box.paste = el('button', { 'data-do': 'paste', onclick: () => S.send('paste', { list: list.id, id: id() }) }, 'Paste');
    box.back = el('button', { 'data-do': 'clear', onclick: () => { wrong = ''; list.back(id()); box.picker.focus(); } });
    box.help = el('p', { class: 'help' });
    box.reads = el('ul', { class: 'reads' });
    box.note = el('p', { class: 'note', id: 'color-note', role: 'alert' });
    const node = el('div', { class: 'editor', role: 'group', onkeydown: (e) => { if (e.key === 'Escape') { const { pick } = r; close(); pick.focus(); } } },
      box.picker,
      el('div', { class: 'codes' }, el('label', null, el('span', { class: 'hidden' }, 'Color code'), box.hex), box.numbers),
      el('div', { class: 'deeds' }, box.copy, box.paste, box.back),
      box.clearRow, box.help, box.note, box.reads);

    function show(fieldToo) {
      if (!r) return;
      const color = list.now(id());
      const rgb = color?.slice(0, 7) ?? '#000000';
      const alpha = list.alpha(id());
      name(node, r.item.name);
      name(box.picker, `Choose a color for "${r.item.name}"`);
      box.picker.value = rgb;
      if (!wrong && (fieldToo || document.activeElement !== box.hex)) box.hex.value = color ?? '';
      write(box.numbers, color ? `RGB ${parts(rgb).join(', ')}   HSL ${hsl(rgb).join(', ')}` : 'The theme gives this no color.');
      box.clearRow.hidden = alpha === 'no';
      box.clear.max = alpha === 'must' ? 80 : 100;
      if (color) box.clear.value = Math.round(solid(color) * 100);
      if (color) box.clear.setAttribute('aria-valuetext', percent(color));
      write(box.much, color ? percent(color) : '');
      const back = list.backWord(id());
      write(box.back, back);
      S.off(box.back, !list.own(id()) && !wrong);
      write(box.help, [r.item.help, alpha === 'must' && 'This one is always a bit see-through, so it hides nothing.', list.note?.(id())].filter(Boolean).join(' '));
      write(box.note, wrong);
      if (wrong) box.hex.setAttribute('aria-invalid', 'true');
      else box.hex.removeAttribute('aria-invalid');
      const reads = color ? list.reads(id()).sort((a, b) => a.ratio / a.min - b.ratio / b.min).slice(0, 4) : [];
      const lines = reads.map(({ words, ratio, min }) => [`${words}: ${(Math.floor(ratio * 10) / 10).toFixed(1)} to 1. ${ratio >= min ? 'Good.' : `Hard to ${min < 4.5 ? 'see' : 'read'}, better is ${min} or more.`}`, ratio >= min]);
      if (box.reads.dataset.was !== JSON.stringify(lines)) {
        box.reads.dataset.was = JSON.stringify(lines);
        box.reads.replaceChildren(...lines.map(([words, good]) => el('li', { class: good ? '' : 'bad' }, words)));
      }
    }
    function open(newList, newRow) {
      if (r !== newRow) {
        r?.pick.setAttribute('aria-expanded', 'false');
        wrong = '';
        [list, r] = [newList, newRow];
        r.pick.setAttribute('aria-expanded', 'true');
        r.node.append(node);
      }
      S.look(list.id, id()); // first, because it finds out if the preview has a place for it
      show(true);
    }
    function close() {
      r?.pick.setAttribute('aria-expanded', 'false');
      node.remove();
      [list, r, wrong] = [null, null, ''];
      S.look(null);
    }
    const toggle = (newList, newRow) => (r === newRow ? close() : open(newList, newRow));
    const is = (listId, colorId) => Boolean(r) && list.id === listId && id() === colorId;
    const paste = (color) => {
      if (color) { wrong = ''; list.change(id(), color); } else wrong = 'There is no color code on your clipboard that fits here. It looks like #ffc95c.';
      show(true);
    };
    return { open, close, toggle, show, is, paste, get at() { return r && { list, id: id() }; } };
  })();
})();
