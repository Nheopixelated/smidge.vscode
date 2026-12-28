// How the world is painted. One small program for everything solid and one for the ground, shared by all places,
// so changing places never has to wait for the graphics card.
import * as THREE from 'three';
import { LONG, WIDE } from './places/build';

export const worldLight = () => ({
  uAbove: { value: new THREE.Color() }, uBelow: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uFrom: { value: new THREE.Vector3(0, 1, 0) },
  uHaze: { value: new THREE.Color() }, uGold: { value: new THREE.Color('#ffc566') },
  uWake: { value: 0.3 }, uGlow: { value: 0.5 }, uCalm: { value: 0 }, uTime: { value: 0 }, uPower: { value: 0 }, uWave: { value: -99 }, uWet: { value: 0 },
  uMist: { value: 0 }, uDim: { value: 1 }, uHud: { value: 0 }, uLens: { value: 0 }, uScreen: { value: new THREE.Vector2(1, 1) }
});
export type WorldLight = ReturnType<typeof worldLight>;

// Far things fade into the haze of the place. uMist hides everything for a moment while the place changes
export const FOG = {
  vertex: `varying float vFar; void fogged(vec3 w) { float d = length(w.xz - cameraPosition.xz); vFar = smoothstep(16.0, 112.0, d) * 0.84 * mix(1.0, 0.55, smoothstep(4.0, 24.0, w.y)); }`,
  fragment: `uniform vec3 uHaze; uniform float uMist, uDim; varying float vFar; vec3 mist(vec3 c) { return mix(mix(c, uHaze, vFar) * uDim, uHaze * 0.55, uMist); }`
};
// The words on the left have to stay easy to read, so the world is a bit darker behind them
export const HUD = `uniform float uHud; uniform vec2 uScreen; float quiet() { vec2 s = gl_FragCoord.xy / uScreen; return 1.0 - 0.5 * uHud * (1.0 - smoothstep(0.13, 0.27, s.x)) * smoothstep(0.24, 0.34, s.y) * (1.0 - smoothstep(0.62, 0.72, s.y)); }`;

export const solidMaterial = (light: WorldLight) => new THREE.ShaderMaterial({
  uniforms: light,
  vertexShader: `
    attribute vec4 tint, fx, lit; // fx: when it wakes up, how much it sways, its own number, stands still on the horizon
    uniform vec3 uAbove, uBelow, uSun, uFrom, uGold; uniform float uWake, uGlow, uCalm, uTime, uPower, uWave;
    varying vec3 vColor; varying float vLens; ${FOG.vertex}
    void main() {
      float still = step(0.5, fx.w), star = still * step(fx.w, 0.9); // on the horizon, and a landmark there
      vec4 w = modelMatrix * vec4(position, 1.0); vLens = distance(w.xyz, cameraPosition); // in a menu nothing may touch the lens
      vec3 n = normalize(mat3(modelMatrix) * normal);
      float far = length(w.xz - cameraPosition.xz);
      w.y -= (1.0 - still) * (1.0 - smoothstep(94.0, 56.0, far)) * (w.y + 0.6); // grows out of the ground in the distance, so the view on the big things back there stays free
      w.x += sin(uTime * 1.6 + w.z * 0.35 + w.x * 0.5) * fx.y * 0.16 * (1.0 - uCalm);
      vec3 color = pow(tint.rgb, vec3(2.2));
      // The light comes closer from Smidge outwards, like a wave
      float awake = uWake * 1.12 - (1.0 - still) * far * 0.0016;
      if (fx.x > 0.0) {
        float on = smoothstep(fx.x - 0.07, fx.x + 0.05, awake);
        vColor = color * mix(0.16, tint.a * 1.5 * (1.0 + 0.12 * uPower), on);
      } else {
        vec3 light = mix(uBelow, uAbove, n.y * 0.5 + 0.5) + uSun * max(dot(n, uFrom), 0.0);
        light *= mix(0.7, 1.0, smoothstep(-0.2, 1.6, position.y + still * 2.0)); // darker at the feet
        vColor = color * tint.a * (light * (1.0 + 0.2 * star) + pow(lit.rgb, vec3(1.6)) * uGlow * 2.6);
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
    uniform sampler2DArray uColor, uLit; uniform vec3 uAbove, uSun, uFrom, uGold; uniform float uGlow, uWet, uTime, uCalm, uPower, uWave; varying vec3 vAt; varying vec3 vWorld; ${FOG.fragment} ${HUD}
    void main() {
      vec4 own = texture(uColor, vAt);
      vec3 lit = texture(uLit, vAt).rgb;
      vec3 color = pow(own.rgb, vec3(2.2));
      vec3 c = color * (uAbove * 0.95 + uSun * max(uFrom.y, 0.0) * 0.8) + color * pow(lit, vec3(1.4)) * uGlow * 3.0;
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
export const pathMaterial = (light: WorldLight, own: { uShift: { value: number }; uPath: { value: THREE.Texture | null } }, arrows = false) => new THREE.ShaderMaterial({
  uniforms: { ...light, ...own, uColor: { value: new THREE.Color() }, uSince: { value: 0 }, uBeat: { value: 0.5 }, uSpeed: { value: 10 }, uAwake: { value: 0 }, uSwing: { value: 0 }, uSpots: { value: 0 } },
  vertexShader: `varying vec3 vWorld; varying float vAcross; ${FOG.vertex} void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vAcross = uv.x; gl_Position = projectionMatrix * viewMatrix * w; fogged(w.xyz); }`,
  fragmentShader: `uniform sampler2D uPath; uniform vec3 uAbove, uSun, uFrom, uGold, uColor; uniform float uShift, uGlow, uWave, uPower, uSince, uBeat, uSpeed, uAwake, uSwing, uSpots; varying vec3 vWorld; varying float vAcross; ${FOG.fragment} ${HUD}
    void main() {
      vec3 color = pow(texture2D(uPath, vec2(vWorld.x / ${(PATH_W * 0.16).toFixed(2)}, (uShift - vWorld.z) / ${LONG.toFixed(1)})).rgb, vec3(2.2));
      vec3 c = color * (uAbove * 0.95 + uSun * max(uFrom.y, 0.0) * 0.8 + vec3(1.0, 0.6, 0.3) * uGlow * 0.22);
      ${arrows ? `float ahead = -vWorld.z, side = abs(vAcross - 0.5);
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
