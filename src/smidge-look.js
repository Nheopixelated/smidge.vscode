// What Smidge can wear: his colors, the ready looks and the patterns, and the checks that keep a look safe.
// Only what stands here can ever reach a panel. The first look, Classic, is how he is drawn in media/mascot.js: the same colors in both.
const { hex } = require('./palette');

const KEY = 'smidgeLook'; // where it is kept, apart from your XP, quests, game and panel colors
const MAX_SIZE = 4000; // letters
const MAX_KEYS = 40;

// follows: a shade that belongs to another color. Theme Studio moves it along until you choose it yourself
const PARTS = [
  ['body', 'Body', '#2f56b8'],
  ['side', 'Body, dark side', '#24449a', { follows: 'body', help: 'Also his arms.' }],
  ['low', 'Body, lower edge', '#1c367e', { follows: 'body', help: 'Also the freckles.' }],
  ['light', 'Body, light edge', '#6a92f0', { follows: 'body', help: 'Also the stars on his body.' }],
  ['hand', 'Hands', '#3e68cc', { follows: 'body' }],
  ['foot', 'Feet', '#24449a', { follows: 'body' }],
  ['cheek', 'Cheeks', '#ff7f9e'],
  ['line', 'Outline', '#22122f'],
  ['eye', 'Eyes and mouth', '#1d1230'],
  ['hat', 'Hat', '#7430b4'],
  ['hatLight', 'Hat, light edge', '#9c55dc', { follows: 'hat' }],
  ['hatDark', 'Hat, dark side', '#511e87', { follows: 'hat' }],
  ['band', 'Hat band and star', '#ffc95c']
].map(([id, name, value, more]) => ({ id, name, value, ...more }));

const PATTERNS = [
  { id: 'none', name: 'Plain' },
  { id: 'freckles', name: 'Freckles' },
  { id: 'stars', name: 'Stars' }
];

// The colors stand in the order of PARTS. level: the XP level that opens a look. Everything else is open from the start
const look = (id, name, about, list, { pattern = 'none', level = 1 } = {}) => {
  const colors = list.split(' ');
  if (colors.length !== PARTS.length) throw new Error(`${name} has ${colors.length} colors, not ${PARTS.length}`);
  return { id, name, about, level, pattern, colors: Object.fromEntries(PARTS.map((part, i) => [part.id, `#${colors[i]}`])) };
};
const LOOKS = [
  look('classic', 'Classic', 'Dark blue with a purple hat.', PARTS.map((part) => part.value.slice(1)).join(' ')),
  look('midnight', 'Midnight', 'Ink blue, silver band, bright eyes.', '2a2f5a 20244a 171a38 5b639e 363c70 20244a c77bb8 0e0b1f f4ebc8 3b4a8c 5e70be 273162 e6e9f7'),
  look('cyber', 'Cyber', 'Teal, with pink light on the hat.', '1d8fa6 156f86 0f5266 5fe3f0 2ba9bf 156f86 ff5fc8 0b1026 0b1026 2a1a5e ff4fd8 1a1040 b6ff65'),
  look('pastel', 'Pastel', 'Soft pink with a lilac hat.', 'f3b8d6 dd9cc0 c283ab ffe3f0 f9c9e0 dd9cc0 ff8fb0 5a3a63 4a2e57 b9a6f0 d9ccff 9580d4 fff0b8'),
  look('ember', 'Ember', 'Glowing coal under a sooty hat.', 'd9572b b5401f 8a2c18 ffa25e e66f3a b5401f ffc94f 2a0f12 2a0f12 4a2328 76383a 30151c ffb13d'),
  look('ocean', 'Ocean', 'Sea green, deep blue and sand.', '2fa394 23857c 186461 8be8d2 43b9a8 23857c ff9c8a 0c2438 0c2438 1f4e8c 3f7cc4 143766 f6e3b0'),
  look('forest', 'Forest', 'Moss, bark and a red band.', '6fa544 588a38 40692b b7dd78 82b955 588a38 ff9e7a 1d2a17 1d2a17 8a5238 b0703f 5f3626 e85d4a'),
  look('monochrome', 'Monochrome', 'Gray, like an old handheld.', '9a9aa6 7e7e8b 62626e d6d6df ababb7 7e7e8b c2c2cc 17171d 17171d 3a3a44 62626e 25252d f1f1f5'),
  look('toadstool', 'Toadstool', 'Cream and freckles under a red cap.', 'efe3cf d9c7ac bda688 fffbf0 f6ecdb d9c7ac e89a9a 3a1a22 3a1a22 c8323a ec6b62 8e1f2b fff6e4', { level: 3, pattern: 'freckles' }),
  look('golden', 'Golden Cabinet', 'Old gold with a dark red hat.', 'e0a82e b9821f 8c5d17 ffe08a edbb48 b9821f ff8a5c 2e1a10 2e1a10 a32638 d24b55 701726 fff0b8', { level: 5 }),
  look('galaxy', 'Galaxy', 'Violet, full of stars.', '4b2a8c 38206e 281650 9b6cf0 5e38a6 38206e ff7fd0 0d0820 ffe9a8 101a4a 3c5bd0 0a1030 ffe08a', { level: 8, pattern: 'stars' })
];
const BY_ID = new Map(LOOKS.map((x) => [x.id, x]));

const isObject = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const fits = (raw) => isObject(raw) && Object.keys(raw).length <= MAX_KEYS && JSON.stringify(raw).length <= MAX_SIZE;
const isPattern = (x) => PATTERNS.some((p) => p.id === x);
const isOpen = (id, level) => BY_ID.has(id) && level >= BY_ID.get(id).level;

// A look as it is kept: { base, pattern, colors }. base is a ready look, colors holds only what you changed in it.
// Whatever comes in, something Smidge can wear comes out
function cleanLook(raw) {
  try {
    if (!fits(raw)) raw = {};
    const base = BY_ID.get(raw.base) || LOOKS[0];
    const own = isObject(raw.colors) ? raw.colors : {};
    const colors = {};
    for (const { id } of PARTS) {
      const color = Object.hasOwn(own, id) && hex(own[id]);
      if (color && color !== base.colors[id]) colors[id] = color;
    }
    return { base: base.id, pattern: isPattern(raw.pattern) ? raw.pattern : base.pattern, colors };
  } catch { return cleanLook({}); } // something that can't even be read
}

// For saving: the clean look, or null when something in it is broken, unknown, or not open yet at this XP level.
// Names of colors we don't know are left out. No pattern means the one of the ready look
function checkLook(raw, level = 1) {
  try {
    if (!fits(raw) || !isOpen(raw.base, level)) return null;
    if (raw.pattern !== undefined && !isPattern(raw.pattern)) return null;
    if (raw.colors !== undefined && !isObject(raw.colors)) return null;
    if (PARTS.some(({ id }) => raw.colors && Object.hasOwn(raw.colors, id) && !hex(raw.colors[id]))) return null;
    return cleanLook(raw);
  } catch { return null; }
}

// Everything needed to draw him: all 13 colors and the pattern
function resolveLook(raw) {
  const { base, pattern, colors } = cleanLook(raw);
  return { colors: { ...BY_ID.get(base).colors, ...colors }, pattern };
}

// The same for the pages. null is how he is drawn anyway, so nothing has to be sent
const CLASSIC = JSON.stringify(resolveLook({}));
function wornLook(raw) {
  const worn = resolveLook(raw);
  return JSON.stringify(worn) === CLASSIC ? null : worn;
}

module.exports = { KEY, PARTS, PATTERNS, LOOKS, isOpen, cleanLook, checkLook, resolveLook, wornLook };
