// Everything around the road: the evening sky, the sleeping city, the night market that passes by,
// the runner's strip, and the singer's stage with its ghostly crowd.
// Quiet in the verses, warm and wide awake in the choruses.
import * as THREE from 'three';
import type { SectionKind } from '../music/song';
import { pace } from '../smidge/motion';
import { blockGeometry, glowMaterial, litMaterial, type Block } from './blocks';
import { GROUPS, LEFT, RIGHT } from './market';
import { ROAD, type View } from './view';

export const STRIP_X = ROAD / 2 + 1.25; // where the runner runs
export const STAGE = { z: -35, y: 2.3 }; // where the singer stands
const noise = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

// How brightly the market is lit in each part of a song. A build climbs from the first number to the second
const LIGHT: Record<SectionKind, [number, number]> = { intro: [0.25, 0.35], verse: [0.32, 0.32], build: [0.35, 0.8], chorus: [1, 1], break: [0.08, 0.08], breakdown: [0.12, 0.2], climax: [1, 1], outro: [0.5, 0.3] };

// The night sky, painted in big pixels
function skyTexture() {
  const W = 320, H = 150;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  const rect = (x: number, y: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const bands = ['#0d0a1c', '#110d23', '#16112b', '#1c1535', '#241a40', '#2e204b', '#3b2856', '#4b325f', '#5e3e67', '#744d6c'];
  bands.forEach((color, i) => {
    rect(0, i * 12.4, W, H, color);
    if (i) for (let x = i % 2; x < W; x += 2) rect(x, i * 12.4 - 1, 1, 1, color); // speckled edges
  });
  for (let i = 0; i < 120; i++) rect(noise(i + 1) * W, noise(i + 400) ** 1.4 * 88, 1, 1, i % 6 ? '#6f6590' : '#d9cfe6');
  // The moon, just above the hills at the end of the road
  const mx = 160, my = 98;
  for (let y = -9; y <= 9; y++) { const w = Math.floor(Math.sqrt(9.4 * 9.4 - y * y)); rect(mx - w, my + y, w * 2, 1, y < 1 ? '#d9b27f' : '#c5966d'); }
  for (const [x, y, w, h] of [[-5, -4, 4, 3], [2, 2, 4, 2], [-3, 5, 3, 1], [4, -6, 2, 2]]) rect(mx + x, my + y, w, h, '#b08160');
  // Thin clouds in front of it
  for (const [x, y, w] of [[60, 84, 46], [72, 85, 24], [226, 90, 52], [240, 91, 26], [20, 104, 34]]) rect(x, y, w, 1, '#6a4a6c');
  // Far hills
  for (let x = 0; x < W; x++) {
    rect(x, 112 - Math.floor(Math.sin(x / 27) * 5 + Math.sin(x / 11) * 2), 1, 60, '#3a2850');
    rect(x, 120 - Math.floor(Math.sin(x / 19 + 2) * 4 + Math.sin(x / 7) * 1.5), 1, 60, '#251a38');
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  return t;
}

const beamMaterial = (color: string) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uColor: { value: new THREE.Color(color) }, uPower: { value: 0 } },
  vertexShader: `varying float vAlong; varying float vFacing;
    void main() { vAlong = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.0);
      vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform vec3 uColor; uniform float uPower; varying float vAlong; varying float vFacing;
    void main() { gl_FragColor = vec4(uColor, uPower * vAlong * vAlong * smoothstep(0.0, 0.9, vFacing));
      #include <colorspace_fragment>
    }`
});

const NEAR = 30, FAR = 26, TOWERS = NEAR + FAR; // houses in the front row, and taller ones behind in the haze
const ROOFS = 22; // water tanks and little huts on top of some
const CROWD = 90;
const GAP = 13; // from one market group to the next
const LOOP = GAP * LEFT.length;
const STRINGS = 3; // strings of lamps over the road
const BULBS = 17;

export class Backdrop {
  readonly object = new THREE.Group();
  // The scenery has its own materials, so all of it can step back at once while Smidge shines
  private solid = litMaterial.clone();
  private lamp = glowMaterial.clone();
  private groups: { group: THREE.Group; side: number; at: number }[] = [];
  private strings: THREE.Group[] = [];
  private city: THREE.ShaderMaterial;
  private pools: THREE.ShaderMaterial;
  private beams: { mesh: THREE.Mesh; material: THREE.ShaderMaterial; side: number; order: number }[] = [];
  private strip: THREE.ShaderMaterial;
  private strip3d: THREE.Mesh;
  private extra = 0; // how much wider the road is on each side, with the fifth lane
  private runnerThings = new THREE.Group();
  private singerThings = new THREE.Group();
  private crowd: THREE.InstancedMesh[]; // three kinds of ghosts, taking turns
  private lanterns: THREE.InstancedMesh;
  private hands: THREE.InstancedMesh;
  private speakers: THREE.Mesh[] = [];
  private lamps: THREE.PointLight[] = [];
  private shine: THREE.PointLight; // stays with Smidge
  private spot = new THREE.Object3D();
  private light = 0.3; // how awake everything is right now, 0 to 1
  private party = 0; // the crowd: 0 sways, 1 jumps
  private quiet = 1;
  private travel = 0; // how far the market has moved past
  private from = 0; // where it was when this run began
  private stop = 0; // in a menu: where it comes to rest, with a gap between two groups beside Smidge

  constructor() {
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(320, 150), new THREE.MeshBasicMaterial({ map: skyTexture(), fog: false, depthWrite: false }));
    sky.position.set(0, 40, -120);
    sky.renderOrder = -10;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(320, 150).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#171225' }));
    ground.position.set(0, -0.6, -60);
    this.object.add(sky, ground);
    this.object.add(new THREE.HemisphereLight('#b7a8e0', '#33203f', 1.55));
    const moon = new THREE.DirectionalLight('#ffe6c4', 1.75);
    moon.position.set(-3, 6, 8);
    this.object.add(moon);
    for (const x of [-6, 7]) {
      const lamp = new THREE.PointLight('#ffa050', 8, 20, 1.6);
      lamp.position.set(x, 3, -5);
      this.lamps.push(lamp);
      this.object.add(lamp);
    }
    this.shine = new THREE.PointLight('#ffc070', 0, 9, 1.5);
    this.object.add(this.shine);
    this.city = this.buildCity();
    this.pools = this.buildMarket();
    this.buildStrings();

    this.strip = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { uSince: { value: 0 }, uBeat: { value: 0.5 }, uSpeed: { value: 10 }, uColor: { value: new THREE.Color() }, uAwake: { value: 0 } },
      vertexShader: `varying vec2 vAt; varying float vAcross; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xz; vAcross = uv.x; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uSince, uBeat, uSpeed, uAwake; uniform vec3 uColor; varying vec2 vAt; varying float vAcross;
        void main() {
          float ahead = -vAt.y;
          float side = abs(vAcross - 0.5);
          // Chevrons that pass once a beat
          float arrows = fract((ahead / uSpeed + uSince) / uBeat + side * 0.7);
          float arrow = smoothstep(0.5, 0.52, arrows) * (1.0 - smoothstep(0.66, 0.68, arrows)) * step(side, 0.4);
          float edge = step(0.465, side);
          vec3 color = uColor * (0.045 + arrow * 0.06 * uAwake + edge * (0.1 + 0.25 * uAwake));
          gl_FragColor = vec4(color, 0.95 * (1.0 - smoothstep(30.0, 46.0, ahead)));
          #include <colorspace_fragment>
        }`
    });
    this.strip3d = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 54).rotateX(-Math.PI / 2).translate(STRIP_X, -0.02, -23), this.strip);
    this.runnerThings.add(this.strip3d);

    this.buildStage();
    const ghost: Block[] = [[0, 0.14, 0, 0.86, 0.72, 0.68, '#8a80ae'], [0, 0.86, 0, 0.64, 0.18, 0.5, '#9d94bd'], [-0.3, 0, 0, 0.2, 0.16, 0.5, '#756b99'], [0.02, 0, 0, 0.2, 0.16, 0.5, '#756b99'], [0.32, 0, 0, 0.2, 0.16, 0.5, '#756b99']];
    const extras: Block[][] = [
      [[-0.26, 0.98, 0, 0.18, 0.24, 0.16, '#8a80ae'], [0.26, 0.98, 0, 0.18, 0.24, 0.16, '#8a80ae']], // ears
      [[0, 1.02, 0, 0.74, 0.08, 0.6, '#6d4a86'], [0, 1.1, 0, 0.44, 0.2, 0.38, '#7a5594'], [0.05, 1.3, 0, 0.22, 0.2, 0.2, '#7a5594']], // a hat like his: a real fan
      [[-0.12, 1.02, 0, 0.12, 0.26, 0.12, '#9d94bd'], [0.08, 1.02, 0, 0.12, 0.16, 0.12, '#9d94bd']] // just messy
    ];
    this.crowd = extras.map((extra) => new THREE.InstancedMesh(blockGeometry([...ghost, ...extra]), this.solid, CROWD / 3));
    this.hands = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.18, 0.2), new THREE.MeshLambertMaterial({ color: '#c4bbdc' }), CROWD * 2);
    this.lanterns = new THREE.InstancedMesh(blockGeometry([[0, 0, 0, 0.05, 0.42, 0.05, '#33243f'], [0, 0.4, 0, 0.17, 0.2, 0.17, '#ffb060']]), this.lamp, CROWD);
    const tint = new THREE.Color();
    for (let i = 0; i < CROWD; i++) this.crowd[Math.floor(i / 2) % 3].setColorAt(Math.floor(i / 6) * 2 + (i % 2), tint.set(['#ffffff', '#e8d3e4', '#cfd3f0', '#f0e2d2'][Math.floor(noise(i + 31) * 4)]).multiplyScalar(0.8 + noise(i + 77) * 0.25));
    for (const mesh of [...this.crowd, this.lanterns, this.hands]) { mesh.frustumCulled = false; this.singerThings.add(mesh); }

    // Four soft lights hang behind the singer, so they never wash over his face
    const cone = new THREE.ConeGeometry(2.2, 15, 20, 1, true).translate(0, -7.5, 0);
    for (let i = 0; i < 4; i++) {
      const material = beamMaterial(i < 2 ? '#ffb060' : '#c9708a');
      const mesh = new THREE.Mesh(cone, material);
      this.beams.push({ mesh, material, side: i % 2 ? 1 : -1, order: i >> 1 });
      this.singerThings.add(mesh);
    }
    this.object.add(this.runnerThings, this.singerThings);
  }

  // Dark houses with a few people still awake in each. More windows light up when the music opens
  private buildCity() {
    const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const look = new Float32Array((TOWERS + ROOFS) * 4); // seed, width of a window, how many are lit, haze
    const material = new THREE.ShaderMaterial({
      uniforms: { uLight: { value: 0.3 }, uDim: { value: 1 }, uBass: { value: 0 }, uWall: { value: new THREE.Color('#271c3b') }, uWall2: { value: new THREE.Color('#33233f') }, uHaze: { value: new THREE.Color('#523a5e') } },
      vertexShader: `attribute vec4 look; varying vec4 vLook; varying vec3 vPos; varying vec3 vFace;
        void main() { vLook = look; vFace = normal;
          vec4 p = instanceMatrix * vec4(position, 1.0); vPos = p.xyz; vPos.y = position.y * length(instanceMatrix[1].xyz);
          gl_Position = projectionMatrix * modelViewMatrix * p; }`,
      fragmentShader: `uniform float uLight, uDim, uBass; uniform vec3 uWall, uWall2, uHaze; varying vec4 vLook; varying vec3 vPos; varying vec3 vFace;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 9358.5453); }
        void main() {
          bool side = abs(vFace.x) > 0.5;
          vec2 at = vec2((side ? vPos.z : vPos.x) / vLook.y, vPos.y / (0.9 + vLook.x * 0.5));
          vec2 cell = floor(at), f = fract(at);
          float wide = 0.2 + 0.12 * step(0.5, vLook.x);
          float window = step(wide, f.x) * step(f.x, 1.0 - wide) * step(0.26, f.y) * step(f.y, 0.72) * step(0.5, cell.y) * step(0.001, vLook.z);
          // Every window has its own number. Below the line it is lit, and the line moves slowly with the song
          float mine = hash(cell + vLook.x * 57.0);
          float floorDark = step(hash(vec2(cell.y, vLook.x * 91.0)), 0.3); // some floors have gone to bed
          float line = vLook.z * (0.45 + 0.75 * uLight) * (1.0 - floorDark * 0.85);
          float lit = 1.0 - smoothstep(line - 0.05, line, mine);
          float who = hash(cell * 1.7 + vLook.x * 13.0);
          vec3 warm = who < 0.62 ? vec3(0.72, 0.33, 0.1) : who < 0.86 ? vec3(0.62, 0.22, 0.1) : who < 0.97 ? vec3(0.66, 0.45, 0.24) : vec3(0.3, 0.34, 0.42);
          vec3 wall = mix(uWall, uWall2, vLook.x) * (side ? 0.72 : 1.0);
          vec3 color = wall * (1.0 + window * 0.35);
          color = mix(color, warm * (0.55 + 0.35 * uLight + 0.1 * uBass), window * lit);
          color = mix(color, uHaze, clamp(vLook.w + 0.35 * exp(-vPos.y * 0.28), 0.0, 1.0)); // mist lies in the streets
          gl_FragColor = vec4(color * uDim, 1.0);
          #include <colorspace_fragment>
        }`
    });
    const towers = new THREE.InstancedMesh(box, material, TOWERS + ROOFS);
    for (let i = 0; i < TOWERS; i++) {
      const far = i >= NEAR, n = far ? i - NEAR : i, side = i % 2 ? 1 : -1, high = far ? 13 + noise(i + 5) * 15 : 6 + noise(i + 5) ** 1.5 * 12;
      const wide = (far ? 3.4 : 3) + noise(i + 3) * 2.2;
      this.spot.position.set(side * ((far ? 7.5 : 10.5) + (n >> 1) * (far ? 4.6 : 3.9) + noise(i) * 1.6), -0.6, far ? -86 - noise(i + 9) * 14 : -57 - noise(i + 9) * 14);
      this.spot.scale.set(wide, high, 3.2);
      this.spot.updateMatrix();
      towers.setMatrixAt(i, this.spot.matrix);
      look.set([noise(i + 60), 0.62 + noise(i + 70) * 0.55, 0.12 + noise(i + 80) ** 2 * 0.5, far ? 0.5 : 0.06], i * 4);
      if (n >= ROOFS / 2 || far) continue;
      for (const k of [0, 1]) { // a hut and a tank or a chimney
        const r = TOWERS + n * 2 + k;
        if (r >= TOWERS + ROOFS) break;
        this.spot.position.set(this.spot.position.x + (k ? 0.9 : -0.5), high - 0.6, this.spot.position.z);
        this.spot.scale.set(k ? 0.35 : 1.1 + noise(i + 90), k ? 1.6 + noise(i + 91) * 2 : 0.8, 1);
        this.spot.updateMatrix();
        towers.setMatrixAt(r, this.spot.matrix);
        look.set([noise(i + 60), 1, 0, 0.06], r * 4);
      }
    }
    box.setAttribute('look', new THREE.InstancedBufferAttribute(look, 4));
    this.spot.scale.setScalar(1);
    towers.frustumCulled = false;
    this.object.add(towers);
    return material;
  }

  // The market groups, each standing in its own pool of warm light
  private buildMarket() {
    const pools = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uLight: { value: 0.3 }, uColor: { value: new THREE.Color('#ff9a4a') } },
      vertexShader: 'varying vec2 vAt; varying float vMuch; void main() { vAt = position.xz; vMuch = modelMatrix[1].y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uLight; uniform vec3 uColor; varying vec2 vAt; varying float vMuch;
        void main() {
          vec2 at = (floor(vAt / 0.28) + 0.5) * 0.28; // big soft pixels
          float glow = 1.0 - smoothstep(0.0, 4.1, length(at * vec2(0.85, 1.0)));
          gl_FragColor = vec4(uColor, floor(glow * glow * 9.0 + 0.5) / 9.0 * uLight * vMuch * 0.26);
          #include <colorspace_fragment>
        }`
    });
    const flat = new THREE.PlaneGeometry(9.8, 8.4).rotateX(-Math.PI / 2);
    const made = new Map<string, [THREE.BufferGeometry, THREE.BufferGeometry | null]>();
    [LEFT, RIGHT].forEach((order, s) => order.forEach((name, i) => {
      const { solid, glow, pool } = GROUPS[name], side = s ? 1 : -1;
      if (!made.has(name)) made.set(name, [blockGeometry(solid), glow.length ? blockGeometry(glow) : null]);
      const [a, b] = made.get(name)!;
      const group = new THREE.Group();
      group.add(new THREE.Mesh(a, this.solid));
      if (b) group.add(new THREE.Mesh(b, this.lamp));
      if (pool) {
        const light = new THREE.Mesh(flat, pools);
        light.position.set(0, 0.02, 1.4);
        light.scale.y = pool; // only tells the shader how bright
        group.add(light);
      }
      group.scale.setScalar(1.12);
      group.rotation.y = -side * (0.95 + noise(i + s * 9) * 0.3); // open towards the road and towards you
      this.groups.push({ group, side, at: -9 - i * GAP - (s ? 3.5 : 0) });
      this.object.add(group);
    }));
    return pools;
  }

  // Strings of small lamps from one side of the road to the other
  private buildStrings() {
    const solid: Block[] = [], glow: Block[] = [];
    for (const x of [-1, 1]) solid.push([x * 7.3, 0, 0, 0.16, 8.4, 0.16, '#33243f'], [x * 7.3, 8.4, 0, 0.3, 0.14, 0.3, '#33243f']);
    for (let i = 0; i < BULBS; i++) {
      const x = ((i + 0.5) / BULBS - 0.5) * 14.6, y = 6.9 + (x / 7.3) ** 2 * 1.3;
      solid.push([x, y + 0.16, 0, 0.8, 0.04, 0.04, '#33243f']);
      glow.push([x, y - 0.06, 0, 0.15, 0.2, 0.15, i % 4 === 1 ? '#ff9a5e' : '#ffc27a']);
    }
    const shapes = [blockGeometry(solid), blockGeometry(glow)];
    for (let i = 0; i < STRINGS; i++) {
      const string = new THREE.Group();
      string.add(new THREE.Mesh(shapes[0], this.solid), new THREE.Mesh(shapes[1], this.lamp));
      this.strings.push(string);
      this.object.add(string);
    }
  }

  private buildStage() {
    const { y } = STAGE;
    const front: Block[] = [
      [-8.7, -0.6, 0, 10, y + 0.6, 9, '#35253f'], [8.7, -0.6, 0, 10, y + 0.6, 9, '#35253f'], [0, y - 0.8, 0, 27.6, 0.8, 9, '#4b3553'], // notes come out through the gap
      [-13, y, -3, 0.8, 12, 0.8, '#54406a'], [13, y, -3, 0.8, 12, 0.8, '#54406a'], [0, y + 11.6, -3, 27.4, 1, 1, '#54406a'], [0, y + 12.6, -3, 9, 0.7, 0.9, '#54406a']
    ];
    // Boards along the front, and a curtain in folds
    for (let i = 0; i < 9; i++) for (const side of [-1, 1]) front.push([side * (4.3 + i * 1.1), -0.5, 4.52, 0.95, y - 0.45, 0.08, i % 2 ? '#443049' : '#3d2b45']);
    for (let i = 0; i < 26; i++) front.push([(i - 12.5), y, -4.2 + (i % 2) * 0.22, 1, 11.6, 0.3, ['#2a1c36', '#231730', '#2e1e39'][i % 3]]);
    const glow: Block[] = [];
    for (let i = 0; i < 24; i++) glow.push([(i - 11.5) * 1.15, y - 0.5, 4.55, 0.2, 0.2, 0.1, '#ffb45e']); // footlights
    for (let i = 0; i < 20; i++) glow.push([(i - 9.5) * 1.3, y + 12, -2.45, 0.24, 0.24, 0.1, '#ffb45e']);
    for (let i = 0; i < 9; i++) for (const side of [-1, 1]) glow.push([side * 13, y + 1 + i * 1.25, -2.55, 0.24, 0.24, 0.1, '#ffb45e']);
    // A paper moon hangs above him
    ['..####.', '.###...', '###....', '###....', '###....', '.###..#', '..####.'].forEach((row, r) => [...row].forEach((p, i) => { if (p === '#') front.push([(i - 3) * 0.5 + 5.6, y + 8.4 - r * 0.5, -3.6, 0.5, 0.5, 0.14, '#b98d5f']); }));
    front.push([5.4, y + 8.9, -3.6, 0.05, 2.8, 0.05, '#33243f']);
    const stage = new THREE.Group();
    stage.add(new THREE.Mesh(blockGeometry(front), this.solid), new THREE.Mesh(blockGeometry(glow), this.lamp));
    const shape = blockGeometry([[0, 0, 0, 3, 3.1, 2.2, '#2a1e38'], [0, 0.5, 1.1, 2, 2, 0.15, '#54406a'], [0, 1, 1.2, 0.95, 0.95, 0.15, '#8a7fa8']]);
    for (const side of [-1, 1]) for (const level of [0, 1]) {
      const speaker = new THREE.Mesh(shape, this.solid);
      speaker.position.set(side * 10.4, y + level * 3.15, 0);
      this.speakers.push(speaker);
      stage.add(speaker);
    }
    stage.position.z = STAGE.z;
    this.singerThings.add(stage);
  }

  // Everything beside the road moves over for a wider one
  setExtra(extra: number) {
    this.strip3d.position.x = extra;
    this.extra = extra;
  }

  apply(line: string) { this.strip.uniforms.uColor.value.set(line); }

  update(v: View, smidge: THREE.Vector3) {
    const singer = v.mode === 'singer', calm = v.pose.calm;
    this.runnerThings.visible = !singer;
    this.singerThings.visible = singer;
    const slow = (now: number, to: number, speed: number) => now + (to - now) * (calm && speed > 2 ? 1 : 1 - Math.exp(-v.dt * speed));

    // The light follows the parts of the song. It takes about a second to come up and longer to go down
    const [first, last] = v.section ? LIGHT[v.section] : LIGHT.verse;
    const wanted = v.menu ? 0.55 : first + (last - first) * ease(v.sinceStart / Math.max(1, v.sinceStart + v.untilEnd));
    this.light = slow(this.light, wanted, wanted > this.light ? 2 : 1.1);
    this.party = slow(this.party, !v.menu && (v.section === 'chorus' || v.section === 'climax') ? 1 : 0, 1.8);
    this.quiet = slow(this.quiet, v.menu ? 1 : 0, 2);
    const { light } = this, back = 1 - v.boost * 0.42; // steps back while Smidge Power is on
    this.solid.color.setScalar((0.68 + light * 0.32) * back);
    this.lamp.color.setScalar((0.85 + light * 0.6) * (0.4 + 0.6 * back));
    this.pools.uniforms.uLight.value = (0.35 + light * 0.9) * back;
    this.city.uniforms.uLight.value = light;
    this.city.uniforms.uDim.value = 0.55 + 0.45 * back;
    this.city.uniforms.uBass.value = v.bass;
    for (const lamp of this.lamps) lamp.intensity = (5 + light * 9) * back;
    this.shine.intensity = v.boost * 11 + light * 2;
    this.shine.position.set(smidge.x - 1.6, smidge.y + (singer ? 6 : 2.2), smidge.z + (singer ? 6 : 1.8));
    this.shine.distance = singer ? 24 : 9;

    this.moveMarket(v, singer);
    if (singer) this.moveCrowd(v, calm);
    else {
      const s = this.strip.uniforms;
      s.uSince.value = v.sinceStart % (v.beatLen / pace(v.pose));
      s.uBeat.value = v.beatLen / pace(v.pose);
      s.uSpeed.value = v.speed;
      s.uAwake.value = 1 - this.quiet;
    }
  }

  private moveMarket(v: View, singer: boolean) {
    // Rides past at the speed of the road. In a menu he slows down and stops between two groups
    if (v.menu) {
      if (this.stop <= this.travel - GAP || this.quiet < 0.1) this.stop = Math.ceil((this.travel + 9) / GAP) * GAP;
      const rate = Math.max(1, v.speed / Math.max(4, this.stop - this.travel));
      if (this.quiet > 0.1 || this.stop > this.travel) this.travel += (this.stop - this.travel) * (v.pose.calm ? 1 : 1 - Math.exp(-v.dt * rate));
    } else {
      const now = v.time * v.speed;
      if (Math.abs(now + this.from - this.travel) > 6) this.from = this.travel - now; // another song, or another speed: go on from here
      this.travel = now + this.from;
    }
    const gone = singer ? 0 : this.travel % LOOP;
    for (const { group, side, at } of this.groups) {
      const z = ((((at + gone) % LOOP) + LOOP) % LOOP) - LOOP + 6;
      // Behind the crowd it stands still
      group.position.set(side * (singer ? 14.5 : side > 0 ? 7.7 : 6.8) + side * this.extra, -0.6, singer ? z * 0.62 : z);
      group.visible = !singer || z > -44;
    }
    this.strings.forEach((string, i) => {
      const each = LOOP / STRINGS;
      string.position.set(0, singer ? 2.6 : -0.6, singer ? -7 - i * 9 : ((((gone - i * each - 16) % LOOP) + LOOP) % LOOP) - LOOP + 6);
      string.scale.x = (singer ? 1.9 : 1) + this.extra / 6;
      string.children[1].rotation.z = Math.sin(v.time * 0.6 + i * 2) * (v.pose.calm ? 0 : 0.004); // hardly any wind tonight
    });
  }

  private moveCrowd(v: View, calm: boolean) {
    const beat = v.beat * pace(v.pose), size = calm ? 0.3 : 1, bar = Math.sin(v.beat * Math.PI / 4);
    for (const s of this.speakers) s.scale.setScalar(1 + v.bass * 0.035);
    this.beams.forEach((b, i) => {
      b.mesh.position.set(b.side * (2.6 + b.order * 4.6), STAGE.y + 11.6, STAGE.z - 3.4);
      b.mesh.rotation.set(0, 0, b.side * (0.16 + b.order * 0.1) + Math.sin(v.beat * Math.PI / 16 + i) * 0.09 * size);
      b.material.uniforms.uPower.value = (0.04 + this.light * 0.2) * (1 - this.quiet * 0.6);
    });
    const { spot, party } = this;
    for (let i = 0; i < CROWD; i++) {
      const side = i % 2 ? 1 : -1, row = (i >> 1) % 5, seat = Math.floor((i >> 1) / 5), own = noise(i), big = 0.85 + noise(i + 12) * 0.35;
      // Verses: they sway together, a bit later the further back. Choruses: the jump runs through the rows
      const sway = Math.sin((v.beat / 4 - seat * 0.05 - own * 0.08) * Math.PI * 2) * (1 - party * 0.8) * size;
      const jump = Math.abs(Math.sin((beat - row * 0.11 - seat * 0.04 - own * 0.07) * Math.PI)) * (party * (0.22 + own * 0.26) + v.pose.cheer * 0.35) * size;
      const x = side * (ROAD / 2 + this.extra + 1.8 + row * 1.35 + noise(i + 7) * 0.4) + sway * 0.13, z = -4 - seat * 2.9 - noise(i + 3);
      spot.position.set(x, -0.6 + jump, z);
      spot.rotation.set(0, side * 0.25, -sway * 0.1);
      spot.scale.set(big, big * (1 + jump * 0.15), big);
      spot.updateMatrix();
      this.crowd[(i >> 1) % 3].setMatrixAt(Math.floor(i / 6) * 2 + (i % 2), spot.matrix);
      // One in three holds a lantern up. The others clap: some on every beat, most on two and four, none exactly together
      const holds = i % 3 === 0;
      spot.position.set(x + 0.42 * big + sway * 0.12, -0.6 + jump + (0.62 + party * 0.25) * big, z + 0.1);
      spot.rotation.set(0, 0, -sway * 0.25 + bar * 0.1 * party * size);
      spot.scale.setScalar(holds ? big : 0.001);
      spot.updateMatrix();
      this.lanterns.setMatrixAt(i, spot.matrix);
      const often = own > 0.7 ? 1 : 2, late = (noise(i + 40) - 0.5) * 0.22;
      const clap = holds ? 0 : (0.5 + 0.5 * Math.cos(((beat - 1 - late) / often) * Math.PI * 2)) ** 5 * (0.35 + 0.65 * this.light);
      const up = (0.42 + party * 0.42 + (own - 0.5) * 0.15) * big;
      for (let hand = 0; hand < 2; hand++) {
        spot.position.set(x + (hand ? 1 : -1) * (0.52 - clap * 0.4) * big, -0.6 + jump + up + clap * 0.08, z - (0.1 + clap * 0.35) * big);
        spot.rotation.set(0, 0, 0);
        spot.scale.setScalar(big);
        spot.updateMatrix();
        this.hands.setMatrixAt(i * 2 + hand, spot.matrix);
      }
    }
    spot.rotation.set(0, 0, 0);
    spot.scale.setScalar(1);
    for (const kind of this.crowd) kind.instanceMatrix.needsUpdate = true;
    this.lanterns.instanceMatrix.needsUpdate = this.hands.instanceMatrix.needsUpdate = true;
  }
}
