// Tests for the Theme Studio: the list of colors, the presets, what gets saved, and what must never get through.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, temp, withArcade } = require('./fake-vscode');
const P = require(path.join(ROOT, 'src', 'palette'));

const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), 'utf8');
const SHEETS = { dashboard: ['arcade.css'], companion: ['look.css', 'companion.css'] };
const plain = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const cssOf = (sheet) => plain(SHEETS[sheet].map((name) => read('media', name)).join('\n'));
const tokenFor = (sheet, cssVar) => P.TOKENS.find((t) => t.sheet === sheet && t.cssVar === cssVar);
const GOOD_CSS = /^(:root\s*\{(--[a-z][a-z0-9-]*:\s*#[0-9a-f]{6};?\s*)+\})?$/;

// Our own sum for contrast, so a mistake in palette.js can't hide itself
function ratio(a, b) {
  const [x, y] = [a, b].map((color) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  });
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// Things people could type, or a harmful file could hold, to get out of a color and into the page
const NASTY = [
  'red', '', ' ', '#', '#ab', '#abcd', '#abcde', '#abcdef0', '#abcdef00', '#ggg', '#12 345', '##abcdef', '0xabcdef', 'rgb(1,2,3)', 'transparent', 'inherit',
  '#abc;', '#abcdef;color:red', '#abcdef}body{display:none', '#abcdef}</style><script>alert(1)</script>', '</style><img src=x onerror=alert(1)>',
  'url(https://evil.example/x.png)', '#abcdef;background:url(//evil.example)', 'var(--text)', 'expression(alert(1))', '#abcdef/**/', '\\23 abcdef', '#abcdef !important',
  '#abc\n}*{color:red', '#abc\n#def', '#abcdef\u0000', '＃abcdef', '#ａｂｃ', '#١٢٣', 'javascript:alert(1)', '@import "x"', 'x'.repeat(5000),
  null, undefined, true, 0, 123, 123456, NaN, 0xabcdef, 10n, [], ['#abcdef'], {}, { toString: () => '#abcdef' }, new String('#abcdef'), Symbol('#abc'), () => '#abcdef'
];
const show = (x) => (typeof x === 'object' ? JSON.stringify(x) : String(x)).slice(0, 60);
const GOLD = 'dashboard.gold';

test('the list of colors has no doubles, and every color is a real one', () => {
  assert.equal(P.KEY, 'palette');
  assert.ok(P.TOKENS.length >= 20 && P.TOKENS.length <= 80, `${P.TOKENS.length} colors`);
  assert.equal(new Set(P.TOKENS.map((t) => t.id)).size, P.TOKENS.length);
  assert.equal(new Set(P.TOKENS.map((t) => `${t.sheet} ${t.cssVar}`)).size, P.TOKENS.length);
  assert.equal(new Set(P.TOKENS.map((t) => `${t.group} ${t.name}`)).size, P.TOKENS.length, 'two colors with the same name in one group');
  for (const t of P.TOKENS) {
    assert.match(t.value, /^#[0-9a-f]{6}$/, t.id);
    assert.match(t.cssVar, /^--[a-z][a-z0-9-]*$/, t.id);
    assert.ok(Object.hasOwn(SHEETS, t.sheet) && t.id.startsWith(`${t.sheet}.`), t.id);
    for (const word of [t.name, t.group]) assert.ok(typeof word === 'string' && word.trim(), t.id);
  }
  for (const id of ['dashboard.gold', 'companion.gold']) assert.ok(P.TOKENS.some((t) => t.id === id), id);
});

test('every color is in its stylesheet with exactly that value, and is used there', () => {
  for (const t of P.TOKENS) {
    const css = cssOf(t.sheet);
    const roots = [...css.matchAll(/:root[^{}]*\{([^}]*)\}/g)].map((m) => m[1]).join(';');
    const found = [...roots.matchAll(new RegExp(`(?:^|[;\\s])${t.cssVar}\\s*:\\s*([^;]+)`, 'g'))].map((m) => m[1].trim());
    assert.deepEqual(found.map((x) => P.hex(x) ?? x), [t.value], `${t.id} (${t.cssVar})`);
    assert.match(css, new RegExp(`var\\(\\s*${t.cssVar}\\s*[,)]`), `${t.id} changes nothing you can see`);
  }
});

// Colors that stay as they are, each with its reason. A new fixed color has to be added here on purpose, or become a token.
const FIXED = [
  { file: 'arcade.css', where: /\.poster/, why: 'part of the drawn picture of the game' },
  { file: '*', where: /vscode-high-contrast/, why: 'high contrast has its own colors, and they must win' }
];
const FIXED_NAMES = { // names in :root that you can't change, with the reason
  'companion --night': 'the night sky behind the drawn picture of Smidge',
  'companion --high': 'a plain button under the mouse, and the companion has no plain button'
};

test('no fixed color is left that you would expect to change', () => {
  const COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\([^)]*\)|(?<![-\w])(?:white|black|red|green|blue|gold|pink|cyan|purple|orange|yellow|gray|grey|silver|teal|navy|maroon|olive|lime)(?![-\w])/gi;
  const left = [];
  for (const [sheet, files] of Object.entries(SHEETS)) for (const file of files) {
    for (const [, selector, body] of plain(read('media', file)).matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
      if (/:root/.test(selector)) {
        for (const [, name, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) {
          if (!value.match(COLOR) || tokenFor(sheet, name) || FIXED_NAMES[`${sheet} ${name}`]) continue;
          if (new RegExp(`var\\(\\s*${name}\\s*[,)]`).test(cssOf(sheet))) left.push(`${file}: ${name}: ${value}`);
        }
      } else if (body.match(COLOR) && !FIXED.some((x) => ['*', file].includes(x.file) && x.where.test(selector))) {
        left.push(`${file}: ${selector.trim()}: ${body.match(COLOR).join(', ')}`);
      }
    }
  }
  assert.deepEqual(left, []);
});

test('the original palette comes first and changes nothing', () => {
  assert.equal(P.PRESETS[0].id, 'original');
  assert.deepEqual(P.PRESETS[0].colors, {});
  assert.deepEqual(P.resolve({}), Object.fromEntries(P.TOKENS.map((t) => [t.id, t.value])));
  assert.deepEqual([P.cssFor('dashboard', {}), P.cssFor('companion', {})], ['', '']);
  const everything = Object.fromEntries(P.TOKENS.map((t) => [t.id, t.value.toUpperCase()]));
  assert.deepEqual(P.cleanPalette(everything), {}, 'the original written out in full is still the original');
});

test('contrast is counted the official way', () => {
  for (const [a, b, wanted] of [['#000000', '#ffffff', 21], ['#ffffff', '#ffffff', 1], ['#767676', '#ffffff', 4.54], ['#ff0000', '#ffffff', 4.0]]) {
    assert.ok(Math.abs(P.contrast(a, b) - wanted) < 0.01, `${a} on ${b}: ${P.contrast(a, b)}`);
    assert.equal(P.contrast(a, b), P.contrast(b, a));
  }
  const bad = P.problems({ 'dashboard.text': tokenFor('dashboard', '--panel').value });
  assert.ok(bad.length > 0, 'text in the color of its card must be noticed');
  assert.ok(JSON.stringify(bad).includes('dashboard.text'));
});

test('every pair names two real colors, and the important ones are there', () => {
  const ids = new Set(P.TOKENS.map((t) => t.id));
  for (const pair of P.PAIRS) {
    assert.ok(ids.has(pair.front) && ids.has(pair.back), JSON.stringify(pair));
    assert.ok([3, 4.5].includes(pair.min) && pair.name, JSON.stringify(pair));
  }
  // text that is on the screen all day
  for (const [sheet, front, back] of [
    ['dashboard', '--text', '--panel'], ['dashboard', '--soft', '--panel'], ['dashboard', '--on-raised', '--raised'], ['dashboard', '--text', '--side'], ['dashboard', '--text', '--bg'],
    ['dashboard', '--on-main', '--main'], ['dashboard', '--on-main', '--pink'], ['dashboard', '--text', '--well'], ['companion', '--muted', '--plum'], ['companion', '--paper-ink', '--paper'], ['companion', '--ink', '--gold']
  ]) {
    const [f, b] = [tokenFor(sheet, front), tokenFor(sheet, back)];
    assert.ok(f && b, `${sheet} ${front} or ${back} can't be changed`);
    assert.ok(P.PAIRS.some((x) => x.front === f.id && x.back === b.id && x.min === 4.5), `nobody checks ${f.id} on ${b.id}`);
  }
});

test('there are six presets, all complete, different and readable', () => {
  assert.equal(P.PRESETS.length, 6);
  assert.equal(new Set(P.PRESETS.map((x) => x.id)).size, 6);
  assert.equal(new Set(P.PRESETS.map((x) => JSON.stringify(P.resolve(x.colors)))).size, 6);
  const unreadable = [];
  for (const preset of P.PRESETS) {
    assert.ok(preset.name && preset.about, preset.id);
    assert.deepEqual(P.cleanPalette(preset.colors), preset.colors, `${preset.id} holds something that is not kept`);
    const colors = P.resolve(preset.colors);
    for (const pair of P.PAIRS) {
      const is = ratio(colors[pair.front], colors[pair.back]);
      if (is < pair.min) unreadable.push(`${preset.id}: ${pair.front} on ${pair.back} is ${is.toFixed(2)}, needs ${pair.min}`);
    }
    for (const sheet of Object.keys(SHEETS)) assert.match(P.cssFor(sheet, preset.colors), GOOD_CSS);
    if (preset.id !== 'original') for (const sheet of Object.keys(SHEETS)) assert.notEqual(P.cssFor(sheet, preset.colors), '', `${preset.id} leaves the ${sheet} as it was`);
  }
  assert.deepEqual(unreadable, []);
  for (const preset of P.PRESETS) assert.deepEqual(P.problems(preset.colors), [], preset.id);
});

test('HEX colors are understood in the usual ways of writing', () => {
  for (const [typed, wanted] of [['#abc', '#aabbcc'], ['ABC', '#aabbcc'], ['#AABBCC', '#aabbcc'], ['aabbcc', '#aabbcc'], ['  #1A2b3C ', '#1a2b3c'], ['000', '#000000'], ['#123456', '#123456']]) {
    assert.equal(P.hex(typed), wanted, typed);
  }
});

test('anything that is not a HEX color is refused', () => {
  for (const x of NASTY) assert.equal(P.hex(x), null, show(x));
});

test('a palette keeps only known names with real colors', () => {
  const raw = { [GOLD]: ' ABC ', 'companion.gold': tokenFor('companion', '--gold').value.toUpperCase(), 'dashboard.nothing': '#111111', gold: '#111111', '--gold': '#111111', body: '#111111', toString: '#111111' };
  const before = JSON.stringify(raw);
  const clean = P.cleanPalette(raw);
  assert.deepEqual(clean, { [GOLD]: '#aabbcc' });
  assert.equal(JSON.stringify(raw), before);
  assert.notEqual(P.cleanPalette(clean), clean);
  for (const x of NASTY.filter((y) => typeof y !== 'bigint')) assert.deepEqual(P.cleanPalette({ [GOLD]: x, 'dashboard.text': '#123456' }), { 'dashboard.text': '#123456' }, show(x));
  for (const x of NASTY) assert.deepEqual(P.cleanPalette(x), {}, show(x));
  assert.deepEqual(P.cleanPalette([[GOLD, '#123456']]), {});
});

test('names that belong to JavaScript itself never count', () => {
  const evil = JSON.parse('{"__proto__":{"dashboard.gold":"#123456","dirty":"#123456"},"constructor":"#123456","prototype":"#123456","hasOwnProperty":"#123456","valueOf":"#123456"}');
  assert.deepEqual(Object.keys(P.cleanPalette(evil)), []);
  assert.equal(P.cleanPalette(evil)[GOLD], undefined);
  assert.equal({}.dirty, undefined);
  assert.deepEqual(P.cleanPalette(Object.create({ [GOLD]: '#123456' })), {}, 'a borrowed color is not its own');
  assert.deepEqual(P.resolve(evil), P.resolve({}));
  assert.deepEqual([P.cssFor('dashboard', evil), P.cssFor('__proto__', { [GOLD]: '#123456' }), P.cssFor('constructor', { [GOLD]: '#123456' })], ['', '', '']);
});

test('a palette that is far too big is refused as a whole', () => {
  const many = (n) => ({ ...Object.fromEntries(Array.from({ length: n - 1 }, (_, i) => [`x${i}`, 1])), [GOLD]: '#123456' });
  assert.deepEqual(P.cleanPalette(many(200)), { [GOLD]: '#123456' });
  assert.deepEqual(P.cleanPalette(many(201)), {});
  assert.deepEqual(P.cleanPalette({ [GOLD]: '#123456', x: 'y'.repeat(P.MAX_FILE) }), {});
  assert.deepEqual(P.cleanPalette({ [GOLD]: '#123456', x: { deep: ['y'.repeat(P.MAX_FILE)] } }), {});
});

test('cleaning never throws, whatever comes in', () => {
  const circle = { [GOLD]: '#123456' };
  circle.me = circle;
  const gone = Proxy.revocable({}, {});
  gone.revoke();
  const trap = Object.defineProperty({}, GOLD, { enumerable: true, get() { throw new Error('trap'); } });
  for (const x of [circle, trap, gone.proxy, { [GOLD]: '#123456', n: 1n }, new Map([[GOLD, '#123456']]), new Date(), /x/]) {
    for (const f of [P.cleanPalette, P.resolve, P.problems, (y) => P.cssFor('dashboard', y)]) assert.doesNotThrow(() => f(x));
  }
});

test('missing values fall back to the original', () => {
  for (const x of [undefined, null, {}, { [GOLD]: undefined }, { [GOLD]: null }, { [GOLD]: '' }]) assert.deepEqual(P.resolve(x), P.resolve({}));
  assert.equal(P.resolve({ [GOLD]: '#123456' })[GOLD], '#123456');
  assert.equal(P.resolve({ [GOLD]: '#123456' })['companion.gold'], tokenFor('companion', '--gold').value);
});

test('only checked colors ever become CSS', () => {
  assert.equal(P.cssFor('dashboard', { [GOLD]: '#ABCDEF' }).replace(/[\s;]/g, ''), ':root{--gold:#abcdef}');
  assert.equal(P.cssFor('companion', { [GOLD]: '#abcdef' }), '');
  assert.equal(P.cssFor('nowhere', { [GOLD]: '#abcdef' }), '');
  for (const x of NASTY) for (const sheet of [...Object.keys(SHEETS), x]) {
    for (const palette of [x, { [GOLD]: x }, typeof x === 'symbol' ? {} : { [String(x)]: '#abcdef' }, { [GOLD]: x, 'companion.gold': '#abcdef' }]) {
      const css = P.cssFor(sheet, palette);
      assert.match(css, GOOD_CSS, show(x));
      for (const [, name] of css.matchAll(/(--[\w-]+):/g)) assert.ok(tokenFor(sheet, name));
    }
  }
});

test('a palette file can be written and read again, and other files are refused', () => {
  const palette = { [GOLD]: '#123456', 'companion.gold': '#654321' };
  const text = P.writeFile(palette, 'My colors');
  assert.deepEqual(JSON.parse(text), { cursedArcadePalette: 1, name: 'My colors', colors: palette });
  assert.deepEqual(P.readFile(text), { name: 'My colors', colors: palette });
  assert.deepEqual(P.readFile(P.writeFile({}, 'x')), { name: 'x', colors: {} });
  assert.deepEqual(JSON.parse(P.writeFile({ [GOLD]: 'red}', evil: '#123456' }, 'x')).colors, {}, 'nothing unchecked goes into a file either');
  const file = (x) => JSON.stringify({ cursedArcadePalette: 1, name: 'x', colors: {}, ...x });
  for (const x of ['', ' ', '{', 'null', '5', '"text"', '[]', '{}', '{"colors":{}}', JSON.stringify({ smidgeFestival: 1, settings: {} }), file({ name: 'x'.repeat(P.MAX_FILE) }), `${file()}${' '.repeat(P.MAX_FILE)}`, null, undefined, 5, {}]) {
    assert.equal(P.readFile(x), null, show(x));
  }
  for (const colors of [null, 'red', [], 5, { [GOLD]: 'url(x)' }]) assert.deepEqual(P.readFile(file({ colors }))?.colors ?? {}, {}, show(colors));
  for (const x of NASTY.filter((y) => typeof y === 'string' && y.length < 100)) {
    assert.deepEqual(P.readFile(file({ colors: { [GOLD]: x, [x]: '#123456', 'dashboard.text': '#123456' } })).colors, { 'dashboard.text': '#123456' }, show(x));
  }
  assert.deepEqual(Object.keys(P.readFile('{"cursedArcadePalette":1,"name":"x","colors":{"__proto__":{"dashboard.gold":"#123456"},"constructor":"#123456"}}').colors), []);
});

test('the name in a file is short plain text', () => {
  const name = (x) => P.readFile(JSON.stringify({ cursedArcadePalette: 1, name: x, colors: {} }))?.name;
  assert.equal(name('Night\u0000 \u001b[31mshop\n\u007f').search(/[\u0000-\u001f\u007f-\u009f]/), -1);
  assert.ok(name('x'.repeat(500)).length <= 40);
  for (const x of [undefined, null, 5, {}, ['a']]) assert.ok(typeof (name(x) ?? '') === 'string', show(x));
  assert.ok(JSON.parse(P.writeFile({}, `a\u0007${'b'.repeat(90)}`)).name.length <= 40);
});

// ---------- The whole add-on in a pretend VS Code ----------
const STUDIO = 'cursedArcade.themeStudio';
const studioOf = (world) => world.panels.filter((x) => x.type === STUDIO).at(-1);
const last = (web, type) => web.heard.filter((m) => m.type === type).at(-1);
async function openStudio(world) {
  await world.commands[STUDIO]();
  const panel = studioOf(world);
  await panel.webview.say({ type: 'studio', do: 'ready' });
  return panel;
}
const saveColors = (panel, colors) => panel.webview.say({ type: 'studio', do: 'save', colors });

// The page may only load our own files, and only scripts and styles that carry the secret word of this page
function checkPage(html) {
  const policy = html.match(/Content-Security-Policy" content="([^"]*)"/)[1];
  const word = policy.match(/script-src 'nonce-([^']+)'/)?.[1];
  assert.match(policy, /default-src 'none'/);
  assert.ok(word?.length >= 16 && !/unsafe|\*|https?:(?!\/\/safe\.example)/.test(policy), policy);
  for (const [tag] of html.matchAll(/<(?:script|style)\b[^>]*>/g)) assert.ok(tag.includes(`nonce="${word}"`), tag);
  if (/<style/.test(html)) assert.ok(policy.match(/style-src ([^;]*)/)[1].includes(`'nonce-${word}'`), 'the first paint would have the old colors');
  assert.ok(!/\son\w+\s*=|javascript:|\sstyle=/i.test(html), 'code or style inside a tag');
  for (const [, link] of html.matchAll(/(?:src|href)="([^"]*)"/g)) assert.ok(link.startsWith('https://safe.example/media/') && fs.existsSync(path.join(ROOT, link.slice(21))), link);
  return word;
}
const styleIn = (html) => [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('').trim();

test('the Theme Studio opens by command and from the dashboard, once, on a safe page', () => withArcade({}, async (world) => {
  const pkg = JSON.parse(read('package.json'));
  const entry = pkg.contributes.commands.find((c) => c.command === STUDIO);
  assert.deepEqual([entry?.title, entry?.category], ['Open Theme Studio', 'smidge.vscode']);
  const panel = await openStudio(world);
  assert.equal(panel.title, 'Theme Studio');
  const options = { ...panel.options, ...panel.webview.options };
  assert.deepEqual([options.enableScripts, options.retainContextWhenHidden, options.enableCommandUris ?? false], [true, true, false]);
  assert.ok(options.localResourceRoots.length && options.localResourceRoots.every((r) => r.fsPath.startsWith(path.join(ROOT, 'media'))));
  const word = checkPage(panel.webview.html);
  const { palette, tokens, presets, pairs } = last(panel.webview, 'studio-state');
  assert.deepEqual([palette, tokens, presets, pairs], [{}, P.TOKENS, P.PRESETS, P.PAIRS]);

  const board = await world.side('dashboard');
  await board.say({ type: 'do', name: 'themeStudio' }); // the button on the dashboard card
  assert.match(read('media', 'dashboard.js'), /'themeStudio'/, 'no button on the dashboard');
  assert.deepEqual([world.panels.length, panel.revealed], [1, 1]);
  panel.dispose();
  const again = await openStudio(world);
  assert.deepEqual([world.panels.length, again.closed], [2, false]);
  assert.notEqual(checkPage(again.webview.html), word, 'every page needs its own secret word');
  assert.deepEqual(world.log.config, []);
}));

test('saved colors reach every open panel, and come back after a restart', async () => {
  const memory = {};
  await withArcade({ memory }, async (world) => {
    const [board, friend] = [await world.side('dashboard'), await world.side('mascot')];
    const plainPage = board.html;
    assert.equal(styleIn(plainPage), '');
    const panel = await openStudio(world);
    await saveColors(panel, { [GOLD]: 'ABCDEF', 'companion.gold': '#123' });
    assert.deepEqual(memory.palette, { [GOLD]: '#abcdef', 'companion.gold': '#112233' });
    for (const web of [board, friend]) {
      const { dashboard, companion } = last(web, 'palette');
      assert.deepEqual([dashboard, companion], [{ '--gold': '#abcdef' }, { '--gold': '#112233' }]);
    }
    assert.deepEqual(last(panel.webview, 'studio-state').palette, memory.palette);
    assert.deepEqual(world.log.kept.filter(([, key]) => key === 'palette').map(([box]) => box), ['global']);
  });
  await withArcade({ memory }, async (world) => {
    const [board, friend] = [await world.side('dashboard'), await world.side('mascot')];
    await world.arcade.actions.openLobby();
    for (const [html, color] of [[board.html, '#abcdef'], [friend.html, '#112233'], [world.panels[0].webview.html, '#abcdef']]) {
      checkPage(html);
      assert.equal(styleIn(html).replace(/[\s;]/g, ''), `:root{--gold:${color}}`);
      assert.ok(html.indexOf('<style') > html.lastIndexOf('rel="stylesheet"'), 'the stylesheet would win again');
    }
    const panel = await openStudio(world);
    assert.deepEqual(last(panel.webview, 'studio-state').palette, memory.palette);
  });
});

test('one color can go back to the original, and the others stay', () => withArcade({ memory: { palette: { [GOLD]: '#abcdef', 'dashboard.text': '#fedcba' } } }, async (world) => {
  const board = await world.side('dashboard');
  const panel = await openStudio(world);
  await saveColors(panel, { 'dashboard.text': '#fedcba' });
  assert.deepEqual(world.memory.palette, { 'dashboard.text': '#fedcba' });
  assert.deepEqual(last(board, 'palette').dashboard, { '--text': '#fedcba' });
  await saveColors(panel, { [GOLD]: tokenFor('dashboard', '--gold').value, 'dashboard.text': '#fedcba' }); // the same, but written out
  assert.deepEqual(world.memory.palette, { 'dashboard.text': '#fedcba' });
}));

test('going back to all original colors asks first', () => withArcade({ memory: { palette: { [GOLD]: '#abcdef' } } }, async (world) => {
  const board = await world.side('dashboard');
  const panel = await openStudio(world);
  const reset = () => panel.webview.say({ type: 'studio', do: 'reset' });
  await reset();
  const [question] = world.log.asked;
  assert.ok(question?.options.modal && question.buttons.length > 0, 'no clear question');
  assert.deepEqual(world.memory.palette, { [GOLD]: '#abcdef' }, 'closing the question must change nothing');
  assert.equal(board.heard.some((m) => m.type === 'palette' && !m.dashboard['--gold']), false);
  world.answer = ({ buttons }) => buttons[0];
  await reset();
  assert.deepEqual(world.memory.palette ?? {}, {});
  assert.deepEqual([last(board, 'palette').dashboard, last(board, 'palette').companion], [{}, {}]);
  assert.deepEqual(last(panel.webview, 'studio-state').palette, {});
  assert.deepEqual(world.log.asked.length, 2);
}));

test('messages from the page are never believed', () => withArcade({ memory: { palette: { 'dashboard.text': '#fedcba' } } }, async (world) => {
  const board = await world.side('dashboard');
  const panel = await openStudio(world);
  const marks = /evil|script|alert|url\(|expression|onerror|javascript|import|display:none/i;
  const keptWas = world.log.kept.length;
  // Not a save at all: nothing may happen
  for (const m of [null, undefined, 5, 'save', [], {}, { type: 'studio' }, { type: 'evil', do: 'save', colors: { [GOLD]: '#123456' } }, { do: 'save', colors: { [GOLD]: '#123456' } },
    ...['constructor', '__proto__', 'toString', 'hasOwnProperty', 'open', 'palette', 'dispose', '', null, 5, {}, ['save']].map((x) => ({ type: 'studio', do: x, colors: { [GOLD]: '#123456' } })),
    { type: 'do', name: 'reload' }, { type: 'do', name: 'smash' }, { type: 'command', command: 'workbench.action.quit' }]) await panel.webview.say(m);
  assert.deepEqual(world.memory.palette, { 'dashboard.text': '#fedcba' });
  assert.equal(world.log.kept.length, keptWas);
  // A save with rubbish in it: only the good part is kept
  for (const x of NASTY.filter((y) => !['symbol', 'function', 'bigint'].includes(typeof y))) {
    await saveColors(panel, { [GOLD]: x, [String(x)]: '#123456', 'dashboard.text': '#fedcba', 'workbench.colorCustomizations': '#123456' });
    assert.deepEqual(world.memory.palette, { 'dashboard.text': '#fedcba' }, show(x));
  }
  for (const colors of [undefined, null, 'x', 5, [], { x: 'y'.repeat(30000), [GOLD]: '#123456' }, JSON.parse('{"__proto__":{"dashboard.gold":"#123456"}}')]) {
    await saveColors(panel, colors);
    assert.equal(world.memory.palette?.[GOLD], undefined);
  }
  assert.equal({}[GOLD], undefined);
  // Rubbish instead of a list of colors is no wish to go back to the original
  for (const colors of [undefined, null, 'x', 5, [], { x: 'y'.repeat(30000), 'dashboard.text': '#fedcba' }]) {
    world.memory.palette = { 'dashboard.text': '#fedcba' };
    await saveColors(panel, colors);
    assert.deepEqual(world.memory.palette, { 'dashboard.text': '#fedcba' }, `a broken message wiped your colors: ${show(colors)}`);
  }
  const told = JSON.stringify([board.heard.filter((m) => m.type === 'palette'), panel.webview.heard.map((m) => m.palette)]);
  assert.ok(!marks.test(told), told.match(marks)?.[0]);
  for (const m of board.heard.filter((x) => x.type === 'palette')) for (const sheet of Object.keys(SHEETS)) {
    for (const [name, color] of Object.entries(m[sheet])) assert.ok(tokenFor(sheet, name) && /^#[0-9a-f]{6}$/.test(color), `${name}: ${color}`);
  }
  assert.deepEqual([world.log.config, world.log.ran, world.log.opened, world.files], [[], [], [], {}]);
}));

test('damaged colors in the memory do no harm', async () => {
  for (const palette of ['text', 5, [], [{ [GOLD]: '#123456' }], { [GOLD]: '#abcdef}</style><script>alert(1)</script>', '</style>': '#123456' }, { [GOLD]: { a: 1 } }]) {
    await withArcade({ memory: { palette } }, async (world) => {
      const board = await world.side('dashboard');
      checkPage(board.html);
      assert.equal(styleIn(board.html), '');
      assert.ok(!board.html.includes('alert'));
      assert.deepEqual(last(await openStudio(world).then((x) => x.webview), 'studio-state').palette, {});
    });
  }
});

test('when saving fails, the page hears it and nothing else changes', () => withArcade({ memory: { palette: { [GOLD]: '#abcdef' } } }, async (world) => {
  const board = await world.side('dashboard');
  const panel = await openStudio(world);
  const before = last(panel.webview, 'studio-state');
  world.broken = true;
  await saveColors(panel, { [GOLD]: '#111111' });
  const after = last(panel.webview, 'studio-state');
  assert.deepEqual(after.palette, { [GOLD]: '#abcdef' });
  assert.ok(after.result && after.result !== before.result || world.log.asked.length, 'nobody says that it did not work');
  assert.ok(world.log.errors.length > 0, 'the reason should be in the log of VS Code');
  assert.ok(!board.heard.some((m) => m.type === 'palette' && m.dashboard['--gold'] === '#111111'));
}));

test('colors go to a file and come back, only when you choose one', () => withArcade({ memory: { palette: { [GOLD]: '#abcdef' } } }, async (world) => {
  const panel = await openStudio(world);
  const say = (what, more) => panel.webview.say({ type: 'studio', do: what, colors: { [GOLD]: '#abcdef' }, ...more });
  await say('export');
  await say('import');
  assert.deepEqual([world.files, world.memory.palette], [{}, { [GOLD]: '#abcdef' }]); // both windows were closed without choosing
  world.pick = path.join(temp(), 'my colors.json');
  await say('export', { name: 'Shop\u0000 at night', path: 'C:/evil.json', file: 'C:/evil.json' });
  assert.deepEqual(Object.keys(world.files), [world.pick]);
  assert.deepEqual(P.readFile(world.files[world.pick]).colors, { [GOLD]: '#abcdef' });

  const good = P.writeFile({ 'dashboard.text': '#fedcba' }, 'Other');
  world.files[world.pick] = good;
  await say('import');
  assert.ok(JSON.stringify(panel.webview.heard.at(-1)).includes('#fedcba'), 'the colors from the file never reach the page');
  const kept = JSON.stringify(world.memory.palette);
  for (const text of ['', '{oops', '{"smidgeFestival":1}', `${good}${' '.repeat(100000)}`, JSON.stringify({ cursedArcadePalette: 1, name: '</script><b>', colors: { [GOLD]: 'url(evil)' } })]) {
    world.files[world.pick] = text;
    await say('import');
    assert.ok(!JSON.stringify(panel.webview.heard.at(-1).palette ?? {}).includes('evil'));
  }
  assert.ok([kept, '{}', undefined].includes(JSON.stringify(world.memory.palette)));
  delete world.files[world.pick]; // the file is gone before it can be read
  await say('import');
  assert.deepEqual(world.log.config, []);
}));

test('quests, the game and your settings stay exactly as they were', async () => {
  const festival = { settings: { keys: ['KeyA', 'KeyS', 'KeyK', 'KeyL'], volume: 0.4 }, bests: { hard: { score: 1200 } }, songBests: {}, purse: { earned: 500, bought: { mint: 60 }, daily: { day: '', streak: 0, best: 2 } } };
  const memory = { festival, settingsBackup: { 'editor.fontSize': 13 }, somethingElse: [1, 2] };
  const before = structuredClone(memory);
  const storage = temp();
  await withArcade({ memory, storage }, async (world) => {
    world.arcade.actions.addQuest({ title: 'A quest from before', size: 'big' });
    await new Promise((r) => setTimeout(r, 100)); // the start of the add-on writes the project list
    const game = world.arcade.snapshot();
    const file = fs.readFileSync(path.join(storage, 'save.json'), 'utf8');
    const names = fs.readdirSync(storage).sort();
    const panel = await openStudio(world);
    for (const preset of P.PRESETS) await saveColors(panel, preset.colors);
    await saveColors(panel, { [GOLD]: '#123456' });
    world.answer = ({ buttons }) => buttons[0];
    await panel.webview.say({ type: 'studio', do: 'reset' });
    const { palette, ...others } = memory;
    assert.deepEqual(others, before);
    assert.deepEqual(palette ?? {}, {});
    assert.equal(fs.readFileSync(path.join(storage, 'save.json'), 'utf8'), file);
    assert.deepEqual(fs.readdirSync(storage).sort(), names);
    assert.deepEqual([world.arcade.snapshot().level, world.arcade.snapshot().festival, world.arcade.snapshot().quests], [game.level, game.festival, game.quests]);
    assert.deepEqual([world.log.config, world.log.kept.filter(([, key]) => key !== 'palette')], [[], []], 'a setting of VS Code was written');
  });
  for (const file of ['palette.js', 'studio.js']) assert.ok(!/colorCustomizations|getConfiguration/.test(read('src', file)), file);
});

test('the dashboard still works with other colors', () => withArcade({ memory: { palette: P.PRESETS[1].colors } }, async (world) => {
  const board = await world.side('dashboard');
  assert.equal(last(board, 'state').state.mode, 'arcade');
  await board.say({ type: 'do', name: 'addQuest', value: { title: 'Paint the shop', size: 'small' } });
  const { quests } = last(board, 'state').state;
  assert.equal(quests[0].title, 'Paint the shop');
  await board.say({ type: 'do', name: 'toggleQuest', value: quests[0].id });
  assert.equal(last(board, 'state').state.level.xp, 25);
  for (const name of ['constructor', '__proto__', 'studio']) await board.say({ type: 'do', name });
  await board.say({ type: 'studio', do: 'save', colors: { [GOLD]: '#123456' } }); // only the Studio itself may save
  assert.notEqual(world.memory.palette[GOLD], '#123456');
  assert.deepEqual(world.log.asked, []);
}));

test('a Lobby that was hidden while you saved comes back in the new colors', () => withArcade({}, async (world) => {
  await world.arcade.actions.openLobby();
  const [lobby] = world.panels;
  await lobby.webview.say({ type: 'ready' });
  lobby.show(false); // Theme Studio opens on top of it
  const panel = await openStudio(world);
  await saveColors(panel, { [GOLD]: '#abcdef' });
  assert.match(styleIn(lobby.webview.html), /--gold:\s*#abcdef/, 'VS Code builds the page again from this, so it would start in the old colors');
  lobby.show(true);
  checkPage(lobby.webview.html);
}));

// ---------- The scripts inside the pages ----------
test('the scripts of the pages never build code, HTML or CSS from text', () => {
  for (const file of ['palette.js', 'studio.js']) {
    const bad = read('media', file).match(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\b|new Function|cssText|insertRule|createContextualFragment|srcdoc|fetch\(|XMLHttpRequest|WebSocket|https?:\/\/(?!www\.w3\.org)/);
    assert.equal(bad, null, `${file}: ${bad?.[0]}`);
  }
  assert.ok(!/require\(['"]vscode/.test(read('src', 'palette.js')));
  const css = plain(read('media', 'studio.css'));
  assert.ok(!/@import|url\(/.test(css));
  for (const wanted of ['focus-visible', 'vscode-high-contrast', '@media']) assert.ok((css + cssOf('dashboard') + cssOf('companion')).includes(wanted), wanted);
});

// Runs media/palette.js in a pretend page
function pretendPage(place) {
  const set = {};
  const listeners = [];
  const style = {
    setProperty: (name, value, ...more) => { assert.deepEqual(more.filter(Boolean), [], 'an important color would beat high contrast'); set[name] = value; },
    removeProperty: (name) => { delete set[name]; }
  };
  const node = () => ({ style, dataset: { place } });
  const document = { documentElement: node(), body: node(), querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener() {} };
  document.body.style = { setProperty() { throw new Error('a color on the body would beat high contrast'); }, removeProperty() {} };
  const window = { addEventListener: (type, f) => { if (type === 'message') listeners.push(f); }, document };
  vm.runInNewContext(read('media', 'palette.js'), { window, self: window, globalThis: window, document, console, addEventListener: window.addEventListener });
  return { set, tell: (data) => { for (const f of listeners) f({ data }); }, listeners };
}

test('an open panel puts on only the known colors, and takes them off again', () => {
  for (const [place, sheet, color] of [['dashboard', 'dashboard', '#111111'], ['lobby', 'dashboard', '#111111'], ['mascot', 'companion', '#222222']]) {
    const page = pretendPage(place);
    assert.ok(page.listeners.length > 0);
    page.tell({ type: 'palette', dashboard: { '--gold': '#111111' }, companion: { '--gold': '#222222' } });
    assert.deepEqual(page.set, { '--gold': color }, place);
    for (const x of ['red', '#abcdef;}', 'url(x)', 5, null, {}]) {
      const bad = { '--gold': x, '--evil': '#123456', background: '#123456', 'background-image': 'url(x)', constructor: '#123456' };
      page.tell({ type: 'palette', dashboard: bad, companion: bad });
      for (const [name, value] of Object.entries(page.set)) assert.ok(tokenFor(sheet, name) && /^#[0-9a-f]{6}$/.test(value), `${name}: ${value}`);
    }
    for (const x of [null, undefined, 5, {}, { type: 'palette' }, { type: 'palette', dashboard: null, companion: 'x' }, { type: 'state', state: {} }]) assert.doesNotThrow(() => page.tell(x));
    page.tell({ type: 'palette', dashboard: { '--gold': '#111111', '--text': '#333333' }, companion: { '--gold': '#222222', '--cream': '#333333' } });
    page.tell({ type: 'palette', dashboard: {}, companion: {} });
    assert.deepEqual(page.set, {}, 'the original colors must come back');
    // Every color of this panel really arrives, so the list in the page can't fall behind
    const every = Object.fromEntries(P.TOKENS.filter((t) => t.sheet === sheet).map((t) => [t.cssVar, '#123456']));
    page.tell({ type: 'palette', dashboard: every, companion: every });
    assert.deepEqual(page.set, every, place);
  }
});
