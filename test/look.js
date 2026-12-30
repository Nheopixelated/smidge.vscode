// Tests for the looks of Smidge (src/smidge-look.js, media/mascot.js) and for the longer list of panel colors.
// The first rule: whoever changes nothing sees exactly what version 1.17.0 showed, square by square.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, part, checkPage, temp, withArcade } = require('./fake-vscode');
const { SCENES, loadMascot, drawPoster, picture, print, colorsIn, filled } = require('./fakes/pictures');
const P = require(path.join(ROOT, 'src', 'palette'));
const { levelFor } = require(path.join(ROOT, 'src', 'save'));

const L = part('smidge-look.js');
const go = L ? test : test.skip;
const BEFORE = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'before-looks.json'), 'utf8'));
const read = (...names) => fs.readFileSync(path.join(ROOT, ...names), 'utf8');
const newMascot = loadMascot(path.join(ROOT, 'media', 'mascot.js'));
const hasLooks = typeof newMascot().setLook === 'function';
const drawn = L && hasLooks ? test : test.skip;
const KEY = 'smidgeLook', STUDIO = 'cursedArcade.themeStudio', HEX = /^#[0-9a-f]{6}$/;

// Smidge as he was: CLAY and HAT of media/mascot.js, his outline, his eyes, and the gold of the band
const PARTS = ['body', 'side', 'low', 'light', 'hand', 'foot', 'cheek', 'line', 'eye', 'hat', 'hatLight', 'hatDark', 'band'];
const TODAY = {
  body: '#2f56b8', side: '#24449a', low: '#1c367e', light: '#6a92f0', hand: '#3e68cc', foot: '#24449a', cheek: '#ff7f9e', line: '#22122f', eye: '#1d1230',
  hat: '#7430b4', hatLight: '#9c55dc', hatDark: '#511e87', band: '#ffc95c'
};
const SHADE = 0xc98a3c; // the darker side of the band and the buckle. It may follow the band

// ---------- How the tests talk to the module and to Theme Studio. When their shape changes, change it here ----------
const unknown = (what) => assert.fail(`these tests do not know ${what}. Change the top of test/look.js. The module has: ${Object.keys(L)}`);
const names = (x) => (Array.isArray(x) ? x.map((p) => p?.id ?? p) : Object.keys(x ?? {}));
const patterns = () => names(L.PATTERNS ?? L.patterns ?? unknown('where the patterns are'));
const idOf = (look) => look.id ?? look.name.toLowerCase();
const levelOf = (look) => look.level ?? look.opens ?? look.opensAt ?? look.needs ?? look.minLevel ?? 1;
// Only the 13 parts of something that holds colors
const colorsOf = (x) => { const from = x?.colors ?? x?.parts ?? x ?? {}; return Object.fromEntries(PARTS.filter((p) => Object.hasOwn(from, p)).map((p) => [p, String(from[p]).toLowerCase()])); };
// What Smidge really puts on, for a choice: this is what mascot.setLook gets
function worn(choice) {
  const make = [L.resolveLook, L.resolve, L.wear, L.worn, L.dress, L.paint].find((f) => typeof f === 'function');
  const out = make ? make(choice) : L.cleanLook(choice);
  if (PARTS.some((p) => !HEX.test(colorsOf(out)[p] ?? ''))) unknown(`how a choice becomes 13 colors (got ${JSON.stringify(out)?.slice(0, 200)})`);
  return out;
}
// How a choice is written down, in the memory and in a message: the first way that the module accepts and that gives this look
const WAYS = ['id', 'look', 'base', 'preset', 'name'].map((key) => (look, pattern) => ({ [key]: idOf(look), ...(pattern && { pattern }) }));
WAYS.push((look, pattern) => ({ colors: colorsOf(look), ...(pattern && { pattern }) }), (look, pattern) => ({ ...colorsOf(look), ...(pattern && { pattern }) }));
let way;
function choice(look, pattern) {
  way ??= WAYS.find((w) => { try { const x = w(L.LOOKS[1], patterns()[0]); return L.checkLook(x, 99) && JSON.stringify(colorsOf(worn(x))) === JSON.stringify(colorsOf(L.LOOKS[1])); } catch { return false; } }) ?? unknown('how a look is chosen');
  return way(look, pattern);
}
// Sends a choice to the add-on in every way a page could, and gives back what is remembered afterwards
const WORDS = ['look', 'smidge', 'setLook', 'saveLook', 'save-look', 'smidge-save', 'saveSmidge', 'save-smidge', 'smidgeLook', 'wear', 'wearLook'];
async function offer(world, raw) {
  if (!world.panels.some((p) => p.type === STUDIO && !p.closed)) { await world.commands[STUDIO](); await world.panels.at(-1).webview.say({ type: 'studio', do: 'ready' }); }
  world.board ??= await world.side('dashboard');
  const studio = world.panels.find((p) => p.type === STUDIO && !p.closed);
  for (const word of WORDS) {
    await studio.webview.say({ type: 'studio', do: word, look: raw, smidge: raw, value: raw });
    await world.board.say({ type: 'do', name: word, value: raw });
  }
  await new Promise((r) => setImmediate(r));
  return world.memory[KEY];
}

const free = () => L.LOOKS.filter((l) => levelOf(l) <= 1), locked = () => L.LOOKS.filter((l) => levelOf(l) > 1);
// 13 colors that nothing else in the picture has. The eyes are dark, because light eyes are drawn a little differently
const LOUD = Object.fromEntries(PARTS.map((p, i) => [p, p === 'eye' ? '#010203' : `#0${(i + 1).toString(16)}fe0${(i + 1).toString(16)}`]));
const number = (color) => parseInt(color.slice(1), 16);
const base = () => worn(choice(L.LOOKS[0], patterns()[0]));
// The same shape as a real look, with other colors
const withColors = (colors, look = base()) => (look.colors ? { ...look, colors } : look.parts ? { ...look, parts: colors } : { ...look, ...colors });

// ---------- The list of looks ----------
go('the default is exactly the Smidge of today', () => {
  assert.deepEqual([...names(L.PARTS)].sort(), [...PARTS].sort());
  assert.equal(idOf(L.LOOKS[0]), 'classic');
  assert.deepEqual(colorsOf(L.LOOKS[0]), TODAY);
  for (const nothing of [undefined, null, {}]) assert.deepEqual(colorsOf(worn(L.cleanLook(nothing))), TODAY);
  assert.equal(patterns()[0], 'none');
  assert.deepEqual([...patterns()].sort(), ['freckles', 'none', 'stars']);
  if (L.KEY) assert.equal(L.KEY, KEY);
});

go('there are 8 free looks and 3 that open at level 3, 5 and 8, all complete and different', () => {
  assert.deepEqual(free().map((l) => l.name), ['Classic', 'Midnight', 'Cyber', 'Pastel', 'Ember', 'Ocean', 'Forest', 'Monochrome']);
  assert.deepEqual(locked().map(levelOf).sort((a, b) => a - b), [3, 5, 8]);
  assert.equal(new Set(L.LOOKS.map(idOf)).size, 11);
  assert.equal(new Set(L.LOOKS.map((l) => l.name)).size, 11);
  assert.equal(new Set(L.LOOKS.map((l) => JSON.stringify(colorsOf(l)))).size, 11, 'two looks are the same');
  for (const look of L.LOOKS) {
    assert.match(idOf(look), /^[a-z][a-z0-9-]*$/);
    assert.deepEqual(Object.keys(colorsOf(look)), PARTS, look.name);
    for (const [name, color] of Object.entries(colorsOf(look))) assert.match(color, HEX, `${look.name}: ${name}`);
  }
});

go('in every look you can still see his face, his outline and his shape', () => {
  for (const look of L.LOOKS) {
    const c = colorsOf(look), sees = (a, b, min) => assert.ok(P.contrast(c[a], c[b]) >= min, `${look.name}: ${a} on ${b} is only ${P.contrast(c[a], c[b]).toFixed(2)}`);
    sees('eye', 'body', 2.2); // today it is 2.7
    sees('line', 'body', 1.4); // today 2.6, but a dark Smidge can't have a much darker outline
    for (const [a, b] of [['light', 'body'], ['side', 'body'], ['low', 'body'], ['hatLight', 'hat'], ['hatDark', 'hat']]) sees(a, b, 1.1);
    sees('band', 'hat', 1.5);
  }
});

// ---------- What is let through ----------
const NASTY = ['red', '', '#', '#ab', '#abcd', '#abcdef00', '#ggg', 'rgb(1,2,3)', 'transparent', 'url(https://evil.example/x)', '#abcdef;}*{color:red', '</style><script>alert(1)</script>', 'var(--x)', '#abcdef\u0000', 'x'.repeat(5000), null, 5, true, {}, [], ['#abcdef'], { toString: () => '#abcdef' }];
const BROKEN = () => [5, NaN, true, 'classic\u0000', '', [], [1], ['classic'], () => 1, { id: 5 }, { evil: 1 }, { constructor: 1 }, JSON.parse('{"__proto__":{"id":"cyber"}}'), { get id() { throw new Error('no'); }, get colors() { throw new Error('no'); }, get look() { throw new Error('no'); } }, 'x'.repeat(1e6), Object.fromEntries(Array.from({ length: 5000 }, (_, i) => [`x${i}`, '#ffffff']))];

go('every look and pattern can be chosen, and stays the same when it is read again', () => {
  for (const look of L.LOOKS) for (const pattern of patterns()) {
    const raw = choice(look, pattern), ok = L.checkLook(raw, 99);
    assert.ok(ok, `${look.name} with ${pattern}`);
    assert.deepEqual(colorsOf(worn(ok)), colorsOf(look));
    assert.equal(worn(ok).pattern, pattern);
    const again = L.cleanLook(JSON.parse(JSON.stringify(ok)));
    assert.deepEqual(again, L.cleanLook(JSON.parse(JSON.stringify(again))));
    assert.deepEqual(worn(again), worn(ok));
    assert.ok(JSON.stringify(ok).length < 2000);
  }
});

go('anything broken becomes the default when it is read, and is refused when it is saved', () => {
  const good = choice(L.LOOKS[2], 'stars');
  for (const raw of [...BROKEN(), ...BROKEN().slice(0, 9).map((x) => ({ ...good, ...Object.fromEntries(Object.keys(good).map((k) => [k, x])) }))]) {
    const what = typeof raw === 'object' ? 'an object' : String(raw).slice(0, 40);
    assert.deepEqual(colorsOf(worn(L.cleanLook(raw))), TODAY, what);
    assert.equal(worn(L.cleanLook(raw)).pattern, 'none');
    assert.equal(L.checkLook(raw, 99), null, what);
  }
  for (const pattern of ['nope', '__proto__', 'constructor', 'toString', 5, null, {}, ['stars'], 'STARS ', '<b>']) {
    assert.equal(worn(L.cleanLook({ ...good, pattern })).pattern, 'none', String(pattern));
    assert.equal(L.checkLook({ ...good, pattern }, 99), null, String(pattern));
  }
  for (const id of ['nope', '__proto__', 'constructor', 'toString', 'hasOwnProperty', '']) assert.equal(L.checkLook(choice({ ...L.LOOKS[1], id, name: id, colors: {}, parts: {} }, 'none'), 99), null, id);
});

go('only plain colors ever come out, also when somebody writes his own colors in', () => {
  for (const bad of NASTY) for (const key of ['colors', 'parts', null]) {
    const own = Object.fromEntries(PARTS.map((p) => [p, bad])), good = choice(L.LOOKS[1], 'none');
    for (const raw of [key ? { ...good, [key]: own } : { ...good, ...own }, key ? { ...good, [key]: { ...TODAY, body: bad } } : { ...good, body: bad }]) for (const out of [L.cleanLook(raw), L.checkLook(raw, 99)]) {
      if (out === null) continue;
      for (const [name, color] of Object.entries(colorsOf(worn(out)))) assert.match(color, HEX, name);
      assert.doesNotMatch(JSON.stringify(out), /evil|script|alert|url|var\(|x{50}|\\u0000/, 'something of it stayed');
    }
  }
  const out = L.checkLook({ ...choice(L.LOOKS[1], 'none'), evil: '<b>', path: 'C:\\' }, 99);
  assert.ok(out === null || !/evil|C:/.test(JSON.stringify(out)), 'nothing extra may come along');
});

go('nobody can change the list of looks by accident', () => {
  const was = JSON.stringify(L.LOOKS);
  for (const look of L.LOOKS) for (const x of [L.cleanLook(choice(look, 'none')), worn(choice(look, 'none'))]) try { (x.colors ?? x.parts ?? x).body = '#ffffff'; x.pattern = 'evil'; } catch { /* frozen is fine too */ }
  assert.equal(JSON.stringify(L.LOOKS), was);
});

go('the list itself loads nothing: no VS Code, no files, no network', () => {
  const code = read('src', 'smidge-look.js').replace(/^\s*\/\/.*$/gm, '');
  assert.deepEqual([...code.matchAll(/require\(\s*['"`]([^'"`]+)['"`]\s*\)/g)].map((m) => m[1]).filter((x) => !x.startsWith('./')), []);
  assert.doesNotMatch(code, /\bfetch\s*\(|\beval\s*\(|new Function\b|import\s*\(/);
});

// ---------- The pictures ----------
const POSTER = 'button on the dashboard';
function different(mascot, scene) {
  const now = scene.times.map((t) => print(picture(mascot, scene, t))), was = BEFORE.pictures[scene.name].split(' ');
  assert.equal(now.length, was.length);
  return scene.times.filter((_, i) => now[i] !== was[i]);
}

test('a new Smidge is drawn as before, in every mood and at every moment', () => {
  const mascot = newMascot();
  assert.deepEqual([...SCENES.map((s) => s.name), POSTER], Object.keys(BEFORE.pictures));
  for (const scene of SCENES) assert.deepEqual(different(mascot, scene).slice(0, 5), [], `${scene.name}: other pictures at these milliseconds`);
  assert.deepEqual([...mascot.canvas.wrong], []);
});

test('Smidge can change his colors: mascot.setLook()', () => { assert.ok(hasLooks, 'media/mascot.js has no setLook yet'); });

drawn('with the default look he is the same too, also after he wore something else', () => {
  const mascot = newMascot();
  for (const back of [base(), undefined, null]) {
    mascot.setLook(worn(choice(L.LOOKS[4], 'stars')));
    for (const t of [0, 700, 5000]) picture(mascot, SCENES[0], t);
    mascot.setLook(back);
    for (const scene of SCENES) assert.deepEqual(different(mascot, scene).slice(0, 5), [], `${scene.name} after going back with ${back === null ? 'null' : typeof back}`);
  }
});

drawn('Smidge never paints with something that is not a plain color, whatever arrives', () => {
  const mascot = newMascot();
  for (const bad of NASTY) for (const raw of [bad, withColors(Object.fromEntries(PARTS.map((p) => [p, bad]))), withColors({ ...TODAY, line: bad }), { ...base(), pattern: bad }]) {
    mascot.setLook(raw);
    for (const t of [0, 700]) picture(mascot, SCENES[0], t);
    assert.deepEqual([...mascot.canvas.wrong], []);
  }
});

drawn('light eyes only change what is in and around his eyes', () => {
  const [plain, light] = [newMascot(), newMascot()];
  light.setLook(withColors({ ...TODAY, eye: '#fefefe' }));
  for (const scene of SCENES) for (const t of scene.times.filter((_, i) => i % 3 === 0)) {
    const a = picture(plain, scene, t), b = picture(light, scene, t), changed = [...a.keys()].filter((i) => a[i] !== b[i]);
    for (const group of groups(changed)) assert.ok(group.length <= 35 && group.some((i) => a[i] === number(TODAY.eye)), `${scene.name} at ${t}: something else changed, near ${group[0] % W}, ${Math.floor(group[0] / W)}`);
    if (scene.name === 'error' && t > 520 && t < 2780) assert.equal(changed.length, 0, `${scene.name} at ${t}: the ghost changed`);
  }
});

drawn('the small Smidge on the dashboard button wears the look too, and nothing around him changes', () => {
  const code = read('media', 'dashboard.js'), draw = (look) => drawPoster(code, newMascot.world, look);
  const plain = draw(null);
  assert.equal(print(plain.px), BEFORE.pictures[POSTER], 'it has to be the same as before');
  assert.equal(print(draw(base()).px), BEFORE.pictures[POSTER]);
  for (const look of [withColors(LOUD), ...L.LOOKS.slice(1).map((l) => worn(choice(l, 'stars')))]) {
    const now = draw(look), changed = [...now.px.keys()].filter((i) => now.px[i] !== plain.px[i]);
    assert.ok(changed.length > 100, 'he does not wear it');
    for (const i of changed) assert.ok(i % 256 >= 156 && i % 256 <= 180, `square ${i % 256}, ${Math.floor(i / 256)} is not Smidge`);
    assert.deepEqual([...now.wrong], []);
    assert.ok(now.px.includes(number(colorsOf(look).body)) && now.px.includes(number(colorsOf(look).hat)));
  }
});

const W = 112, H = 72;
// Groups of changed squares that touch each other
function groups(changed) {
  const left = new Set(changed), out = [];
  for (const first of changed) {
    if (!left.delete(first)) continue;
    const group = [first];
    for (let i = 0; i < group.length; i++) for (const d of [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1]) if (left.delete(group[i] + d)) group.push(group[i] + d);
    out.push(group);
  }
  return out;
}
const near = (px, at, distance, wanted) => {
  const x = at % W, y = (at - x) / W;
  for (let b = Math.max(0, y - distance); b <= Math.min(H - 1, y + distance); b++) for (let a = Math.max(0, x - distance); a <= Math.min(W - 1, x + distance); a++) if (wanted(px[b * W + a])) return true;
  return false;
};

drawn('another look only paints Smidge himself. The forest and the ghost keep their colors', () => {
  const [plain, loud] = [newMascot(), newMascot()];
  loud.setLook(withColors(LOUD));
  const partOf = new Map(PARTS.map((p) => [number(LOUD[p]), p])), seen = new Set();
  const HAT = new Set(['hat', 'hatLight', 'hatDark', 'band']);
  for (const scene of SCENES) for (const t of scene.times) {
    const a = picture(plain, scene, t), b = picture(loud, scene, t), where = `${scene.name} at ${t}`;
    const isPart = (...list) => (color) => list.includes(partOf.get(color));
    const changed = [], far = [];
    // In a puff of smoke only pieces of him can be seen, so there it can't be said what a square belongs to
    const smoke = scene.name === 'error' && ((t > 150 && t < 520) || (t > 2780 && t < 3140));
    for (let i = 0; i < a.length; i++) {
      if (a[i] === b[i]) continue;
      changed.push(i);
      const name = partOf.get(b[i]);
      if (name) assert.equal(a[i], number(TODAY[name]), `${where}: a square became ${name}, but it was another color before`);
      else assert.ok(a[i] === SHADE && (smoke || near(b, i, 5, isPart('band'))), `${where}: square ${i % W}, ${Math.floor(i / W)} changed to a color that is not in the look`);
      if (name) seen.add(name);
      if (name === 'line' && !near(b, i, 4, (c) => partOf.has(c) && !isPart('line', 'eye')(c))) far.push(i);
    }
    assert.ok(changed.length, `${where}: nothing changed`);
    if (!smoke) {
      // His outline goes around him, not around the hammer, the step, the bubble or the words. A word can cover the tip of his hat
      assert.ok(far.length <= 3, `${where}: the outline of something else changed, near ${far[0] % W}, ${Math.floor(far[0] / W)}`);
      for (const group of groups(changed)) assert.ok(group.length <= 3 || group.some((i) => near(b, i, 3, (c) => partOf.has(c) && !isPart('line', 'eye')(c))), `${where}: something that is not Smidge changed, near ${group[0] % W}, ${Math.floor(group[0] / W)}`);
    }
    if (scene.name === 'error' && t > 240 && t < 2860) { // only his ghost is there, still with the hat
      const wrong = changed.filter((i) => !HAT.has(partOf.get(b[i])) && a[i] !== SHADE && !(isPart('line')(b[i]) && (smoke || near(b, i, 4, isPart(...HAT)))));
      assert.deepEqual(wrong.map((i) => partOf.get(b[i])), [], `${where}: the ghost changed`);
    }
  }
  // The forest is drawn once and kept, so this comes after he wore the look
  for (const beams of [null, 0, 1, 2, 3]) assert.deepEqual(loud.room(beams).px, plain.room(beams).px, 'the forest changed');
  assert.deepEqual(PARTS.filter((p) => !seen.has(p)), [], 'these parts change nothing in any picture');
  assert.deepEqual([...loud.canvas.wrong], []);
});

drawn('all looks and patterns can be drawn in every mood', () => {
  for (const look of L.LOOKS) for (const pattern of patterns()) {
    const mascot = newMascot();
    mascot.setLook(worn(choice(look, pattern)));
    for (const scene of SCENES) for (const t of scene.times.filter((_, i) => i % 9 === 0)) picture(mascot, scene, t);
    assert.deepEqual([...mascot.canvas.wrong], [], `${look.name}, ${pattern}`);
  }
});

drawn('freckles and stars lie on his skin, are few, and never on his face, the ghost or the forest', () => {
  const skin = new Set(['body', 'side', 'low', 'light', 'hand', 'foot'].map((p) => number(LOUD[p])));
  const prints = new Set();
  for (const pattern of patterns().filter((p) => p !== 'none')) {
    const [without, withIt] = [newMascot(), newMascot()];
    without.setLook(withColors(LOUD));
    withIt.setLook({ ...withColors(LOUD), pattern });
    for (const scene of SCENES) for (const t of scene.times.filter((_, i) => i % 3 === 0)) {
      const a = picture(without, scene, t), b = picture(withIt, scene, t), changed = [...a.keys()].filter((i) => a[i] !== b[i]);
      const where = `${pattern}, ${scene.name} at ${t}`;
      for (const i of changed) assert.ok(skin.has(a[i]), `${where}: it covers something that is not skin`);
      if (scene.name === 'error' && t > 240 && t < 2860) assert.equal(changed.length, 0, `${where}: the ghost has it too`);
      if (scene.name === 'idle' && t < 3000) {
        assert.ok(changed.length >= 3, `${where}: nobody can see it`);
        assert.ok(changed.length <= a.filter((x) => skin.has(x)).length * 0.3, `${where}: ${changed.length} squares are too many`);
        prints.add(print(b));
      }
    }
  }
  assert.ok(prints.size >= 2);
  const [a, b] = ['freckles', 'stars'].map((pattern) => { const m = newMascot(); m.setLook({ ...withColors(LOUD), pattern }); return print(picture(m, SCENES[0], 700)); });
  assert.notEqual(a, b, 'both patterns are the same');
});

drawn('two pictures of Smidge on one page do not mix their colors', () => {
  const [plain, other, alone] = [newMascot(), newMascot(), newMascot()];
  // Both belong to the same page here, as in Theme Studio
  const second = new plain.constructor(other.canvas);
  second.canvas = other.canvas;
  const look = worn(choice(L.LOOKS[3], 'freckles'));
  second.setLook(look);
  alone.setLook(look);
  for (const t of [0, 700, 3500]) {
    const b = print(picture(second, SCENES[0], t));
    assert.equal(print(picture(plain, SCENES[0], t)), BEFORE.pictures.idle.split(' ')[SCENES[0].times.indexOf(t)] ?? print(picture(newMascot(), SCENES[0], t)));
    assert.equal(b, print(picture(alone, SCENES[0], t)));
  }
});

test('the two GIFs come out the same, byte for byte', () => {
  const dir = temp(); // a copy, so no file of the project is written
  fs.mkdirSync(path.join(dir, 'media'));
  fs.copyFileSync(path.join(ROOT, 'media', 'mascot.js'), path.join(dir, 'media', 'mascot.js'));
  // It runs right here. Starting process.execPath could open a window when VS Code itself runs the tests
  const quiet = { ...fs, writeSync() {} };
  vm.runInThisContext(`(function (require, __dirname) {${read('tools', 'make-gifs.js')}\n})`)((name) => (name === 'fs' ? quiet : require(name)), path.join(dir, 'tools'));
  const sums = Object.fromEntries(fs.readdirSync(path.join(dir, 'gifs')).sort().map((name) => [name, crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, 'gifs', name))).digest('hex')]));
  assert.deepEqual(sums, BEFORE.gifs);
});

// ---------- In a pretend VS Code ----------
const needs = (level) => 50 * level * (level - 1); // XP for a level
const atXp = (xp) => { const storage = temp(); fs.writeFileSync(path.join(storage, 'save.json'), JSON.stringify({ version: 1, xp })); return storage; };
const heardColor = (web, color) => web.heard.some((m) => JSON.stringify(m).toLowerCase().includes(color));
const noWord = (html) => html.replace(/nonce-[^']+|nonce="[^"]*"/g, '');

go('a free look is remembered, shows up in open panels at once, and is there in the first picture later', async () => {
  const memory = { palette: { 'dashboard.gold': '#abcdef' }, other: 'mine' }, storage = atXp(0), look = L.LOOKS[2], { body } = colorsOf(look);
  let before;
  await withArcade({ memory, storage }, async (world) => {
    const [board, friend] = [await world.side('dashboard'), await world.side('mascot')];
    world.board = board;
    before = [board, friend].map((web) => noWord(web.html));
    const saved = await offer(world, choice(look, 'stars'));
    assert.ok(saved, `no message chooses a look yet. Tried: ${WORDS}`);
    assert.deepEqual(colorsOf(worn(saved)), colorsOf(look));
    for (const web of [board, friend]) assert.ok(heardColor(web, body) || heardColor(web, `"${idOf(look)}"`), 'an open panel does not know it');
    assert.deepEqual([memory.palette, memory.other], [{ 'dashboard.gold': '#abcdef' }, 'mine']);
    assert.deepEqual([world.log.config, Object.keys(world.workspace)], [[], []], 'your settings and your project have nothing to do with it');
  });
  await withArcade({ memory, storage }, async (world) => {
    const [board, friend] = [await world.side('dashboard'), await world.side('mascot')];
    for (const [i, web] of [board, friend].entries()) {
      checkPage(web.html);
      assert.notEqual(noWord(web.html), before[i], 'the first picture would have the old colors for a moment');
      assert.ok(web.html.toLowerCase().includes(body) || web.html.includes(`"${idOf(look)}"`), 'the page itself has to bring the look along');
    }
  });
});

go('a locked look is refused by the add-on itself, and opens at level 3, 5 and 8', async () => {
  for (const look of locked()) {
    const level = levelOf(look), need = needs(level);
    assert.deepEqual([levelFor(need - 1).level, levelFor(need).level], [level - 1, level]);
    for (const [xp, allowed] of [[0, false], [need - 1, false], [need, true], [needs(9), true]]) await withArcade({ storage: atXp(xp) }, async (world) => {
      const saved = await offer(world, choice(look, 'none')), what = `${look.name} at ${xp} XP`;
      assert.equal(!!saved && JSON.stringify(colorsOf(worn(saved))) === JSON.stringify(colorsOf(look)), allowed, what);
      if (!allowed) assert.equal(saved, undefined, `${what}: something else was saved instead`);
    });
  }
});

go('a locked look does not come in through a back door', () => withArcade({ storage: atXp(0) }, async (world) => {
  assert.ok(await offer(world, choice(L.LOOKS[1], 'none')), 'a free look works');
  const was = JSON.stringify(world.memory[KEY]);
  for (const look of locked()) {
    const raw = choice(look, 'none'), id = idOf(look);
    for (const more of [{ level: 99 }, { level: 1 }, { xp: 99999 }, { unlocked: true }, { opens: 0, needs: 0, minLevel: 0 }, { free: true }]) await offer(world, { ...raw, ...more });
    for (const odd of [` ${id}`, `${id} `, id.toUpperCase(), `${id}\u0000`, [id], { toString: () => id }]) await offer(world, Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v === id ? odd : v])));
    const panel = world.panels.find((p) => p.type === STUDIO);
    for (const word of WORDS) for (const m of [{ level: 99, xp: 99999 }, { state: { level: { level: 99, xp: 99999 } } }]) await panel.webview.say({ type: 'studio', do: word, look: raw, smidge: raw, value: raw, ...m });
    const saved = JSON.stringify(colorsOf(worn(world.memory[KEY])));
    assert.notEqual(saved, JSON.stringify(colorsOf(look)), look.name);
    for (const web of [world.board, panel.webview]) for (const m of web.heard) if (['look', 'smidge', 'palette'].includes(m.type)) assert.ok(!JSON.stringify(m).includes(colorsOf(look).body) || m.type !== 'palette', look.name);
  }
  assert.equal(JSON.stringify(world.memory[KEY]), was);
}));

go('clicking a lot does not open one', () => withArcade({ storage: atXp(0) }, async (world) => {
  const [board, friend] = [await world.side('dashboard'), await world.side('mascot')];
  world.board = board;
  for (let i = 0; i < 80; i++) for (const web of [board, friend]) await web.say({ type: 'do', name: 'smash' });
  for (const name of ['giggle', 'hop', 'tip', 'dizzy', 'poke', 'touch', 'earn', 'xp', 'levelup']) for (let i = 0; i < 20; i++) await friend.say({ type: 'do', name, value: 1000 });
  for (let i = 0; i < 30; i++) { await world.commands[STUDIO](); await offer(world, choice(L.LOOKS[i % 8], patterns()[i % 3])); }
  assert.ok(world.arcade.snapshot().level.xp <= 2, `${world.arcade.snapshot().level.xp} XP only from clicking`);
  await offer(world, choice(L.LOOKS[0], 'none'));
  const was = JSON.stringify(world.memory[KEY]);
  for (const look of locked()) await offer(world, choice(look, 'none'));
  assert.equal(JSON.stringify(world.memory[KEY]), was);
}));

go('broken choices from a page or in the memory do no harm', async () => {
  await withArcade({ storage: atXp(needs(9)) }, async (world) => {
    const friend = await world.side('mascot');
    await offer(world, choice(L.LOOKS[1], 'stars'));
    const was = JSON.stringify(world.memory[KEY]);
    assert.ok(was);
    for (const raw of [undefined, null, ...BROKEN()]) await offer(world, raw);
    assert.equal(JSON.stringify(world.memory[KEY]), was);
    await offer(world, { ...choice(L.LOOKS[2], 'none'), evil: '<b>', path: 'C:\\', note: 'x'.repeat(500) });
    assert.doesNotMatch(JSON.stringify([world.memory[KEY], friend.heard]), /evil|xxx/, 'only the choice itself is kept and passed on');
    assert.deepEqual(world.log.asked.filter((q) => q.kind === 'error'), []);
  });
  for (const raw of [5, 'x', [], null, { id: 'nope', pattern: '<script>alert(1)</script>', colors: { body: '</style><script>alert(1)</script>' } }, JSON.parse('{"__proto__":{"pattern":"stars"}}')]) await withArcade({ memory: { [KEY]: raw } }, async (world) => {
    for (const place of ['dashboard', 'mascot']) {
      const web = await world.side(place);
      checkPage(web.html);
      assert.doesNotMatch(web.html + JSON.stringify(web.heard), /alert\(1\)/);
    }
    assert.equal(world.arcade.snapshot().level.level, 1, 'the dashboard works on');
  });
});

go('when a look can not be saved, nothing shows it and nothing crashes', () => withArcade({ memory: {}, storage: atXp(0) }, async (world) => {
  const friend = await world.side('mascot'), look = L.LOOKS[2];
  world.broken = true;
  assert.equal(await offer(world, choice(look, 'none')), undefined);
  assert.ok(!heardColor(friend, colorsOf(look).body), 'Smidge wears something that is gone after a restart');
  world.broken = false;
  assert.ok(await offer(world, choice(look, 'none')), 'and later it works');
}));

// ---------- The longer list of panel colors ----------
const SHEETS = { dashboard: ['arcade.css'], companion: ['look.css', 'companion.css'] };
const sheetOf = Object.fromEntries(Object.entries(SHEETS).map(([sheet, files]) => [sheet, colorsIn(files.map((f) => read('media', f)).join('\n'))]));
const OLD = Object.keys(BEFORE.tokens), fresh = P.TOKENS.filter((t) => !OLD.includes(t.id));

test('the 41 colors of 1.17 are all still there, with the same variable and the same value', () => {
  assert.equal(OLD.length, 41);
  for (const [id, [cssVar, value]] of Object.entries(BEFORE.tokens)) {
    const t = P.TOKENS.find((x) => x.id === id);
    assert.deepEqual([t?.cssVar, t?.value, t?.sheet], [cssVar, value, id.split('.')[0]], id);
  }
  // The Agent Hub uses these names
  for (const name of ['--side', '--bg', '--panel', '--well', '--line', '--text', '--soft', '--main', '--raised', '--focus', '--red', '--green', '--gold']) assert.ok(P.TOKENS.some((t) => t.sheet === 'dashboard' && t.cssVar === name), name);
});

test('there are about 55 colors now', () => { assert.ok(P.TOKENS.length >= 50 && P.TOKENS.length <= 60, `${P.TOKENS.length} colors`); });

test('every new color paints something that is really in a panel', () => {
  const pages = ['dashboard.js', 'companion.js', 'studio.js', 'hub.js'].filter((f) => fs.existsSync(path.join(ROOT, 'media', f))).map((f) => read('media', f)).join('\n') + read('src', 'extension.js');
  for (const t of fresh) {
    const { all } = sheetOf[t.sheet], uses = all.filter(([selector, name, value]) => !name.startsWith('--') && !/:root|high-contrast/.test(selector) && new RegExp(`var\\(\\s*${t.cssVar}\\s*[,)]`).test(value));
    assert.ok(uses.length, `${t.id} is used by nothing`);
    assert.ok(uses.some(([, name]) => /color|background|border|shadow|outline|fill|stroke|decoration/.test(name)), `${t.id}: ${uses[0]}`);
    // .show-hover and .page only exist for the preview in Theme Studio
    const real = uses.filter(([selector]) => [...selector.matchAll(/[.#]([a-z][\w-]*)/gi)].every(([, word]) => new RegExp(`(?<![\\w-])${word}(?![\\w-])`).test(pages)) && !/\.show-|\.page/.test(selector));
    assert.ok(real.length, `${t.id}: no panel has ${uses.map(([s]) => s).join(' or ')}`);
    assert.ok(sheetOf[t.sheet].all.some(([selector, name]) => name === t.cssVar && /:root/.test(selector) && /:host/.test(selector) && /\.vscode-high-contrast\b/.test(selector)), `${t.id}: a high contrast theme has to start again from the original color`);
  }
});

// What stands at every place that 1.17 painted, for one palette. Then and now
function painted(palette, contrast) {
  const wrong = [], own = P.cleanPalette(palette);
  let compared = 0, all = 0;
  for (const [sheet, rules] of Object.entries(BEFORE.css)) {
    const then = Object.assign(Object.fromEntries(Object.entries(BEFORE.tokens).filter(([id]) => id.startsWith(`${sheet}.`)).map(([id, [cssVar, value]]) => [cssVar, own[id] ?? value])), contrast && HIGH_CONTRAST[sheet]);
    const now = { ...sheetOf[sheet].root, ...P.varsFor(sheet, palette) };
    if (contrast) for (const [selector, name, value] of sheetOf[sheet].all) if (/^\.vscode-high-contrast/.test(selector) && name.startsWith('--')) now[name] = value;
    for (const [where, value] of Object.entries(rules)) {
      all++;
      const today = sheetOf[sheet].rules[where];
      if (today === undefined) continue; // this place is gone
      compared++;
      const [a, b] = [filled(value, { ...sheetOf[sheet].root, ...then }), filled(today, now)];
      if (a !== b) wrong.push(`${where}: was ${a}, is ${b}`);
    }
  }
  return { wrong, share: compared / all };
}

test('without a palette every panel has the colors of 1.17', () => {
  const { wrong, share } = painted({});
  assert.deepEqual(wrong, []);
  assert.ok(share > 0.85, `only ${Math.round(share * 100)} % of the old style sheet can still be found, so this test does not say much any more`);
});

// These stood in the style sheets of 1.17
const HIGH_CONTRAST = { dashboard: { '--line': '#c9bceb', '--soft': '#ede7ff', '--faint': '#ede7ff' }, companion: { '--plum': '#000', '--night': '#000', '--raised': '#1d1330', '--muted': '#fff0d2' } };
test('a high contrast theme shows the same colors as before', () => { assert.deepEqual(painted({}, true).wrong, []); });

test('palettes of 1.16 and 1.17 still load, and nothing they painted changes', () => {
  const marks = Object.fromEntries(OLD.map((id, i) => [id, `#00${(i + 16).toString(16)}ff`])); // every color different
  for (const [name, colors] of [...Object.entries(BEFORE.presets), ['all different', marks]]) {
    // New colors may come along, so the parts that had no color of their own keep looking like before
    const kept = P.cleanPalette(colors);
    for (const [id, color] of Object.entries(colors)) assert.equal(kept[id] ?? P.TOKENS.find((t) => t.id === id).value, color, `${name}: ${id}`);
    assert.deepEqual(P.cleanPalette(kept), kept, name);
    assert.deepEqual(P.checkPalette(colors), P.cleanPalette(colors), name);
    for (const [id, color] of Object.entries(colors)) assert.equal(P.resolve(colors)[id], color, `${name}: ${id}`);
    const file = P.openFile(JSON.stringify({ cursedArcadePalette: 1, name, colors }, null, 2));
    assert.deepEqual([file.name, file.colors, file.usable], [name, P.cleanPalette(colors), true], name);
    assert.deepEqual(painted(colors).wrong, [], `${name}: a new color stands where an old one was, and does not follow it`);
  }
  // Somebody who changed only one color
  for (const id of OLD) assert.deepEqual(painted({ [id]: '#123456' }).wrong, [], `only ${id} was changed`);
});

test('a new color can also go back to its own original next to a changed old one', () => {
  for (const t of fresh) for (const id of OLD.filter((x) => x.startsWith(`${t.sheet}.`))) {
    const kept = P.cleanPalette(JSON.parse(JSON.stringify(P.cleanPalette({ [id]: '#123456', [t.id]: t.value }))));
    assert.equal(P.resolve(kept)[t.id], t.value, `${t.id} next to ${id}`);
    assert.equal(P.varsFor(t.sheet, kept)[t.cssVar] ?? t.value, t.value, `${t.id} next to ${id}`);
  }
});

test('a palette somebody saved in 1.17 is still worn after the update', () => withArcade({ memory: { palette: { ...BEFORE.presets.forest } } }, async (world) => {
  const [board, friend] = [await world.side('dashboard'), await world.side('mascot')];
  for (const [id, color] of Object.entries(BEFORE.presets.forest)) {
    const [cssVar, value] = BEFORE.tokens[id];
    if (color !== value) assert.ok((id.startsWith('dashboard') ? board : friend).html.includes(`${cssVar}:${color}`), id);
  }
  for (const web of [board, friend]) checkPage(web.html);
  assert.deepEqual(world.memory.palette, BEFORE.presets.forest, 'looking at it must not change it');
}));

test('the ready palettes keep their old colors', () => {
  for (const [id, colors] of Object.entries(BEFORE.presets)) {
    const now = P.PRESETS.find((p) => p.id === id);
    assert.ok(now, id);
    for (const [token, color] of Object.entries(colors)) assert.equal(P.resolve(now.colors)[token], color, `${id}: ${token}`);
  }
});
