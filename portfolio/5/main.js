import * as THREE from 'three';
import { frame, calm, progress, finished, REST } from './frame.js?v=3';

const PARTS = [
  { id: 'front', tag: 'leather', label: 'Leather', text: 'Smooth and grey. It wraps the toe\nand climbs up to meet the laces.', from: 2, flat: 0, rz: .05, size: 5.3, y: .3, z: .6, ry: -.12, d: 15.6, up: -.75, upTall: .1, side: .1 },
  { id: 'body', tag: 'nylon', label: 'Nylon', text: 'Thin, shiny and creased like a windbreaker,\nwith grey leather hugging the heel.', from: 0, flat: 1, rz: -.1, size: 7.4, y: .3, z: .9, ry: .2, d: 12.4, up: .1, side: .12 },
  { id: 'suede', tag: 'suede', label: 'Suede', text: 'Hairy side out. One black whip stitch holds it\nin place, and nobody tried to hide it.', from: 1, flat: 1, rz: -.08, size: 7.6, y: .2, z: 1.4, ry: .16, d: 12.4, up: .1, side: .12 },
  { id: 'laces', tag: 'rope', label: 'Rope', text: 'Speckled cord, laced corner to corner through\nmetal rings, with both ends left loose.', from: 3, flat: 0, rz: -.05, size: 6, y: .3, z: 1.6, ry: -.14, d: 14.2, up: -.5, upTall: .1, side: .1 },
  { id: 'base', tag: 'foam', label: 'Foam', text: 'A pale layer on a dark base, low and flat. Everything above it is sewn to fit.', from: 4, flat: 1, rz: -.07, size: 7.6, y: .3, z: .7, ry: -.16, d: 12, up: .1, side: .12 }
];
const COUNT = PARTS.length, GAP = 4.05;
PARTS.forEach((p, i) => { p.x = (i - (COUNT - 1) / 2) * GAP; p.dTall = [15.6, 16.4, 16.4, 14.8, 16.4][i]; });
const BODY = [['upper', 1], ['toe', 2], ['shell', 0], ['tongue', 3], ['sole', 4]].map(([id, k]) => ({ id, to: PARTS[k] }));
const FLOOR = -5.1, WALL = -8.5, U = 200, CX = 620, CY = 1030;
const $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const renderer = new THREE.WebGLRenderer({ canvas: $('scene'), powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.info.autoReset = false;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#5c5b66');
const camera = new THREE.PerspectiveCamera(28, 1, 1, 160);

const manager = new THREE.LoadingManager();
manager.onProgress = (_, n, all) => progress(n / Math.max(all, 24));
const later = [];
const loader = new THREE.TextureLoader(manager);
const tex = (name, srgb, repeat, wait) => {
  const url = `assets/${name}.webp?v=2`, t = wait ? new THREE.Texture() : loader.load(url);
  if (wait) later.push(() => new THREE.ImageLoader().loadAsync(url).then(i => { t.image = i; t.needsUpdate = true; renderer.initTexture(t); }));
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

function studio() {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 d;void main(){vec3 c=mix(vec3(.07,.07,.08),vec3(.42,.42,.47),smoothstep(-.5,.9,d.y));gl_FragColor=vec4(c,1.);}'
  })));
  const box = (w, h, x, y, z, k, c = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(14, 9, -8, 15, 10, 7); box(2.2, 18, -19, 3, 5, 9); box(2.2, 18, 19, 4, 7, 7); box(1, 14, 12, 2, 17, 6); box(1.5, 22, -8.5, 3, 17, 5); box(.5, 22, -6.3, 3, 18, 5); box(1.5, 22, 8.5, 3, 17, 5); box(10, 2, 6, 13, -10, 4, '#fff1c8');
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .015).texture; p.dispose(); return t;
}
scene.environment = studio();
scene.environmentIntensity = .62;

const key = new THREE.DirectionalLight('#fbfaff', 3.2);
key.position.set(-9, 13, 15); key.target.position.set(0, -1, -2);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .035;
Object.assign(key.shadow.camera, { left: -17, right: 17, top: 13, bottom: -13, near: 2, far: 50 });
const rim = new THREE.DirectionalLight('#cfd6ff', 1.1); rim.position.set(12, 5, -4);
scene.add(key, key.target, rim); key.layers.enable(1); rim.layers.enable(1);

const concrete = [tex('wall', 1, 1), tex('wall-n', 0, 1)]; concrete.forEach(t => { t.repeat.set(2, 1); t.offset.set(-.5, 0); });
const wall = new THREE.Mesh(new THREE.PlaneGeometry(92, 26), new THREE.MeshStandardMaterial({ map: concrete[0], normalMap: concrete[1], roughness: .9, envMapIntensity: .6 }));
wall.position.set(0, FLOOR + 13, WALL); wall.receiveShadow = true; scene.add(wall);

const grain = tex('wall-n');
function word(name, color, wait) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .55, map: tex(name, 0, 0, wait), normalMap: grain, alphaTest: .5, alphaToCoverage: true });
  m.userData.k = { value: 0 };
  m.onBeforeCompile = s => {
    s.uniforms.k = m.userData.k;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float k;').replace('#include <map_fragment>',
      'vec4 w=texture2D(map,vMapUv);float g=fract(sin(dot(floor(vMapUv*vec2(1700.,960.)),vec2(12.9898,78.233)))*43758.5453);diffuseColor.a=w.r*smoothstep(0.,.09,k*1.12-w.g-g*.07);');
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(22.6, 12.71), m);
  mesh.position.set(0, .95, WALL + .03); mesh.receiveShadow = true; scene.add(mesh);
  return mesh;
}
const wordA = word('wordA', '#0e0e10'), wordB = word('wordB', '#f0b320', true);

const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const mirrorCam = new THREE.PerspectiveCamera(), mirrorMat = new THREE.Matrix4();
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 44), new THREE.MeshStandardMaterial({ map: tex('floor', 0, 1), roughness: .85, envMapIntensity: .35 }));
floor.material.map.repeat.set(3.4, 2.5); floor.material.map.wrapS = floor.material.map.wrapT = THREE.MirroredRepeatWrapping;
floor.material.onBeforeCompile = s => {
  s.uniforms.mir = { value: mirror.texture }; s.uniforms.mm = { value: mirrorMat };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mm;varying vec4 vm;').replace('#include <project_vertex>', '#include <project_vertex>\nvm=mm*modelMatrix*vec4(transformed,1.);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D mir;varying vec4 vm;')
    .replace('#include <map_fragment>', 'vec4 fl=texture2D(map,vMapUv);float wet=smoothstep(.25,.75,fl.g);diffuseColor.rgb=vec3(fl.r*fl.r)*vec3(.98,.97,1.08);')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.9,.35,wet);')
    .replace('#include <opaque_fragment>', `vec2 mu=vm.xy/vm.w;mu+=(fl.b-.5)*mix(.05,.012,wet)*vec2(.6,1.);
      vec3 mc=textureLod(mir,mu,mix(4.6,.8,wet)).rgb;float fr=mix(.12,.5,wet)+.5*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);
      outgoingLight=outgoingLight*mix(1.,.72,wet)+mc*fr*mix(.35,.9,wet);
      #include <opaque_fragment>`);
};
floor.rotation.x = -Math.PI / 2; floor.position.set(0, FLOOR, 6); floor.receiveShadow = true; scene.add(floor);

const shoe = new THREE.Group(); scene.add(shoe);
async function makePart(p, meta) {
  const m = meta[p.id], raw = new Uint16Array(await (await fetch(`assets/${p.id}.bin`)).arrayBuffer()), n = m.gw * m.gh;
  const c = p.home = new THREE.Vector3((m.x + m.w / 2 - CX) / U, (CY - m.y - m.h / 2) / U, 0);
  const build = back => {
    const id = new Int32Array(n).fill(-1), pos = [], uv = [], idx = [];
    for (let i = 0; i < n; i++) {
      const t = raw[n + i] / 40 - 400; if (t < -.5) continue;
      const gx = i % m.gw, gy = i / m.gw | 0;
      id[i] = pos.length / 3;
      pos.push((m.x + gx * 4 - CX) / U - c.x, (CY - m.y - gy * 4) / U - c.y, (raw[i] / 40 - 400 - (back ? t + .8 : 0)) / U);
      uv.push(gx * 4 / m.w, 1 - gy * 4 / m.h);
    }
    for (let y = 0; y < m.gh - 1; y++) for (let x = 0; x < m.gw - 1; x++) {
      const i = y * m.gw + x, a = id[i], b = id[i + 1], d = id[i + m.gw], e = id[i + m.gw + 1];
      if (a < 0 || b < 0 || d < 0 || e < 0) continue;
      back ? idx.push(a, b, d, b, e, d) : idx.push(a, d, b, b, d, e);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const r = tex(p.id + '-r');
  const mat = new THREE.MeshStandardMaterial({ color: '#eef0fa', map: tex(p.id, 1), normalMap: tex(p.id + '-n'), roughnessMap: r, roughness: 1, alphaTest: .5, alphaToCoverage: true, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, envMapIntensity: 1.05 });
  p.mat = mat; const g = p.mesh = new THREE.Group();
  for (const b of [false, true]) { const k = new THREE.Mesh(build(b), mat); k.castShadow = k.receiveShadow = true; k.layers.enable(1); g.add(k); }
  shoe.add(g);
}

const plain = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); plain.needsUpdate = true;
const pause = () => new Promise(r => requestAnimationFrame(r));
let turnstile = Promise.resolve(); const ready = async () => { await pause(); await pause(); while (clk < END + .3) await pause(); };
async function makeLayer(p) {
  const [W, H, gw, gh] = LAYERS[p.id], n = gw * gh, u = p.size / W;
  const skin = async (name, srgb) => { const t = new THREE.Texture(await new THREE.ImageLoader().loadAsync(`assets/${name}.webp?v=3`)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const [buf, map, normalMap] = await Promise.all([fetch(`assets/${p.id}.bin?v=3`).then(r => r.arrayBuffer()), skin(p.id, 1), skin(p.id + '-n')]);
  await (turnstile = turnstile.then(ready)); await pause();
  const raw = new Uint16Array(buf), mat = p.mat = new THREE.MeshStandardMaterial({ color: '#eef0fa', map, normalMap, roughnessMap: plain, roughness: p.id === 'body' ? .5 : p.id === 'front' ? .6 : .85, alphaTest: .5, alphaToCoverage: true, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, envMapIntensity: 1.05 });
  const spin = p.spin = new THREE.Group(), g = p.mesh = new THREE.Group(); spin.rotation.order = 'ZYX';
  for (const back of [false, true]) {
    const id = new Int32Array(n).fill(-1), pos = [], uv = [], idx = [];
    for (let i = 0; i < n; i++) {
      const t = raw[n + i] / 40 - 400; if (t < -.5) continue;
      const x = Math.min(W - 1, i % gw * 8), y = Math.min(H - 1, (i / gw | 0) * 8);
      id[i] = pos.length / 3; pos.push((x - W / 2) * u, (H / 2 - y) * u, (raw[i] / 40 - 400 - (back ? t + 1 : 0)) * u); uv.push(x / W, 1 - y / H);
    }
    for (let y = 0; y < gh - 1; y++) for (let x = 0; x < gw - 1; x++) {
      const i = y * gw + x, a = id[i], b = id[i + 1], d = id[i + gw], e = id[i + gw + 1];
      if (a < 0 || b < 0 || d < 0 || e < 0) continue;
      back ? idx.push(a, b, d, b, e, d) : idx.push(a, d, b, b, d, e);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const k = new THREE.Mesh(geo, mat); k.castShadow = k.receiveShadow = true; spin.add(k);
  }
  await pause(); renderer.initTexture(map); await pause(); renderer.initTexture(normalMap);
  g.add(spin); g.visible = false; p.long = p.flat ? p.size : p.size * H / W; scene.add(g);
}

const glassMat = new THREE.MeshPhysicalMaterial({ color: '#f4fbf8', roughness: .03, transmission: 1, thickness: .5, ior: 1.5, attenuationColor: '#bfe4d8', attenuationDistance: 5, envMapIntensity: 1.5, specularIntensity: 1, depthWrite: false });
const edgeMat = new THREE.MeshStandardMaterial({ color: '#6fb3a0', roughness: .12, metalness: .1, emissive: '#4d9c88', emissiveIntensity: .42, envMapIntensity: 2.4 });
const GW = 4, GH = 7, GT = .16;
const sheets = PARTS.map((p, i) => {
  const g = new THREE.Group();
  const r = .1, s = new THREE.Shape();
  s.moveTo(-GW / 2 + r, -GH / 2); s.lineTo(GW / 2 - r, -GH / 2); s.quadraticCurveTo(GW / 2, -GH / 2, GW / 2, -GH / 2 + r); s.lineTo(GW / 2, GH / 2 - r); s.quadraticCurveTo(GW / 2, GH / 2, GW / 2 - r, GH / 2); s.lineTo(-GW / 2 + r, GH / 2); s.quadraticCurveTo(-GW / 2, GH / 2, -GW / 2, GH / 2 - r); s.lineTo(-GW / 2, -GH / 2 + r); s.quadraticCurveTo(-GW / 2, -GH / 2, -GW / 2 + r, -GH / 2);
  const geo = new THREE.ExtrudeGeometry(s, { depth: GT, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 6 });
  geo.translate(0, 0, -GT / 2);
  const glass = new THREE.Mesh(geo, [glassMat, edgeMat]); glass.userData.glass = true;
  const pm = new THREE.MeshStandardMaterial({ map: tex('tag-' + p.tag, 1, 0, frame().tall === 1), roughness: .42, alphaTest: .5, alphaToCoverage: true, side: THREE.DoubleSide, envMapIntensity: .9 });
  const paint = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH), pm); paint.position.z = GT / 2 + .035; paint.castShadow = true; paint.receiveShadow = true;
  g.add(glass, paint); scene.add(g);
  const hero = [[8.3, .2, -4.9, -.78], [-10.2, .4, -1.6, 1.02], [-8.1, .1, -4.6, .8], [10.1, .1, -2.2, -.98], [11.4, .3, 1.4, -1.1]][i];
  return Object.assign(g, { hero, pm });
});

const paintMat = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .16, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.35 });
const INK = ['#f0ae14', '#0d0d10', '#8d1430', '#f1f1f4'];
function ribbon(points, radius, color) {
  const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), N = 220, M = 18;
  const g = new THREE.TubeGeometry(c, N, 1, M, false), P = g.attributes.position, v = new THREE.Vector3(), o = new THREE.Vector3(), a = rnd() * 9;
  for (let i = 0; i <= N; i++) {
    const t = i / N; c.getPointAt(t, o);
    const r = radius * Math.pow(Math.sin(Math.PI * clamp(t, .002, .998)), .55) * (.62 + .24 * Math.sin(t * 19 + a) + .2 * Math.sin(t * 41 + a * 2));
    for (let j = 0; j <= M; j++) { const k = i * (M + 1) + j; v.fromBufferAttribute(P, k).sub(o); const w = 1 + .22 * Math.sin(j / M * Math.PI * 4 + t * 22); v.multiplyScalar(r * w).add(o); P.setXYZ(k, v.x, v.y, v.z); }
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, paintMat(color)); m.castShadow = true; return m;
}
const splash = new THREE.Group(); scene.add(splash);
const under = new THREE.Group(); splash.add(under); under.add(
  ribbon([[-6.9, -2.1, -1], [-5.4, -3.3, .8], [-2.6, -3.5, 2], [.6, -3.3, 1.7], [3, -3.6, .4], [5.2, -2.9, -1]], .36, INK[0]));
splash.add(
  ribbon([[6.9, 1.6, -1.2], [5.4, 2.9, -.4], [3.4, 3.2, .7], [1.6, 2.6, .3]], .2, INK[0]),
  ribbon([[-6.4, 1.6, -2], [-5.5, 2.8, -1], [-4.3, 3.6, -.6], [-3, 3.9, -1.2]], .17, INK[1]),
  ribbon([[4.4, -3.9, 1.4], [5.8, -3.4, 1.1], [6.8, -2.2, .2], [7.1, -1, -.8]], .2, INK[2])
);
const near3 = new THREE.Group(); scene.add(near3);
[[-3.9, 1.7, 11.5, .17, 0], [-2.2, 2.5, 13, .1, 2], [3.6, 2.1, 12, .2, 1], [4.7, -.4, 10.5, .15, 0], [-1.1, 2.2, 12.5, .08, 1], [-5.2, -.3, 9.5, .16, 1], [1.2, 3.1, 10, .11, 3]].forEach(([x, y, z, r, c]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), paintMat(INK[c])); m.position.set(x, y, z); m.scale.set(1.35, 1, 1); m.rotation.z = x; near3.add(m); });
const DN = 44, drops = INK.map(c => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 28, 18), paintMat(c), DN); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; });
const seeds = drops.map((_, k) => Array.from({ length: DN }, () => {
  let a = rnd() * 6.283; const r = 4.3 + 3.4 * Math.pow(rnd(), 1.5); if (Math.sin(a) < -.45) a = -a;
  return { x: Math.cos(a) * r * 1.35, y: Math.sin(a) * r * .72 + .2, z: -3.5 + rnd() * 7, s: .025 + .17 * Math.pow(rnd(), 4.2), l: 1 + 1.6 * Math.pow(rnd(), 3), a: a + rnd() * .8 - .4, f: rnd() * 6.283, v: .4 + rnd() };
}));

const ropeTex = tex('rope', 1, 1); ropeTex.repeat.set(16, 1);
const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-16, 5.4, -4], [-9, 4.9, -2.6], [-5.4, 2.4, -2.2], [-6.5, -.6, -1.6], [-3.4, -1.9, -2.4], [2, 3.2, -3.2], [6, 4.3, -1.8], [7.4, 2.2, .2], [6, .6, -.6], [8, -1.4, -1.8], [16, .4, -3]].map(p => new THREE.Vector3(...p))), 420, .17, 12), new THREE.MeshStandardMaterial({ map: ropeTex, bumpMap: ropeTex, bumpScale: 1.5, roughness: .85 }));
rope.castShadow = rope.receiveShadow = true; scene.add(rope);

function can(color, x, z, ry, lying) {
  const g = new THREE.Group(), add = (pts, m) => { const k = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 48), m); k.castShadow = k.receiveShadow = true; g.add(k); };
  const steel = new THREE.MeshStandardMaterial({ color: '#c9cad2', metalness: 1, roughness: .24 });
  add([[0, 0], [.72, 0], [.78, .06], [.75, .14]], steel);
  add([[.75, .14], [.75, 3.05]], new THREE.MeshPhysicalMaterial({ color: '#1a1a1e', roughness: .34, clearcoat: .8, clearcoatRoughness: .1 }));
  add([[.756, .7], [.756, 2.3]], new THREE.MeshPhysicalMaterial({ color, roughness: .34, clearcoat: .8, clearcoatRoughness: .1 }));
  add([[.75, 3.05], [.79, 3.1], [.75, 3.18], [.62, 3.4], [.4, 3.52], [.3, 3.54]], steel);
  add([[.6, 3.38], [.6, 4.05], [.56, 4.12], [0, 4.13]], new THREE.MeshPhysicalMaterial({ color, roughness: .4, clearcoat: .5 }));
  g.position.set(x, FLOOR + (lying ? .78 : 0), z); g.rotation.set(0, ry, lying ? Math.PI / 2 : 0, 'YXZ'); scene.add(g); return g;
}
can('#f0ae14', -6.6, -5.6, 0); can('#8d1430', -4.9, -6.4, 0); can('#f1f1f4', 9.4, -5.6, .5, true);

const fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), fsScene = new THREE.Scene().add(fsQuad), fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
const half = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const mask = new THREE.WebGLRenderTarget(4, 4, { samples: 4 });
const copy = new THREE.ShaderMaterial({ uniforms: { t: { value: main.texture } }, vertexShader: vs, fragmentShader: 'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(12.)),1.);}', depthTest: false });
const finish = new THREE.ShaderMaterial({
  uniforms: { t: { value: main.texture }, h: { value: half.texture }, d: { value: main.depthTexture }, px: { value: new THREE.Vector2() }, foc: { value: 24 }, ap: { value: 1 }, time: { value: 0 }, shade: { value: 0 }, m: { value: mask.texture }, veil: { value: 0 }, mid: { value: new THREE.Vector2(.5, .5) }, nf: { value: new THREE.Vector2(1, 160) } },
  vertexShader: vs, depthTest: false,
  fragmentShader: `uniform sampler2D t,h,d,m;uniform vec2 px,nf,mid;uniform float foc,ap,time,shade,veil;varying vec2 u;
  float dist(vec2 p){float z=texture2D(d,p).r;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
  float coc(float z){return clamp((z-foc)/z*ap*34.,-14.,13.);}
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  float h1(float n){return fract(sin(n*127.1)*43758.5453);}
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
  vec4 spray(out float wet){
    float asp=px.y/px.x,D=0.,sum=.0001;wet=0.;vec3 ink=vec3(0.);float wob=soft(u*vec2(asp,1.)*9.)-.5;
    for(int i=0;i<14;i++){
      float n=float(i),row=floor(n/2.),side=mod(n,2.)*2.-1.,k=ceil(row/2.)*(mod(row,2.)*2.-1.),r=h1(n+3.);
      vec2 a=vec2(mid.x-side*.05,mid.y+k*.12),b=vec2(side>0.?1.12:-.12,mid.y+k*.19+(r-.5)*.05);
      float len=abs(b.x-a.x)*asp,s=(u.x-a.x)/(b.x-a.x),t0=abs(k)*.15+r*.09,go=veil-t0;if(go<=0.)continue;
      float q=clamp(go/.36,0.,1.),head=1.-(1.-q)*(1.-q),back=(head-s)*len,sc=clamp(s,0.,1.);
      float axis=mix(a.y,b.y,sc)+sin(sc*6.+n*2.3)*.014,w=.112+.02*r;if(u.y>axis+w*1.5||u.y<axis-w-.34)continue;
      float d=length(vec2(max(max(-back,-s*len),0.),u.y-axis))+wob*.035,f=1.-smoothstep(w*.5,w*1.3,d);
      float hot=f*exp(-max(back,0.)*4.5)*(1.-smoothstep(.75,1.,q));
      wet=max(wet,hot);sum+=hot;ink+=hot*(mod(row,3.)<.5?vec3(.94,.7,.13):mod(row,3.)<1.5?vec3(.95,.95,.97):vec3(.72,.1,.2));
      D=max(D,f);
      float cell=floor(u.x*asp*26.),c=h1(cell+n*31.);
      if(c>.42&&back>0.&&s>0.){
        float run=smoothstep(0.,min(.3,len*.4),back)*smoothstep(.02,.36*clamp(asp*.9,.5,1.),go),L=(.05+(c-.42)*.42)*run,under=axis-w*.72-u.y,wd=.0045+.004*h1(c*91.),off=abs(u.x*asp-(cell+.3+.4*h1(c*17.))/26.);
        float tip=length(vec2(off,max(under-L,0.)));
        if(under>0.)D=max(D,1.-smoothstep(wd*.75,wd,tip));
      }
    }
    D=max(D,smoothstep(.84,1.,veil));
    float g=h2(floor(gl_FragCoord.xy*px.y*760.));
    return vec4(ink/sum,smoothstep(0.,.32,D*1.36-g*.98));
  }
  void main(){
    float wet=0.,keep=0.;vec4 p=vec4(0.);
    if(veil<1.){keep=texture2D(m,u).a;if(veil>0.)p=spray(wet);if(max(p.a,keep)<=0.){gl_FragColor=vec4(vec3(43.,43.,49.)/255.,1.);return;}}
    float z=dist(u),c=coc(z),ac=max(abs(c)-1.1,0.),s=px.y*1080.;float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
    vec3 sum=texture2D(t,u).rgb;float w=1.;
    for(int i=1;i<=28;i++){float f=float(i),r=sqrt(f/28.)*13.,a=f*2.39996+n*6.2831;vec2 q=u+vec2(cos(a),sin(a))*r*px/s;
      float zz=dist(q),cc=max(abs(coc(zz))-1.1,0.);if(zz>z)cc=min(cc,ac);float k=smoothstep(r-1.5,r+.5,cc);vec3 v=min(texture2D(t,q).rgb,vec3(6.));sum+=v*k;w+=k;}
    vec3 col=sum/w;
    vec3 bl=textureLod(h,u,3.).rgb*.35+textureLod(h,u,4.).rgb*.35+textureLod(h,u,5.).rgb*.3;col+=max(bl-.75,0.)*.22;
    vec2 v=(u-.5)*vec2(1.05,1.);col*=1.-.75*pow(dot(v,v)*1.75,1.35);
    col*=mix(1.,mix(.6,.2,shade),smoothstep(mix(.24,.34,shade),mix(0.,.06,shade),u.y));
    col=aces(col*.92);col=pow(col,vec3(1./2.2));
    col=mix(vec3(dot(col,vec3(.3,.59,.11))),col,1.1);
    col+=(fract(sin(dot(gl_FragCoord.xy+time*61.,vec2(39.3468,11.135)))*24634.6345)-.5)*.028;
    if(veil<1.)col=mix(vec3(43.,43.,49.)/255.,mix(col,p.rgb,wet*.8*(1.-keep)),max(p.a,keep));
    gl_FragColor=vec4(col,1.);}`
});
const pass = (m, target) => { fsQuad.material = m; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); };

const END = 3.6;
let clk = 0, quality = 1, ratio = 0, tall = 0, heroD = 24, turn = 1.08, lift = 0, partLift = 0, close = 1;
function resize() {
  const f = frame(), { w, h, a } = f; ({ tall, turn, heroD, lift, partLift, near: close } = f);
  if (ratio !== devicePixelRatio) { ratio = devicePixelRatio; quality = Math.min(ratio, 1.3); }
  renderer.setPixelRatio(quality); renderer.setSize(w, h, false);
  const W = Math.round(w * quality), H = Math.round(h * quality);
  main.setSize(W, H); if (clk < END) mask.setSize(W, H); half.setSize(W >> 1, H >> 1); mirror.setSize(W >> 1, H >> 1);
  finish.uniforms.px.value.set(1 / W, 1 / H); camera.aspect = a; camera.updateProjectionMatrix();
  const seen = .4987 * (heroD - WALL) * a, size = Math.min(1, seen * .94 / 22.6);
  for (const m of [wordA, wordB]) { m.scale.setScalar(size); m.position.y = mix(.95, .4987 * (heroD - WALL) * .4 - 12.71 * size * .5 - 1.3, tall); }
  wall.scale.x = Math.max(1, .4987 * (heroD - WALL) * a * 1.25 / 46);
}

const STOPS = [.36, .77], SPAN = (STOPS[1] - STOPS[0]) / COUNT;
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
if (!calm) addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; });
const scrollP = () => clamp(scrollY / ($('track').offsetHeight - innerHeight));
let complete = false, fresh = 0, glide = 0, aim = null, early = false, P = scrollP(), active = -2, foc = 24;
const focusW = PARTS.map(() => 0), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3(), look = new THREE.Vector3();

function pose(t, dt) {
  const target = scrollP(), k = calm ? 1 : 1 - Math.exp(-dt * 5.5), ahead = target - P;
  P += ahead * k;
  if (clk >= END) { const e = 1 - Math.exp(-dt * mix(.4, 4, step(0, 2, clk - END))); mouse.sx += (mouse.x - mouse.sx) * e; mouse.sy += (mouse.y - mouse.sy) * e; }
  const now = Math.max(0, clk - END), burst = Math.max(.001, step(1.1, 2.6, clk)), idle = calm ? 0 : now, open = step(.06, .32, P) * (1 - step(.79, .93, P)), end = step(.86, .97, P);
  if (P > STOPS[0]) early = true; else if (P < .2 || (ahead < -.002 && P < .35)) early = false; else if (ahead > .002) early = true;
  if (aim !== null && !glide && Math.abs(ahead) < .004) aim = null;
  const f = !early || P >= STOPS[1] ? -1 : aim !== null ? aim : clamp(Math.floor((P - STOPS[0]) / SPAN), 0, COUNT - 1);
  setCopy(P < .1 ? -1 : f >= 0 ? f : P > .93 ? 99 : -3); setToggle(P);
  const kf = calm ? 1 : 1 - Math.exp(-dt * 3.6); let sum = 0;
  focusW.forEach((v, i) => { focusW[i] += ((i === f ? 1 : 0) - v) * kf; sum += focusW[i]; });

  const th = mix(turn, 0, open), sc = mix(REST.s, .8, open);
  shoe.rotation.set(mix(REST.rx, 0, open) + mouse.sy * .1 + Math.sin(idle * .7) * .02, mix(REST.ry, 0, open) + mouse.sx * .3 * (1 - open * .7), th + Math.sin(idle * .55) * .018 * (1 - open));
  shoe.scale.setScalar(sc * Math.max(.001, clk < 1.2 ? 1.06 * (1 - Math.pow(1 - clk / 1.2, 1.7)) : 1.06 - .06 * step(1.2, 1.9, clk))); shoe.position.set(mix(REST.x, 0, open), mix(REST.y, .55, open) + Math.sin(idle * .9) * .1 * (1 - open), mix(REST.z, 0, open));
  let fx = 0, fy = 0, fz = 0, fd = 0, fs = 0;
  PARTS.forEach((p, i) => { fx += p.x * focusW[i]; });
  const mid = sum > .001 ? fx / sum : 0, push = (p, w) => clamp((p.x - mid) / GAP, -1, 1) * 2.7 * clamp(sum - w);
  if (complete) fresh = calm ? 1 : Math.min(1, fresh + dt * 1.6);
  BODY.forEach((b, i) => {
    const o = b.o = step(.06 + i * .018, .25 + i * .018, P) * (1 - step(.79 + (4 - i) * .012, .88 + (4 - i) * .012, P)), p = b.to;
    b.swing = -Math.sin(o * Math.PI) * .11 * (i - 2); b.turn = step(.06, .8, o) * Math.PI * step(0, 1, fresh);
    b.mesh.position.set(mix(b.home.x, p.x / sc, o), mix(b.home.y, p.y / sc, o), (p.z * o + Math.sin(o * Math.PI) * (2.6 - i * .5)) / sc);
    b.mesh.rotation.set(0, b.turn, b.swing); b.mesh.visible = b.turn < Math.PI / 2;
  });
  shoe.updateMatrixWorld();
  PARTS.forEach((p, i) => {
    const b = BODY[p.from], o = b.o, w = focusW[i], away = (sum - w) * .9, dir = p.flat || 0, off = push(p, w);
    fz += (p.z + 2.6) * w; fd += mix(p.d, p.dTall || p.d, tall) * w; fy += mix(p.up, p.upTall || p.up, tall) * w; fs += p.side * w;
    if (p.mesh) {
      p.mesh.visible = !b.mesh.visible;
      const e = step(.5, 1, b.turn / Math.PI), a = b.turn - Math.PI; b.mesh.getWorldPosition(V);
      p.mesh.position.set(mix(V.x, p.x + off, e), mix(V.y, p.y + (calm ? 0 : Math.sin(idle * .8 + i * 1.3) * .07), e), mix(V.z, p.z + w * 2.6 - away * 1.6, e));
      p.mesh.rotation.set(e * (.04 + mouse.sy * .14), e * (p.ry * (1 - w * .35) + mouse.sx * .3 + (calm ? 0 : Math.sin(idle * .6 + i) * .05)) + w * Math.sin(idle * .5) * .12, 0);
      p.spin.rotation.set(dir ? a : 0, dir ? 0 : a, mix(th + b.swing - dir * Math.PI / 2, dir ? mix(-dir * 1.38, mix(p.rz, -dir * 1.12, tall), w) : p.rz, e));
      p.mesh.scale.setScalar(mix(Math.min(1, b.long * sc / p.long), 1, e)); p.mat.color.set('#eef0fa').multiplyScalar(1 + w * .12 - away * .6);
    }
    const g = sheets[i], h = g.hero, so = step(.04 + i * .02, .27 + i * .02, P) * (1 - step(.78 + (COUNT - 1 - i) * .012, .9 + (COUNT - 1 - i) * .012, P));
    g.position.set(mix(h[0], p.x + .25, so) + off, mix(h[1], .25, so) - .1 * w, mix(h[2], p.z - 1.7, so) + w * .4 - away * 1.6);
    g.pm.color.setScalar(1 - away * .6);
    g.rotation.set(0, mix(h[3], p.ry * .8 + mouse.sx * .1, so) + (calm ? 0 : Math.sin(idle * .5 + i * 2) * .015), mix(0, (i % 2 ? .035 : -.03), so));
  });
  const intro = calm ? 1 : clamp((clk - 2.3) / 1.3);
  wordA.material.userData.k.value = intro * (1 - step(.13, .3, P)); wordB.material.userData.k.value = step(.87, .975, P);
  wordA.visible = wordA.material.userData.k.value > .001; wordB.visible = wordB.material.userData.k.value > .001;

  splash.scale.setScalar((1 + open * 1.5) * burst); splash.position.z = -open * 3; splash.position.y = tall * 1.3; under.position.y = -tall * 1.3; under.rotation.z = (turn - 1.08) * .8; splash.rotation.z = open * .25 + Math.sin(idle * .4) * .015; splash.visible = open < .85;
  rope.visible = open < .97; rope.position.set(open * 1.5, open * 11 + Math.sin(idle * .5) * .06, -open * 2.2); rope.scale.setScalar(1 + open * .35);
  near3.visible = open < .6; near3.scale.set((1 + open * 3) * burst, (1 + open * 3) * burst, 1);
  const pop = burst * (1 + open * .5 + end * .12 + Math.sin(end * Math.PI) * .22);
  drops.forEach((m, a) => {
    seeds[a].forEach((d, i) => {
      const q = idle * d.v; V.set(d.x * pop + Math.sin(q * .5 + d.f) * .12, d.y * pop + Math.cos(q * .6 + d.f) * .14, d.z * (1 - open * .3) - open * 2.4);
      if (V.y < FLOOR + .3) V.y = FLOOR + .3; E3.set(0, 0, d.a); Q.setFromEuler(E3); const s = d.s * burst * (1 - open * .35); SC.set(s * d.l, s, s); m.setMatrixAt(i, M4.compose(V, Q, SC));
    }); m.instanceMatrix.needsUpdate = true;
  });

  wall.material.color.setScalar(1 - sum * .62); scene.environmentIntensity = .62 - sum * .12;
  const wide = mix(heroD / 24, Math.min(2, Math.max(1, 2.1 / camera.aspect)), open), near = Math.max(close, .8 / camera.aspect);
  const intro3 = calm ? 0 : (1 - step(.1, 1, clamp(now / 3))) * REST.rise, out = clamp(1 - sum);
  const dist = (24 - end * .4) * wide * out + (fz + fd * near) * (1 - out) + intro3;
  const calmX = calm ? 0 : Math.sin(idle * .35) * .9, calmY = calm ? 0 : Math.sin(idle * .28) * .35;
  fy -= heroD * .4987 * lift * (1 - open);
  fy -= fd * near * .4987 * partLift;
  const px = mix(mouse.sx * 5.2 + calmX, mouse.sx * 1.1, open), py = mix(-mouse.sy * 2.3 + calmY, -mouse.sy * .6, open);
  const side = camera.aspect > 1.2 ? fd * near * .4987 * camera.aspect * fs : 0;
  camera.position.set(px + fx - side, .45 + py + open * .25 - sum * .25 + fy, dist);
  look.set(fx - side + px * .06, .1 + open * .2 + fy, 0); camera.lookAt(look);
  foc += ((dist - mix(1.6, mix(1.1, 0, sum) + fz, open)) - foc) * (calm ? 1 : 1 - Math.exp(-dt * 6));
  finish.uniforms.veil.value = clamp((clk - 1.15) / 2); finish.uniforms.foc.value = foc; finish.uniforms.ap.value = .62 + sum * .1; finish.uniforms.shade.value = sum; finish.uniforms.time.value = calm ? 0 : t % 10;
}

const upm = new THREE.Vector3(); let drawn = false;
function draw() {
  renderer.info.reset();
  camera.updateMatrixWorld(); V.copy(shoe.position).project(camera); finish.uniforms.mid.value.set(V.x / 2 + .5, V.y / 2 + .5); mirrorCam.copy(camera);
  mirrorCam.position.y = 2 * FLOOR - camera.position.y; upm.set(0, -1, 0); mirrorCam.up.copy(upm); mirrorCam.lookAt(look.x, 2 * FLOOR - look.y, look.z); mirrorCam.updateMatrixWorld(); mirrorCam.projectionMatrix.copy(camera.projectionMatrix); mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  mirrorMat.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
  const veil = finish.uniforms.veil.value, solo = veil <= 0 && drawn;
  if (!solo) {
  floor.visible = false; sheets.forEach(s => s.children[0].visible = false);
  renderer.shadowMap.autoUpdate = true; renderer.setRenderTarget(mirror); renderer.render(scene, mirrorCam);
  }
  floor.visible = true; sheets.forEach(s => s.children[0].visible = true);
  renderer.shadowMap.autoUpdate = solo; if (solo) camera.layers.set(1); renderer.setRenderTarget(main); renderer.render(scene, camera); camera.layers.set(0); drawn = true;
  if (veil < 1) {
    renderer.shadowMap.autoUpdate = false;
    const bg = scene.background; scene.background = null; camera.layers.set(1); renderer.setClearAlpha(0);
    renderer.setRenderTarget(mask); renderer.render(scene, camera);
    scene.background = bg; camera.layers.set(0); renderer.setClearAlpha(1);
  }
  pass(copy, half); pass(finish, null);
}

const nav = $('parts');
const range = () => $('track').offsetHeight - innerHeight;
const marks = [0, ...PARTS.map((_, i) => STOPS[0] + SPAN * (i + .5)), 1];
const toStep = p => { let i = 0; while (i < marks.length - 2 && p > marks[i + 1]) i++; return i + clamp((p - marks[i]) / (marks[i + 1] - marks[i])); };
const toP = v => { v = clamp(v, 0, marks.length - 1); const i = Math.min(marks.length - 2, Math.floor(v)); return mix(marks[i], marks[i + 1], v - i); };
const halt = () => { cancelAnimationFrame(glide); glide = 0; aim = null; };
function goto(p) {
  halt(); if (calm) { scrollTo(0, p * range()); return; }
  const from = scrollP(), gap = Math.abs(toStep(p) - toStep(from)), ms = 700 + Math.min(1500, Math.abs(p - from) * 2600); let t0 = 0;
  if (gap > 1.2) aim = p > 0 && p < 1 ? marks.indexOf(p) - 1 : -1;
  const run = t => { t0 ||= t; const k = clamp((t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2; scrollTo(0, mix(from, p, e) * range()); if (k < 1) glide = requestAnimationFrame(run); else glide = 0; };
  glide = requestAnimationFrame(run);
}
addEventListener('wheel', halt, { passive: true }); addEventListener('touchstart', halt, { passive: true }); addEventListener('keydown', e => { if (/^(Arrow|Page|Home|End)/.test(e.key)) halt(); });

const stage = $('stage'); let drag = null;
stage.addEventListener('pointerdown', e => {
  if (e.button || e.target.closest('button')) return;
  halt(); drag = { id: e.pointerId, x: e.clientX, from: toStep(scrollP()), v: 0, lx: e.clientX, lt: e.timeStamp }; stage.setPointerCapture(e.pointerId); stage.classList.add('drag');
});
stage.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dt = Math.max(1, e.timeStamp - drag.lt); drag.v = mix(drag.v, (e.clientX - drag.lx) / dt, .4); drag.lx = e.clientX; drag.lt = e.timeStamp;
  scrollTo(0, toP(drag.from - (e.clientX - drag.x) / (innerWidth * .42)) * range());
});
const drop = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag, moved = (d.x - e.clientX) / (innerWidth * .42), flick = e.timeStamp - d.lt < 80 ? -d.v : 0; drag = null; stage.classList.remove('drag');
  if (Math.abs(e.clientX - d.x) < 6) return;
  const now = d.from + moved, dir = Math.sign(moved);
  let to = Math.abs(flick) > .35 && Math.sign(flick) === dir ? (dir > 0 ? Math.floor(now + .999) : Math.ceil(now - .999)) : dir > 0 ? Math.floor(now + .8) : Math.ceil(now - .8);
  goto(marks[clamp(to, 0, marks.length - 1)]);
};
stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop);

PARTS.forEach((p, i) => { const b = document.createElement('button'); b.textContent = p.label; b.onclick = () => goto(marks[i + 1]); nav.append(b); });
let mode = '';
$('build').onclick = () => goto(mode === 'open' ? 1 : marks[1]);
function setToggle(p) {
  const m = p < .1 ? 'start' : p > .93 ? 'end' : 'open'; if (m === mode) return; mode = m;
  $('build').textContent = m === 'open' ? 'Put it together' : 'Take it apart';
}
function setCopy(i) {
  if (i === active) return; active = i;
  const show = (id, on) => { const e = $(id); e.hidden = false; e.classList.toggle('on', on); };
  if (i >= 0 && i < COUNT) { $('name').textContent = PARTS[i].label; $('text').textContent = PARTS[i].text; }
  show('intro', i === -1); show('part', i >= 0 && i < COUNT); show('outro', i === 99);
  [...nav.children].forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
}

let lastP = 0, last = 0, slow = 0, frames = 0;
function loop(ms) {
  const t = ms / 1000, raw = t - last, dt = Math.min(.05, raw); last = t;
  const held = clk < END; clk += dt * (held && scrollP() > .02 ? 6 : 1);
  if (held && clk >= END) { document.documentElement.classList.add('drawn'); mask.dispose(); }
  if (raw < .2 && clk > 1.3) { slow += raw; const lot = clk < END ? 12 : 50; if (++frames >= lot) { const f = slow / frames, low = f > .03 && clk > END + 1 ? .8 : 1; if (f > .02 && quality > low && !glide && Math.abs(scrollP() - P) < .002) { quality = Math.max(low, quality * .85); resize(); } slow = frames = 0; } }
  pose(t, dt); draw(); lastP = scrollP(); requestAnimationFrame(loop);
}
function refit() {
  const spot = lastP; resize(); if (Math.abs(scrollP() - spot) > .002) { halt(); scrollTo(0, spot * range()); }
}

const loaded = new Promise(r => { manager.onLoad = r; });
const LAYERS = { body: [1560, 568, 196, 72], suede: [1632, 616, 205, 78], front: [1536, 1856, 193, 233], laces: [1576, 1536, 198, 193], base: [1560, 296, 196, 38] };
const meta = {sole:{x:228,y:252,w:392,h:1604,gw:99,gh:402},shell:{x:468,y:176,w:488,h:1620,gw:123,gh:406},tongue:{x:460,y:644,w:552,h:1004,gw:139,gh:252},upper:{x:236,y:180,w:512,h:1668,gw:129,gh:418},toe:{x:232,y:1160,w:504,h:724,gw:127,gh:182}};
await Promise.all(BODY.map(p => makePart(p, meta)));
BODY.forEach(b => { b.long = meta[b.id].h / U; });
await loaded;
resize(); pose(0, .016); await renderer.compileAsync(scene, camera); draw();
await finished();
if (calm || scrollP() > .02) { clk = END; pose(0, .016); draw(); document.documentElement.classList.add('drawn'); }
document.documentElement.classList.add('ready');
lastP = scrollP(); requestAnimationFrame(loop);
new ResizeObserver(refit).observe($('stage'));
document.fonts.ready.then(refit);
if (frame().tall === 1) later.splice(0).forEach(f => f());
ready().then(() => later.forEach(f => f()));
for (const p of PARTS.map(p => makeLayer(p))) await p;
complete = true;
