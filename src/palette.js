// Every color of smidge.vscode's own panels that you can change in Theme Studio, and the checks that keep a palette safe.
// Only what is in TOKENS can ever change, and only to a plain color like #a855f7.
// The same colors stand at the top of media/arcade.css and media/look.css. A color changed there must be changed here too.
const KEY = 'palette'; // where it is kept, apart from your XP, quests and game
const MAX_FILE = 20000; // letters in a palette file
const MAX_KEYS = 200;
const FORMAT = 1;

// One line per color: short id, name, CSS variable, today's color, and maybe { help, follows, like }.
// follows: a shade that belongs to another color. Theme Studio moves it along until you choose it yourself.
// like: the same, but this part once had no color of its own. A palette from that time does not name it, and then it still
// looks like the other color. The other one always stands further up, and never follows anything itself
const TABLE = {
  dashboard: {
    Backgrounds: [
      ['side', 'Side panel background', '--side', '#151023'],
      ['bg', 'Lobby background', '--bg', '#0b0914', { help: 'The Lobby is the big tab.' }],
      ['card', 'Card background', '--panel', '#1d1530'],
      ['well', 'Text fields and boxes in cards', '--well', '#0b0914', { help: 'Also behind the progress bars and trophies.' }],
      ['line', 'Lines and borders', '--line', '#3a2b5c'],
      ['divider', 'Lines between topics', '--divider', '#3a2b5c', { like: 'line', help: 'In the lists you can open in the Help tab.' }],
      ['glow', 'Edge of a highlighted card', '--purple', '#a855f7']
    ],
    Words: [
      ['text', 'Main words', '--text', '#ede7ff'],
      ['heading', 'Headings', '--heading', '#ede7ff'],
      ['soft', 'Quieter words', '--soft', '#b7abd6'],
      ['faint', 'Times', '--faint', '#b7abd6'],
      ['done', 'Finished quests', '--done', '#b7abd6', { like: 'faint', help: 'Also trophies you do not have yet.' }],
      ['cyan', 'Links and changed files', '--cyan', '#55efff'],
      ['link-hover', 'Link under the mouse', '--link-hover', '#55efff', { like: 'cyan' }],
      ['gold', 'Level, XP and warnings', '--gold', '#ffd166']
    ],
    Tabs: [
      ['tab', 'Selected tab', '--tab', '#b6ff65'],
      ['tab-text', 'Other tabs', '--tab-text', '#b7abd6', { like: 'soft' }],
      ['tab-hover', 'Tab under the mouse, background', '--tab-hover', '#1d1530', { like: 'card' }],
      ['tabs-line', 'Line under the tabs', '--tabs-line', '#3a2b5c', { like: 'line' }]
    ],
    'Buttons and fields': [
      ['main', 'Main button', '--main', '#b6ff65'],
      ['main-hover', 'Main button under the mouse', '--main-hover', '#c9ff8c', { follows: 'main' }],
      ['main-text', 'Words on bright buttons', '--on-main', '#0b0914', { help: 'The main button and the SMASH button.' }],
      ['raised', 'Normal button', '--raised', '#2a1f45', { help: 'Also the small signs like "new".' }],
      ['raised-hover', 'Normal button under the mouse', '--raised-hover', '#35275a', { follows: 'raised' }],
      ['raised-text', 'Words on a normal button', '--on-raised', '#ede7ff'],
      ['button-line', 'Edge of a normal button', '--button-line', '#3a2b5c', { like: 'line' }],
      ['hover-line', 'Edge of a button under the mouse', '--hover-line', '#a855f7', { like: 'glow' }],
      ['focus', 'Keyboard outline', '--focus', '#55efff', { help: 'Shows where you are when you use the Tab key.' }],
      ['input-line', 'Edge of a text field', '--input-line', '#6b4fa3'],
      ['hint', 'Hint in an empty text field', '--hint', '#9387b8']
    ],
    'Progress and signs': [
      ['progress', 'XP bar', '--progress', '#a855f7'],
      ['green', 'Good signs', '--green', '#b6ff65', { help: 'New files and the boxes to tick.' }],
      ['code', 'Code and keys in a text', '--code-text', '#b6ff65', { like: 'green' }],
      ['limit', 'How much of your limit is used', '--limit', '#b6ff65', { like: 'green' }],
      ['red', 'Trouble signs', '--red', '#ff8fad'],
      ['trouble', 'Edge of a card with trouble', '--trouble', '#ff8fad', { like: 'red' }],
      ['pink', 'SMASH button in the Lobby', '--pink', '#ff4fd8'],
      ['pink-hover', 'That button under the mouse', '--pink-hover', '#ff79e2', { follows: 'pink' }],
      ['pink-shadow', 'Its lower edge', '--pink-shadow', '#a12486', { follows: 'pink' }]
    ]
  },
  companion: {
    'The panel': [
      ['plum', 'Panel background', '--plum', '#1d1330'],
      ['drop', 'Hard shadows', '--drop', '#0a0611', { help: 'Under the speech bubble and the SMASH button.' }],
      ['muted', 'Quiet words', '--muted', '#baaace', { help: 'The word next to the switch.' }],
      ['cream', 'Bright words', '--cream', '#fff0d2', { help: 'Also the knob of the switch when it is on.' }],
      ['stage-line', 'Line under the picture', '--stage-line', '#0a0611', { like: 'drop' }],
      ['outline', 'Keyboard outline', '--outline', '#fff0d2', { like: 'cream', help: 'Shows where you are when you use the Tab key.' }],
      ['raised', 'Quiet button under the mouse', '--raised', '#2d2145'],
      ['on', 'Switch that is on', '--on', '#2f7f7b'],
      ['off', 'Switch that is off', '--off', '#0a0611', { like: 'drop' }],
      ['knob', 'Knob of the switch that is off', '--knob', '#baaace', { like: 'muted' }]
    ],
    'Speech bubble': [
      ['paper', 'Speech bubble', '--paper', '#fff0d2'],
      ['paper-text', 'Speech bubble words', '--paper-ink', '#1d1230']
    ],
    'SMASH button': [
      ['gold', 'SMASH button', '--gold', '#ffc95c'],
      ['gold-text', 'Words on it', '--ink', '#1d1230'],
      ['gold-hover', 'Under the mouse', '--gold-hover', '#ffdb8f', { follows: 'gold' }],
      ['gold-light', 'Its upper edge', '--gold-light', '#ffe6a8', { follows: 'gold' }],
      ['gold-edge', 'Its lower edge', '--gold-edge', '#a8702f', { follows: 'gold' }]
    ]
  }
};
const TOKENS = Object.entries(TABLE).flatMap(([sheet, groups]) => Object.entries(groups).flatMap(([group, list]) =>
  list.map(([id, name, cssVar, value, more]) => ({
    id: `${sheet}.${id}`, group, name, sheet, cssVar, value,
    ...(more?.help && { help: more.help }), ...((more?.follows || more?.like) && { follows: `${sheet}.${more.follows || more.like}` }), ...(more?.like && { like: `${sheet}.${more.like}` })
  }))));
const BY_ID = new Map(TOKENS.map((t) => [t.id, t]));

// A ready palette: its colors in the order of the table above, one row for each group. The ones with 'like' are not written down
const WRITTEN = TOKENS.filter((t) => !t.like);
function preset(id, name, about, ...rows) {
  const list = rows.join(' ').split(' ');
  if (list.length !== WRITTEN.length) throw new Error(`${name} has ${list.length} colors, not ${WRITTEN.length}`);
  const colors = Object.fromEntries(WRITTEN.map((t, i) => [t.id, `#${list[i]}`]));
  for (const t of TOKENS) colors[t.id] ??= colors[t.like];
  return { id, name, about, colors };
}
const PRESETS = [
  { id: 'original', name: 'Original', about: 'Purple night, slime green buttons.', colors: {} },
  preset('moonlit', 'Moonlit Library', 'Blue ink, old paper and brass.',
    '101826 0a101b 18243a 0c1423 33466a 7fa4e8', 'e9eefb f4e3b8 aebbd6 9dabc9 8fd0ff f0cd84',
    'f0cd84', 'f0cd84 f8dfa8 131a28 253654 30456a e9eefb 8fd0ff 6283bd 8c9bbd', '7fa4e8 a9dcb0 ff9f9f b9c9f2 d0dbf8 5b6c9c',
    '16213a 080d18 b3bfda f4ead2 263655 4a74b8', 'f3e9cf 1b2338', 'f0cd84 1b2338 f8dfa8 fdf0cc a27a3c'),
  preset('forest', 'Forest at Midnight', 'Moss, fireflies and a red toadstool.',
    '0f1a17 0a1210 16261f 0b1512 2f4a3c 6fbf7f', 'e8f3e6 d6f0b8 a9c2ae 98b39e 8fe0cf e8c86a',
    'a6d96a', 'a6d96a bde78b 0f1a12 21382d 2c4a3b e8f3e6 f3dc8a 5b8a6c 8aa592', '5fae74 a6d96a ff9d85 f07f6a f79a88 8f3a2c',
    '14231c 07100c abc4b0 f2ecd0 234034 3f7f5a', 'efe8cb 1c2a20', 'f07f6a 1c1512 f79a88 ffbfae 93402f'),
  preset('ember', 'Ember Workshop', 'Soot, copper and glowing coal.',
    '1c1210 120b0a 291a16 150d0b 523329 e07a3c', 'f7e9dc ffcf9a cdb3a2 bda08e f5b98a ffc766',
    'ff9a4a', 'ff9a4a ffb273 1f100a 3c261f 4e3228 f7e9dc ffe09a 94604a ab8f7f', 'e0662f c3d67c ff8f80 ffc766 ffd68c 9a6a1f',
    '231613 0d0706 ccb2a1 fdebd3 3a241d a8552a', 'f9e6cb 2a1712', 'ff9a4a 2a1712 ffb273 ffcf9f 9c4a1c'),
  preset('lavender', 'Lavender Observatory', 'Dusk, soft violet and starlight.',
    '221f38 181629 2e2a4a 1c1a30 4e487a b9a3f5', 'f3efff d9c9ff c3bbe0 b1a8d3 a9d8ff ffd9a0',
    'cdb8ff', 'cdb8ff dccdff 211b38 423c69 524b80 f3efff ffe3b0 857bb8 a39bc6', 'a68cf0 b5e6c4 ffa9b8 ffb3d1 ffc8de 8f5577',
    '2a2644 131122 c3bbe0 fbf3ff 423c69 7d68c4', 'f1eafc 2b2447', 'ffd9a0 2b2447 ffe5bf fff3dc b07f4c'),
  preset('classic', 'Classic Pixel Arcade', 'A black cabinet with loud buttons.',
    '0c0c14 000000 15151f 000000 3c3c5a 3f7fff', 'ffffff ffe45c b9b9cc a5a5ba 4fd8ff ffe45c',
    'ffe45c', 'ffe45c fff09a 101018 28283c 383855 ffffff 4fd8ff 6b6b95 9292aa', '3f9bff 5fe07a ff8080 ff5a5a ff8080 8f1f2a',
    '101018 000000 b9b9cc ffffff 28283c 1f7a4a', 'ffffff 101018', 'ff5a5a 101018 ff8080 ffb0a8 8f1f2a')
];

// What has to be readable on what: 4.5 to 1 for words, 3 to 1 for shapes and outlines
const on = (sheet, min, back, ...fronts) => fronts.map((front) => {
  const [f, b] = [BY_ID.get(`${sheet}.${front}`), BY_ID.get(`${sheet}.${back}`)];
  return { front: f.id, back: b.id, min, name: `${f.name} on ${b.name[0].toLowerCase()}${b.name.slice(1)}` };
});
const PAIRS = [
  ...on('dashboard', 4.5, 'side', 'text', 'soft', 'faint', 'gold', 'tab', 'tab-text'),
  ...on('dashboard', 4.5, 'bg', 'text', 'soft', 'faint', 'gold', 'tab', 'tab-text'),
  ...on('dashboard', 4.5, 'card', 'text', 'heading', 'soft', 'faint', 'done', 'cyan', 'link-hover', 'gold', 'green'),
  ...on('dashboard', 4.5, 'well', 'text', 'soft', 'faint', 'done', 'gold', 'code', 'hint'), ...on('dashboard', 4.5, 'tab-hover', 'text'),
  ...on('dashboard', 4.5, 'raised', 'raised-text', 'text', 'soft', 'green', 'cyan', 'red'),
  ...on('dashboard', 4.5, 'raised-hover', 'raised-text'),
  ...on('dashboard', 4.5, 'main', 'main-text'), ...on('dashboard', 4.5, 'main-hover', 'main-text'),
  ...on('dashboard', 4.5, 'pink', 'main-text'), ...on('dashboard', 4.5, 'pink-hover', 'main-text'),
  ...on('dashboard', 3, 'side', 'focus'), ...on('dashboard', 3, 'bg', 'focus'), ...on('dashboard', 3, 'card', 'focus', 'glow', 'trouble'),
  ...on('dashboard', 3, 'well', 'progress', 'limit', 'input-line', 'red'),
  ...on('companion', 4.5, 'plum', 'muted'), ...on('companion', 4.5, 'raised', 'cream'), ...on('companion', 4.5, 'paper', 'paper-text'),
  ...on('companion', 4.5, 'gold', 'gold-text'), ...on('companion', 4.5, 'gold-hover', 'gold-text'),
  ...on('companion', 3, 'plum', 'cream', 'outline', 'gold'), ...on('companion', 3, 'on', 'cream'), ...on('companion', 3, 'off', 'knob')
];

// '#abc', 'ABC' and ' #AABBCC ' all become '#aabbcc'. Everything that is not a plain color is null
function hex(x) {
  if (typeof x !== 'string' || x.length > 40) return null;
  const found = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(x.trim());
  if (!found) return null;
  const digits = found[1].toLowerCase();
  return `#${digits.length === 3 ? [...digits].map((d) => d + d).join('') : digits}`;
}

const isObject = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);

// Whatever comes in, only known colors with a good value come out, and only those that differ from the original
function cleanPalette(raw) {
  try {
    if (!isObject(raw) || Object.keys(raw).length > MAX_KEYS || JSON.stringify(raw).length > MAX_FILE) return {};
    const out = {};
    for (const { id, value, like } of TOKENS) {
      const color = (Object.hasOwn(raw, id) ? hex(raw[id]) : null) || out[like];
      // Next to a changed color its companion is always written down, also when it stays the original
      if (color && (color !== value || out[like])) out[id] = color;
    }
    return out;
  } catch { return {}; } // something that can't even be read
}

// For saving and files: the clean palette, or null when it is broken. A broken one must not count as "back to the original".
// {} is a real palette (the original). Names we don't know are left out, but at least one must be known
function checkPalette(raw) {
  try {
    if (!isObject(raw) || Object.keys(raw).length > MAX_KEYS || JSON.stringify(raw).length > MAX_FILE) return null;
    const known = TOKENS.filter((t) => Object.hasOwn(raw, t.id));
    if (known.some((t) => !hex(raw[t.id])) || (!known.length && Object.keys(raw).length)) return null;
    return cleanPalette(raw);
  } catch { return null; }
}

const resolve = (palette) => {
  const own = cleanPalette(palette);
  return Object.fromEntries(TOKENS.map((t) => [t.id, own[t.id] || t.value]));
};
// The changed colors of one style sheet, by CSS variable
const varsFor = (sheet, palette) => {
  const own = cleanPalette(palette);
  return Object.fromEntries(TOKENS.filter((t) => t.sheet === sheet && own[t.id]).map((t) => [t.cssVar, own[t.id]]));
};
function cssFor(sheet, palette) {
  const list = Object.entries(varsFor(sheet, palette));
  return list.length ? `:root{${list.map(([name, color]) => `${name}:${color}`).join(';')}}` : '';
}

// How well two colors can be told apart, from 1 (the same) to 21 (black and white). The rule is from WCAG 2
function light(color) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [x, y] = [hex(a), hex(b)];
  if (!x || !y) return 1;
  const [low, high] = [light(x), light(y)].sort((m, n) => m - n);
  return (high + 0.05) / (low + 0.05);
}
function problems(palette) {
  const colors = resolve(palette);
  return PAIRS.map((pair) => ({ ...pair, ratio: contrast(colors[pair.front], colors[pair.back]) })).filter((pair) => pair.ratio < pair.min);
}

// Names of files may hold odd signs: line breaks, or signs that turn the reading direction around
const plainName = (x) => [...(typeof x === 'string' ? x : '').slice(0, 400).replace(/[\p{C}\p{Zl}\p{Zp}]+/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, 40).join('').trim() || 'My colors';

// A palette as a file for a friend or another computer. null when it is some other file.
// usable: whether the file holds at least one good color, or is the original on purpose
function openFile(text) {
  if (typeof text !== 'string' || text.length > MAX_FILE) return null;
  try {
    const x = JSON.parse(text.replace(/^\uFEFF/, ''));
    if (!isObject(x) || x.cursedArcadePalette !== FORMAT || !isObject(x.colors)) return null;
    const usable = !Object.keys(x.colors).length || TOKENS.some((t) => Object.hasOwn(x.colors, t.id) && hex(x.colors[t.id]));
    return { name: plainName(x.name), colors: cleanPalette(x.colors), usable };
  } catch { return null; }
}
function readFile(text) {
  const file = openFile(text);
  return file && { name: file.name, colors: file.colors };
}
const writeFile = (palette, name) => `${JSON.stringify({ cursedArcadePalette: FORMAT, name: plainName(name), colors: cleanPalette(palette) }, null, 2)}\n`;

module.exports = { KEY, MAX_FILE, TOKENS, PRESETS, PAIRS, hex, cleanPalette, checkPalette, resolve, varsFor, cssFor, contrast, problems, openFile, readFile, writeFile };
