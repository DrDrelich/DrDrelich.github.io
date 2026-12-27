import * as THREE from 'three';

const PARTS = [
  { id: 'upper', tag: 'nylon', label: 'Nylon', text: 'Thin, shiny and creased like a windbreaker,\nwith three fuzzy black stripes sewn on top.', x: -8.1, y: .35, z: .9, ry: .34, d: 14.6, up: .3 },
  { id: 'toe', tag: 'suede', label: 'Suede', text: 'Hairy side out. One black whip stitch holds it\nin place, and nobody tried to hide it.', x: -4.05, y: 0, z: 2.2, ry: .3, d: 9, up: .15 },
  { id: 'shell', tag: 'leather', label: 'Leather', text: 'Smooth and grey. It wraps the heel\nand folds over the padded collar.', x: 0, y: .3, z: 0, ry: -.1, d: 10.4, up: 1.5 },
  { id: 'tongue', tag: 'rope', label: 'Rope', text: 'Speckled cord, laced corner to corner across\na tongue with its yellow filling on show.', x: 4.05, y: .2, z: 2, ry: -.32, d: 10.6, up: .25 },
  { id: 'sole', tag: 'foam', label: 'Foam', text: 'A pale layer on a dark base, low and flat. Everything above it is sewn to fit.', x: 8.1, y: .35, z: .7, ry: -.36, d: 14.6, up: .3 }
];
const FLOOR = -5.1, WALL = -8.5, U = 200, CX = 620, CY = 1030;
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
const loader = new THREE.TextureLoader(manager);
const tex = (name, srgb, repeat) => {
  const t = loader.load(`assets/${name}.webp`);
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
scene.add(key, key.target, rim);

const wall = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), new THREE.MeshStandardMaterial({ map: tex('wall', 1), normalMap: tex('wall-n'), roughness: .9, envMapIntensity: .6 }));
wall.position.set(0, FLOOR + 13, WALL); wall.receiveShadow = true; scene.add(wall);

function word(name, color) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .55, map: tex(name), normalMap: wall.material.normalMap, alphaTest: .5, alphaToCoverage: true });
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
const wordA = word('wordA', '#0e0e10'), wordB = word('wordB', '#f0b320');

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
  for (const b of [false, true]) { const k = new THREE.Mesh(build(b), mat); k.castShadow = k.receiveShadow = true; g.add(k); }
  shoe.add(g);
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
  const pm = new THREE.MeshStandardMaterial({ map: tex('tag-' + p.tag, 1), roughness: .42, alphaTest: .5, alphaToCoverage: true, side: THREE.DoubleSide, envMapIntensity: .9 });
  const paint = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH), pm); paint.position.z = GT / 2 + .035; paint.castShadow = true; paint.receiveShadow = true;
  g.add(glass, paint); scene.add(g);
  const hero = [[-10.2, .4, -1.6, 1.02], [-8.1, .1, -4.6, .8], [8.3, .2, -4.9, -.78], [10.1, .1, -2.2, -.98], [11.4, .3, 1.4, -1.1]][i];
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
splash.add(
  ribbon([[-6.9, -2.1, -1], [-5.4, -3.3, .8], [-2.6, -3.5, 2], [.6, -3.3, 1.7], [3, -3.6, .4], [5.2, -2.9, -1]], .36, INK[0]),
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
const copy = new THREE.ShaderMaterial({ uniforms: { t: { value: main.texture } }, vertexShader: vs, fragmentShader: 'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(12.)),1.);}', depthTest: false });
const finish = new THREE.ShaderMaterial({
  uniforms: { t: { value: main.texture }, h: { value: half.texture }, d: { value: main.depthTexture }, px: { value: new THREE.Vector2() }, foc: { value: 24 }, ap: { value: 1 }, time: { value: 0 }, shade: { value: 0 }, nf: { value: new THREE.Vector2(1, 160) } },
  vertexShader: vs, depthTest: false,
  fragmentShader: `uniform sampler2D t,h,d;uniform vec2 px,nf;uniform float foc,ap,time,shade;varying vec2 u;
  float dist(vec2 p){float z=texture2D(d,p).r;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
  float coc(float z){return clamp((z-foc)/z*ap*34.,-14.,13.);}
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){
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
    gl_FragColor=vec4(col,1.);}`
});
const pass = (m, target) => { fsQuad.material = m; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); };

let quality = 1, ratio = 0, tall = 0, heroD = 24, turn = 1.08;
function resize() {
  const w = $('stage').clientWidth, h = $('stage').clientHeight;
  if (ratio !== devicePixelRatio) { ratio = devicePixelRatio; quality = Math.min(ratio, 1.3); }
  renderer.setPixelRatio(quality); renderer.setSize(w, h, false);
  const W = Math.round(w * quality), H = Math.round(h * quality);
  main.setSize(W, H); half.setSize(W >> 1, H >> 1); mirror.setSize(W >> 1, H >> 1);
  finish.uniforms.px.value.set(1 / W, 1 / H); const a = camera.aspect = w / h; camera.updateProjectionMatrix();
  tall = clamp((1.45 - a) / .75); turn = mix(1.08, .5, tall);
  heroD = Math.max(mix(24, 32, tall), (9 * Math.sin(turn) + 4 * Math.cos(turn) + 1.1) / (.4987 * a));
  const seen = .4987 * (heroD - WALL) * a, size = Math.min(1, seen * .94 / 22.6);
  for (const m of [wordA, wordB]) { m.scale.setScalar(size); m.position.y = mix(.95, .4987 * (heroD - WALL) * .4 - 12.71 * size * .5 - 1.3, tall); }
  wall.scale.x = Math.max(1, .4987 * (heroD - WALL) * a * 1.25 / 46);
}

const STOPS = [.36, .77], SPAN = (STOPS[1] - STOPS[0]) / 5;
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
if (!calm) addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; });
const scrollP = () => clamp(scrollY / ($('track').offsetHeight - innerHeight));
let skip = false, P = scrollP(), born = 0, active = -2, foc = 24;
const focusW = PARTS.map(() => 0), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3(), look = new THREE.Vector3();

function pose(t, dt) {
  const target = scrollP(), k = calm ? 1 : 1 - Math.exp(-dt * 5.5); P += (target - P) * k;
  mouse.sx += (mouse.x - mouse.sx) * (1 - Math.exp(-dt * 4)); mouse.sy += (mouse.y - mouse.sy) * (1 - Math.exp(-dt * 4));
  const idle = calm ? 0 : t, open = step(.06, .32, P) * (1 - step(.79, .93, P)), end = step(.86, .97, P);
  const f = !skip && P > STOPS[0] && P < STOPS[1] ? Math.min(4, Math.floor((P - STOPS[0]) / SPAN)) : -1;
  setCopy(P < .1 ? -1 : f >= 0 ? f : P > .93 ? 9 : -3); setToggle(P);
  const kf = calm ? 1 : 1 - Math.exp(-dt * 3.6); let sum = 0;
  focusW.forEach((v, i) => { focusW[i] += ((i === f ? 1 : 0) - v) * kf; sum += focusW[i]; });

  const th = mix(turn, 0, open), sc = mix(1.06, .8, open);
  shoe.rotation.set(mix(-.12, 0, open) + mouse.sy * .1 + Math.sin(idle * .7) * .02, mix(.16, 0, open) + mouse.sx * .3 * (1 - open * .7), th + Math.sin(idle * .55) * .018 * (1 - open));
  shoe.scale.setScalar(sc); shoe.position.set(mix(.1, 0, open), mix(-.25, .55, open) + Math.sin(idle * .9) * .1 * (1 - open), mix(1.2, 0, open));
  let fx = 0, fy = 0, fz = 0, fd = 0;
  PARTS.forEach((p, i) => {
    const o = step(.06 + i * .018, .25 + i * .018, P) * (1 - step(.79 + (4 - i) * .012, .88 + (4 - i) * .012, P)), w = focusW[i], away = (sum - w) * .9;
    const lift = Math.sin(o * Math.PI) * (2.6 - i * .5);
    p.mesh.position.set(mix(p.home.x, p.x / sc, o), mix(p.home.y, p.y / sc, o) + (calm ? 0 : Math.sin(idle * .8 + i * 1.3) * .07 * o), (p.z * o + lift + w * 3.4 - away * .8) / sc);
    p.mesh.rotation.set(o * (.05 + mouse.sy * .14), o * (p.ry * (1 - w * .35) + mouse.sx * .3 + (calm ? 0 : Math.sin(idle * .6 + i) * .05)) + w * Math.sin(idle * .5) * .16, -Math.sin(o * Math.PI) * .22 * (i - 2) * .5);
    const tone = 1 + w * .3 - away * .55; p.mat.color.set('#eef0fa').multiplyScalar(tone);
    fx += p.x * w; fz += (p.z + 3.4) * w; fd += p.d * w; fy += (p.up || 0) * w;
    const g = sheets[i], h = g.hero, so = step(.04 + i * .02, .27 + i * .02, P) * (1 - step(.78 + (4 - i) * .012, .9 + (4 - i) * .012, P));
    g.position.set(mix(h[0], p.x + .25, so), mix(h[1], .25, so) - .1 * w, mix(h[2], p.z - 1.7, so) + w * 1.6 - away * 1.2);
    g.pm.color.setScalar(1 - away * .6);
    g.rotation.set(0, mix(h[3], p.ry * .8 + mouse.sx * .1, so) + (calm ? 0 : Math.sin(idle * .5 + i * 2) * .015), mix(0, (i % 2 ? .035 : -.03), so));
  });
  const intro = calm ? 1 : clamp((t - born) / 1.7);
  wordA.material.userData.k.value = intro * (1 - step(.13, .3, P)); wordB.material.userData.k.value = step(.87, .975, P);
  wordA.visible = wordA.material.userData.k.value > .001; wordB.visible = wordB.material.userData.k.value > .001;

  splash.scale.setScalar(1 + open * 1.5); splash.position.z = -open * 3; splash.position.y = tall * 1.3; splash.rotation.z = open * .25 + Math.sin(idle * .4) * .015; splash.visible = open < .85;
  rope.visible = open < .97; rope.position.set(open * 1.5, open * 11 + Math.sin(idle * .5) * .06, -open * 2.2); rope.scale.setScalar(1 + open * .35);
  near3.visible = open < .6; near3.scale.set(1 + open * 3, 1 + open * 3, 1);
  const pop = 1 + open * .5 + end * .12 + Math.sin(end * Math.PI) * .22;
  drops.forEach((m, a) => {
    seeds[a].forEach((d, i) => {
      const q = idle * d.v; V.set(d.x * pop + Math.sin(q * .5 + d.f) * .12, d.y * pop + Math.cos(q * .6 + d.f) * .14, d.z * (1 - open * .3) - open * 2.4);
      if (V.y < FLOOR + .3) V.y = FLOOR + .3; E3.set(0, 0, d.a); Q.setFromEuler(E3); const s = d.s * (1 - open * .35); SC.set(s * d.l, s, s); m.setMatrixAt(i, M4.compose(V, Q, SC));
    }); m.instanceMatrix.needsUpdate = true;
  });

  wall.material.color.setScalar(1 - sum * .62); scene.environmentIntensity = .62 - sum * .12;
  const wide = mix(heroD / 24, Math.min(2, Math.max(1, 1.62 / camera.aspect)), open), near = Math.max(1 + tall * .75, .8 / camera.aspect);
  const intro3 = calm ? 0 : (1 - step(0, 1, clamp((t - born) / 2.6))) * 5, out = clamp(1 - sum);
  const dist = (24 - end * .4) * wide * out + (fz + fd * near) * (1 - out) + intro3;
  const calmX = calm ? 0 : Math.sin(idle * .35) * .9, calmY = calm ? 0 : Math.cos(idle * .28) * .35;
  fy -= heroD * .4987 * .1 * tall * (1 - open);
  fy -= fd * near * .4987 * .1 * tall;
  const px = mix(mouse.sx * 5.2 + calmX, mouse.sx * 1.1, open), py = mix(-mouse.sy * 2.3 + calmY, -mouse.sy * .6, open);
  const side = camera.aspect > 1.2 ? fd * .4987 * camera.aspect * .06 : 0;
  camera.position.set(px + fx - side, .45 + py + open * .25 - sum * .25 + fy, dist);
  look.set(fx - side + px * .06, .1 + open * .2 + fy, 0); camera.lookAt(look);
  foc += ((dist - mix(1.6, mix(1.1, 0, sum) + fz, open)) - foc) * (calm ? 1 : 1 - Math.exp(-dt * 6));
  finish.uniforms.foc.value = foc; finish.uniforms.ap.value = .62 + sum * .1; finish.uniforms.shade.value = sum; finish.uniforms.time.value = calm ? 0 : t % 10;
}

const upm = new THREE.Vector3();
function draw() {
  renderer.info.reset();
  camera.updateMatrixWorld(); mirrorCam.copy(camera);
  mirrorCam.position.y = 2 * FLOOR - camera.position.y; upm.set(0, -1, 0); mirrorCam.up.copy(upm); mirrorCam.lookAt(look.x, 2 * FLOOR - look.y, look.z); mirrorCam.updateMatrixWorld(); mirrorCam.projectionMatrix.copy(camera.projectionMatrix); mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  mirrorMat.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
  floor.visible = false; sheets.forEach(s => s.children[0].visible = false);
  renderer.shadowMap.autoUpdate = true; renderer.setRenderTarget(mirror); renderer.render(scene, mirrorCam);
  floor.visible = true; sheets.forEach(s => s.children[0].visible = true);
  renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(main); renderer.render(scene, camera);
  pass(copy, half); pass(finish, null);
}

const nav = $('parts');
const range = () => $('track').offsetHeight - innerHeight;
const marks = [0, ...PARTS.map((_, i) => STOPS[0] + SPAN * (i + .5)), 1];
const toStep = p => { let i = 0; while (i < marks.length - 2 && p > marks[i + 1]) i++; return i + clamp((p - marks[i]) / (marks[i + 1] - marks[i])); };
const toP = v => { v = clamp(v, 0, marks.length - 1); const i = Math.min(marks.length - 2, Math.floor(v)); return mix(marks[i], marks[i + 1], v - i); };
let glide = 0;
const halt = () => { cancelAnimationFrame(glide); glide = 0; skip = false; };
function goto(p) {
  halt(); if (calm) { scrollTo(0, p * range()); return; }
  const from = scrollP(), gap = Math.abs(toStep(p) - toStep(from)), ms = 700 + Math.min(1500, Math.abs(p - from) * 2600); let t0 = 0;
  skip = gap > 1.2;
  const run = t => { t0 ||= t; const k = clamp((t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2; scrollTo(0, mix(from, p, e) * range()); if (k < 1) glide = requestAnimationFrame(run); else { glide = 0; skip = false; } };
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
  if (i >= 0 && i < 5) { $('name').textContent = PARTS[i].label; $('text').textContent = PARTS[i].text; }
  show('intro', i === -1); show('part', i >= 0 && i < 5); show('outro', i === 9);
  [...nav.children].forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
}

let lastP = 0, last = 0, slow = 0, frames = 0;
function loop(ms) {
  const t = ms / 1000, raw = t - last, dt = Math.min(.05, raw); last = t;
  if (!born) born = t;
  if (raw < .2 && t - born > 2) { slow += raw; if (++frames === 50) { const f = slow / 50, low = f > .03 ? .8 : 1; if (f > .02 && quality > low) { quality = Math.max(low, quality * .85); resize(); } slow = frames = 0; } }
  pose(t, dt); draw(); lastP = scrollP(); requestAnimationFrame(loop);
}
function refit() {
  const spot = lastP; resize(); if (Math.abs(scrollP() - spot) > .002) { halt(); scrollTo(0, spot * range()); }
}

const loaded = new Promise(r => { manager.onLoad = r; });
const meta = await (await fetch('assets/parts.json')).json();
await Promise.all(PARTS.map(p => makePart(p, meta)));
await loaded;
resize(); pose(0, .016); await renderer.compileAsync(scene, camera); draw();
document.documentElement.classList.add('ready');
requestAnimationFrame(loop);
new ResizeObserver(refit).observe($('stage'));
