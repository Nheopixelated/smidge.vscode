// Makes small looping GIFs of Smidge with the same drawing code the mascot panel uses, and the icon of the add-on.
// The GIFs go in the "gifs" folder, the icon is media/icon.png.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');

const root = path.join(__dirname, '..');
const SCALE = 4; // every pixel becomes a 4 x 4 square
const EDGE = 2; // the purple frame
const ROUND = 12; // how rounded the corners are
const FRAME_COLOR = 0x3a2b5c;
const CLEAR = -1;

// ---------- A tiny pretend canvas: only what mascot.js needs ----------
class Canvas {
  constructor() { this.w = 0; this.h = 0; this.dy = 0; this.fillStyle = '#000000'; this.px = new Int32Array(0); }
  set width(v) { this.w = v; this.px = new Int32Array(this.w * this.h); }
  get width() { return this.w; }
  set height(v) { this.h = v; this.px = new Int32Array(this.w * this.h); }
  get height() { return this.h; }
  getContext() { return this; }
  setTransform(a, b, c, d, e, f) { this.dy = f; }
  fillRect(x, y, w, h) {
    const color = parseInt(this.fillStyle.slice(1), 16);
    for (let row = Math.max(0, y + this.dy); row < Math.min(this.h, y + this.dy + h); row++) {
      for (let col = Math.max(0, x); col < Math.min(this.w, x + w); col++) this.px[row * this.w + col] = color;
    }
  }
  drawImage(from) {
    for (let y = 0; y < this.h; y++) {
      const to = y + this.dy;
      if (to >= 0 && to < this.h) this.px.set(from.px.subarray(y * this.w, (y + 1) * this.w), to * this.w);
    }
  }
}
const world = {
  performance: { now: () => 0 }, setTimeout, clearTimeout,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  document: { hidden: true, addEventListener() {}, createElement: () => new Canvas(), body: { classList: { contains: () => false } } }
};
world.window = world;
vm.runInNewContext(fs.readFileSync(path.join(root, 'media', 'mascot.js'), 'utf8'), world);

// ---------- Enlarge the picture and add the rounded frame ----------
function boxed(canvas) {
  const W = canvas.w * SCALE + EDGE * 2;
  const H = canvas.h * SCALE + EDGE * 2;
  const out = new Int32Array(W * H);
  const cornerDistance = (x, y) => {
    const dx = Math.max(ROUND - x - 0.5, x + 0.5 - (W - ROUND), 0);
    const dy = Math.max(ROUND - y - 0.5, y + 0.5 - (H - ROUND), 0);
    return dx && dy ? Math.hypot(dx, dy) : 0;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const far = cornerDistance(x, y);
      const onEdge = x < EDGE || y < EDGE || x >= W - EDGE || y >= H - EDGE || far > ROUND - EDGE;
      out[y * W + x] = far > ROUND ? CLEAR : onEdge ? FRAME_COLOR
        : canvas.px[Math.floor((y - EDGE) / SCALE) * canvas.w + Math.floor((x - EDGE) / SCALE)];
    }
  }
  return { W, H, px: out };
}

// ---------- GIF writing ----------
function compress(pixels, bits) { // "LZW", the packing method GIFs use
  const clear = 1 << bits;
  const bytes = [];
  let size = bits + 1;
  let next = clear + 2;
  let table = new Map();
  let held = 0;
  let have = 0;
  const put = (code) => {
    held |= code << have;
    have += size;
    while (have >= 8) { bytes.push(held & 255); held >>>= 8; have -= 8; }
  };
  put(clear);
  let current = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const key = current * 256 + pixels[i];
    const known = table.get(key);
    if (known !== undefined) { current = known; continue; }
    put(current);
    if (next < 4096) {
      if (next === 1 << size) size++;
      table.set(key, next++);
    } else {
      put(clear);
      table = new Map();
      next = clear + 2;
      size = bits + 1;
    }
    current = pixels[i];
  }
  put(current);
  put(clear + 1);
  if (have) bytes.push(held & 255);
  const blocks = [];
  for (let i = 0; i < bytes.length; i += 255) blocks.push(Math.min(255, bytes.length - i), ...bytes.slice(i, i + 255));
  return [bits, ...blocks, 0];
}

function gif(frames, delay) {
  const { W, H } = frames[0];
  const colors = new Map([[CLEAR, 0]]); // number 0 means "see-through" or "same as before"
  for (const f of frames) for (const c of f.px) if (!colors.has(c)) colors.set(c, colors.size);
  if (colors.size > 256) throw new Error(`Too many colours for a GIF: ${colors.size}`);
  const bits = Math.max(2, Math.ceil(Math.log2(colors.size)));
  const u16 = (n) => [n & 255, n >> 8];
  const palette = new Array(3 << bits).fill(0);
  for (const [c, i] of colors) if (c !== CLEAR) palette.splice(i * 3, 3, c >> 16, (c >> 8) & 255, c & 255);

  const parts = [Buffer.from('GIF89a'), Buffer.from([...u16(W), ...u16(H), 0x80 | (bits - 1), 0, 0, ...palette]),
    Buffer.from([0x21, 0xff, 11]), Buffer.from('NETSCAPE2.0'), Buffer.from([3, 1, 0, 0, 0])]; // loop forever
  frames.forEach((f, n) => {
    const before = n ? frames[n - 1].px : null;
    // Save only the rectangle that changed.
    let [x0, y0, x1, y1] = before ? [W, H, -1, -1] : [0, 0, W - 1, H - 1];
    if (before) {
      for (let i = 0; i < f.px.length; i++) {
        if (f.px[i] === before[i]) continue;
        const x = i % W;
        const y = (i - x) / W;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      if (x1 < 0) x0 = y0 = x1 = y1 = 0; // nothing moved: a 1-pixel frame keeps the timing
    }
    const pixels = [];
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * W + x;
        pixels.push(before && f.px[i] === before[i] ? 0 : colors.get(f.px[i]));
      }
    }
    parts.push(Buffer.from([0x21, 0xf9, 4, 0x05, ...u16(delay), 0, 0,
      0x2c, ...u16(x0), ...u16(y0), ...u16(x1 - x0 + 1), ...u16(y1 - y0 + 1), 0, ...compress(pixels, bits)]));
  });
  parts.push(Buffer.from([0x3b]));
  return Buffer.concat(parts);
}

// ---------- The icon: Smidge and the moon, cut out of the same picture ----------
function png(size, colorAt) {
  const rows = Buffer.alloc(size * (size * 3 + 1)); // every row begins with a 0, which means "as it is"
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) rows.writeUIntBE(colorAt(x, y), y * (size * 3 + 1) + 1 + x * 3, 3);
  const block = (name, data) => {
    const out = Buffer.alloc(data.length + 12);
    out.writeUInt32BE(data.length, 0);
    out.write(name, 4, 'latin1');
    data.copy(out, 8);
    out.writeUInt32BE(zlib.crc32(out.subarray(4, data.length + 8)), data.length + 8);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2], 8); // 8 bits for each of red, green and blue
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), block('IHDR', head), block('IDAT', zlib.deflateSync(rows, { level: 9 })), block('IEND', Buffer.alloc(0))]);
}
const ICON = { size: 256, left: 14, top: 7, part: 64 }; // 64 x 64 squares, each 4 x 4 big
{
  const canvas = new Canvas();
  new world.Mascot(canvas).draw('idle', 3100);
  const { size, left, top, part } = ICON, big = size / part;
  fs.writeFileSync(path.join(root, 'media', 'icon.png'), png(size, (x, y) => canvas.px[(top + Math.floor(y / big)) * canvas.w + left + Math.floor(x / big)]));
}

// ---------- The two clips ----------
const bob = Math.PI * 2 * 420; // one gentle float up and down, so the chill loop has no jump
const clips = {
  'smidge-bonk': { mood: 'coding', from: 0, length: 2600 },
  'smidge-chill': { mood: 'idle', from: 3100, length: bob * 2 }
};
const DELAY = 7; // hundredths of a second per picture (about 14 a second, like the panel)
fs.mkdirSync(path.join(root, 'gifs'), { recursive: true });
for (const [name, { mood, from, length }] of Object.entries(clips)) {
  const canvas = new Canvas();
  const mascot = new world.Mascot(canvas);
  const count = Math.round(length / (DELAY * 10));
  const frames = [];
  for (let i = 0; i < count; i++) {
    mascot.draw(mood, from + (i * length) / count);
    frames.push(boxed(canvas));
  }
  const data = gif(frames, DELAY);
  fs.writeFileSync(path.join(root, 'gifs', `${name}.gif`), data);
  fs.writeSync(1, `${name}.gif: ${frames[0].W} x ${frames[0].H}, ${count} pictures, ${((count * DELAY) / 100).toFixed(1)} s, ${(data.length / 1024).toFixed(0)} KB\n`);
}
