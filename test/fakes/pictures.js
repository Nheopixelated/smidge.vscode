// Draws Smidge without a browser, and reads the colors of a style sheet. Only for tests.
// The pictures of version 1.17.0 are remembered in test/data/before-looks.json, as a short fingerprint for each one.
const crypto = require('crypto');
const fs = require('fs');
const vm = require('vm');

// A tiny pretend canvas, the same as in tools/make-gifs.js. It also notices colors that a real canvas would silently ignore
class Canvas {
  constructor() { this.w = 0; this.h = 0; this.dy = 0; this.fillStyle = '#000000'; this.px = new Int32Array(0); this.wrong = new Set(); }
  set width(v) { this.w = v; this.px = new Int32Array(this.w * this.h); }
  get width() { return this.w; }
  set height(v) { this.h = v; this.px = new Int32Array(this.w * this.h); }
  get height() { return this.h; }
  getContext() { return this; }
  setTransform(a, b, c, d, e, f) { this.dy = f; }
  fillRect(x, y, w, h) {
    if (!/^#[0-9a-f]{6}$/i.test(this.fillStyle)) this.wrong.add(String(this.fillStyle));
    const color = parseInt(String(this.fillStyle).slice(1), 16);
    for (let row = Math.max(0, y + this.dy); row < Math.min(this.h, y + this.dy + h); row++) {
      for (let col = Math.max(0, x); col < Math.min(this.w, x + w); col++) this.px[row * this.w + col] = color;
    }
  }
  drawImage(from) {
    for (const x of from.wrong) this.wrong.add(x);
    for (let y = 0; y < this.h; y++) {
      const to = y + this.dy;
      if (to >= 0 && to < this.h) this.px.set(from.px.subarray(y * this.w, (y + 1) * this.w), to * this.w);
    }
  }
}

// Gives the class Mascot of one media/mascot.js
function loadMascot(file) {
  const world = {
    performance: { now: () => 0 }, setTimeout, clearTimeout, matchMedia: () => ({ matches: false, addEventListener() {} }),
    document: { hidden: true, addEventListener() {}, createElement: () => new Canvas(), body: { classList: { contains: () => false } } }
  };
  world.window = world;
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), world);
  const make = () => { const canvas = new Canvas(); const mascot = new world.Mascot(canvas); mascot.canvas = canvas; return mascot; };
  return Object.assign(make, { world });
}

// Draws the small picture on the button of the dashboard: only the function poster() of media/dashboard.js runs. look: what Smidge wears
function drawPoster(code, world, look) {
  const text = code.replace(/\r\n/g, '\n'), sizes = /const POSTER = .*;/.exec(text)?.[0], body = /\n  function poster\(\) \{\n[\s\S]*?\n  \}\n/.exec(text)?.[0];
  if (!sizes || !body) throw new Error('media/dashboard.js has no function poster() any more. Change test/fakes/pictures.js');
  const el = (tag, { width, height }) => Object.assign(new Canvas(), { width, height });
  return vm.runInNewContext(`${sizes}${body}; poster()`, { el, look, window: world });
}

// Everything he does: name, the moments in milliseconds, and maybe where the mouse is
const every = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
const SCENES = [
  { name: 'idle', times: every(0, 56000, 230) }, // long enough for all his small gestures
  { name: 'thinking', times: every(0, 8000, 110) }, { name: 'waiting', times: every(0, 5600, 90) },
  { name: 'coding', times: every(0, 2600, 40) }, { name: 'success', times: every(0, 2600, 50) }, { name: 'error', times: every(0, 3200, 40) }, { name: 'levelup', times: every(0, 4200, 60) },
  { name: 'giggle', times: every(0, 900, 60) }, { name: 'hop', times: every(0, 1000, 60) }, { name: 'tip', times: every(0, 1500, 70) }, { name: 'dizzy', times: every(0, 1900, 70) },
  ...['giggle', 'hop', 'tip', 'dizzy'].map((mood) => ({ name: `${mood} without animations`, mood, times: [undefined] })),
  ...[[5, 5], [105, 40], [46, 70]].map(([x, y]) => ({ name: `idle, mouse at ${x} ${y}`, mood: 'idle', mouse: { x, y }, times: every(0, 2700, 300) }))
];
// One picture as numbers, 112 x 72
function picture(mascot, scene, time) {
  mascot.pointer = scene.mouse ?? null;
  mascot.draw(scene.mood ?? scene.name, time, time === undefined ? 700 : time);
  return mascot.canvas.px.slice();
}
const print = (px) => crypto.createHash('sha1').update(Buffer.from(px.buffer, px.byteOffset, px.byteLength)).digest('hex').slice(0, 5);

// The colors in a style sheet: { ':root': { '--side': '#151023' }, rules: { 'body|background': 'var(--side)' }, where: [[selector, property, value, …]] }
function colorsIn(css) {
  const root = {}, rules = {}, all = [];
  for (const [, before, body] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]*)\{([^{}]*)\}/g)) {
    const selector = before.replace(/\s+/g, ' ').trim();
    const list = [...body.matchAll(/([\w-]+)\s*:\s*((?:[^;"']|"[^"]*"|'[^']*')+)/g)].map(([, name, value]) => [name, value.replace(/\s+/g, ' ').trim()]);
    if (/:root/.test(selector)) { for (const [name, value] of list) { root[name] = value; all.push([selector, name, value]); } continue; }
    for (const one of selector.split(/,(?![^(]*\))/).map((x) => x.trim())) for (const [name, value] of list) { rules[`${one}|${name}`] = value; all.push([one, name, value]); }
  }
  return { root, rules, all };
}
// Puts the real colors in the place of var(--name)
function filled(value, vars) {
  for (let i = 0; i < 6 && /var\(/.test(value); i++) value = value.replace(/var\(\s*(--[\w-]+)\s*(?:,([^()]*))?\)/g, (x, name, other) => vars[name] ?? other?.trim() ?? `(${name})`);
  return value.toLowerCase().replace(/\s+/g, ' ');
}

module.exports = { Canvas, SCENES, loadMascot, drawPoster, picture, print, colorsIn, filled };
