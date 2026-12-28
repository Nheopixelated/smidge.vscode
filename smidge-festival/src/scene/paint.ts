// How the world is painted. One small program for everything solid and one for the ground, shared by all places,
// so changing places never has to wait for the graphics card.
import * as THREE from 'three';
import { ARM, KINDS, LONG, MOOD, MOVE, WIDE } from './places/build';

export const worldLight = () => ({
  uAbove: { value: new THREE.Color() }, uBelow: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uFrom: { value: new THREE.Vector3(0, 1, 0) },
  uHaze: { value: new THREE.Color() }, uGold: { value: new THREE.Color('#ffc566') },
  uWake: { value: 0.3 }, uGlow: { value: 0.5 }, uCalm: { value: 0 }, uTime: { value: 0 }, uPower: { value: 0 }, uWave: { value: -99 }, uWet: { value: 0 },
  uMist: { value: 0 }, uDim: { value: 1 }, uHud: { value: 0 }, uLens: { value: 0 }, uScreen: { value: new THREE.Vector2(1, 1) },
  uPool: { value: new THREE.Color('#ffb060') }, uLamp: { value: new THREE.Color('#ffb060') }, uThick: { value: 1 }, // the light of the lamps on paths and people, and how thick the air is
  // The music. uSwell: lamps on the kick, uSnap: signs on the snare, both already soft (Swell in force.ts). uHit: the snare itself, only for small things that hit something
  uSwell: { value: 0 }, uSnap: { value: 0 }, uHit: { value: 0 }, uBeat: { value: 0 }, uFlow: { value: 0 }, uSway: { value: 0 }, uHop: { value: 0 }, uToss: { value: 0 }, uTurn: { value: 0 },
  uRun: { value: -99 }, uLift: { value: 0 }, uDrop: { value: 9 } // celebrations: where the light runs along the road, how strong it is, and seconds since the bunting fell
});
export type WorldLight = ReturnType<typeof worldLight>;

// Far things fade into the haze of the place. uMist hides everything for a moment while the place changes
export const FOG = {
  vertex: `uniform float uThick; varying float vFar; void fogged(vec3 w) { float d = length(w.xz - cameraPosition.xz) * uThick; vFar = smoothstep(16.0, 112.0, d) * 0.84 * mix(1.0, 0.55, smoothstep(4.0, 24.0, w.y)); }`,
  fragment: `uniform vec3 uHaze; uniform float uMist, uDim; varying float vFar; vec3 mist(vec3 c) { return mix(mix(c, uHaze, vFar) * uDim, uHaze * 0.55, uMist); }`
};
// The words on the left have to stay easy to read, so the world is a bit darker behind them
export const HUD = `uniform float uHud; uniform vec2 uScreen; float quiet() { vec2 s = gl_FragCoord.xy / uScreen; return 1.0 - 0.5 * uHud * (1.0 - smoothstep(0.13, 0.27, s.x)) * smoothstep(0.24, 0.34, s.y) * (1.0 - smoothstep(0.62, 0.72, s.y)); }`;

// A light that runs away from you along the road. Without movement (uRun below -50) all of them glow up together
const RUN = 'uniform float uRun, uLift; float run(float z) { float d = (-z - uRun) * 0.13; return uLift * (uRun < -50.0 ? 0.6 : exp(-d * d)); }';
// Orange light on blue stone would turn grey. So half of what a lamp lights up takes the lamp's own color
const WARM = 'vec3 warm(vec3 c) { return mix(c, vec3(dot(c, vec3(0.3, 0.5, 0.2))) * 1.15, 0.5); }';
// Moves one corner in time with the music. `arm` says how: see MOVE in build.ts
const { swing, spin, step, hop, toss, puff, pump, bob, drop, turn } = MOVE, upTo = (kind: number) => `kind < ${kind}.5`;
const DANCE = `
    attribute vec4 arm; uniform float uBeat, uFlow, uSway, uHop, uToss, uTurn, uHit, uDrop; const float PI = 3.14159265;
    vec3 around(vec3 d, float a, float axis) { // turns like the hand of a clock that hangs on a wall facing \`axis\`
      vec3 f = vec3(sin(axis), 0.0, cos(axis)), r = vec3(f.z, 0.0, -f.x); float x = dot(d, r), c = cos(a), s = sin(a);
      return f * dot(d, f) + r * (x * c - d.y * s) + vec3(0.0, x * s + d.y * c, 0.0);
    }
    vec3 dance(vec3 p, float axis) {
      float kind = mod(arm.w, ${KINDS}.0), own = floor(arm.w / ${KINDS}.0) / 10.0, other = step(0.45, own); vec3 d = arm.xyz / ${ARM}, pin = p - d;
      if (${upTo(swing)}) return pin + around(d, uSway * cos(PI * (uBeat + other) + own * 0.6), axis);
      if (${upTo(spin)}) return pin + around(d, uTurn * (0.8 + 0.4 * own) + own * 6.2831853, axis);
      if (${upTo(step)}) return pin + around(d, (floor(uBeat) + smoothstep(0.0, 0.3, fract(uBeat))) * PI * 0.5 * step(0.001, uSway), axis);
      if (${upTo(hop)}) return p + vec3(0.0, d.y * uHop * max(0.0, sin(PI * (uBeat + other))), 0.0);
      if (${upTo(toss)}) { float t = min(1.0, fract(uBeat * 0.5 + other * 0.5) * 1.4); return p + vec3(0.0, d.y * uToss * 4.0 * t * (1.0 - t), 0.0); }
      if (${upTo(puff)}) { float t = fract(uFlow * 0.25 + own); return pin + d * (0.4 + t) * (1.0 - smoothstep(0.65, 1.0, t)) + vec3(sin(t * 5.0 + own * 9.0) * 0.25 * t, t * 2.2, 0.0); }
      if (${upTo(pump)}) return pin + d * (1.0 + 0.5 * uSwell);
      if (${upTo(bob)}) return p + vec3(0.0, d.y * sin(uFlow * PI * 0.25 + own * 6.2831853), 0.0);
      if (${upTo(drop)}) { float t = uDrop - own * 0.55, k = clamp(t / 0.42, 0.0, 1.0); k = (1.0 + 0.35 * sin(k * PI) * k) * k * (1.0 - smoothstep(1.55, 1.85, t)); return pin + d * vec3(min(1.0, k * 3.0), k, min(1.0, k * 3.0)); } // falls open, and folds up again
      float a = ${upTo(turn)} ? sin(PI * 0.5 * uBeat + own * 6.2831853) * 0.55 * step(0.001, uSway) : 0.0;
      if (a != 0.0) return pin + vec3(d.x * cos(a) + d.z * sin(a), d.y, -d.x * sin(a) + d.z * cos(a));
      return ${upTo(turn)} ? p : pin + around(d, 0.75 * (1.0 - uHit) * step(0.001, uSway), axis); // lifts its hammer, and hits with the snare
    }`;
// How bright a light is right now
const LIGHTS = `
    float shine(vec3 p) {
      float mood = floor(fx.z * 12.75 + 0.5);
      if (mood < ${MOOD.lamp}.5) return 1.0 + uSwell;
      if (mood < ${MOOD.steady}.5) return 1.0;
      if (mood < ${MOOD.breathe}.5) return 0.86 + 0.26 * sin(uFlow * PI * 0.25 + p.z * 0.4 + p.x * 0.3) + 0.5 * uSwell;
      if (mood < ${MOOD.blink}.5) return 1.05 - uSnap + 0.3 * uSwell;
      if (mood < ${MOOD.chase}.5) return 0.78 + 0.3 * cos(PI * (uBeat - (p.x + p.y + p.z) * 1.3));
      return 1.0 + 1.3 * uSwell + 0.07 * sin(uTime * 6.0 + p.z * 5.0) * (1.0 - uCalm);
    }`;

export const solidMaterial = (light: WorldLight) => new THREE.ShaderMaterial({
  uniforms: light,
  vertexShader: `
    attribute vec4 tint, fx, lit; // fx: when it wakes up, how much it sways, what its light does, stands still on the horizon. lit: light of the lamps, and which way it faces
    uniform vec3 uAbove, uBelow, uSun, uFrom, uGold; uniform float uWake, uGlow, uCalm, uTime, uPower, uWave, uSwell, uSnap;
    varying vec3 vColor; varying float vLens; ${FOG.vertex} ${DANCE} ${LIGHTS} ${RUN} ${WARM}
    void main() {
      float still = step(0.5, fx.w), star = still * step(fx.w, 0.9); // on the horizon, and a landmark there
      vec4 w = modelMatrix * vec4(arm.w > 0.5 ? dance(position, lit.a * 6.2831853) : position, 1.0); vLens = distance(w.xyz, cameraPosition); // in a menu nothing may touch the lens
      vec3 n = normalize(mat3(modelMatrix) * normal);
      float far = length(w.xz - cameraPosition.xz);
      w.y -= (1.0 - still) * (1.0 - smoothstep(94.0, 56.0, far)) * (w.y + 0.6); // grows out of the ground in the distance, so the view on the big things back there stays free
      w.x += (sin(uTime * 1.6 + w.z * 0.35 + w.x * 0.5) * 0.16 * (1.0 - uCalm) + cos(PI * uBeat + w.z * 0.2) * uSway * 0.7) * fx.y; // the wind, and in it the beat
      vec3 color = pow(tint.rgb, vec3(2.2));
      // The light comes closer from Smidge outwards, like a wave
      float awake = uWake * 1.12 - (1.0 - still) * far * 0.0016;
      float runs = run(w.z);
      if (fx.x > 0.0) {
        float on = max(smoothstep(fx.x - 0.07, fx.x + 0.05, awake), runs);
        vColor = color * mix(0.16, tint.a * 1.5 * (1.0 + 0.12 * uPower) * (shine(position) + 0.25 * runs), on);
      } else {
        vec3 light = mix(uBelow, uAbove, n.y * 0.5 + 0.5) + uSun * max(dot(n, uFrom), 0.0);
        light *= mix(0.7, 1.0, smoothstep(-0.2, 1.6, position.y + still * 2.0)); // darker at the feet
        vColor = tint.a * (color * light * (1.0 + 0.2 * star) + warm(color) * pow(lit.rgb, vec3(1.6)) * uGlow * (2.6 + 3.0 * runs));
      }
      float ring = length(w.xz - vec2(0.0, -3.6)) - uWave;
      vColor += uGold * exp(-ring * ring * 0.09) * 0.13 * (0.4 + color);
      vColor = mix(vColor, vColor * vec3(1.3, 1.06, 0.84), uPower * 0.55);
      gl_Position = projectionMatrix * viewMatrix * w; fogged(w.xyz); vFar *= 1.0 - 0.7 * star;
    }`,
  fragmentShader: `varying vec3 vColor; varying float vLens; uniform float uLens; ${FOG.fragment} ${HUD}
    void main() { if (vLens < uLens) discard; gl_FragColor = vec4(mist(vColor) * quiet(), 1.0);
      #include <colorspace_fragment>
    }`
});

// The ground is a pixel picture with a second picture on top that holds the light of the lanterns
export const groundMaterial = (light: WorldLight) => new THREE.ShaderMaterial({
  uniforms: { ...light, uColor: { value: null as THREE.Texture | null }, uLit: { value: null as THREE.Texture | null } },
  vertexShader: `attribute float layer; varying vec3 vAt; varying vec3 vWorld; ${FOG.vertex}
    void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = vec3(uv, layer); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; fogged(w.xyz); }`,
  fragmentShader: `precision highp sampler2DArray;
    uniform sampler2DArray uColor, uLit; uniform vec3 uAbove, uSun, uFrom, uGold; uniform float uGlow, uWet, uTime, uCalm, uPower, uWave; varying vec3 vAt; varying vec3 vWorld; ${FOG.fragment} ${HUD} ${RUN} ${WARM}
    void main() {
      vec4 own = texture(uColor, vAt);
      vec3 lit = texture(uLit, vAt).rgb;
      vec3 color = pow(own.rgb, vec3(2.2));
      vec3 c = color * (uAbove * 0.95 + uSun * max(uFrom.y, 0.0) * 0.8) + warm(color) * pow(lit, vec3(1.4)) * uGlow * (3.4 + 3.4 * run(vWorld.z));
      if (uWet * own.a > 0.02) { // wet ground carries the lights, stretched towards you and broken by the rain
        vec2 off = vec2(sin(vWorld.z * 9.0 + uTime * 2.0 * (1.0 - uCalm)) * 0.004, 0.0);
        vec3 r = texture(uLit, vec3(vAt.xy + off + vec2(0.0, 0.05), vAt.z)).rgb * 0.6 + texture(uLit, vec3(vAt.xy - off + vec2(0.0, 0.1), vAt.z)).rgb * 0.4;
        c += pow(r, vec3(1.5)) * uGlow * own.a * uWet * 0.5 + uAbove * own.a * uWet * 0.018;
      }
      float ring = length(vWorld.xz - vec2(0.0, -3.6)) - uWave; c += uGold * exp(-ring * ring * 0.09) * 0.1;
      c = mix(c, c * vec3(1.3, 1.06, 0.84), uPower * 0.55);
      gl_FragColor = vec4(mist(c) * quiet(), 1.0);
      #include <colorspace_fragment>
    }`
});

// One flat piece of ground, made for a layer of the picture book
export function groundPiece(layer: number) {
  const g = new THREE.PlaneGeometry(WIDE, LONG).rotateX(-Math.PI / 2).translate(WIDE / 2, 0, -LONG / 2);
  g.setAttribute('layer', new THREE.Float32BufferAttribute(new Float32Array(4).fill(layer), 1));
  return g;
}
export function pictures(data: Uint8Array, w: number, h: number, n: number) {
  const t = new THREE.DataArrayTexture(data as Uint8Array<ArrayBuffer>, w, h, n);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapT = t.wrapS = THREE.ClampToEdgeWrapping; t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// The path under Smidge's feet, the square in front of the stage, and the road on to the horizon. Its pattern comes from the place
export const PATH_W = 64;
export const pathMaterial = (light: WorldLight, own: { uShift: { value: number }; uPath: { value: THREE.Texture | null }; uPosts: { value: THREE.Vector2 } }, arrows = false) => new THREE.ShaderMaterial({
  uniforms: { ...light, ...own, uColor: { value: new THREE.Color() }, uSince: { value: 0 }, uBeat: { value: 0.5 }, uSpeed: { value: 10 }, uAwake: { value: 0 }, uSwing: { value: 0 }, uSpots: { value: 0 } },
  vertexShader: `varying vec3 vWorld; varying float vAcross; ${FOG.vertex} void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vAcross = uv.x; gl_Position = projectionMatrix * viewMatrix * w; fogged(w.xyz); }`,
  fragmentShader: `uniform sampler2D uPath; uniform vec3 uAbove, uSun, uFrom, uGold, uColor, uPool; uniform vec2 uPosts; uniform float uShift, uGlow, uWave, uPower, uSince, uBeat, uSpeed, uAwake, uSwing, uSpots; varying vec3 vWorld; varying float vAcross; ${FOG.fragment} ${HUD} ${RUN} ${WARM}
    void main() {
      vec3 color = pow(texture2D(uPath, vec2(vWorld.x / ${(PATH_W * 0.16).toFixed(2)}, (uShift - vWorld.z) / ${LONG.toFixed(1)})).rgb, vec3(2.2));
      vec3 c = color * (uAbove * 0.95 + uSun * max(uFrom.y, 0.0) * 0.8 + uPool * uGlow * 0.24);
      ${arrows ? `// The small lamps at the edge throw round pools of light on the path, in steps like pixel art
      if (uPosts.x > 0.0) { vec2 at = floor(vec2(vAcross * 2.1, uShift - vWorld.z) / 0.16) * 0.16; float gap = abs(mod(at.y - uPosts.y + uPosts.x * 0.5, uPosts.x) - uPosts.x * 0.5);
        float near = max(0.0, 1.0 - length(vec2(2.5 - at.x, gap)) / 2.7); c += warm(color) * uPool * floor(near * near * 9.0 + 0.5) / 9.0 * uGlow * (3.2 + 2.8 * run(vWorld.z)); }
      float ahead = -vWorld.z, side = abs(vAcross - 0.5);
      // Chevrons that pass once a beat, in the color of the road's lines
      float arrow = fract((ahead / uSpeed + uSince) / uBeat + side * 0.7);
      c += uColor * step(side, 0.36) * smoothstep(0.5, 0.52, arrow) * (1.0 - smoothstep(0.62, 0.64, arrow)) * 0.07 * uAwake * (1.0 - smoothstep(24.0, 44.0, ahead));` : `// Round pools of light with pixel edges, on both sides of the road
      if (uSpots > 0.0) { vec2 at = floor(vWorld.xz / 0.16) * 0.16; float side = sign(at.x), pool = 0.0;
        for (int i = 0; i < 4; i++) { float n = float(i); vec2 mid = vec2(side * (6.4 + sin(uSwing + n * 1.9 + side) * 2.1), 0.6 - n * 6.2); vec2 d = (at - mid) / vec2(1.7, 1.5 + n * 0.3); float r = dot(d, d); pool += step(r, 1.0) * 0.6 + step(r, 0.55) * 0.4; }
        c += uColor * uColor * pool * uSpots; }`}
      float ring = length(vWorld.xz - vec2(0.0, -3.6)) - uWave; c += uGold * exp(-ring * ring * 0.09) * 0.1;
      gl_FragColor = vec4(mist(mix(c, c * vec3(1.3, 1.06, 0.84), uPower * 0.55)) * quiet(), 1.0);
      #include <colorspace_fragment>
    }`
});
export const plainMaterial = (light: WorldLight) => new THREE.ShaderMaterial({
  uniforms: { ...light, uColor: { value: new THREE.Color() } },
  vertexShader: `${FOG.vertex} void main() { vec4 w = modelMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * viewMatrix * w; fogged(w.xyz); }`,
  fragmentShader: `uniform vec3 uColor, uAbove, uSun; ${FOG.fragment} ${HUD} void main() { gl_FragColor = vec4(mist(uColor * (uAbove * 0.95 + uSun * 0.6)) * quiet(), 1.0);
    #include <colorspace_fragment>
  }`
});
// The sky and its clouds. They hide in the mist too
export const skyMaterial = (light: WorldLight, clouds = false) => new THREE.ShaderMaterial({
  transparent: clouds, depthWrite: false,
  uniforms: { uHaze: light.uHaze, uMist: light.uMist, uMap: { value: null as THREE.Texture | null }, uGo: { value: 0 } },
  vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D uMap; uniform vec3 uHaze; uniform float uMist, uGo; varying vec2 vAt; void main() { vec4 c = texture2D(uMap, vec2(vAt.x + uGo, vAt.y)); gl_FragColor = vec4(mix(pow(c.rgb, vec3(2.2)), uHaze * 0.55, uMist), c.a);
    #include <colorspace_fragment>
  }`
});
