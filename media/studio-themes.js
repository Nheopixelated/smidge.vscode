// Theme Studio, part 3 of 4: the tab Themes. A click on a theme only shows it. Putting it on is another button, and VS Code asks first.
// page: what studio.js lends to this part, see there.
(function () {
  const S = window.Studio;
  const { el, plural } = S;

  S.themesTab = (page) => {
    const text = (words, cls = 'help') => el('p', { class: cls }, words);
    const strip = () => el('span', { class: 'strip', 'aria-hidden': 'true' }, Array.from({ length: 5 }, () => el('span')));
    const write = (node, words) => { if (node.textContent !== words) node.textContent = words; };
    const paint = (node, colors) => colors.forEach((color, i) => { node.children[i].style.backgroundColor = color ?? ''; });

    // ---------- What is on now ----------
    const using = Object.fromEntries([['panels', 'Panels', strip()], ['vscode', 'VS Code', strip()], ['smidge', 'Smidge', el('canvas', { class: 'pixels portrait', 'aria-hidden': 'true' })]].map(([tab, label, picture]) => {
      const x = { picture, name: el('b') };
      x.node = el('li', null, el('button', { onclick: () => page.choose(tab, true), title: 'Change it' }, picture, el('span', { class: 'what' }, label), x.name));
      return [tab, x];
    }));
    const back = page.act('back', '', undefined, 'link');

    // ---------- The theme you look at ----------
    const name = el('b');
    const words = text('');
    const more = text('');
    const does = {
      customize: el('button', { 'data-do': 'customize', onclick: () => page.choose('panels', true) }, 'Customize'),
      saveOwn: el('button', { 'data-do': 'saveOwn', onclick: () => ask('saveOwn') }, 'Save as my own'),
      copyOwn: page.act('copyOwn', 'Make a copy', () => ({ id: seen.id })),
      renameOwn: el('button', { 'data-do': 'renameOwn', onclick: () => ask('renameOwn') }, 'Rename'),
      removeOwn: page.act('removeOwn', 'Delete', () => ({ id: seen.id })),
      export: page.act('export', 'Export', () => (seen?.id ? { id: seen.id } : { made: page.made(), name: title() }))
    };
    const field = el('input', { type: 'text', maxlength: 40, spellcheck: 'false', autocomplete: 'off', id: 'theme-name' });
    const done = el('button', { class: 'main', 'data-do': 'name' }, 'Save');
    let asking = null; // what the name is for
    const form = el('form', { class: 'naming', hidden: true, onsubmit: (e) => {
      e.preventDefault();
      if (!field.value.trim()) return S.say('Type a name first.', true);
      if (asking === 'renameOwn') S.send('renameOwn', { id: seen.id, name: field.value });
      else S.send('saveOwn', { name: field.value, made: page.made() });
    }, onkeydown: (e) => { if (e.key === 'Escape') stop(true); } },
    el('label', { for: 'theme-name' }, 'Name of the theme'), field, done, el('button', { type: 'button', onclick: () => stop(true) }, 'Cancel'));
    function ask(what) {
      asking = what;
      form.hidden = false;
      field.value = what === 'renameOwn' ? seen.name : page.from()?.file ? title() : `My ${title() || 'theme'}`;
      field.focus();
      field.select();
    }
    function stop(focus) {
      const was = asking;
      asking = null;
      form.hidden = true;
      if (focus && was && !does[was].hidden) does[was].focus();
    }
    const bar = el('section', { class: 'trying', 'aria-label': 'The theme you look at' }, el('div', null, name, words, more), el('div', { class: 'deeds' }, Object.values(does)), form);

    // ---------- The cards ----------
    const card = (t) => {
      const x = { t, sign: el('span', { class: 'about' }) };
      x.node = el('button', { class: 'preset theme', 'aria-pressed': 'false', 'data-theme': t.id, title: t.about, onclick: () => { stop(); page.look(t); } }, window.themeCard(t), el('b', null, t.name), x.sign);
      return x;
    };
    const ready = page.ready().map(card);
    let own = [];
    let ownText = null;
    const ownList = el('div', { class: 'shelf three' });
    const none = text('You have none yet. Change some colors and press "Save as my own", or open a theme file of a friend.');
    const palettes = page.host().presets.map((preset) => {
      const picture = strip();
      paint(picture, ['dashboard.side', 'dashboard.raised', 'dashboard.glow', 'dashboard.main', 'dashboard.pink'].map((id) => preset.colors[id] || page.original(id)));
      const node = el('button', { class: 'preset', 'aria-pressed': 'false', 'data-preset': preset.id, title: preset.about, onclick: () => { stop(); page.palette(preset); } }, picture, el('b', null, preset.name));
      return { node, preset };
    });

    let seen = null; // the theme you look at, exactly as it is in the list. null when you changed something in it, or when it is none of them
    const title = () => page.from()?.name ?? seen?.name ?? '';
    const changedName = () => { const from = page.from(); return from && (from.file ? from.name : `${from.name}, changed by you`); };

    function show() {
      const host = page.host();
      const text = JSON.stringify(host.own);
      if (text !== ownText) {
        const at = document.activeElement?.dataset?.theme;
        ownText = text;
        own = host.own.map(card);
        ownList.replaceChildren(...own.map((x) => x.node));
        if (at) own.find((x) => x.t.id === at)?.node.focus();
      }
      none.hidden = own.length > 0;

      const all = [...own, ...ready];
      const from = page.from();
      const fits = all.filter((x) => page.fits(x.t));
      seen = (fits.find((x) => x.t.id === from?.id) ?? (from && !from.id ? null : fits[0]))?.t ?? null;
      for (const x of all) {
        x.node.setAttribute('aria-pressed', String(x.t === seen));
        write(x.sign, host.on?.id !== x.t.id ? '' : host.on.code ? 'In use' : 'On the panels');
        x.sign.hidden = !x.sign.textContent;
      }
      for (const { node, preset } of palettes) node.setAttribute('aria-pressed', String(!seen && page.wears(preset)));

      // What the bar says
      const isOwn = seen && host.own.some((t) => t.id === seen.id);
      const isOn = seen && host.on?.id === seen.id && host.on.code;
      write(name, seen ? seen.name : from ? changedName() : page.dirty() ? 'Your own colors' : 'What you have now');
      const dirty = page.dirty();
      write(words, isOn && !dirty ? 'You use this now.' : dirty ? 'You only look at it. Nothing is changed yet.' : seen ? 'It is on the panels. VS Code itself has other colors.' : from ? 'You use this now. "Save as my own" puts it in your list below.' : 'Click a theme to look at it. Nothing changes before you say so.');
      const lock = page.locked();
      write(more, [
        seen?.about, from?.file && !seen && from.file, lock && `${lock.name} opens at level ${lock.level}. Until then Smidge keeps the look he has.`
      ].filter(Boolean).join(' '));
      does.customize.hidden = !(seen || from);
      does.saveOwn.hidden = Boolean(seen);
      does.copyOwn.hidden = !seen;
      does.renameOwn.hidden = does.removeOwn.hidden = !isOwn;
      if (asking && does[asking].hidden) stop();

      const { wears } = host;
      paint(using.panels.picture, wears.panels.strip);
      write(using.panels.name, wears.panels.name);
      paint(using.vscode.picture, page.codeStrip());
      write(using.vscode.name, host.codeName ?? 'Unknown theme');
      const worn = JSON.stringify(wears.look.look);
      if (using.worn !== worn) window.Mascot.portrait(using.smidge.picture, wears.look.look);
      using.worn = worn;
      write(using.smidge.name, wears.look.name);
      back.hidden = !host.back;
      write(back, host.back ? `Back to ${host.back.name.replace(/^Your own/, 'your own')}` : '');
      return seen;
    }

    return {
      // The buttons of a deleted theme are gone, so the keyboard goes to the first one that is left
      deleted: () => { if (!document.activeElement || document.activeElement === document.body || document.activeElement.hidden) bar.querySelector('.deeds button:not([hidden])').focus(); },
      show, stop, title, name: () => changedName() ?? undefined, seen: () => seen,
      nodes: [
        el('div', { class: 'line' }, el('h2', null, 'In use now'), back), el('ul', { class: 'using' }, using.panels.node, using.vscode.node, using.smidge.node),
        bar,
        el('h2', null, 'Ready themes'), el('div', { class: 'shelf three' }, ready.map((x) => x.node)),
        el('div', { class: 'line' }, el('h2', null, 'Your themes'), page.act('import', 'Open a theme file')), none, ownList,
        el('details', { class: 'more' }, el('summary', null, el('b', null, 'Only panel colors'), el('span', { class: 'count' }, plural(palettes.length, 'palette'))), text('They leave VS Code itself and Smidge alone. Save keeps them.'), el('div', { class: 'shelf three' }, palettes.map((x) => x.node)))
      ]
    };
  };
})();
