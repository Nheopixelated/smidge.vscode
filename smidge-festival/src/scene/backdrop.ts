// Everything around the road: haunted-forest sky, equaliser city, roadside props,
// spotlights, the runner's strip, and the singer's stage with its ghostly crowd.
import * as THREE from 'three';
import { blockGeometry, blocks, glowMaterial, litMaterial, type Block } from './blocks';
import { ROAD, type View } from './view';
import { pace } from '../smidge/motion';

export const STRIP_X = ROAD / 2 + 1.25; // where the runner runs
export const STAGE = { z: -35, y: 2.3 }; // where the singer stands
const noise = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

// The Cursed Arcade's night sky, painted in big pixels
function skyTexture() {
  const W = 320, H = 150;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  const rect = (x: number, y: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const bands = ['#0b0818', '#0e0a1c', '#120d25', '#171030', '#1d143c', '#271a4e', '#352063', '#4a2676', '#6a2c84', '#8d3488'];
  bands.forEach((color, i) => {
    rect(0, i * 13, W, H, color);
    if (i) for (let x = i % 2; x < W; x += 2) rect(x, i * 13 - 1, 1, 1, color); // speckled edges
  });
  for (let i = 0; i < 170; i++) rect(noise(i + 1) * W, noise(i + 400) * 92, 1, 1, i % 5 ? '#8f82b8' : '#f1ebff');
  // Moon
  const mx = 160, my = 95; // low between the towers, at the end of the road
  for (let y = -11; y <= 11; y++) { const w = Math.floor(Math.sqrt(11.4 * 11.4 - y * y)); rect(mx - w, my + y, w * 2, 1, y < 0 ? '#dcae6c' : '#cf9166'); }
  for (const [x, y, w, h] of [[-6, -5, 5, 4], [3, 2, 4, 3], [-3, 6, 3, 2], [5, -7, 2, 2]]) rect(mx + x, my + y, w, h, '#b97f5c');
  // Far hills
  for (let x = 0; x < W; x++) {
    rect(x, 112 - Math.floor(Math.sin(x / 27) * 6 + Math.sin(x / 11) * 3), 1, 60, '#2a1748');
    rect(x, 121 - Math.floor(Math.sin(x / 19 + 2) * 4 + Math.sin(x / 7) * 2), 1, 60, '#1a1033');
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  return t;
}

const CABINET = (screen: string, top: string): Block[][] => [
  [[0, 0, 0, 1.3, 2.6, 1.1, '#3a2763'], [0, 0, 0.1, 1.4, 0.25, 1.2, '#2a1c4a'], [0, 1.05, 0.65, 1.2, 0.18, 0.5, '#6b4fa3'], [0, 0.3, 0.56, 0.5, 0.5, 0.05, '#1a1230']],
  [[0, 2.15, 0.5, 1.2, 0.4, 0.2, top], [0, 1.35, 0.53, 1, 0.68, 0.06, screen], [-0.3, 1.23, 0.7, 0.12, 0.12, 0.12, '#ff5c86'], [0.2, 1.23, 0.7, 0.1, 0.06, 0.1, '#b6ff65'], [0.4, 1.23, 0.7, 0.1, 0.06, 0.1, '#55efff']]
];
const MUSHROOM = (cap: string): Block[][] => [
  [[0, 0, 0, 0.4, 0.9, 0.4, '#f1ebff']],
  [[0, 0.8, 0, 1.5, 0.3, 1.5, cap], [0, 1.1, 0, 1.1, 0.25, 1.1, cap], [0.3, 1.32, 0.2, 0.25, 0.08, 0.25, '#ffffff'], [-0.35, 1.07, 0.5, 0.25, 0.08, 0.25, '#ffffff']]
];
const TREE: Block[][] = [
  [[0, 0, 0, 0.5, 1.6, 0.5, '#2b1a3a'], [0, 1.2, 0, 2.4, 0.9, 2.4, '#1f3a34'], [0, 2.1, 0, 1.8, 0.9, 1.8, '#27493d'], [0, 3, 0, 1.1, 0.9, 1.1, '#2f5a45'], [0, 3.9, 0, 0.5, 0.6, 0.5, '#3a6d50']],
  [[0.7, 1.5, 1.22, 0.14, 0.14, 0.05, '#ffd166'], [-0.4, 2.4, 0.92, 0.14, 0.14, 0.05, '#ff4fd8'], [0.2, 3.2, 0.57, 0.14, 0.14, 0.05, '#55efff']]
];
const LAMP: Block[][] = [
  [[0, 0, 0, 0.18, 3, 0.18, '#5b4f80'], [0, 0, 0, 0.5, 0.2, 0.5, '#5b4f80'], [0, 3.5, 0, 0.7, 0.14, 0.7, '#5b4f80']],
  [[0, 3, 0, 0.5, 0.5, 0.5, '#ffd166']]
];

const beamMaterial = (color: string) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uColor: { value: new THREE.Color(color) }, uPower: { value: 0.3 } },
  vertexShader: `varying float vAlong; varying float vFacing;
    void main() { vAlong = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.0);
      vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform vec3 uColor; uniform float uPower; varying float vAlong; varying float vFacing;
    void main() { gl_FragColor = vec4(uColor, uPower * vAlong * vAlong * smoothstep(0.0, 0.9, vFacing));
      #include <colorspace_fragment>
    }`
});

const TOWERS = 44;
const CROWD = 90;
const PROPS = 26;
const LOOP = 78; // roadside props repeat after this distance

export class Backdrop {
  readonly object = new THREE.Group();
  private props: { group: THREE.Group; z: number }[] = [];
  private towers: THREE.InstancedMesh;
  private level = new THREE.InstancedBufferAttribute(new Float32Array(TOWERS), 1).setUsage(THREE.DynamicDrawUsage);
  private beams: { mesh: THREE.Mesh; material: THREE.ShaderMaterial; side: number; order: number }[] = [];
  private strip: THREE.ShaderMaterial;
  private strip3d: THREE.Mesh;
  private extra = 0; // how much wider the road is on each side, with the fifth lane
  private runnerThings = new THREE.Group();
  private singerThings = new THREE.Group();
  private crowd: THREE.InstancedMesh;
  private sticks: THREE.InstancedMesh;
  private speakers: THREE.Mesh[] = [];
  private lamps: THREE.PointLight[] = [];
  private colors = ['#ff4fd8', '#ffd166', '#b6ff65', '#55efff'];
  private spot = new THREE.Object3D();

  constructor() {
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(320, 150), new THREE.MeshBasicMaterial({ map: skyTexture(), fog: false, depthWrite: false }));
    sky.position.set(0, 40, -120);
    sky.renderOrder = -10;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(320, 150).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0d0918' }));
    ground.position.set(0, -0.6, -60);
    this.object.add(sky, ground);
    this.object.add(new THREE.HemisphereLight('#cbb8ff', '#3a1f55', 1.7));
    const sun = new THREE.DirectionalLight('#fff1d6', 1.9);
    sun.position.set(-3, 6, 8);
    this.object.add(sun);
    for (const [x, color] of [[-6, '#ff4fd8'], [6, '#55efff']] as const) {
      const lamp = new THREE.PointLight(color, 30, 22, 1.6);
      lamp.position.set(x, 3, -3);
      this.lamps.push(lamp);
      this.object.add(lamp);
    }

    // The city is a giant equaliser: windows light up with the music
    const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    box.setAttribute('level', this.level);
    this.towers = new THREE.InstancedMesh(box, new THREE.ShaderMaterial({
      vertexShader: `attribute float level; varying vec3 vTint; varying float vLevel; varying vec3 vPos; varying vec3 vNormal2;
        void main() { vTint = instanceColor; vLevel = level; vNormal2 = normal;
          vec4 p = instanceMatrix * vec4(position, 1.0); vPos = p.xyz; vPos.y = position.y * length(instanceMatrix[1].xyz);
          gl_Position = projectionMatrix * modelViewMatrix * p; }`,
      fragmentShader: `varying vec3 vTint; varying float vLevel; varying vec3 vPos; varying vec3 vNormal2;
        void main() {
          vec2 cell = vec2((abs(vNormal2.x) > 0.5 ? vPos.z : vPos.x) * 1.1, vPos.y * 0.9);
          vec2 f = fract(cell);
          float window = step(0.2, f.x) * step(f.x, 0.8) * step(0.25, f.y) * step(f.y, 0.75);
          float lit = step(floor(cell.y), vLevel - 1.0);
          vec3 color = vec3(0.012, 0.008, 0.03) + vTint * window * mix(0.035, 0.75, lit);
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }`
    }), TOWERS);
    for (let i = 0; i < TOWERS; i++) {
      const side = i % 2 ? 1 : -1;
      this.spot.position.set(side * (9 + (i >> 1) * 3.2 + noise(i) * 1.5), -0.6, -58 - noise(i + 9) * 26);
      this.spot.scale.set(2.4 + noise(i + 3) * 1.6, 10 + noise(i + 5) * 17, 3);
      this.spot.updateMatrix();
      this.towers.setMatrixAt(i, this.spot.matrix);
      this.towers.setColorAt(i, new THREE.Color(this.colors[i % 4]));
    }
    this.towers.frustumCulled = false;
    this.object.add(this.towers);

    const kinds = [CABINET('#55efff', '#ff4fd8'), MUSHROOM('#ff4fd8'), TREE, LAMP, MUSHROOM('#55efff'), TREE, CABINET('#b6ff65', '#ffd166')]
      .map(([solid, glow]) => [blockGeometry(solid), blockGeometry(glow)]);
    for (let i = 0; i < PROPS; i++) {
      const [solid, glow] = kinds[Math.floor(i / 2 + (i % 2) * 3) % kinds.length];
      const side = i % 2 ? 1 : -1;
      const group = new THREE.Group();
      group.add(new THREE.Mesh(solid, litMaterial), new THREE.Mesh(glow, glowMaterial));
      group.position.set(side * (ROAD / 2 + (side > 0 ? 3.6 : 1.9) + noise(i + 20) * 2.6), -0.6, 0);
      group.scale.setScalar(1.05 + noise(i + 60) * 0.4);
      group.rotation.y = -side * 0.55;
      this.props.push({ group, z: (Math.floor(i / 2) * LOOP) / (PROPS / 2) + (side > 0 ? 3 : 0) });
      this.object.add(group);
    }

    this.strip = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { uSince: { value: 0 }, uBeat: { value: 0.5 }, uSpeed: { value: 10 }, uColor: { value: new THREE.Color() }, uGlow: { value: 0 } },
      vertexShader: `varying vec2 vAt; varying float vAcross; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xz; vAcross = uv.x; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uSince, uBeat, uSpeed, uGlow; uniform vec3 uColor; varying vec2 vAt; varying float vAcross;
        void main() {
          float ahead = -vAt.y;
          float side = abs(vAcross - 0.5);
          float arrows = fract((ahead / uSpeed + uSince) / uBeat + side * 0.7);
          float arrow = smoothstep(0.5, 0.52, arrows) * (1.0 - smoothstep(0.72, 0.74, arrows)) * step(side, 0.4);
          float edge = step(0.46, side);
          vec3 color = uColor * (0.07 + arrow * (0.22 + uGlow * 0.4) + edge * 0.8);
          gl_FragColor = vec4(color, 0.95 * (1.0 - smoothstep(30.0, 46.0, ahead)));
          #include <colorspace_fragment>
        }`
    });
    this.strip3d = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 54).rotateX(-Math.PI / 2).translate(STRIP_X, -0.02, -23), this.strip);
    this.runnerThings.add(this.strip3d);

    this.buildStage();
    const ghost = blockGeometry([[0, 0, 0, 0.9, 0.9, 0.7, '#8d7fc0'], [0, 0.9, 0, 0.7, 0.2, 0.55, '#a497d2'], [-0.2, 0.4, -0.36, 0.14, 0.22, 0.05, '#1a1026'], [0.2, 0.4, -0.36, 0.14, 0.22, 0.05, '#1a1026']]);
    this.crowd = new THREE.InstancedMesh(ghost, litMaterial, CROWD);
    this.sticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.7, 0.1).translate(0, 0.35, 0), new THREE.MeshBasicMaterial(), CROWD);
    for (let i = 0; i < CROWD; i++) this.sticks.setColorAt(i, new THREE.Color(this.colors[i % 4]));
    this.crowd.frustumCulled = this.sticks.frustumCulled = false;
    this.singerThings.add(this.crowd, this.sticks);

    const cone = new THREE.ConeGeometry(2.6, 26, 20, 1, true).translate(0, -13, 0);
    for (let i = 0; i < 8; i++) {
      const material = beamMaterial(this.colors[i % 4]);
      const mesh = new THREE.Mesh(cone, material);
      const side = i % 2 ? 1 : -1;
      this.beams.push({ mesh, material, side, order: i >> 1 });
      this.object.add(mesh);
    }
    this.object.add(this.runnerThings, this.singerThings);
  }

  private buildStage() {
    const { y } = STAGE;
    const front: Block[] = [
      [-8.7, -0.6, 0, 10, y + 0.6, 9, '#2a1c4a'], [8.7, -0.6, 0, 10, y + 0.6, 9, '#2a1c4a'], [0, y - 0.8, 0, 27.6, 0.8, 9, '#3a2763'], // notes come out through the gap
      [-13, y, -3, 0.6, 12, 0.6, '#5b4f80'], [13, y, -3, 0.6, 12, 0.6, '#5b4f80'], [0, y + 12, -3, 27, 0.7, 0.7, '#5b4f80'],
      [0, y, -4.2, 26, 11.6, 0.3, '#160f2a']
    ];
    const glow: Block[] = [[0, y - 0.35, 4.55, 27.6, 0.18, 0.1, '#ff4fd8'], [-3.65, -0.6, 4.55, 0.14, y, 0.1, '#55efff'], [3.65, -0.6, 4.55, 0.14, y, 0.1, '#55efff']];
    // A big pixel star behind the singer
    ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.###.###.', '.#.....#.'].forEach((row, r) =>
      [...row].forEach((p, i) => { if (p === '#') glow.push([(i - 4) * 0.95, y + 9.2 - r * 0.95, -4, 0.86, 0.86, 0.1, r % 2 ? '#7a35c4' : '#8d45dd']); }));
    const stage = new THREE.Group();
    stage.add(blocks(front), blocks(glow, true));
    for (const side of [-1, 1]) for (const level of [0, 1]) {
      const speaker = blocks([[0, 0, 0, 3.2, 3.2, 2.2, '#1d1530'], [0, 0.5, 1.1, 2.2, 2.2, 0.15, '#6b4fa3'], [0, 1.1, 1.2, 1, 1, 0.15, '#c9bceb']]);
      speaker.position.set(side * 10.2, y + level * 3.3, 0);
      this.speakers.push(speaker);
      stage.add(speaker);
    }
    stage.position.z = STAGE.z;
    this.singerThings.add(stage);
  }

  // Everything beside the road moves over for a wider one
  setExtra(extra: number) {
    this.props.forEach(({ group }, i) => { group.position.x += (i % 2 ? 1 : -1) * (extra - this.extra); });
    this.strip3d.position.x = extra;
    this.extra = extra;
  }

  apply(noteColors: string[], line: string) {
    this.colors = noteColors;
    this.strip.uniforms.uColor.value.set(line);
    this.beams.forEach((b, i) => b.material.uniforms.uColor.value.set(noteColors[i % 4]));
    for (let i = 0; i < TOWERS; i++) this.towers.setColorAt(i, new THREE.Color(noteColors[i % 4]));
    for (let i = 0; i < CROWD; i++) this.sticks.setColorAt(i, new THREE.Color(noteColors[i % 4]));
    this.towers.instanceColor!.needsUpdate = this.sticks.instanceColor!.needsUpdate = true;
  }

  update(v: View) {
    const singer = v.mode === 'singer';
    this.runnerThings.visible = !singer;
    this.singerThings.visible = singer;
    const beat = v.beat * pace(v.pose); // half as fast in very fast songs, so nothing flickers
    const pulse = Math.exp(-(beat - Math.floor(beat)) * 4);

    // Props ride past at the speed of the road
    const gone = singer ? 0 : (v.time * v.speed) % LOOP;
    this.props.forEach(({ group, z }, i) => {
      group.position.z = ((((z + gone) % LOOP) + LOOP) % LOOP) - LOOP + 6;
      group.visible = !singer || (group.position.z > -30 && i % 3 === 0 && Math.abs(group.position.x) > 6.5);
      const bounce = 1 + pulse * 0.05 * (i % 2 ? 1 : 0.6);
      group.scale.y = group.scale.x * bounce;
    });

    for (let i = 0; i < TOWERS; i++) {
      const loud = v.bins[2 + Math.floor((i >> 1) * 2.4)] / 255;
      this.level.array[i] += (Math.max(1.5, loud * 22) - this.level.array[i]) * Math.min(1, v.dt * 14);
    }
    this.level.needsUpdate = true;

    const bar = Math.floor(v.beat / 4);
    this.beams.forEach((b, i) => {
      const swing = Math.sin(v.beat * Math.PI / 8 + b.order * 0.9) * (v.pose.calm ? 0.15 : 0.42);
      if (singer) b.mesh.position.set(b.side * (2.5 + b.order * 3), STAGE.y + 11.8, STAGE.z - 1);
      else b.mesh.position.set(b.side * (9 + b.order * 4), 17, -24 - b.order * 9);
      b.mesh.rotation.set(singer ? -0.5 : 0.15, 0, b.side * (singer ? -0.12 : -0.5) + swing * b.side);
      // Lights take turns, changing once a bar. Slow fades only, never quick flashing.
      const on = (i + bar) % 2 === 0 ? 1 : 0.35;
      const p = b.material.uniforms.uPower;
      p.value += ((0.05 + v.energy * 0.3 + v.pose.cheer * 0.2 + v.boost * (v.pose.calm ? 0.12 : 0.07 + 0.14 * Math.exp(-(v.beat - Math.floor(v.beat)) * 3))) * on - p.value) * Math.min(1, v.dt * 4);
    });
    this.lamps.forEach((lamp) => { lamp.intensity = 22 + v.bass * 26; });

    if (singer) {
      this.speakers.forEach((s) => s.scale.setScalar(1 + v.bass * 0.07));
      for (let i = 0; i < CROWD; i++) {
        const side = i % 2 ? 1 : -1;
        const row = (i >> 1) % 5, seat = Math.floor((i >> 1) / 5);
        const offbeat = noise(i) * 0.16;
        const hop = Math.abs(Math.sin((beat + offbeat) * Math.PI)) * (0.12 + v.energy * 0.35 + v.pose.cheer * 0.5);
        this.spot.position.set(side * (ROAD / 2 + this.extra + 1.7 + row * 1.35 + noise(i + 7) * 0.4), -0.6 + hop, -4 - seat * 2.9 - noise(i + 3));
        this.spot.rotation.set(0, side * 0.25, 0);
        this.spot.scale.setScalar(1);
        this.spot.updateMatrix();
        this.crowd.setMatrixAt(i, this.spot.matrix);
        this.spot.position.y += 0.75;
        this.spot.position.x += 0.5;
        this.spot.rotation.set(0, 0, Math.sin((beat / 2 + offbeat) * Math.PI) * 0.5);
        this.spot.scale.setScalar(i % 3 ? 1 : 0.001); // two in three brought a glow stick
        this.spot.updateMatrix();
        this.sticks.setMatrixAt(i, this.spot.matrix);
      }
      this.spot.rotation.set(0, 0, 0);
      this.crowd.instanceMatrix.needsUpdate = this.sticks.instanceMatrix.needsUpdate = true;
    } else {
      const s = this.strip.uniforms;
      s.uSince.value = v.sinceStart % (v.beatLen / pace(v.pose));
      s.uBeat.value = v.beatLen / pace(v.pose);
      s.uSpeed.value = v.speed;
      s.uGlow.value = pulse * v.energy;
    }
  }
}
