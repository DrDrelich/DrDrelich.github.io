// Curtain opening, screen 1 (prototype). The page opens behind two closed blue velvet curtains,
// seen from close up; the crystal ball waits far behind them, still small (js/app.js pushes it
// back while window.CB_CURTAINS is active). Each curtain carries one gold handle on its leading
// edge. Pulling a handle draws the curtain aside like real cloth: every curtain is a sheet of
// particles (Verlet) hanging from rings on a rail, and the handle holds the leading edge like a
// tieback ring the cloth can slide through, so the top stays gathered at the rail while the middle
// is drawn aside. Once one curtain is a quarter open, the other starts opening on its own and
// keeps pace with it. ?nocurtains skips the whole thing.
//
// Screen 2: once the curtains are fully open, js/app.js brings the ball forward and the page in, and
// draws this canvas inside its own 3D scene, between the backdrop and the ball (api.toScene,
// api.drawScene). From then on the colours here are written so that the scene's tone mapping and the
// lens vignette over it give back exactly what the curtains looked like on top. The handles go at
// that moment (even from a hand still holding one), and both curtains close by themselves behind
// the ball, but only as far as the stage backdrop's own side curtains hang (app.js hides those
// while the opening runs and tells us every frame where they are, api.park): the tiebacks let go,
// the rings run along the rail, each curtain hangs straight with its edge on the side curtain's
// edge, settles, and the backdrop's curtains take over (api.cover goes to 0 under ours, then ours
// dissolve). Then everything here goes away (cb:curtains-done).
(function () {
  'use strict';

  if (/[?&]nocurtains\b/.test(location.search)) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'curtain-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // Cloth and motion.
  const STEP = 1 / 120;          // fixed simulation step, seconds
  const ITER = 12;               // constraint passes per step
  const GRAVITY = 7;             // px/s² per px of screen height
  const DAMP = 0.993;            // air drag on every particle per step
  const BREEZE = 0.012;          // a faint draught keeps the cloth alive, px/s² per px of height
  const RING_W = 0.22;           // share of a correction a ring takes: friction on the rail
  const MIN_GAP = 0.14;          // closest two neighbouring columns may come (share of rest spacing)
  const BODY_GAP = 0.6;          // gathered tighter than this, the fabric pushes its folds apart
  const BODY_K = 0.05;
  const FOLLOW_FROM = 0.25;      // the other curtain joins in past a quarter of the way
  const DRAG_EASE = 22;          // how closely the handle keeps up with the pointer, 1/s
  const FOLLOW_EASE = 6.5;       // the following curtain is looser, 1/s
  // Nobody has done anything yet: a curtain parts by a quarter on its own and falls back, the right
  // one first, then the left, the right, and so on, until the visitor does anything at all.
  const HINT_FIRST = 3;          // seconds on screen before the first one
  const HINT_AFTER = 5;          // seconds between one hint ending and the next
  const HINT_OPEN = 0.25;        // how far it parts (share of the way open)
  // Let go of a handle with the curtain at least this far open and it finishes opening by itself.
  const AUTO_FINISH = 0.85;
  const HINT_RISE = 0.95, HINT_HOLD = 0.5, HINT_FALL = 1.15;
  // Screen 2: behind the ball the curtains close by themselves into the place of the stage's own side
  // curtains, straighten, and hand over to them.
  const CLOSE_DELAY = 0.45;      // seconds after the page starts coming in
  const PLATE_OUT = 0.4;         // the handles fade out over this, from the same moment
  const CLOSE_TIME = 1.9;        // the closing itself
  const PARK_DAMP = 0.95;        // towards the end the cloth comes to rest (air drag per step)
  const COVER_FROM = 0.8, COVER_TO = 1.0;   // the stage's own curtains come back under ours, in shares of CLOSE_TIME
  const FADE_FROM = 1.0, FADE_TO = 1.45;    // then ours dissolve into them

  let curtains = [];
  const loaderEl = document.getElementById('loader');
  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const hint = { state: reduceMotion ? 'off' : 'wait', idle: 0, t: 0, count: 0, idx: 1 };
  const outro = { state: 'off', t: 0, wait: 0, e: 0, damp: DAMP, flat: 0, fade: 1, plateFade: 1 };
  // Where the stage's own side curtains hang (api.park, from app.js): the inner edge of each, left
  // first, as a line through two points in CSS px ({x0, y0, x1, y1}). Without it the curtains close
  // all the way, as they used to.
  let parkLines = null;
  const api = {
    active: true, opened: false, progress: [0, 0], canvas, layer: 'front', finished: false,
    // How much of the stage's own side curtains app.js should keep hidden (1 until ours stand in their place).
    cover: 1,
    cancel, toScene, drawScene, park: (lines) => { parkLines = lines; }, parkLines: () => parkLines,
    hintState: () => hint.state, hintCount: () => hint.count, hintCurtain: () => hint.idx, hintIdle: () => hint.idle, tipShown: () => tip.shown,
    outroState: () => outro.state
  };
  window.CB_CURTAINS = api;
  document.documentElement.classList.add('cb-curtains');
  document.body.appendChild(canvas);

  // ---- GL -------------------------------------------------------------------------------------
  const VS = `#version 300 es
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aUV;
layout(location = 2) in float aK;
layout(location = 3) in float aEdge;
uniform vec2 uRes;
out vec2 vUV;
out float vK;
out float vEdge;
out float vY;
out vec2 vPx;
void main() {
  vUV = aUV;
  vK = aK;
  vEdge = aEdge;
  vY = aPos.y / uRes.y;
  vPx = aPos;
  vec2 p = aPos / uRes * 2.0 - 1.0;
  gl_Position = vec4(p.x, -p.y, 0.0, 1.0);
}`;

  // Velvet: rounded vertical pleats whose depth grows as the cloth is gathered, a key light from
  // above the stage, sheen on the steep flanks, darker valleys, a fine nap. The leading edge
  // catches the light that leaks through the seam, and the stage light once the curtain opens.
  // In the scene the page lays .lens-vignette (css) over the 3D canvas, and the 3D canvas tone-maps
  // what it draws (ACES filmic, exposure 1.12, js/engine.js). sceneEncode undoes both, so a colour
  // that would show as s on top of the page shows as s from inside the scene too. The result is
  // stored a quarter as bright (app.js multiplies it back) and kept under the bloom threshold.
  const SCENE_GLSL = `
uniform float uScene;
uniform vec2 uRes;
vec3 toLin(vec3 c) { return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, vec3(lessThanEqual(c, vec3(0.04045)))); }
vec3 toSrgb(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
vec4 vignetteAt(vec2 px) {
  float r = length((px - vec2(0.5, 0.48) * uRes) / (vec2(0.75, 0.70) * uRes));
  vec4 a = vec4(vec3(45.0, 130.0, 255.0) / 255.0 * 0.03, 0.03);
  vec4 b = vec4(vec3(10.0, 12.0, 16.0) / 255.0 * 0.25, 0.25);
  vec4 c = vec4(vec3(5.0, 6.0, 8.0) / 255.0 * 0.68, 0.68);
  return r < 0.68 ? mix(a, b, r / 0.68) : mix(b, c, clamp((r - 0.68) / 0.32, 0.0, 1.0));
}
vec3 sceneEncode(vec3 s, vec2 px) {
  vec4 vg = vignetteAt(px);
  vec3 under = clamp((s - vg.rgb) / (1.0 - vg.a), 0.0, 1.0);
  vec3 y = mat3(vec3(0.643038, 0.059269, 0.005962), vec3(0.311187, 0.931436, 0.063929), vec3(0.045775, 0.009295, 0.930118)) * toLin(under);
  y = clamp(y, 0.0, 1.0 / 0.983729 - 0.001);
  vec3 A = 1.0 - y * 0.983729, B = 0.0245786 - y * 0.4329510, C = -(0.000090537 + y * 0.238081);
  vec3 v = (-B + sqrt(B * B - 4.0 * A * C)) / (2.0 * A);
  vec3 L = max(mat3(vec3(1.764741, -0.147028, -0.036337), vec3(-0.675778, 1.160252, -0.162436), vec3(-0.088963, -0.013224, 1.198773)) * v / (1.12 / 0.6), 0.0);
  float lum = dot(L, vec3(0.299, 0.587, 0.114));
  if (lum > 0.8) L *= 0.8 / lum;
  return toSrgb(min(L / 4.0, 1.0));
}`;

  const FS = `#version 300 es
precision highp float;
in vec2 vUV;
in float vK;
in float vEdge;
in float vY;
in vec2 vPx;
uniform float uPleats;
uniform float uSeed;
uniform float uSeam;
uniform float uOpen;
uniform float uFlat;
uniform float uFade;
uniform float uSoft;
uniform float uSoftPx;
out vec4 outColor;
${SCENE_GLSL}
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  float u = vUV.x, v = vUV.y;
  float ph = u * uPleats
    + 0.2 * sin(u * 11.0 + uSeed)
    + 0.08 * sin(v * 3.1 + u * 5.0 + uSeed * 1.7)
    + 0.28 * (vnoise(vec2(u * 4.0 + uSeed, v * 1.4)) - 0.5);
  float a = 6.2831853 * ph;
  float depth = (0.55 + 1.35 * vK) * (1.0 - 0.8 * uFlat);
  vec3 n = normalize(vec3(sin(a) * depth, 0.0, 1.0));
  vec3 L = normalize(vec3(0.38, 0.42, 0.82));
  float diff = max(dot(n, L), 0.0);
  float crest = 0.5 + 0.5 * cos(a);
  float ao = mix(1.0, mix(0.32, 1.0, crest), clamp(depth * 0.55, 0.0, 1.0));
  float sheen = pow(1.0 - n.z, 1.5);
  vec3 col = vec3(0.010, 0.030, 0.085)
    + vec3(0.050, 0.150, 0.360) * diff * ao
    + vec3(0.32, 0.62, 1.00) * pow(diff, 10.0) * 0.26 * ao
    + vec3(0.22, 0.52, 1.00) * sheen * 0.24 * ao;
  float fall = mix(0.5, 1.06, smoothstep(1.05, 0.2, vY)) * mix(0.62, 1.0, smoothstep(-0.04, 0.14, vY));
  col *= mix(fall, 0.93, uFlat);
  col *= 0.9 + 0.1 * vnoise(vec2(u * uPleats * 24.0, v * 5.0));
  float edge = smoothstep(0.955, 1.0, u);
  col += vec3(0.18, 0.48, 1.0) * edge * (0.55 * uSeam + 0.45 * uOpen) * (1.0 - uFlat) * smoothstep(0.02, 0.3, vY) * smoothstep(1.02, 0.7, vY);
  col *= mix(1.0, 0.5, smoothstep(0.986, 1.0, v));
  // Straightening out into the stage: the folds relax, the light evens out from top to bottom and the
  // cloth sinks to the dark navy of the backdrop's own side curtains, which take over from it.
  col = mix(col, col * vec3(0.15, 0.24, 0.3), uFlat);
  if (uScene > 0.5) col = sceneEncode(col, vPx);
  // Hanging at the side of the stage, the leading edge thins out into the backdrop over the width the
  // backdrop's own side curtains melt into it (vEdge: px from the leading edge), not a sharp cut.
  float alpha = uFade * mix(1.0, smoothstep(0.0, uSoftPx, vEdge), uSoft);
  outColor = vec4(col * alpha, alpha);
}`;

  // The gold plates, drawn here only once the curtains are inside the scene (before that the page's
  // own .curtain-handle__plate shows them): the same plate, painted into a sprite.
  const PLATE_VS = `#version 300 es
layout(location = 0) in vec2 aCorner;
uniform vec2 uRes;
uniform vec2 uCenter;
uniform vec2 uSize;
uniform float uAng;
out vec2 vUV;
out vec2 vPx;
void main() {
  vec2 l = aCorner * uSize;
  float c = cos(uAng), s = sin(uAng);
  vec2 p = uCenter + vec2(l.x * c - l.y * s, l.x * s + l.y * c);
  vPx = p;
  vUV = aCorner + 0.5;
  vec2 n = p / uRes * 2.0 - 1.0;
  gl_Position = vec4(n.x, -n.y, 0.0, 1.0);
}`;
  const PLATE_FS = `#version 300 es
precision highp float;
in vec2 vUV;
in vec2 vPx;
uniform sampler2D uTex;
uniform float uBright;
uniform float uFade;
out vec4 outColor;
${SCENE_GLSL}
void main() {
  vec4 t = texture(uTex, vUV);
  if (t.a < 0.002) discard;
  vec3 col = min(t.rgb / t.a * uBright, 1.0);
  if (uScene > 0.5) col = sceneEncode(col, vPx);
  float a = t.a * uFade;
  outColor = vec4(col * a, a);
}`;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function link(vs, fs) {
    const pr = gl.createProgram();
    gl.attachShader(pr, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(pr, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    return pr;
  }
  let prog, plateProg;
  try {
    prog = link(VS, FS);
    plateProg = link(PLATE_VS, PLATE_FS);
  } catch (err) {
    console.error(err);
    cancel();
    return;
  }
  const U = {}, PU = {};
  ['uRes', 'uPleats', 'uSeed', 'uSeam', 'uOpen', 'uFlat', 'uFade', 'uScene', 'uSoft', 'uSoftPx'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
  ['uRes', 'uCenter', 'uSize', 'uAng', 'uTex', 'uBright', 'uFade', 'uScene'].forEach((n) => { PU[n] = gl.getUniformLocation(plateProg, n); });

  const plateVao = gl.createVertexArray();
  gl.bindVertexArray(plateVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  const plateTex = gl.createTexture();
  let plate = null;

  // ---- Curtains -------------------------------------------------------------------------------
  // Each curtain is simulated in its own frame: s runs from its outer screen edge towards the middle
  // of the screen, so the left and the right curtain share all the code (side +1 is the left one).
  curtains = [makeCurtain(1), makeCurtain(-1)];
  let W = 0, H = 0, dpr = 1;
  let layout = null;

  function makeCurtain(side) {
    const c = {
      side, C: 0, R: 0, x: null, y: null, ox: null, oy: null, k: null,
      restDx: 0, restDy: 0, closedS: 0, openS: 0,
      hs: 0, hy: 0, ts: 0, ty: 0, seg: 0,
      mode: 'rest', target: 0, a0: 0, b0: 0, p: 0, ang: 0, pointerId: null, grabDs: 0, grabDy: 0, hover: false, px: 0,
      seed: Math.random() * 10,
      vao: gl.createVertexArray(), pos: gl.createBuffer(), uv: gl.createBuffer(), kb: gl.createBuffer(), eb: gl.createBuffer(), ibo: gl.createBuffer(),
      posData: null, count: 0, handleEl: null
    };
    c.handleEl = makeHandle(c);
    return c;
  }

  function makeHandle(c) {
    const el = document.createElement('div');
    el.className = 'curtain-handle';
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', c.side > 0 ? 'Pull the left curtain open' : 'Pull the right curtain open');
    const plate = document.createElement('span');
    plate.className = 'curtain-handle__plate';
    el.appendChild(plate);
    document.body.appendChild(el);

    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (outro.state !== 'off') return;
      e.preventDefault();
      userTookOver(c);
      anchorPair(c);
      c.mode = 'drag';
      c.pointerId = e.pointerId;
      c.grabDs = c.hs - toLocal(c, e.clientX);
      c.grabDy = c.hy - e.clientY;
      c.ts = c.hs;
      c.ty = c.hy;
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
      el.classList.add('is-dragging');
    });
    el.addEventListener('pointermove', (e) => {
      if (c.mode !== 'drag' || e.pointerId !== c.pointerId) return;
      c.ts = clamp(toLocal(c, e.clientX) + c.grabDs, c.openS, c.closedS);
      c.ty = clamp(e.clientY + c.grabDy, H * 0.3, H * 0.72);
    });
    const release = (e) => {
      if (c.mode !== 'drag' || (e && e.pointerId !== c.pointerId)) return;
      const pLet = Math.max(c.p, clamp((c.closedS - c.ts) / (c.closedS - c.openS), 0, 1));
      if (pLet >= AUTO_FINISH && outro.state === 'off') {
        c.mode = 'auto';
        c.target = 1;
      } else {
        c.mode = 'settle';
      }
      c.pointerId = null;
      el.classList.remove('is-dragging');
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('pointerenter', () => { c.hover = true; });
    el.addEventListener('pointerleave', () => { c.hover = false; });
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (outro.state !== 'off') return;
      e.preventDefault();
      userTookOver(c);
      anchorPair(c);
      c.mode = 'auto';
      c.target = c.p > 0.5 ? 0 : 1;
    });
    return el;
  }

  const toLocal = (c, clientX) => (c.side > 0 ? clientX : W - clientX);

  function computeLayout() {
    const overlap = 6;
    const s0 = -Math.max(8, W * 0.02);
    const y0 = -H * 0.06, y1 = H * 1.05;
    const Lw = W / 2 + overlap - s0;
    return {
      s0, y0, y1, Lw,
      C: clamp(Math.round(Lw / 20), 14, 32),
      R: clamp(Math.round((y1 - y0) / 30), 18, 34),
      pleats: clamp(Math.round(Lw / 68), 5, 12)
    };
  }

  function build(c, progress) {
    const L = layout;
    const C = L.C, R = L.R, C1 = C + 1, n = C1 * (R + 1);
    c.C = C;
    c.R = R;
    c.restDx = L.Lw / C;
    c.restDy = (L.y1 - L.y0) / R;
    c.x = new Float32Array(n);
    c.y = new Float32Array(n);
    c.ox = new Float32Array(n);
    c.oy = new Float32Array(n);
    c.k = new Float32Array(n);
    c.edge = new Float32Array(n);
    for (let r = 0; r <= R; r++) {
      for (let col = 0; col <= C; col++) {
        const i = r * C1 + col;
        c.x[i] = c.ox[i] = L.s0 + col * c.restDx;
        c.y[i] = c.oy[i] = L.y0 + r * c.restDy;
      }
    }
    c.closedS = L.s0 + L.Lw;
    c.openS = L.s0 + Math.max(MIN_GAP * L.Lw + 26, W * 0.1);
    c.hs = c.ts = lerp(c.closedS, c.openS, progress);
    c.hy = c.ty = H * 0.5;
    c.p = progress;
    c.seg = Math.round((H * 0.5 - L.y0) / c.restDy);

    const uv = new Float32Array(n * 2);
    for (let r = 0; r <= R; r++) {
      for (let col = 0; col <= C; col++) {
        const i = r * C1 + col;
        uv[i * 2] = col / C;
        uv[i * 2 + 1] = r / R;
      }
    }
    const idx = new Uint16Array(C * R * 6);
    let q = 0;
    for (let r = 0; r < R; r++) {
      for (let col = 0; col < C; col++) {
        const a = r * C1 + col, b = a + 1, d = a + C1, e = d + 1;
        idx[q++] = a; idx[q++] = d; idx[q++] = b;
        idx[q++] = b; idx[q++] = d; idx[q++] = e;
      }
    }
    c.count = idx.length;
    c.posData = new Float32Array(n * 2);
    gl.bindVertexArray(c.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, c.pos);
    gl.bufferData(gl.ARRAY_BUFFER, c.posData.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, c.uv);
    gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, c.kb);
    gl.bufferData(gl.ARRAY_BUFFER, c.k.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, c.eb);
    gl.bufferData(gl.ARRAY_BUFFER, c.edge.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);

    // Let it hang into place before anyone sees it.
    for (let i = 0; i < 240; i++) simulate(c, 0);
  }

  // ---- Simulation -----------------------------------------------------------------------------
  let simTime = 0;

  function simulate(c, breeze) {
    const { x, y, ox, oy, C, R } = c;
    const C1 = C + 1;
    const L = layout;
    const g = GRAVITY * H * STEP * STEP;
    const wind = BREEZE * H * STEP * STEP * breeze;
    const damp = c.mode === 'park' ? outro.damp : DAMP;

    for (let r = 1; r <= R; r++) {
      const sway = wind * (r / R);
      for (let col = 0; col <= C; col++) {
        const i = r * C1 + col;
        const vx = (x[i] - ox[i]) * damp;
        const vy = (y[i] - oy[i]) * damp;
        ox[i] = x[i];
        oy[i] = y[i];
        x[i] += vx + sway * Math.sin(simTime * 0.8 + col * 0.35 + r * 0.21 + c.seed);
        y[i] += vy + g;
      }
    }
    // Rings on the rail: no momentum of their own, they only move when the cloth drags them.
    for (let col = 0; col <= C; col++) {
      ox[col] = x[col];
      y[col] = oy[col] = L.y0;
    }
    x[0] = L.s0;

    const maxS = c.closedS + c.restDx * 0.6;
    const diag = Math.hypot(c.restDx, c.restDy * 1.03);
    const minGap = c.restDx * MIN_GAP;

    for (let it = 0; it < ITER; it++) {
      // Down each column the cloth keeps its length.
      for (let col = 0; col <= C; col++) {
        for (let r = 0; r < R; r++) {
          const i = r * C1 + col, j = i + C1;
          const dx = x[j] - x[i], dy = y[j] - y[i];
          const d = Math.hypot(dx, dy) || 1e-6;
          const diff = (d - c.restDy) / d;
          if (r === 0) {
            const wi = col === 0 ? 0 : RING_W, s = wi + 1;
            x[i] += dx * diff * (wi / s);
            x[j] -= dx * diff * (1 / s);
            y[j] -= dy * diff * (1 / s);
          } else {
            x[i] += dx * diff * 0.5; y[i] += dy * diff * 0.5;
            x[j] -= dx * diff * 0.5; y[j] -= dy * diff * 0.5;
          }
        }
      }
      // No point hangs further below its ring than the cloth above it is long.
      for (let col = 0; col <= C; col++) {
        const rx = x[col];
        for (let r = 2; r <= R; r++) {
          const i = r * C1 + col;
          const dx = x[i] - rx, dy = y[i] - L.y0, d = Math.hypot(dx, dy) || 1e-6, max = r * c.restDy;
          if (d > max) { x[i] = rx + dx * (max / d); y[i] = L.y0 + dy * (max / d); }
        }
      }
      // Across, it can gather but not stretch, and the folds never pass through each other.
      for (let r = 0; r <= R; r++) {
        const ring = r === 0;
        for (let col = 0; col < C; col++) {
          const i = r * C1 + col, j = i + 1;
          const wi = ring ? (col === 0 ? 0 : RING_W) : 1, wj = ring ? RING_W : 1, s = wi + wj;
          const dx = x[j] - x[i], dy = ring ? 0 : y[j] - y[i];
          const d = Math.hypot(dx, dy) || 1e-6;
          if (d > c.restDx) {
            const diff = (d - c.restDx) / d;
            x[i] += dx * diff * (wi / s); x[j] -= dx * diff * (wj / s);
            if (!ring) { y[i] += dy * diff * 0.5; y[j] -= dy * diff * 0.5; }
          }
          const gap = x[j] - x[i];
          if (gap < minGap) {
            const m = minGap - gap;
            x[i] -= m * (wi / s);
            x[j] += m * (wj / s);
          }
        }
      }
      // Diagonals stop the weave from shearing flat.
      for (let r = 1; r < R; r++) {
        for (let col = 0; col < C; col++) {
          const a = r * C1 + col, b = a + C1 + 1, e = a + 1, f = a + C1;
          let dx = x[b] - x[a], dy = y[b] - y[a], d = Math.hypot(dx, dy) || 1e-6;
          if (d > diag) { const k = (d - diag) / d * 0.5; x[a] += dx * k; y[a] += dy * k; x[b] -= dx * k; y[b] -= dy * k; }
          dx = x[f] - x[e]; dy = y[f] - y[e]; d = Math.hypot(dx, dy) || 1e-6;
          if (d > diag) { const k = (d - diag) / d * 0.5; x[e] += dx * k; y[e] += dy * k; x[f] -= dx * k; y[f] -= dy * k; }
        }
      }
      if (c.mode === 'park') parkPull(c);
      else slideThroughHandle(c);
      for (let i = C1; i < x.length; i++) {
        if (x[i] < L.s0) x[i] = L.s0;
        else if (x[i] > maxS) x[i] = maxS;
      }
      for (let col = 1; col <= C; col++) x[col] = clamp(x[col], L.s0, maxS);
      x[0] = L.s0;
    }

    // Gathered cloth has body: tightly bunched folds push each other apart a little.
    for (let r = 1; r <= R; r++) {
      for (let col = 0; col < C; col++) {
        const i = r * C1 + col, j = i + 1;
        const gap = x[j] - x[i], want = c.restDx * BODY_GAP;
        if (gap < want) {
          const f = (want - gap) * BODY_K;
          x[i] = Math.max(L.s0, x[i] - f * 0.5);
          x[j] = Math.min(maxS, x[j] + f * 0.5);
        }
      }
    }
  }

  // The handle is a ring round the leading edge: it holds the nearest point of the edge at its own
  // position, and the cloth can slide through it.
  function slideThroughHandle(c) {
    const { x, y, C, R } = c;
    const C1 = C + 1;
    let best = Infinity, br = c.seg, bt = 0;
    const from = Math.max(0, c.seg - 4), to = Math.min(R - 1, c.seg + 4);
    for (let r = from; r <= to; r++) {
      const a = r * C1 + C, b = a + C1;
      const ex = x[b] - x[a], ey = y[b] - y[a];
      const l2 = ex * ex + ey * ey || 1e-6;
      const t = clamp(((c.hs - x[a]) * ex + (c.hy - y[a]) * ey) / l2, 0, 1);
      const qx = x[a] + ex * t - c.hs, qy = y[a] + ey * t - c.hy;
      const d2 = qx * qx + qy * qy;
      if (d2 < best) { best = d2; br = r; bt = t; }
    }
    c.seg = br;
    const a = br * C1 + C, b = a + C1;
    const qx = lerp(x[a], x[b], bt), qy = lerp(y[a], y[b], bt);
    const dx = c.hs - qx, dy = c.hy - qy;
    const wa = br === 0 ? RING_W : 1, wb = 1;
    const lam = 1 / ((1 - bt) * (1 - bt) * wa + bt * bt * wb || 1e-6);
    x[a] += dx * (1 - bt) * wa * lam;
    if (br !== 0) y[a] += dy * (1 - bt) * wa * lam;
    x[b] += dx * bt * wb * lam;
    y[b] += dy * bt * wb * lam;
  }

  // ---- Screen 2: closing into the stage's side curtains --------------------------------------------
  // Where this curtain's edge is to hang at screen height y, in its own frame (s).
  function parkS(c, y) {
    const l = parkLines && parkLines[c.side > 0 ? 0 : 1];
    if (!l) return c.closedS;
    const sx = l.x0 + (l.x1 - l.x0) * ((y - l.y0) / ((l.y1 - l.y0) || 1));
    return c.side > 0 ? sx : W - sx;
  }

  // The tieback lets go and the curtain is drawn along the rail: from where its rings and its edge
  // are now, the rings spread evenly up to the edge, and the edge comes to hang on the side curtain's
  // edge (outro.e runs 0 to 1). Where that edge is closer to the screen's edge than a gathered curtain
  // is wide (phones: off screen), the curtain is drawn at its gathered width and slides out that far
  // (parkShift, applied in updateGeometry).
  // A resize rebuilds the cloth; during the closing it is then hung straight in its final place.
  function startPark(c, atOnce) {
    const { x, y, C, R } = c, C1 = C + 1;
    c.ringFrom = new Float32Array(C1);
    c.edgeFrom = new Float32Array(R + 1);
    c.parkShift = Math.min(0, parkS(c, H * 0.5) - c.openS);
    c.parkAtOnce = !!atOnce;
    c.mode = 'park';
    for (let col = 0; col <= C; col++) c.ringFrom[col] = atOnce ? parkRing(c, col) : x[col];
    for (let r = 0; r <= R; r++) c.edgeFrom[r] = atOnce ? parkEdge(c, y[r * C1 + C]) : x[r * C1 + C];
    if (atOnce) for (let i = 0; i < 180; i++) simulate(c, 0);
  }

  const parkMax = (c) => c.closedS + c.restDx * 0.6;
  function parkRing(c, col) {
    const L = layout;
    const top = clamp(parkS(c, L.y0) - c.parkShift, L.s0 + c.C * c.restDx * MIN_GAP * 1.1, parkMax(c));
    return lerp(L.s0, top, col / c.C);
  }
  const parkEdge = (c, y) => clamp(parkS(c, y) - c.parkShift, layout.s0, parkMax(c));

  function parkPull(c) {
    const { x, y, C, R } = c, C1 = C + 1, e = outro.e;
    for (let col = 1; col <= C; col++) x[col] = lerp(c.ringFrom[col], parkRing(c, col), e);
    for (let r = 1; r <= R; r++) {
      const i = r * C1 + C;
      x[i] = lerp(c.edgeFrom[r], parkEdge(c, y[i]), e);
    }
  }

  // ---- The hint --------------------------------------------------------------------------------
  // Counts only time the curtains are really on screen with the stage ready behind them.
  function updateHint(dt) {
    if (hint.state === 'wait') {
      if (loaderEl && loaderEl.isConnected) return;
      hint.idle += dt;
      if (hint.idle < (hint.count === 0 ? HINT_FIRST : HINT_AFTER)) return;
      hint.state = 'run';
      hint.t = 0;
      hint.idx = hint.count++ % 2 === 0 ? 1 : 0;
      curtains[hint.idx].mode = 'hint';
    }
    if (hint.state !== 'run') return;
    const c = curtains[hint.idx];
    if (c.mode !== 'hint') { hint.state = 'off'; return; }
    hint.t += dt;
    const t = hint.t, ease = (k) => k * k * (3 - 2 * k);
    let f = 1;
    if (t < HINT_RISE) f = ease(t / HINT_RISE);
    else if (t > HINT_RISE + HINT_HOLD) f = 1 - ease(Math.min(1, (t - HINT_RISE - HINT_HOLD) / HINT_FALL));
    c.hs = lerp(c.closedS, c.openS, HINT_OPEN * f);
    c.hy = H * 0.5;
    if (t >= HINT_RISE + HINT_HOLD + HINT_FALL) {
      c.mode = 'rest';
      hint.state = 'wait';
      hint.idle = 0;
    }
  }

  // Any action of the visitor's (a pull, a click or tap anywhere, a key, a scroll) ends the hints for
  // good; a curtain caught half-way by one goes back. Merely moving the mouse does not count.
  function userTookOver(c) {
    tip.armed = true;
    if (hint.state === 'off') return;
    if (hint.state === 'run') {
      const r = curtains[hint.idx];
      if (r !== c && r.mode === 'hint') { r.mode = 'auto'; r.target = 0; }
    }
    hint.state = 'off';
    HINT_STOPPERS.forEach((ev) => window.removeEventListener(ev, anyAction));
  }
  const HINT_STOPPERS = ['pointerdown', 'keydown', 'wheel'];
  function anyAction() { userTookOver(null); }
  if (hint.state !== 'off') HINT_STOPPERS.forEach((ev) => window.addEventListener(ev, anyAction, { passive: true }));

  // "Open the curtains": once the visitor has done something but the curtains are not yet open far
  // enough for the page to come in, and nobody is moving a handle (they may be idle or turning the
  // ball), the tag comes up after TIP_AFTER seconds at the bottom centre, where the Pull the lever
  // button will be, in the look of the "First, ask your question" tag. Taking a handle hides it.
  const TIP_AFTER = 3;
  const tip = { armed: false, idle: 0, shown: false };
  const tipEl = document.createElement('div');
  tipEl.className = 'question-tooltip curtain-tip';
  tipEl.setAttribute('role', 'status');
  tipEl.setAttribute('aria-live', 'polite');
  tipEl.textContent = 'Open the curtains';
  document.body.appendChild(tipEl);

  function placeTip() {
    const cta = document.getElementById('cta-initial');
    const r = cta && cta.getBoundingClientRect();
    if (!r || !r.height) { tipEl.style.bottom = ''; return; }
    let shift = 0;
    try { shift = new DOMMatrixReadOnly(getComputedStyle(cta).transform).m42 || 0; } catch (err) {  }
    const h = tipEl.offsetHeight || 28;
    const bottom = window.innerHeight - (r.bottom - shift) + (r.height - h) / 2;
    tipEl.style.bottom = `${Math.max(12, bottom).toFixed(1)}px`;
  }

  function updateTip(dt) {
    const waiting = tip.armed && hint.state === 'off' && outro.state === 'off' && !api.opened &&
      curtains.every((c) => c.mode === 'rest');
    if (!waiting) {
      tip.idle = 0;
      if (tip.shown) { tip.shown = false; tipEl.classList.remove('visible'); }
      return;
    }
    tip.idle += dt;
    if (!tip.shown && tip.idle >= TIP_AFTER) {
      tip.shown = true;
      placeTip();
      tipEl.classList.add('visible');
    }
  }

  // ---- Handles and the pair -------------------------------------------------------------------
  function moveHandle(c, dt) {
    if (c.mode === 'drag' || c.mode === 'settle') {
      const k = 1 - Math.exp(-dt * DRAG_EASE);
      c.hs += (c.ts - c.hs) * k;
      c.hy += (c.ty - c.hy) * k;
      if (c.mode === 'settle' && Math.abs(c.ts - c.hs) < 0.5 && Math.abs(c.ty - c.hy) < 0.5) c.mode = 'rest';
    } else if (c.mode === 'follow' || c.mode === 'auto') {
      const k = 1 - Math.exp(-dt * FOLLOW_EASE);
      const ts = lerp(c.closedS, c.openS, c.target);
      c.hs += (ts - c.hs) * k;
      c.hy += (H * 0.5 - c.hy) * k;
      if (Math.abs(ts - c.hs) < 0.5 && c.mode === 'auto') c.mode = 'rest';
    }
    c.p = clamp((c.closedS - c.hs) / (c.closedS - c.openS), 0, 1);
  }

  const leads = (c) => c.mode === 'drag' || c.mode === 'settle' || c.mode === 'auto';

  // The two curtains always work as a pair. Whichever one the visitor moves leads, measured from
  // where both stood when they took hold of it (a0, b0). Opening, the other joins in once the lead
  // is past a quarter of the way (or past where it was taken) and both reach fully open together.
  // Closing, the other closes in the same proportion, so both reach closed together.
  function anchorPair(c) {
    c.a0 = c.p;
    c.b0 = curtains[1 - curtains.indexOf(c)].p;
  }

  function pairTarget(lead) {
    const a0 = lead.a0, b0 = lead.b0, p = lead.p;
    if (p < a0) return a0 > 1e-4 ? b0 * (p / a0) : 0;
    const start = Math.max(a0, FOLLOW_FROM);
    return p <= start ? b0 : lerp(b0, 1, (p - start) / (1 - start));
  }

  function pairUp() {
    for (let i = 0; i < 2; i++) {
      const lead = curtains[i], other = curtains[1 - i];
      if (!leads(lead) || leads(other)) continue;
      const q = clamp(pairTarget(lead), 0, 1);
      if (other.mode !== 'follow' && Math.abs(q - other.p) < 0.002) continue;
      other.mode = 'follow';
      other.target = q;
    }
    for (const c of curtains) {
      if (c.mode !== 'follow') continue;
      const leading = leads(curtains[1 - curtains.indexOf(c)]);
      const ts = lerp(c.closedS, c.openS, c.target);
      if (!leading && Math.abs(ts - c.hs) < 0.5) c.mode = 'rest';
    }
  }

  function placeHandle(c) {
    const { x, y, C } = c;
    const C1 = C + 1;
    const a = c.seg * C1 + C, b = a + C1;
    const ex = (x[b] - x[a]) * c.side, ey = y[b] - y[a];
    // The plate leans with the edge, but only a little, and it settles rather than snaps.
    const want = clamp(Math.atan2(ex, ey), -0.35, 0.35);
    c.ang += (want - c.ang) * 0.15;
    const ang = c.ang;
    const inset = 24;
    const sx = c.side > 0 ? c.hs - inset : W - c.hs + inset;
    c.px = sx;
    c.handleEl.style.transform = `translate(${sx.toFixed(1)}px, ${c.hy.toFixed(1)}px) rotate(${(-ang).toFixed(4)}rad)`;
  }

  // ---- Frame ----------------------------------------------------------------------------------
  function resize() {
    W = window.innerWidth || 1;
    H = window.innerHeight || 1;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    layout = computeLayout();
    for (const c of curtains) {
      const parked = c.mode === 'park';
      if (parked) c.mode = 'rest';
      build(c, c.p);
      if (parked) startPark(c, true);
    }
    plate = paintPlate();
  }

  // The same plate as .curtain-handle__plate in css/style.css, shadow included, at screen resolution.
  function paintPlate() {
    const small = W <= 600;
    const pw = small ? 16 : 18, ph = small ? 62 : 74, M = 26, r = pw / 2;
    const cw = pw + 2 * M, ch = ph + 2 * M;
    const cv = document.createElement('canvas');
    cv.width = Math.round(cw * dpr);
    cv.height = Math.round(ch * dpr);
    const g = cv.getContext('2d');
    g.scale(dpr, dpr);
    const pill = (x, y, w, h, rr) => {
      g.beginPath();
      g.moveTo(x + rr, y);
      g.lineTo(x + w - rr, y);
      g.arc(x + w - rr, y + rr, rr, -Math.PI / 2, 0);
      g.lineTo(x + w, y + h - rr);
      g.arc(x + w - rr, y + h - rr, rr, 0, Math.PI / 2);
      g.lineTo(x + rr, y + h);
      g.arc(x + rr, y + h - rr, rr, Math.PI / 2, Math.PI);
      g.lineTo(x, y + rr);
      g.arc(x + rr, y + rr, rr, Math.PI, Math.PI * 1.5);
      g.closePath();
    };
    const body = g.createLinearGradient(M, 0, M + pw, 0);
    [[0, '#5c380b'], [0.16, '#b97c1c'], [0.34, '#f2cd6e'], [0.44, '#fff3c9'], [0.58, '#e4ae3f'], [0.8, '#9c6716'], [1, '#d7a446']]
      .forEach(([o, col]) => body.addColorStop(o, col));
    g.save();
    g.shadowColor = 'rgba(0, 3, 12, 0.65)';
    g.shadowBlur = 14 * dpr;
    g.shadowOffsetX = -5 * dpr;
    g.shadowOffsetY = 8 * dpr;
    pill(M, M, pw, ph, r);
    g.fillStyle = body;
    g.fill();
    g.restore();
    g.save();
    pill(M, M, pw, ph, r);
    g.clip();
    const shade = g.createLinearGradient(0, M + ph - 14, 0, M + ph);
    shade.addColorStop(0, 'rgba(80, 45, 5, 0)');
    shade.addColorStop(1, 'rgba(80, 45, 5, 0.35)');
    g.fillStyle = shade;
    g.fillRect(M, M + ph - 14, pw, 14);
    g.restore();
    pill(M + 0.5, M + 0.5, pw - 1, ph - 1, r - 0.5);
    g.strokeStyle = 'rgba(255, 236, 176, 0.35)';
    g.lineWidth = 1;
    g.stroke();
    for (const cy of [M + 13.5, M + ph - 13.5]) {
      const cx = M + pw / 2, fx = cx - 3.5 + 0.35 * 7, fy = cy - 3.5 + 0.32 * 7;
      const screw = g.createRadialGradient(fx, fy, 0, fx, fy, Math.hypot(0.65 * 7, 0.68 * 7));
      screw.addColorStop(0, '#fff7d6');
      screw.addColorStop(0.42, '#e9bb55');
      screw.addColorStop(1, '#8a5710');
      g.save();
      g.shadowColor = 'rgba(40, 22, 2, 0.55)';
      g.shadowBlur = 1 * dpr;
      g.shadowOffsetY = 1 * dpr;
      g.beginPath();
      g.arc(cx, cy, 3.5, 0, Math.PI * 2);
      g.fillStyle = screw;
      g.fill();
      g.restore();
      g.beginPath();
      g.arc(cx, cy, 3.25, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(70, 40, 4, 0.6)';
      g.lineWidth = 0.5;
      g.stroke();
    }
    gl.bindTexture(gl.TEXTURE_2D, plateTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { w: cw, h: ch };
  }
  let resizeQueued = false;
  window.addEventListener('resize', () => { resizeQueued = true; if (tip.shown) placeTip(); });

  function updateGeometry(c) {
    const { x, y, k, edge, C, R, posData } = c;
    const C1 = C + 1;
    const off = c.mode === 'park' ? c.parkShift * (c.parkAtOnce ? 1 : outro.e) : 0;
    for (let r = 0; r <= R; r++) {
      const lead = x[r * C1 + C];
      for (let col = 0; col <= C; col++) {
        const i = r * C1 + col;
        posData[i * 2] = c.side > 0 ? x[i] + off : W - x[i] - off;
        posData[i * 2 + 1] = y[i];
        edge[i] = Math.abs(lead - x[i]);
        const lg = col > 0 ? x[i] - x[i - 1] : c.restDx;
        const rg = col < C ? x[i + 1] - x[i] : c.restDx;
        const want = 1 - clamp((lg + rg) / (2 * c.restDx), 0, 1);
        k[i] += (want - k[i]) * 0.2;
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, c.pos);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, posData);
    gl.bindBuffer(gl.ARRAY_BUFFER, c.kb);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, k);
    gl.bindBuffer(gl.ARRAY_BUFFER, c.eb);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, edge);
  }

  function draw() {
    const scene = api.layer === 'scene' ? 1 : 0;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog);
    gl.uniform2f(U.uRes, W, H);
    gl.uniform1f(U.uPleats, layout.pleats);
    gl.uniform1f(U.uScene, scene);
    gl.uniform1f(U.uFlat, outro.flat);
    gl.uniform1f(U.uFade, outro.fade);
    // The soft edge comes in as the curtains straighten behind the ball (only there).
    gl.uniform1f(U.uSoft, scene && parkLines ? outro.flat : 0);
    for (const c of curtains) {
      updateGeometry(c);
      const line = parkLines && parkLines[c.side > 0 ? 0 : 1];
      gl.uniform1f(U.uSoftPx, Math.max(1, line && line.soft ? line.soft : 1));
      gl.uniform1f(U.uSeed, c.seed);
      gl.uniform1f(U.uSeam, 1 - Math.min(1, c.p * 4));
      gl.uniform1f(U.uOpen, Math.min(1, c.p * 3));
      gl.bindVertexArray(c.vao);
      gl.drawElements(gl.TRIANGLES, c.count, gl.UNSIGNED_SHORT, 0);
    }
    if (scene && plate) {
      gl.useProgram(plateProg);
      gl.uniform2f(PU.uRes, W, H);
      gl.uniform2f(PU.uSize, plate.w, plate.h);
      gl.uniform1f(PU.uScene, scene);
      gl.uniform1f(PU.uFade, outro.plateFade);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, plateTex);
      gl.uniform1i(PU.uTex, 0);
      gl.bindVertexArray(plateVao);
      for (const c of curtains) {
        gl.uniform2f(PU.uCenter, c.px, c.hy);
        gl.uniform1f(PU.uAng, -c.ang);
        gl.uniform1f(PU.uBright, c.mode === 'drag' || c.hover ? 1.14 : 1);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
  }

  // ---- Screen 2 ---------------------------------------------------------------------------------
  // app.js moves the curtains into its scene: from here this canvas is only a picture it draws behind
  // the ball.
  // The handles are taken away at once, even from a hand still holding one, so nobody can keep a
  // curtain open while the ball takes the stage; the plates fade out and both curtains close.
  function toScene() {
    if (api.layer === 'scene') return;
    api.layer = 'scene';
    userTookOver(null);
    document.documentElement.classList.add('cb-curtains-behind');
    outro.state = 'hold';
    outro.wait = 0;
    outro.plateFade = 1;
    for (const c of curtains) {
      c.mode = 'rest';
      c.pointerId = null;
      c.hover = false;
      c.handleEl.remove();
    }
  }

  function drawScene() {
    if (!running || api.layer !== 'scene') return false;
    draw();
    return true;
  }

  const ease3 = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const ramp = (t, a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

  function updateOutro(dt) {
    if (outro.state === 'hold') {
      outro.wait += dt;
      outro.plateFade = 1 - ramp(outro.wait, 0, PLATE_OUT);
      if (outro.wait < CLOSE_DELAY) return;
      outro.state = 'close';
      outro.t = 0;
      for (const c of curtains) startPark(c);
    }
    if (outro.state !== 'close') return;
    outro.t += dt;
    const k = outro.t / CLOSE_TIME;
    outro.e = ease3(Math.min(1, k));
    outro.damp = lerp(DAMP, PARK_DAMP, ramp(k, 0.5, 1.0));
    for (const c of curtains) c.parkShift = Math.min(0, parkS(c, H * 0.5) - c.openS);
    outro.flat = ramp(k, 0.15, 1.0);
    api.cover = parkLines ? 1 - ramp(k, COVER_FROM, COVER_TO) : 0;
    outro.fade = 1 - ramp(k, FADE_FROM, FADE_TO);
    outro.plateFade = Math.min(outro.plateFade, outro.fade);
    if (k >= FADE_TO) {
      outro.state = 'done';
      api.finished = true;
      window.dispatchEvent(new CustomEvent('cb:curtains-done'));
    }
  }

  let last = performance.now(), acc = 0, running = true;
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (resizeQueued) { resizeQueued = false; resize(); }
    const realDt = Math.max(0, (now - last) / 1000);
    const dt = Math.min(0.05, realDt);
    last = now;
    updateHint(Math.min(0.25, realDt));
    updateOutro(Math.min(0.1, realDt));
    updateTip(Math.min(0.25, realDt));
    for (const c of curtains) moveHandle(c, dt);
    if (outro.state === 'off') pairUp();
    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < 6) {
      simTime += STEP;
      for (const c of curtains) simulate(c, 1 - outro.flat);
      acc -= STEP;
      steps++;
    }
    if (steps === 6) acc = 0;
    for (const c of curtains) placeHandle(c);
    if (api.layer === 'front') draw();
    api.progress[0] = curtains[0].p;
    api.progress[1] = curtains[1].p;
    if (!api.opened && curtains[0].p > 0.97 && curtains[1].p > 0.97) {
      api.opened = true;
      document.documentElement.classList.add('cb-curtains-open');
      window.dispatchEvent(new CustomEvent('cb:curtains-open'));
    }
  }

  function cancel() {
    running = false;
    api.active = false;
    api.cover = 0;
    document.documentElement.classList.remove('cb-curtains', 'cb-curtains-open', 'cb-curtains-behind');
    canvas.remove();
    tipEl.remove();
    for (const c of curtains) c.handleEl.remove();
  }

  resize();
  requestAnimationFrame(frame);
})();
