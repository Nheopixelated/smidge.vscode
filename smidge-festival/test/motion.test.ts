import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { Aura } from '../src/scene/aura';
import { BlockSmidge } from '../src/smidge/BlockSmidge';
import { ModelSmidge, pickClip } from '../src/smidge/ModelSmidge';
import { ACT_TIME, motion, newMotion, RUNNER, Settle, SINGER, type Motion } from '../src/smidge/motion';
import { SpriteSmidge } from '../src/smidge/SpriteSmidge';
import type { Act, Pose } from '../src/smidge/types';

const MODES = ['runner', 'singer'] as const;
const SPEEDS = [80, 130, 166, 204]; // beats per minute, from cozy to the fastest song
const KEYS = Object.keys(newMotion()) as (keyof Motion)[];
const pose = (o: Partial<Pose> = {}): Pose => ({
  mode: 'singer', beat: 0, beatLen: 0.5, energy: 0.6, mouth: 0, tone: 0.5, stumble: 0, cheer: 0, trick: 0, combo: 10, lookBack: 0, calm: false,
  idle: 2, still: 0, lively: 0.6, kick: 0, snare: 0, phrase: 0, hit: 0, hitKind: 'good', confidence: 0, boost: 0, size: 1, ...o
});
// A mixed bag of moments, always the same ones
function* moments(count: number) {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const some = () => (r() < 0.5 ? 0 : r() < 0.3 ? 1 : r());
  for (let i = 0; i < count; i++) {
    const beat = r() * 128 - 8;
    yield pose({
      mode: MODES[i % 2], beat, beatLen: 60 / (i % 5 ? 80 + (i % 74) : 154 + (i % 51)), phrase: Math.floor(beat / 8), idle: r() * 300, energy: r(), mouth: some(), tone: r(), stumble: some(), cheer: some(), trick: some(),
      still: some(), lively: r(), kick: some(), snare: some(), hit: some(), hitKind: (['perfect', 'great', 'good'] as const)[i % 3], confidence: some(),
      boost: some(), lookBack: some(), combo: Math.floor(r() * 200), calm: r() < 0.2, size: [0.5, 1, 1.3][i % 3 === 0 ? 2 : Math.floor(r() * 3)]
    });
  }
}
const apart = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const jump = (a: Motion, b: Motion, k: keyof Motion) => (k === 'turn' || k === 'spin' ? apart(a[k], b[k]) : Math.abs(a[k] - b[k]));
// How much two performances differ, or how much one moves about, over a whole phrase
const phraseOf = (o: Partial<Pose>) => Array.from({ length: 48 }, (_, i) => motion(pose({ ...o, beat: 1 + i / 8 })));
const SEEN = ['x', 'y', 'turn', 'tilt', 'lean', 'armL', 'swingL'] as const;
const differ = (a: Motion[], b: Motion[]) => a.reduce((sum, m, i) => sum + SEEN.reduce((s, k) => s + jump(m, b[i], k), 0), 0) / a.length;
const range = (list: Motion[], k: keyof Motion) => Math.max(...list.map((m) => m[k])) - Math.min(...list.map((m) => m[k]));
const travel = (list: Motion[]) => SEEN.reduce((s, k) => s + range(list, k), 0);

test('always a sensible number, inside the limits', () => {
  for (const p of moments(20000)) {
    const m = motion(p);
    for (const k of KEYS) if (!Number.isFinite(m[k])) throw new Error(`${k} is ${m[k]} for ${JSON.stringify(p)}`);
    const limits = Math.abs(m.x) + Math.abs(m.hip) <= (p.mode === 'runner' ? 0.35 : 0.8001) && m.y >= 0 && m.y <= 0.85
      && m.squash >= 0.78 && m.squash <= 1.15 && Math.abs(m.tilt) <= 0.35 && Math.abs(m.lean) <= 0.43
      && m.spin >= 0 && m.spin <= Math.PI * 4 && Math.abs(m.armL) <= 1.3 && Math.abs(m.armR) <= 1.3;
    if (!limits) throw new Error(`outside the limits: ${JSON.stringify({ m, p })}`);
    if (p.mode === 'singer') expect(Math.abs(m.turn)).toBeLessThanOrEqual(1);
    if (p.trick === 0 || p.cheer === 0) expect(m.spin).toBeLessThanOrEqual(Math.PI * 2 + 1e-9); // one turn at most
  }
});

test('the same moment always gives the same movement', () => {
  for (const p of moments(200)) expect(motion({ ...p }, newMotion())).toEqual(motion(p));
});

test('no jumps while the song plays, also where one move changes to the next', () => {
  for (const mode of MODES) for (const extra of [{}, { confidence: 1, lively: 1 }, { boost: 1, lively: 1, energy: 1, size: 1.3 }, { calm: true, boost: 1 }, { beatLen: 60 / 204, confidence: 1, lively: 1 }, { beatLen: 60 / 204, boost: 1, size: 1.3 }]) {
    let last: Motion | null = null;
    for (let i = -240 * 4; i < 240 * 100; i++) {
      const beat = i / 240;
      const m = motion(pose({ mode, ...extra, beat, phrase: Math.floor(beat / 8), idle: beat / 2 }));
      if (last) for (const k of KEYS) if (jump(last, m, k) > 0.06) throw new Error(`${mode} ${k} jumps ${jump(last, m, k)} at beat ${beat}`);
      last = m;
    }
  }
});

test('the beat may start again at a new part of the song, also at another speed', () => {
  for (const mode of MODES) for (const end of [8, 16, 24, 32, 64]) for (const extra of [{}, { boost: 1 }, { confidence: 1, lively: 1 }, { calm: true }]) for (const from of SPEEDS) for (const to of SPEEDS) {
    const before = motion(pose({ mode, ...extra, beat: end, phrase: 3, beatLen: 60 / from })), after = motion(pose({ mode, ...extra, beat: 0, phrase: 4, beatLen: 60 / to }));
    for (const k of KEYS) expect(jump(before, after, k), `${mode} ${k} ${from} to ${to}`).toBeLessThan(1e-6);
  }
});

test('lively but never frantic at any speed, and the glide never touches normal dancing', () => {
  // Movement in one second, over 12 different moves. Arms count less, because they are small
  const busy = (mode: 'runner' | 'singer', bpm: number, extra: Partial<Pose>) => {
    const settle = new Settle(), beatLen = 60 / bpm;
    let last: Motion | null = null, sum = 0;
    for (let i = 0; i < 96 * beatLen * 60; i++) {
      const beat = i / 60 / beatLen;
      const p = pose({ mode, beatLen, beat, phrase: Math.floor(beat / 8), idle: 3 + i / 60, ...extra });
      const m = motion(p), shown = settle.smooth(p, { ...m });
      for (const k of KEYS) if (jump(m, shown, k) > 1e-9) throw new Error(`${mode} ${bpm}: ${k} is seen as a mistake`);
      if (last) for (const k of KEYS) sum += jump(last, m, k) * (/arm|swing|step|stride|knee|look/.test(k) ? 0.2 : 1);
      last = m;
    }
    return sum / (96 * beatLen);
  };
  for (const mode of MODES) for (const extra of [{}, { confidence: 1, lively: 1, energy: 1 }, { boost: 1, confidence: 1, lively: 1, energy: 1, size: 1.3 }, { calm: true }] as Partial<Pose>[]) {
    const [slow, medium, fast, fastest] = SPEEDS.map((bpm) => busy(mode, bpm, extra));
    expect(medium).toBeGreaterThan(slow);
    for (const quick of [fast, fastest]) {
      expect(quick, `${mode} ${JSON.stringify(extra)}`).toBeGreaterThan(slow * 0.9);
      expect(quick, `${mode} ${JSON.stringify(extra)}`).toBeLessThan(medium * (extra.calm ? 1.25 : 1.05)); // calm feet already take single steps
    }
  }
});

test('quick notes one after another never make him shake', () => {
  // The same stream of Perfects, 75 ms apart, as in the fastest songs
  const settle = new Settle();
  let last = 0, biggest = 0;
  for (let i = 0; i < 240; i++) {
    const time = i / 60;
    const p = pose({ beatLen: 60 / 200, beat: 4, idle: 5 + time, hit: 1 - (time % 0.075) / 0.4, hitKind: 'perfect' });
    const m = settle.smooth(p, motion(p));
    if (i > 30) biggest = Math.max(biggest, Math.abs(m.armR - last));
    last = m.armR;
  }
  expect(biggest).toBeLessThan(0.12); // without the glide his arms drop 0.3 at once
});

test('the feet land on the beat at every speed', () => {
  const s = new BlockSmidge();
  const feet = (s as unknown as { feet: THREE.Mesh[] }).feet;
  for (const bpm of SPEEDS) for (const calm of [false, true]) for (let beat = 1; beat < 24; beat++) {
    const at = (b: number) => { s.update(pose({ mode: 'runner', beatLen: 60 / bpm, beat: b, phrase: Math.floor(b / 8), calm })); return feet.map((f) => f.position.y); };
    const before = at(beat - 0.1), now = at(beat);
    expect(Math.max(...now)).toBeLessThan(1e-6); // all down
    expect(before.some((y) => y > 0.1), `${bpm} at beat ${beat}`).toBe(true); // and one was just in the air
  }
  s.dispose();
});

test('a small change in how strong something is makes a small change in movement', () => {
  const weights = ['energy', 'mouth', 'tone', 'stumble', 'cheer', 'trick', 'lookBack', 'still', 'lively', 'kick', 'snare', 'hit', 'confidence', 'boost'] as const;
  const quick = { turn: 0.17, spin: 0.17, armL: 0.17, armR: 0.17, swingL: 0.17, swingR: 0.17, step: 0.15, stride: 0.15, knee: 0.15 } as Partial<Record<keyof Motion, number>>;
  let n = 0;
  for (const p of moments(400)) {
    const w = weights[n++ % weights.length];
    let last: Motion | null = null;
    for (let i = 0; i <= 100; i++) {
      const m = motion({ ...p, [w]: i / 100 });
      if (last) for (const k of KEYS) if (jump(last, m, k) > (quick[k] ?? 0.06)) throw new Error(`${k} jumps ${jump(last, m, k)} at ${w} ${i / 100} in ${JSON.stringify(p)}`);
      last = m;
    }
  }
});

test('there are plenty of moves, and each looks different', () => {
  expect(Object.keys(SINGER).length).toBeGreaterThanOrEqual(6);
  expect(Object.keys(RUNNER).length).toBeGreaterThanOrEqual(4);
  for (const mode of MODES) for (const [extra, wanted] of [[{}, mode === 'singer' ? 6 : 4], [{ confidence: 1 }, 6], [{ boost: 1 }, 3]] as const) {
    const different: Motion[][] = [];
    for (let phrase = 0; phrase < 12; phrase++) {
      const list = phraseOf({ mode, phrase, ...extra });
      if (different.every((d) => differ(d, list) > 0.2)) different.push(list);
    }
    expect(different.length, `${mode} ${JSON.stringify(extra)}`).toBeGreaterThanOrEqual(wanted);
  }
});

test('Smidge Power looks different from normal, and combo changes the dance', () => {
  for (const mode of MODES) for (let phrase = 0; phrase < 12; phrase++) {
    expect(differ(phraseOf({ mode, phrase }), phraseOf({ mode, phrase, boost: 1 }))).toBeGreaterThan(0.3);
  }
  for (const mode of MODES) expect(differ(phraseOf({ mode, phrase: 1 }), phraseOf({ mode, phrase: 1, confidence: 1 }))).toBeGreaterThan(0.3);
});

test('moves are back to neutral at the edges of a phrase', () => {
  for (const mode of MODES) for (const beat of [0, 8, 16, 24]) for (const extra of [{}, { confidence: 1 }, { boost: 1 }]) for (const bpm of SPEEDS) {
    const first = motion(pose({ mode, beat, ...extra, beatLen: 60 / bpm }));
    for (let phrase = 1; phrase < 12; phrase++) expect(motion(pose({ mode, beat, phrase, ...extra, beatLen: 60 / bpm }))).toEqual(first);
  }
});

test('Perfect, Great, Good and Miss each have their own movement', () => {
  const still = motion(pose({ beat: 4 }));
  const [perfect, great, good] = (['perfect', 'great', 'good'] as const).map((hitKind) => motion(pose({ beat: 4, hit: 0.5, hitKind })));
  expect(perfect.y).toBeGreaterThan(great.y + 0.03);
  expect(great.y).toBeGreaterThan(good.y + 0.02);
  expect(good.nod).toBeGreaterThan(great.nod + 0.03);
  const miss = motion(pose({ beat: 4, stumble: 0.8 }));
  expect(miss.squash).toBeLessThan(still.squash - 0.04);
  expect(miss.lean).toBeGreaterThan(still.lean + 0.05);
});

test('move size and reduced motion really change how much he moves', () => {
  for (const mode of MODES) for (let phrase = 0; phrase < 12; phrase++) for (const extra of [{}, { boost: 1 }]) {
    const [small, normal, big, calm, calmBig] = [{ size: 0.5 }, { size: 1 }, { size: 1.3 }, { calm: true }, { calm: true, size: 1.3 }].map((o) => travel(phraseOf({ mode, phrase, ...extra, ...o })));
    expect(small).toBeLessThan(normal * 0.8);
    expect(normal).toBeLessThan(big);
    expect(calm).toBeLessThan(normal * 0.7);
    expect(calmBig).toBeCloseTo(calm, 6);
  }
  for (const p of moments(4000)) {
    const m = motion({ ...p, calm: true });
    expect(m.spin).toBe(0);
    expect(m.y).toBeLessThan(0.45);
  }
});

test('paused: no song movement, but he still breathes and looks around', () => {
  for (const mode of MODES) {
    const a = motion(pose({ mode, still: 1, beat: 3.3, boost: 1 })), b = motion(pose({ mode, still: 1, beat: 5.9, phrase: 2, boost: 1 }));
    for (const k of KEYS) expect(jump(a, b, k)).toBeLessThan(1e-9);
    const rest = Array.from({ length: 200 }, (_, i) => motion(pose({ mode, still: 1, idle: i / 5 })));
    for (const k of ['squash', 'turn', 'lookX', 'armL'] as const) expect(range(rest, k)).toBeGreaterThan(0.02);
  }
});

test('a trick cut short by a miss glides instead of snapping', () => {
  const settle = new Settle();
  const seen: number[] = [];
  for (let i = 0; i < 60; i++) {
    const cut = i >= 30;
    const p = pose({ beat: 6 + i / 40, idle: 5 + i / 60, trick: cut ? 0 : 0.5, stumble: cut ? 1 - (i - 30) / 42 : 0 });
    const m = settle.smooth(p, motion(p));
    seen.push(m.turn + m.spin);
  }
  for (let i = 1; i < seen.length; i++) expect(apart(seen[i], seen[i - 1])).toBeLessThan(0.65);
  expect(apart(seen[59], 0)).toBeLessThan(0.4); // and arrives where he should be
});

test('the block Smidge performs in every mode, above the floor, without making new parts', () => {
  const s = new BlockSmidge();
  const box = new THREE.Box3();
  let parts = 0;
  s.object.traverse(() => parts++);
  let lowest = 9;
  for (const p of moments(2500)) {
    s.update(p);
    s.object.updateMatrixWorld(true);
    box.setFromObject(s.object, true);
    lowest = Math.min(lowest, box.min.y);
    expect(Number.isFinite(box.max.y) && box.max.y < 3).toBe(true);
  }
  expect(lowest).toBeGreaterThan(-0.05); // less than one of his pixels
  let after = 0;
  s.object.traverse(() => after++);
  expect(after).toBe(parts);
  s.dispose();
});

test('the microphone never touches the face or body', () => {
  const s = new BlockSmidge();
  const mic = (s as unknown as { mic: THREE.Mesh }).mic;
  const at = new THREE.Vector3(), where = mic.geometry.attributes.position;
  for (const tone of [0, 1]) for (const cheer of [0, 0.02, 0.06, 0.1, 0.2, 0.5, 0.9, 0.98]) {
    s.update(pose({ cheer, tone, mouth: 1 }));
    mic.updateMatrix();
    for (let i = 0; i < where.count; i++) {
      at.fromBufferAttribute(where, i).applyMatrix4(mic.matrix);
      expect(Math.abs(at.x) < 12.9 && at.y > 4 && at.y < 17 && at.z < 9, `cheer ${cheer}: ${at.toArray().map((v) => v.toFixed(1))}`).toBe(false);
    }
  }
});

test('a picture never stays edge-on, and gentle or calm moves never flip it', () => {
  const load = vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation((_url, done) => {
    const t = new THREE.Texture({ width: 30, height: 40 } as unknown as HTMLImageElement) as THREE.Texture<HTMLImageElement>;
    done?.(t);
    return t;
  });
  const s = new SpriteSmidge('any.png', () => {});
  const card = s.object.children[0];
  let thin = 0;
  for (let i = 0; i <= 200; i++) {
    s.update(pose({ trick: i / 200, idle: 5 + i * 0.01 }));
    if (Math.abs(card.scale.x) < 0.5) thin++;
    expect(Number.isFinite(card.scale.x + card.scale.y + card.position.y)).toBe(true);
  }
  expect(thin).toBeLessThan(20);
  for (const o of [{ calm: true }, { size: 0.5 }]) for (let i = 0; i <= 50; i++) {
    s.update(pose({ ...o, trick: i / 50, idle: 50 + i }));
    expect(card.scale.x).toBeGreaterThan(1);
  }
  s.dispose();
  load.mockRestore();
});

test('model files may have all, some or none of the animations', () => {
  const names = (...list: string[]) => list.map((name) => ({ name }));
  const all = names('Idle', 'Run', 'Sing', 'Cheer', 'Boost');
  expect(pickClip(all, pose())?.name).toBe('Sing');
  expect(pickClip(all, pose({ mode: 'runner' }))?.name).toBe('Run');
  expect(pickClip(all, pose({ still: 1, boost: 1 }))?.name).toBe('Idle');
  expect(pickClip(all, pose({ cheer: 0.8 }))?.name).toBe('Cheer');
  expect(pickClip(all, pose({ boost: 1 }))?.name).toBe('Boost');
  expect(pickClip(names('Idle', 'Wiggle'), pose({ boost: 1, cheer: 1 }))?.name).toBe('Wiggle');
  expect(pickClip(names('Idle'), pose())?.name).toBe('Idle');
  expect(pickClip([], pose())).toBeUndefined();
});

test('a model with no animations still moves, and an empty or missing one steps aside', async () => {
  vi.stubGlobal('ProgressEvent', class {}); // browsers have this, Node does not
  const file = (json: object) => `data:model/gltf+json,${encodeURIComponent(JSON.stringify({ asset: { version: '2.0' }, scene: 0, ...json }))}`;
  const corners = btoa(String.fromCharCode(...new Uint8Array(new Float32Array([0, 0, 0, 1, 0, 0, 0, 2, 0]).buffer)));
  const triangle = file({
    scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [1, 2, 0] }],
    bufferViews: [{ buffer: 0, byteLength: 36 }], buffers: [{ byteLength: 36, uri: `data:application/octet-stream;base64,${corners}` }]
  });
  const failed = vi.fn(), empty = vi.fn();
  const model = new ModelSmidge(triangle, failed);
  const nothing = new ModelSmidge(file({ scenes: [{}] }), empty);
  model.update(pose()); // before it has loaded
  await vi.waitFor(() => { expect(empty).toHaveBeenCalled(); expect(model.object.children[0].children[0].children.length).toBe(1); });
  expect(failed).not.toHaveBeenCalled();
  const seen = new Set<string>();
  for (let i = 0; i < 20; i++) {
    model.update(pose({ beat: 1 + i / 4, idle: 3 + i / 8 }));
    model.object.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model.object, true);
    expect(Number.isFinite(box.max.y) && box.min.y > -0.05).toBe(true);
    seen.add(box.max.y.toFixed(3));
  }
  expect(seen.size).toBeGreaterThan(8);
  model.dispose();
  nothing.dispose();
  vi.unstubAllGlobals();
});

test('the aura shows only when needed and never flashes', () => {
  const aura = new Aura();
  const view = { boost: 0, charge: 0, beat: 0, energy: 1, calm: false, dt: 1 / 60 };
  aura.update(view);
  expect(aura.object.visible).toBe(false);
  aura.update({ ...view, charge: 0.6 });
  expect(aura.object.visible).toBe(true);
  for (let i = 0; i < 300; i++) aura.update(view);
  expect(aura.object.visible).toBe(false);
  aura.burst();
  aura.update(view);
  expect(aura.object.visible).toBe(true);
  for (let i = 0; i < 120; i++) aura.update(view);
  expect(aura.object.visible).toBe(false);

  const pulse = (aura as unknown as { shared: { uPulse: { value: number } } }).shared.uPulse;
  for (let i = 0; i < 480; i++) {
    aura.update({ ...view, boost: 1, beat: i / 60 });
    expect(pulse.value).toBeGreaterThan(0.7);
    expect(pulse.value).toBeLessThanOrEqual(1);
  }

  // The burst: sparkles close in, then fly out. Light comes up smoothly and only once
  const { bang, floor, flying } = aura as unknown as { bang: Record<'uIn' | 'uOut' | 'uLight', { value: number }>; floor: Record<'uBurst' | 'uBurstShow', { value: number }>; flying: THREE.Mesh };
  for (const calm of [false, true]) {
    aura.burst();
    const ring: number[] = [], light: number[] = [0];
    for (let i = 0; i < 80; i++) {
      aura.update({ ...view, boost: 1, calm });
      expect(flying.visible).toBe(!calm && bang.uOut.value < 1); // calm mode has no flying stars
      if (i < 11) expect(bang.uOut.value).toBe(0); // waits for the big hit in the sound
      ring.push(floor.uBurst.value);
      light.push(floor.uBurstShow.value);
    }
    expect(bang.uOut.value).toBe(1);
    const top = light.indexOf(Math.max(...light));
    light.forEach((v, i) => { if (i) { expect(Math.abs(v - light[i - 1])).toBeLessThan(0.2); expect(i <= top ? v >= light[i - 1] : v <= light[i - 1]).toBe(true); } });
    expect(Math.max(...ring)).toBeLessThan(3.2);
    expect(light[light.length - 1]).toBe(0);
  }
  aura.apply(['#ff0000', '#00ff00', '#0000ff', '#ffffff'], 0); // the player turned it off
  aura.burst();
  aura.update({ ...view, boost: 1, charge: 1 });
  expect(aura.object.visible).toBe(false);
});

const ACTS = Object.keys(ACT_TIME) as Act[];
test('the big moments stay inside the limits, and begin and end where the dancing is', () => {
  for (const mode of MODES) for (const act of ACTS) for (const more of [{}, { size: 1.3, boost: 1 }, { size: 0.5 }, { calm: true }, { rest: 1, stand: 1, lookBack: 1 }]) {
    const at = (acting: number) => motion(pose({ mode, act, acting, beat: 5.3, phrase: 3, ...more })), plain = motion(pose({ mode, beat: 5.3, phrase: 3, ...more }));
    for (let i = 0; i <= 200; i++) {
      const m = at(i / 200);
      for (const k of KEYS) expect(Number.isFinite(m[k])).toBe(true);
      expect(m.y).toBeGreaterThanOrEqual(0); expect(m.y).toBeLessThanOrEqual(0.85);
      expect(Math.max(Math.abs(m.armL), Math.abs(m.armR))).toBeLessThanOrEqual(1.3);
      expect(Math.abs(m.tilt)).toBeLessThanOrEqual(0.35); expect(m.squash).toBeGreaterThanOrEqual(0.78);
    }
    for (const end of [at(0), at(1)]) for (const k of KEYS) expect(jump(end, plain, k)).toBeLessThan(0.12);
  }
});

test('reduced motion and gentle moves never spin, whatever happens', () => {
  for (const mode of MODES) for (const quiet of [{ calm: true }, { size: 0.5 }]) for (let i = 0; i <= 100; i++) {
    for (const act of ACTS) expect(motion(pose({ mode, act, acting: i / 100, ...quiet })).spin % (Math.PI * 2)).toBeCloseTo(0);
    for (const cheerSize of [0, 0.5, 1]) expect(motion(pose({ mode, cheer: i / 100, cheerSize, ...quiet })).spin % (Math.PI * 2)).toBeCloseTo(0);
  }
});

test('a bigger combo gets a bigger cheer', () => {
  const height = (cheerSize: number) => Math.max(...Array.from({ length: 101 }, (_, i) => motion(pose({ cheer: i / 100, cheerSize })).y));
  const turned = (cheerSize: number) => Math.max(...Array.from({ length: 101 }, (_, i) => motion(pose({ cheer: i / 100, cheerSize })).spin));
  expect(height(0)).toBeLessThan(height(0.5)); expect(height(0.5)).toBeLessThanOrEqual(height(1)); // the biggest one adds a spin, not more height
  expect(turned(0)).toBe(0); expect(turned(0.5)).toBe(0); expect(turned(1)).toBeGreaterThan(3);
});

test('in the menus he mostly stands about', () => {
  for (const mode of MODES) expect(travel(phraseOf({ mode, rest: 1, stand: 1 }))).toBeLessThan(travel(phraseOf({ mode })) * 0.6);
});

// A hard passage is over: he looks round to you with a fist in the air
test('after a hard passage he lifts a fist, whatever he is dancing', () => {
  for (const mode of MODES) for (const phrase of [0, 1, 2, 3]) {
    const fist = motion(pose({ mode, phrase, beat: 5.3, act: 'phew', acting: 0.75 }));
    expect(fist.armR, `${mode} in part ${phrase}`).toBeGreaterThan(1);
  }
});
