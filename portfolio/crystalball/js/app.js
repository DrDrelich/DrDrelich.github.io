(function () {
  'use strict';

  const QA = window.QA;
  const { m4, v3, Node, Mesh, geo } = QA;
  const lin = QA.linearFromHex;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  const container = document.getElementById('canvas-container');
  const loaderEl = document.getElementById('loader');
  const spinBtn = document.getElementById('btn-spin');
  const ctaInitialEl = document.getElementById('cta-initial');
  const ctaPostDrawEl = document.getElementById('cta-post-draw');
  const spinAgainBtn = document.getElementById('btn-spin-again');
  const questionInput = document.getElementById('question-input');
  const questionField = document.getElementById('question-field');
  const questionHintEl = document.getElementById('question-hint');
  const askBtn = document.getElementById('btn-ask');
  const questionTooltipEl = document.getElementById('question-tooltip');
  const leverTooltipEl = document.getElementById('lever-tooltip');
  const heroTopEl = document.querySelector('.hero-top');
  const bottomBarEl = document.querySelector('.hero-overlay > .bottom-bar');
  const reduceMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const reduceMotion = () => !!(reduceMotionQuery && reduceMotionQuery.matches);

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);

  let renderer = null;
  try {
    if (!/[?&]nogl\b/.test(location.search)) renderer = QA.createRenderer(canvas);
  } catch (err) {
    console.error(err);
    renderer = null;
  }
  if (!renderer) {
    canvas.remove();
  }

  // Curtain opening (js/curtains.js): while the curtains are up the page's own opening, the
  // copy and the slogan wait, and the ball hangs far back on the stage, still small. Past a quarter
  // open it comes forward as far as the curtains are open (and back again if they close); fully
  // open, it stands where it always does, the page comes in, and the curtains, now drawn inside the
  // scene behind the ball, close until they hang where the backdrop's own side curtains hang, and
  // hand over to them. Until then the backdrop is shown without its side curtains (see updateStage).
  const curtainsApi = window.CB_CURTAINS && window.CB_CURTAINS.active ? window.CB_CURTAINS : null;
  if (curtainsApi && !renderer) curtainsApi.cancel();
  const curtainsOn = !!(curtainsApi && renderer);
  const stage = {
    ballBack: 0, ballX: 0, phase: curtainsOn ? 'closed' : 'off', grow: 0, lastT: 0,
    revealAt: 0, uiDone: false, layer: null, tex: null, bare: []
  };
  // The page's copy and controls start hidden the way the opening hides them, so when the curtains
  // open they only come in (adding the class later would first fade them out in plain sight).
  if (curtainsOn) document.documentElement.classList.add('cb-intro');

  const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 2);
  const TONE_MAPPING_EXPOSURE = 1.12;
  const SCENE_BACKGROUND = lin(0x010308);
  const FOG = { color: lin(0x06142b), density: 0.024 };

  const scene = new Node();

  const FOV = (34 * Math.PI) / 180;
  const defaultCamPos = [0.35, 2.22, 9.1];
  const defaultTarget = [0.1, 1.84, 0];

  const camera = {
    position: defaultCamPos.slice(),
    target: defaultTarget.slice(),
    shiftX: 0,
    shiftY: 0,
    view: m4.create(),
    proj: m4.create(),
    viewProj: m4.create(),
    invViewProj: m4.create()
  };


  function lookAtPanel(position, target, width, height, color) {
    const z = v3.normalize(v3.sub(target, position));
    const x = v3.normalize(v3.cross([0, 1, 0], z));
    const y = v3.cross(z, x);
    return { center: position, normal: z, u: x, v: y, half: [width / 2, height / 2], color };
  }

  if (renderer) {
    renderer.buildEnvironment({
      background: lin(0x14161b),
      panels: [
        { center: [0, 8, 1], normal: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], half: [7, 4], color: lin(0xffffff, 2.6) },
        lookAtPanel([-9, 3, 4], [0, 1.2, 0], 6, 10, lin(0x9ecaff, 1.8)),
        lookAtPanel([9, 3.5, -1], [0, 1.2, 0], 4, 10, lin(0xffe7c2, 2.1))
      ]
    });
  }
  const ENVIRONMENT_INTENSITY = 1.15;

  const hemiLight = { sky: lin(0xe2ecff), ground: lin(0x181b22), intensity: 0.7 };
  const keyLight = { color: lin(0xffffff), intensity: 2.5, position: [-3.5, 8.5, 5.5], target: [0, 0, 0] };

  const cyanBayLight = { color: lin(0x1ea7ff), intensity: 5.5, distance: 5.5, decay: 1.6, node: new Node() };
  cyanBayLight.node.position = [0.65, 1.05, 1.35];
  scene.add(cyanBayLight.node);

  const goldGripLight = { color: lin(0xffcf70), intensity: 3.5, distance: 4.5, decay: 1.5, node: new Node() };
  goldGripLight.node.position = [2.2, 2.6, 1.6];
  scene.add(goldGripLight.node);

  const meshes = [];
  function addMesh(parent, geometry, material) {
    const mesh = new Mesh(geometry, material);
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  }

  const pbr = (props) => Object.assign({
    type: 'pbr', color: lin(0xffffff), metalness: 0, roughness: 1, clearcoat: 0, clearcoatRoughness: 0,
    emissive: [0, 0, 0], emissiveIntensity: 1
  }, props);



  const canvasFilterSupported = (() => {
    try {
      const t = document.createElement('canvas').getContext('2d');
      if (!t || !('filter' in t)) return false;
      t.filter = 'blur(2px)';
      return t.filter === 'blur(2px)';
    } catch (err) {
      return false;
    }
  })();

  function boxesForGauss(sigma, n) {
    const wIdeal = Math.sqrt((12 * sigma * sigma) / n + 1);
    let wl = Math.floor(wIdeal);
    if (wl % 2 === 0) wl--;
    const wu = wl + 2;
    const mIdeal = (12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4);
    const m = Math.round(mIdeal);
    const sizes = [];
    for (let i = 0; i < n; i++) sizes.push(i < m ? wl : wu);
    return sizes;
  }

  function boxBlurPass(src, dst, w, h, r, horizontal) {
    const iarr = 1 / (r + r + 1);
    const outer = horizontal ? h : w, inner = horizontal ? w : h;
    for (let o = 0; o < outer; o++) {
      for (let c = 0; c < 4; c++) {
        const at = (i) => ((horizontal ? o * w + i : i * w + o) * 4 + c);
        let acc = 0;
        for (let i = 0; i <= r && i < inner; i++) acc += src[at(i)];
        for (let i = 0; i < inner; i++) {
          dst[at(i)] = acc * iarr;
          const add = i + r + 1, sub = i - r;
          if (add < inner) acc += src[at(add)];
          if (sub >= 0) acc -= src[at(sub)];
        }
      }
    }
  }

  function gaussianBlurCanvas(cnv, sigma) {
    const w = cnv.width, h = cnv.height;
    const cx = cnv.getContext('2d');
    const img = cx.getImageData(0, 0, w, h);
    const d = img.data;
    const a = new Float32Array(w * h * 4), b = new Float32Array(w * h * 4);
    for (let i = 0; i < d.length; i += 4) {
      const al = d[i + 3] / 255;
      a[i] = d[i] * al; a[i + 1] = d[i + 1] * al; a[i + 2] = d[i + 2] * al; a[i + 3] = d[i + 3];
    }
    for (const size of boxesForGauss(sigma, 3)) {
      const r = (size - 1) / 2;
      boxBlurPass(a, b, w, h, r, true);
      boxBlurPass(b, a, w, h, r, false);
    }
    for (let i = 0; i < d.length; i += 4) {
      const al = a[i + 3];
      const k = al > 0 ? 255 / al : 0;
      d[i] = a[i] * k; d[i + 1] = a[i + 1] * k; d[i + 2] = a[i + 2] * k; d[i + 3] = al;
    }
    cx.putImageData(img, 0, 0);
  }

  function withBlur(ctx, radius, paint) {
    if (canvasFilterSupported) {
      ctx.save();
      ctx.filter = `blur(${radius}px)`;
      paint(ctx);
      ctx.restore();
      return;
    }
    const scale = radius > 24 ? 0.25 : 0.5;
    const layer = document.createElement('canvas');
    layer.width = Math.ceil(ctx.canvas.width * scale);
    layer.height = Math.ceil(ctx.canvas.height * scale);
    const lctx = layer.getContext('2d');
    lctx.scale(scale, scale);
    paint(lctx);
    gaussianBlurCanvas(layer, radius * scale);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(layer, 0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  }

  function createBlueBokehBackdropTexture() {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 1024;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 0, c.height);
    bg.addColorStop(0, '#010308');
    bg.addColorStop(0.32, '#020918');
    bg.addColorStop(0.62, '#061a3c');
    bg.addColorStop(0.84, '#04122b');
    bg.addColorStop(1, '#01040b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);

    const centerHalo = ctx.createRadialGradient(1024, 540, 40, 1024, 540, 560);
    centerHalo.addColorStop(0, 'rgba(38, 152, 245, 0.28)');
    centerHalo.addColorStop(0.45, 'rgba(18, 86, 184, 0.16)');
    centerHalo.addColorStop(1, 'rgba(2, 8, 22, 0)');
    ctx.fillStyle = centerHalo;
    ctx.fillRect(0, 0, c.width, c.height);

    withBlur(ctx, 52, (g) => {
      [
        [680, 460, 210, 'rgba(23, 118, 224, 0.42)'],
        [1360, 480, 230, 'rgba(34, 148, 248, 0.36)'],
        [1024, 650, 280, 'rgba(15, 78, 168, 0.32)'],
        [780, 680, 170, 'rgba(64, 184, 255, 0.24)'],
        [1260, 660, 180, 'rgba(64, 184, 255, 0.22)']
      ].forEach(([x, y, r, col]) => {
        g.fillStyle = col;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      });

      [
        [720, 390, 200, 10, 'rgba(125, 218, 255, 0.30)'],
        [740, 465, 170, 8, 'rgba(48, 162, 248, 0.26)'],
        [1130, 410, 210, 10, 'rgba(110, 210, 255, 0.28)'],
        [1160, 485, 180, 8, 'rgba(42, 148, 240, 0.24)'],
        [860, 615, 330, 12, 'rgba(30, 126, 225, 0.22)']
      ].forEach(([x, y, w, h, col]) => {
        g.fillStyle = col;
        g.fillRect(x, y, w, h);
      });
    });

    function drawOpticalBokeh(x, y, radius, alpha, isSoftBloom) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
      if (isSoftBloom) {
        g.addColorStop(0, `rgba(118, 214, 255, ${alpha * 0.65})`);
        g.addColorStop(0.45, `rgba(54, 168, 252, ${alpha * 0.45})`);
        g.addColorStop(0.78, `rgba(28, 120, 224, ${alpha * 0.18})`);
        g.addColorStop(1, 'rgba(8, 30, 72, 0)');
      } else {
        g.addColorStop(0, `rgba(225, 248, 255, ${alpha})`);
        g.addColorStop(0.35, `rgba(92, 204, 255, ${alpha * 0.72})`);
        g.addColorStop(0.72, `rgba(24, 114, 210, ${alpha * 0.24})`);
        g.addColorStop(1, 'rgba(8, 30, 72, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    const clusters = [
      { cx: 740, cy: 430, rx: 130, ry: 115, count: 26 },
      { cx: 1305, cy: 445, rx: 135, ry: 120, count: 28 },
      { cx: 840, cy: 590, rx: 110, ry: 75, count: 16 },
      { cx: 1205, cy: 585, rx: 110, ry: 75, count: 16 }
    ];
    clusters.forEach((cl) => {
      for (let i = 0; i < cl.count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.pow(Math.random(), 0.7);
        const bx = cl.cx + Math.cos(angle) * cl.rx * dist;
        const by = cl.cy + Math.sin(angle) * cl.ry * dist;
        const isSoftBloom = Math.random() > 0.55;
        const br = isSoftBloom ? (16 + Math.random() * 20) : (5 + Math.random() * 10);
        const alpha = isSoftBloom ? (0.28 + Math.random() * 0.24) : (0.45 + Math.random() * 0.35);
        drawOpticalBokeh(bx, by, br, alpha, isSoftBloom);
      }
    });

    function drawCurtainSide(g, startX, endX, foldCount, inwardDir) {
      const totalW = Math.abs(endX - startX);
      const foldW = totalW / foldCount;
      const minX = Math.min(startX, endX);

      const baseGrad = g.createLinearGradient(startX, 0, endX, 0);
      baseGrad.addColorStop(0, 'rgba(1, 3, 10, 0.96)');
      baseGrad.addColorStop(0.72, 'rgba(3, 10, 26, 0.88)');
      baseGrad.addColorStop(1, 'rgba(4, 14, 34, 0)');
      g.fillStyle = baseGrad;
      g.fillRect(minX, 0, totalW, c.height);

      for (let f = 0; f < foldCount; f++) {
        const fx = minX + f * foldW;
        const sway = Math.sin(f * 1.4) * 10 * inwardDir;
        const pleatGrad = g.createLinearGradient(fx, 0, fx + foldW, 0);
        const edgeFade = 1 - (f / foldCount) * 0.28;
        pleatGrad.addColorStop(0, 'rgba(1, 4, 12, 0.92)');
        pleatGrad.addColorStop(0.36, `rgba(18, 68, 145, ${0.42 * edgeFade})`);
        pleatGrad.addColorStop(0.52, `rgba(74, 178, 250, ${0.24 * edgeFade})`);
        pleatGrad.addColorStop(0.68, `rgba(12, 48, 108, ${0.45 * edgeFade})`);
        pleatGrad.addColorStop(1, 'rgba(1, 4, 12, 0.94)');

        g.fillStyle = pleatGrad;
        g.beginPath();
        g.moveTo(fx, 0);
        g.quadraticCurveTo(fx + sway, c.height * 0.55, fx + sway * 0.6, c.height);
        g.lineTo(fx + foldW + sway * 0.6, c.height);
        g.quadraticCurveTo(fx + foldW + sway, c.height * 0.55, fx + foldW, 0);
        g.closePath();
        g.fill();
      }
    }

    // The same backdrop without its side curtains, for while the curtain opening stands in for them.
    if (curtainsOn) {
      c.bare = document.createElement('canvas');
      c.bare.width = c.width;
      c.bare.height = c.height;
      c.bare.getContext('2d').drawImage(c, 0, 0);
    }

    withBlur(ctx, 9, (g) => {
      drawCurtainSide(g, 420, 710, 7, 1);
      drawCurtainSide(g, 1628, 1338, 7, -1);
    });

    return c;
  }

  const makeTexture = (cnv, opts) => (renderer ? renderer.createTexture(cnv, opts) : { canvas: cnv });
  const refreshTexture = (tex, cnv) => { if (renderer) renderer.updateTexture(tex, cnv); };

  const backdropCanvas = createBlueBokehBackdropTexture();
  const BACKDROP_SEAM_ROWS = 24;
  const fixBackdropSeam = (cnv) => cnv.getContext('2d').drawImage(
    cnv,
    0, cnv.height - BACKDROP_SEAM_ROWS, cnv.width, 1,
    0, cnv.height - BACKDROP_SEAM_ROWS, cnv.width, BACKDROP_SEAM_ROWS
  );
  fixBackdropSeam(backdropCanvas);
  // The backdrop is a slice of an upright cylinder round the stage, seen from inside.
  const BACKDROP_R = 18, BACKDROP_H = 15, BACKDROP_THETA0 = Math.PI * 0.58, BACKDROP_THETA = Math.PI * 0.84;
  const backdropMesh = addMesh(
    scene,
    geo.cylinder(BACKDROP_R, BACKDROP_R, BACKDROP_H, 48, 1, true, BACKDROP_THETA0, BACKDROP_THETA),
    { type: 'basic', color: [1, 1, 1], map: makeTexture(backdropCanvas, { srgb: true }), side: 'back', fog: false }
  );
  backdropMesh.position = [0, 3.2, -1.5];

  function makeBackdropExtCanvas(src) {
    const ext = document.createElement('canvas');
    ext.width = src.width;
    ext.height = 256;
    const bxCtx = ext.getContext('2d');
    bxCtx.drawImage(src, 0, src.height - 1, src.width, 1, 0, 0, ext.width, 256);
    const bxFade = bxCtx.createLinearGradient(0, 0, 0, 256);
    bxFade.addColorStop(0, 'rgba(1, 3, 8, 0)');
    bxFade.addColorStop(0.6, 'rgba(1, 3, 8, 0.55)');
    bxFade.addColorStop(1, 'rgba(1, 3, 8, 0.92)');
    bxCtx.fillStyle = bxFade;
    bxCtx.fillRect(0, 0, ext.width, 256);
    return ext;
  }
  const backdropExtCanvas = makeBackdropExtCanvas(backdropCanvas);
  const BACKDROP_EXT_H = 26;
  const backdropExt = addMesh(
    scene,
    geo.cylinder(BACKDROP_R, BACKDROP_R, BACKDROP_EXT_H, 48, 1, true, BACKDROP_THETA0, BACKDROP_THETA),
    { type: 'basic', color: [1, 1, 1], map: makeTexture(backdropExtCanvas, { srgb: true }), side: 'back', fog: false }
  );
  backdropExt.position = [0, 3.2 - 7.5 - BACKDROP_EXT_H / 2, -1.5];

  // While the curtain opening runs, the backdrop without its side curtains lies over the one with
  // them (same shape, same place); updateStage takes it away once the opening's curtains have closed
  // into the side curtains' place.
  if (curtainsOn) {
    fixBackdropSeam(backdropCanvas.bare);
    stage.bare = [[backdropMesh, backdropCanvas.bare], [backdropExt, makeBackdropExtCanvas(backdropCanvas.bare)]].map(([m, cnv]) => {
      const bare = new Mesh(m.geometry, {
        type: 'basic', color: [1, 1, 1], map: makeTexture(cnv, { srgb: true }), side: 'back', fog: false, transparent: true, opacity: 1
      });
      bare.position = m.position;
      scene.add(bare);
      return bare;
    });
  }

  const sloganCanvas = document.createElement('canvas');
  sloganCanvas.width = 2560;
  sloganCanvas.height = 520;
  const slCtx = sloganCanvas.getContext('2d');
  const SLOGAN_PLANE_W = 10.8, SLOGAN_PLANE_H = 2.2;
  const sloganMetrics = { width: SLOGAN_PLANE_W * 0.94, ascent: 0.42, descent: 0.42 };
  const SLOGAN_TEXT_W = 2440;   // canvas px the slogan may take across
  let sloganTex = null;

  function drawSloganTexture() {
    slCtx.clearRect(0, 0, sloganCanvas.width, sloganCanvas.height);
    const text = 'DISCOVER YOUR DESTINY';
    let fontSize = 248;
    let tracking = 4;
    let widths = [];
    let totalWidth = 0;

    // Thin, widely set Montserrat (weight 100); on narrow screens sloganLayoutFor scales it down.
    for (; fontSize >= 150; fontSize -= 2) {
      slCtx.font = `100 ${fontSize}px "Montserrat", sans-serif`;
      tracking = fontSize * 0.037;
      widths = [...text].map((ch) => slCtx.measureText(ch).width);
      totalWidth = widths.reduce((a, b) => a + b, 0) + tracking * (text.length - 1);
      if (totalWidth <= SLOGAN_TEXT_W) break;
    }

    // The capitals sit centred on the plane.
    slCtx.textBaseline = 'alphabetic';
    slCtx.textAlign = 'left';

    let cursorX = (sloganCanvas.width - totalWidth) / 2;
    const centerY = sloganCanvas.height / 2;
    const capH = slCtx.measureText('D').actualBoundingBoxAscent || fontSize * 0.7;
    const baseY = centerY + capH / 2;

    const textGrad = slCtx.createLinearGradient(0, centerY - 120, 0, centerY + 120);
    textGrad.addColorStop(0, '#f4f6fa');
    textGrad.addColorStop(0.55, '#e5e8ed');
    textGrad.addColorStop(1, '#c8d0dc');

    slCtx.save();
    slCtx.fillStyle = textGrad;

    [...text].forEach((ch, idx) => {
      slCtx.fillText(ch, cursorX, baseY);
      cursorX += widths[idx] + tracking;
    });
    slCtx.restore();

    const m = slCtx.measureText(text);
    const unit = SLOGAN_PLANE_H / sloganCanvas.height;
    sloganMetrics.width = (totalWidth * SLOGAN_PLANE_W) / sloganCanvas.width;
    sloganMetrics.ascent = (centerY - baseY + (m.actualBoundingBoxAscent || capH)) * unit;
    sloganMetrics.descent = (baseY - centerY + (m.actualBoundingBoxDescent || 0)) * unit;

    if (sloganTex) refreshTexture(sloganTex, sloganCanvas);
  }

  drawSloganTexture();
  sloganTex = makeTexture(sloganCanvas, { srgb: true, anisotropy: renderer ? renderer.maxAnisotropy : 1 });

  const SLOGAN_OPACITY = 0.45;
  const sloganMesh = new Mesh(geo.plane(SLOGAN_PLANE_W, SLOGAN_PLANE_H), {
    type: 'basic', color: [1, 1, 1], map: sloganTex, opacity: SLOGAN_OPACITY, transparent: true, depthWrite: false, fog: false, blending: 'normal'
  });
  sloganMesh.position = [0.08, 3.14, -1.15];
  scene.add(sloganMesh);
  if (curtainsOn) sloganMesh.visible = false;

  const spriteCanvas = document.createElement('canvas');
  spriteCanvas.width = 128;
  spriteCanvas.height = 128;
  const sCtx = spriteCanvas.getContext('2d');
  const sGrad = sCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
  sGrad.addColorStop(0, 'rgba(185, 240, 255, 0.72)');
  sGrad.addColorStop(0.45, 'rgba(72, 188, 255, 0.38)');
  sGrad.addColorStop(0.78, 'rgba(24, 114, 210, 0.12)');
  sGrad.addColorStop(1, 'rgba(10, 40, 95, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const bokehSpriteTex = makeTexture(spriteCanvas, { srgb: false });

  const spriteQuad = geo.plane(1, 1);
  const sprites = [];
  for (let i = 0; i < 16; i++) {
    const sprite = new Mesh(spriteQuad, {
      type: 'sprite',
      color: [1, 1, 1],
      map: bokehSpriteTex,
      opacity: 0.2 + Math.random() * 0.24,
      blending: 'additive',
      side: 'double'
    });
    const scale = 0.32 + Math.random() * 0.48;
    sprite.scale = [scale, scale, 1];
    const sideSign = i % 2 === 0 ? -1 : 1;
    const ang = sideSign * (0.18 + Math.random() * 0.36);
    const dist = 7.5 + Math.random() * 6.0;
    sprite.position = [Math.sin(ang) * dist, 1.0 + Math.random() * 3.4, -Math.cos(ang) * dist - 1.5];
    scene.add(sprite);
    sprites.push(sprite);
  }

  const matGunmetal = pbr({ color: lin(0x262a30), metalness: 0.82, roughness: 0.28, clearcoat: 0.25 });
  const matTitanium = pbr({ color: lin(0x7a818c), metalness: 0.92, roughness: 0.2 });
  const matKnurledGold = pbr({ color: lin(0xe6a122), metalness: 0.94, roughness: 0.24, clearcoat: 0.4 });
  const matCobaltCollar = pbr({ color: lin(0x1678ff), metalness: 0.88, roughness: 0.22 });
  const matGripGold = pbr({ color: lin(0xe6a122), metalness: 0.94, roughness: 0.24, clearcoat: 0.4 });

  const machine = new Node();

  const BALL_R = 1.24;
  const BALL_CENTER = [0, 1.62, 0.05];
  const FLOAT_AMP = 0.05;

  const spinRig = new Node();
  spinRig.position = BALL_CENTER.slice();
  scene.add(spinRig);
  const spinPivot = new Node();
  spinPivot.position = [-BALL_CENTER[0], -BALL_CENTER[1], -BALL_CENTER[2]];
  spinRig.add(spinPivot);
  spinPivot.add(machine);

  const ball = new Node();
  ball.position = BALL_CENTER.slice();
  machine.add(ball);

  const GLOW_BLUE = lin(0x3f86ff, 1.0);
  const GLOW_GOLD = lin(0xffb547, 1.0);

  const GLASS_REFLECT = 1.8;
  const glassMat = {
    type: 'glass',
    radius: BALL_R,
    coreHalf: [(0.76 * 1.06 + 0.1) / BALL_R, (0.5 * 1.06) / BALL_R, (0.5 * 1.06) / BALL_R],
    refraction: 0.34,
    reflect: GLASS_REFLECT,
    glow: 1,
    mist: 1,
    glowBlue: GLOW_BLUE,
    glowGold: GLOW_GOLD,
    smokeViolet: lin(0x8c7dff),
    tint: lin(0x8fb8ff)
  };
  const glassBall = new Mesh(geo.sphere(BALL_R, 128, 96), glassMat);
  ball.add(glassBall);

  const DRUM_SCALE = 1.06;
  const DRUM_HALF = 0.76 * DRUM_SCALE;
  const xDisc = (r, len, segs) => geo.rotateZ(geo.cylinder(r, r, len, segs || 48), Math.PI / 2);

  const axle = addMesh(ball, xDisc(0.045, BALL_R * 2 - 0.02, 20), matTitanium);
  axle.castShadow = true;
  [-1, 1].forEach((side) => {
    const plate = addMesh(ball, xDisc(0.5 * DRUM_SCALE, 0.05), matGunmetal);
    plate.position = [side * (DRUM_HALF + 0.03), 0, 0];
    plate.castShadow = true;
    const trim = addMesh(ball, xDisc(0.515 * DRUM_SCALE, 0.018), matKnurledGold);
    trim.position = [side * (DRUM_HALF + 0.004), 0, 0];
    const hub = addMesh(ball, xDisc(0.15, 0.07, 32), matCobaltCollar);
    hub.position = [side * (DRUM_HALF + 0.09), 0, 0];
    const boss = addMesh(ball, xDisc(0.075, 0.12, 24), matKnurledGold);
    boss.position = [side * (DRUM_HALF + 0.17), 0, 0];
  });

  const leftBearing = addMesh(machine, xDisc(0.17, 0.12, 36), matGunmetal);
  leftBearing.position = [BALL_CENTER[0] - BALL_R - 0.03, BALL_CENTER[1], BALL_CENTER[2]];
  leftBearing.castShadow = true;
  const leftCap = addMesh(machine, geo.sphere(0.1, 24, 16), matKnurledGold);
  leftCap.position = [BALL_CENTER[0] - BALL_R - 0.1, BALL_CENTER[1], BALL_CENTER[2]];
  leftCap.scale = [0.55, 1, 1];

  const drumPhrases = [
    'If you are asking, you already know the answer deep down - just check if you are afraid of the consequences.',
    'Do whatever will allow you to look in the mirror tomorrow morning without feeling ashamed.',
    'When there is no clear "yes", treat it as a "no" - at least for today.',
    'Check what happens a year from now if you choose option A, and what happens if you choose option B.',
    'Do not make irreversible decisions in the heat of the moment - sleep on it before taking the final step.',
    'Choose the path that gives you more freedom, not the one dictated by fear or pressure.',
    'If it is just curiosity or boredom - let it go; if it is a real need - take action.',
    'Do a small, safe test instead of putting everything on one card right away.',
    'Ask yourself - are you doing this for yourself, or to prove something to someone else?',
    'When hesitating between two steps, choose the one that requires less explaining to others.',
    'Not making a decision is also a decision - see who or what you are handing the wheel to right now.',
    'If the cost of a mistake is low, do it and see what it teaches you.',
    'Stop for five minutes - is this an impulse of the moment, or something that has been coming back for a long time?',
    'Make this move only if you are ready to accept its consequences without blaming the world.',
    'Consider what advice you would give to your best friend if they were in your exact shoes.',
    'If the only reason to do it is that you have already invested a lot of time - stop and rethink.',
    'Wait until your emotions settle - clarity rarely comes in the middle of a storm.',
    'Ask yourself what is the absolute worst thing that could happen, and whether you could survive it.',
    'Do not confuse temporary comfort with long-term happiness.',
    'If it costs you your peace of mind, the price is probably too high.',
    'Sometimes a step back is necessary just to get a better running start.',
    'Trust your gut feeling, especially when all the logical arguments seem equal.',
    'Do not let a moment of weakness undo months of hard work.',
    'If you will regret not trying more than failing, you know what to do.'
  ];

  const INTRO_TEXT = 'ASK YOUR QUESTION.\nLET US ADVISE YOU.';

  function wrapAnswerLines(ctx, text, maxWidth) {
    const lines = [];
    for (const paragraph of text.split('\n')) {
      const words = paragraph.split(' ');
      let current = '';
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width <= maxWidth) {
          current = test;
        } else {
          if (current) lines.push(current);
          current = word;
        }
      }
      if (current) lines.push(current);
    }
    return lines;
  }

  function createCyberDrumController(allPhrases) {
    const slotCount = 4;
    const slotW = 256;
    const slotH = 512;
    const maxAnisotropy = renderer ? renderer.maxAnisotropy : 1;
    const texCache = new Map();
    const DIM = lin(0x8a7d68);

    function drawSlotToCanvas(canvas, text) {
      const sctx = canvas.getContext('2d');
      const grad = sctx.createLinearGradient(0, 0, slotW, 0);
      grad.addColorStop(0, '#7a4f1c');
      grad.addColorStop(0.2, '#d08422');
      grad.addColorStop(0.5, '#ffcf52');
      grad.addColorStop(0.8, '#d08422');
      grad.addColorStop(1, '#7a4f1c');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, slotW, slotH);

      sctx.fillStyle = '#3d280e';
      sctx.fillRect(0, 0, 7, slotH);

      sctx.save();
      sctx.translate(slotW / 2, slotH / 2);
      sctx.rotate(Math.PI / 2);
      sctx.textAlign = 'center';
      sctx.textBaseline = 'middle';
      sctx.shadowColor = 'rgba(255, 238, 196, 0.45)';
      sctx.shadowOffsetY = 1;
      sctx.shadowBlur = 0;
      sctx.fillStyle = '#1a0d02';

      let chosenSize = 31;
      let lines = [];
      for (const size of [38, 35, 33, 31]) {
        sctx.font = `700 ${size}px "Space Grotesk", -apple-system, BlinkMacSystemFont, sans-serif`;
        const wrapped = wrapAnswerLines(sctx, text, 480);
        if (wrapped.length <= 4 && wrapped.length * Math.round(size * 1.1) <= 145) {
          chosenSize = size;
          lines = wrapped;
          break;
        }
        chosenSize = size;
        lines = wrapped;
      }

      const lineHeight = Math.round(chosenSize * 1.1);
      const startY = -((lines.length - 1) * lineHeight) / 2;
      lines.forEach((line, li) => {
        sctx.fillText(line, 0, startY + li * lineHeight);
      });
      sctx.restore();
    }

    function getSlotEntry(text) {
      let entry = texCache.get(text);
      if (!entry) {
        const c = document.createElement('canvas');
        c.width = slotW;
        c.height = slotH;
        drawSlotToCanvas(c, text);
        const tex = makeTexture(c, { srgb: true, anisotropy: maxAnisotropy });
        entry = { canvas: c, tex };
        texCache.set(text, entry);
      }
      return entry;
    }

    const getSlotTexture = (text) => getSlotEntry(text).tex;

    const drumGroup = new Node();
    const faceMeshes = [];
    const faceTexts = [
      INTRO_TEXT,
      allPhrases[1],
      allPhrases[2],
      allPhrases[3]
    ];

    for (let i = 0; i < slotCount; i++) {
      const arcGeo = geo.cylinder(0.46, 0.46, 1.52, 16, 1, true, i * (Math.PI / 2), Math.PI / 2);
      geo.rotateZ(arcGeo, Math.PI / 2);
      const mat = { type: 'basic', map: getSlotTexture(faceTexts[i]), color: [1, 1, 1] };
      const mesh = new Mesh(arcGeo, mat);
      drumGroup.add(mesh);
      meshes.push(mesh);
      faceMeshes.push(mesh);
    }

    function setFaceText(faceIdx, text) {
      const normIdx = ((faceIdx % slotCount) + slotCount) % slotCount;
      faceTexts[normIdx] = text;
      const tex = getSlotTexture(text);
      if (faceMeshes[normIdx].material.map !== tex) {
        faceMeshes[normIdx].material.map = tex;
      }
    }

    function render(activeFaceIdx = null) {
      for (let i = 0; i < slotCount; i++) {
        faceMeshes[i].material.color = activeFaceIdx === null || i === activeFaceIdx ? [1, 1, 1] : DIM;
      }
    }

    function tint(k) {
      for (let i = 0; i < slotCount; i++) faceMeshes[i].material.color = [k, k, k];
    }

    function glow(activeFaceIdx, k) {
      const normIdx = ((activeFaceIdx % slotCount) + slotCount) % slotCount;
      faceMeshes[normIdx].material.color = [1 + 0.32 * k, 1 + 0.26 * k, 1 + 0.14 * k];
    }

    function rebuildCache() {
      getSlotTexture(INTRO_TEXT);
      allPhrases.forEach(getSlotTexture);
      texCache.forEach((entry, text) => {
        drawSlotToCanvas(entry.canvas, text);
        refreshTexture(entry.tex, entry.canvas);
      });
    }

    getSlotTexture(INTRO_TEXT);
    allPhrases.forEach(getSlotTexture);

    return {
      drumGroup, render, glow, tint, setFaceText, rebuildCache, slotCount,
      faceCanvas: (i) => getSlotEntry(faceTexts[i]).canvas,
      faceColor: (i) => faceMeshes[i].material.color
    };
  }

  const drumTexCtrl = createCyberDrumController(drumPhrases);
  const drum = drumTexCtrl.drumGroup;
  drum.position = [0, 0, 0];
  drum.rotation[0] = Math.PI / 4;
  drum.scale = [DRUM_SCALE, DRUM_SCALE, DRUM_SCALE];
  ball.add(drum);

  function radialTexture(size, stops) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([t, col]) => grad.addColorStop(t, col));
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const SMOKE_COLORS = { a: lin(0x3f8cff, 0.5), b: lin(0x8c7dff, 0.5), c: lin(0xdfeaff, 0.75) };
  const SMOKE_GOLD = { a: lin(0xffb84a, 0.62), b: lin(0xffd27a, 0.6), c: lin(0xfff0c8, 0.95) };
  const GLITTER_BLUE = lin(0x9cc8ff, 1.8), GLITTER_GOLD = lin(0xffc65a, 2.6);
  const CORE_GLOW = 1.3;

  const coreGlowTex = makeTexture(radialTexture(256, [
    [0, 'rgba(255, 244, 214, 1)'],
    [0.22, 'rgba(255, 196, 102, 0.85)'],
    [0.5, 'rgba(84, 140, 255, 0.42)'],
    [0.78, 'rgba(40, 80, 200, 0.12)'],
    [1, 'rgba(10, 30, 90, 0)']
  ]), { srgb: true });
  const coreGlow = new Mesh(spriteQuad, {
    type: 'sprite', color: [CORE_GLOW, CORE_GLOW, CORE_GLOW], map: coreGlowTex, opacity: 0.8, blending: 'additive', side: 'double'
  });
  coreGlow.position = [0, 0, -0.62];
  coreGlow.scale = [2.25, 2.25, 1];
  ball.add(coreGlow);

  const auraTex = makeTexture(radialTexture(512, [
    [0, 'rgba(0, 0, 0, 0)'],
    [0.6, 'rgba(40, 110, 255, 0)'],
    [0.665, 'rgba(70, 140, 255, 0.35)'],
    [0.69, 'rgba(255, 206, 120, 0.75)'],
    [0.715, 'rgba(110, 170, 255, 0.5)'],
    [0.8, 'rgba(40, 110, 240, 0.18)'],
    [1, 'rgba(10, 40, 120, 0)']
  ]), { srgb: true });
  const AURA_SIZE = (BALL_R * 2) / 0.69 * 0.5 * 1.012;
  const aura = new Mesh(spriteQuad, {
    type: 'sprite', color: [1.3, 1.3, 1.3], map: auraTex, opacity: 0.8, blending: 'additive', side: 'double'
  });
  aura.scale = [AURA_SIZE * 2, AURA_SIZE * 2, 1];
  ball.add(aura);

  function flareRingCanvas(size) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const h = size / 2;
    const band = g.createRadialGradient(h, h, 0, h, h, h);
    band.addColorStop(0, 'rgba(0, 0, 0, 0)');
    band.addColorStop(0.6, 'rgba(255, 190, 90, 0)');
    band.addColorStop(0.69, 'rgba(255, 210, 130, 0.16)');
    band.addColorStop(0.8, 'rgba(255, 170, 70, 0.05)');
    band.addColorStop(1, 'rgba(120, 60, 10, 0)');
    g.fillStyle = band;
    g.fillRect(0, 0, size, size);
    let seed = 7;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
    const k = size / 512;
    for (let i = 0; i < 1500; i++) {
      const a = rnd() * Math.PI * 2;
      const density = 0.15 + 0.85 * Math.pow(Math.max(0, 0.5 + 0.5 * Math.sin(a * 3 + 1.3) * Math.sin(a * 5 + 0.4)), 1.6);
      if (rnd() > density) continue;
      const r = (0.69 + gauss() * 0.045) * h;
      const x = h + Math.cos(a) * r, y = h + Math.sin(a) * r;
      const s = (0.6 + rnd() * 1.6) * k;
      const dot = g.createRadialGradient(x, y, 0, x, y, s * 2.2);
      const alpha = 0.18 + rnd() * 0.5;
      dot.addColorStop(0, `rgba(255, 228, 160, ${alpha})`);
      dot.addColorStop(1, 'rgba(255, 180, 80, 0)');
      g.fillStyle = dot;
      g.fillRect(x - s * 2.2, y - s * 2.2, s * 4.4, s * 4.4);
    }
    return c;
  }
  const flashRingTex = makeTexture(flareRingCanvas(1024), { srgb: true });
  const FLASH_RING_COLOR = [1.6, 1.2, 0.65], HALO_RING_COLOR = [1.15, 1.25, 1.6];
  const flashRing = new Mesh(spriteQuad, {
    type: 'sprite', color: FLASH_RING_COLOR, map: flashRingTex, opacity: 0, blending: 'additive', side: 'double'
  });
  flashRing.scale = [AURA_SIZE * 2, AURA_SIZE * 2, 1];
  flashRing.visible = false;
  ball.add(flashRing);

  // Intro only: a comet of light that travels along the glass rim; head at angle 0, tail behind it.
  function rimSweepCanvas(size) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const h = size / 2, r = 0.69 * h, k = size / 1024;
    const TAIL = Math.PI * 1.15, N = 180;
    const strokeArc = (ctx, width, color) => {
      ctx.lineCap = 'round';
      for (let i = 0; i < N; i++) {
        const u0 = i / N, u1 = (i + 1.6) / N;
        const a = Math.pow(1 - u0, 2.2);
        ctx.strokeStyle = color(u0, a);
        ctx.lineWidth = width * (0.45 + 0.55 * (1 - u0));
        ctx.beginPath();
        ctx.arc(h, h, r, -u1 * TAIL, -u0 * TAIL);
        ctx.stroke();
      }
    };
    const warm = (u, a) => `rgba(${Math.round(lerp(255, 120, u))}, ${Math.round(lerp(208, 172, u))}, ${Math.round(lerp(130, 255, u))}, ${a})`;
    withBlur(g, 26 * k, (ctx) => strokeArc(ctx, 34 * k, (u, a) => warm(u, a * 0.55)));
    withBlur(g, 7 * k, (ctx) => strokeArc(ctx, 10 * k, warm));
    strokeArc(g, 2.6 * k, (u, a) => `rgba(255, 246, 228, ${a * 0.9})`);
    const head = g.createRadialGradient(h + r, h, 0, h + r, h, 46 * k);
    head.addColorStop(0, 'rgba(255, 244, 222, 0.75)');
    head.addColorStop(0.35, 'rgba(255, 206, 128, 0.28)');
    head.addColorStop(1, 'rgba(255, 180, 90, 0)');
    g.fillStyle = head;
    g.fillRect(h + r - 46 * k, h - 46 * k, 92 * k, 92 * k);
    return c;
  }
  const rimSweep = new Mesh(spriteQuad, {
    type: 'basic', color: [1.45, 1.32, 1.12], map: makeTexture(rimSweepCanvas(1024), { srgb: true }),
    opacity: 0, blending: 'additive', side: 'double', fog: false
  });
  rimSweep.scale = [AURA_SIZE * 2, AURA_SIZE * 2, 1];
  rimSweep.visible = false;
  scene.add(rimSweep);

  const smokeMat = (props) => Object.assign({
    type: 'smoke', unit: BALL_R, intensity: 1,
    colorA: SMOKE_COLORS.a, colorB: SMOKE_COLORS.b, colorC: SMOKE_COLORS.c
  }, props);
  const smokeBack = new Mesh(spriteQuad, smokeMat({ depthOffset: -1.5, seed: 0.0, front: false, flowDir: 1 }));
  smokeBack.scale = [BALL_R * 6.4, BALL_R * 4.2, 1];
  ball.add(smokeBack);
  const smokeFront = new Mesh(spriteQuad, smokeMat({ depthOffset: 1.45, seed: 2.7, front: true, intensity: 0.75, flowDir: -1 }));
  smokeFront.scale = [BALL_R * 5.2, BALL_R * 3.6, 1];
  ball.add(smokeFront);

  const glitterPos = [], glitterAttr = [];
  const rand = (() => {
    let s = 20261201;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  })();
  const randomDir = () => {
    const u = rand() * 2 - 1, a = rand() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    return [r * Math.cos(a), u, r * Math.sin(a)];
  };
  for (let i = 0; i < 420; i++) {
    const d = randomDir();
    const r = BALL_R * (0.965 + rand() * 0.045);
    glitterPos.push(d[0] * r, d[1] * r, d[2] * r);
    glitterAttr.push(rand(), 0.007 + rand() * 0.012);
  }
  for (let i = 0; i < 240; i++) {
    const d = randomDir();
    const r = BALL_R * (1.08 + Math.pow(rand(), 1.4) * 0.95);
    glitterPos.push(d[0] * r, d[1] * r * 0.92, d[2] * r);
    glitterAttr.push(rand(), 0.012 + rand() * 0.026);
  }
  for (let i = 0; i < 90; i++) {
    const d = randomDir();
    const r = BALL_R * (0.55 + rand() * 0.32);
    glitterPos.push(d[0] * r, d[1] * r, d[2] * r);
    glitterAttr.push(rand(), 0.008 + rand() * 0.012);
  }
  const glitterMat = { type: 'points', unit: BALL_R, colorA: GLITTER_BLUE, colorB: lin(0xffd27a, 2.2), intensity: 1 };
  const glitter = new Mesh(geo.points(glitterPos, glitterAttr), glitterMat);
  ball.add(glitter);

  const orbLight = { color: lin(0x4d86ff), intensity: 3.2, distance: 4.6, decay: 1.5, node: new Node() };
  ball.add(orbLight.node);

  const leverPivot = new Node();
  leverPivot.position = [BALL_CENTER[0] + BALL_R + 0.06, BALL_CENTER[1], BALL_CENTER[2]];
  machine.add(leverPivot);

  const pivotHub = addMesh(leverPivot, geo.cylinder(0.18, 0.2, 0.18, 28), matGunmetal);
  pivotHub.rotation[2] = Math.PI / 2;

  const armMesh = addMesh(leverPivot, geo.tube([
    [0.06, 0.0, 0],
    [0.38, 0.16, 0],
    [0.46, 0.75, 0],
    [0.42, 1.24, 0]
  ], 40, 0.055, 18), matTitanium);
  armMesh.castShadow = true;

  const goldGrip = addMesh(leverPivot, geo.cylinder(0.115, 0.115, 0.36, 32), matGripGold);
  goldGrip.position = [0.42, 1.38, 0];
  goldGrip.castShadow = true;

  const gripCap = addMesh(leverPivot, geo.sphere(0.115, 24, 24), matGripGold);
  gripCap.position = [0.42, 1.56, 0];

  const gripFlare = new Mesh(spriteQuad, {
    type: 'sprite', color: [2.2, 1.55, 0.75], opacity: 0, blending: 'additive', side: 'double',
    map: makeTexture(radialTexture(128, [
      [0, 'rgba(255, 246, 220, 1)'],
      [0.18, 'rgba(255, 214, 140, 0.7)'],
      [0.45, 'rgba(255, 170, 70, 0.2)'],
      [1, 'rgba(255, 140, 40, 0)']
    ]), { srgb: true })
  });
  gripFlare.position = [0.42, 1.47, 0.3];
  gripFlare.scale = [0.7, 0.7, 1];
  gripFlare.visible = false;
  leverPivot.add(gripFlare);

  const collar = addMesh(leverPivot, geo.cylinder(0.125, 0.125, 0.06, 32), matCobaltCollar);
  collar.position = [0.42, 1.18, 0];

  const leverHit = new Mesh(geo.cylinder(0.18, 0.18, 0.62, 16), { type: 'none' });
  leverHit.position = [0.42, 1.44, 0];
  leverHit.visible = false;
  leverPivot.add(leverHit);

  const BLOOM = { strength: 0.32, factor: 0.6, threshold: 0.85 };

  const shadowView = m4.lookAt(m4.create(), keyLight.position, keyLight.target, [0, 1, 0]);
  const shadowProj = m4.ortho(m4.create(), -5, 5, -2, 5, 1, 25);
  const shadowViewProj = m4.multiply(m4.create(), shadowProj, shadowView);
  const shadowBiasMatrix = new Float32Array([0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, 0.5, 0.5, 0.5, 1]);
  const shadowMatrix = m4.multiply(m4.create(), shadowBiasMatrix, shadowViewProj);
  const shadowCasters = meshes.filter((m) => m.castShadow);
  const keyDir = v3.normalize(v3.sub(keyLight.position, keyLight.target));

  const backgroundList = [backdropMesh, backdropExt, ...sprites, sloganMesh];
  // The curtains' own canvas as a layer over the whole view, drawn after the backdrop and its bokeh
  // and before everything else, so the slogan and the ball stand in front of it.
  if (curtainsOn) {
    stage.tex = makeTexture(curtainsApi.canvas, { srgb: true });
    stage.layer = new Mesh(geo.plane(2, 2), {
      type: 'basic', color: [4, 4, 4], map: stage.tex, transparent: true, side: 'double', fog: false, opacity: 1
    });
    stage.layer.visible = false;
    backgroundList.splice(backgroundList.indexOf(sloganMesh), 0, stage.layer);
    backgroundList.splice(backgroundList.indexOf(backdropExt) + 1, 0, ...stage.bare);
  }
  const opaqueList = meshes.filter((m) => (m.material.type === 'pbr' || m.material.type === 'basic') && !backgroundList.includes(m));
  const transparentList = [smokeBack, coreGlow, aura, flashRing];
  const glassList = [glassBall];
  const overlayList = [smokeFront, rimSweep, gripFlare];
  const pointsList = [glitter];

  let audioCtx = null;
  let audioOut = null;
  let tickNoiseBuffer = null;

  function getAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        audioCtx = new Ctx();
        const comp = audioCtx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.attack.value = 0.003;
        comp.release.value = 0.12;
        comp.connect(audioCtx.destination);
        audioOut = comp;

        const len = Math.floor(audioCtx.sampleRate * 0.024);
        tickNoiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = tickNoiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const env = Math.pow(1 - i / len, 2.6);
          data[i] = (Math.random() * 2 - 1) * env;
        }
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function warmUpAudio() {
    getAudioCtx();
  }
  window.addEventListener('pointerdown', warmUpAudio, { once: true, passive: true });
  window.addEventListener('keydown', warmUpAudio, { once: true, passive: true });

  function playLeverClack() {
    const ctx = getAudioCtx();
    if (!ctx || !audioOut) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(56, now + 0.09);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);
    osc.connect(gain).connect(audioOut);
    osc.start(now);
    osc.stop(now + 0.115);
  }

  let lastTickAudioTime = 0;

  function playReelTick(progress) {
    const ctx = getAudioCtx();
    if (!ctx || !audioOut || !tickNoiseBuffer) return;
    const now = ctx.currentTime;
    if (now - lastTickAudioTime < 0.075) return;
    lastTickAudioTime = now;

    const noise = ctx.createBufferSource();
    noise.buffer = tickNoiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1750 - progress * 450, now);
    filter.Q.setValueAtTime(3.2, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.34, now + 0.003);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
    noise.connect(filter).connect(nGain).connect(audioOut);
    noise.start(now);
    noise.stop(now + 0.026);

    const body = ctx.createOscillator();
    const bGain = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(290 - progress * 60, now);
    body.frequency.exponentialRampToValueAtTime(120, now + 0.026);
    bGain.gain.setValueAtTime(0.0001, now);
    bGain.gain.linearRampToValueAtTime(0.11, now + 0.004);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    body.connect(bGain).connect(audioOut);
    body.start(now);
    body.stop(now + 0.034);
  }

  function playWinChime() {
    const ctx = getAudioCtx();
    if (!ctx || !audioOut) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((freq, i) => {
      const start = now + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
      osc.connect(gain).connect(audioOut);
      osc.start(start);
      osc.stop(start + 0.58);
    });
  }

  let isSpinning = false;
  let spinStartTime = 0;
  let dStart = 0;
  let dTarget = 0;
  let idx = 0;
  let faceIdx = 0;
  let lastTickStep = 0;
  let totalSpinSteps = 0;
  let spinStartFaceIdx = 0;
  let spinStartPhraseOffset = 0;
  let lastUpdatedStep = 0;
  const FLASH_RISE = 0.09, FLASH_DECAY = 0.5, FLASH_LEN = 3.0;
  let orbPulseStart = -1;
  let orbPulse = 0;
  let goldFlash = 0;
  let flashAge = 0;

  function resetOrbPulse() {
    orbPulseStart = -1;
    orbPulse = 0;
    goldFlash = 0;
  }

  let sendTimer = null;
  let hasSentQuestion = false;
  let tooltipTimer = null;

  function hideQuestionTooltip() {
    if (tooltipTimer) {
      clearTimeout(tooltipTimer);
      tooltipTimer = null;
    }
    if (questionTooltipEl) questionTooltipEl.classList.remove('visible');
    if (leverTooltipEl) leverTooltipEl.classList.remove('visible');
  }

  function showQuestionTooltip(near) {
    const el = near === 'lever' && leverTooltipEl && renderer ? leverTooltipEl : questionTooltipEl;
    if (!el) return;
    hideQuestionTooltip();
    if (el === leverTooltipEl) positionLeverTooltip();
    el.classList.add('visible');
    tooltipTimer = setTimeout(() => {
      el.classList.remove('visible');
      tooltipTimer = null;
    }, 2800);
  }

  function positionLeverTooltip() {
    if (!leverTooltipEl || !renderer) return;
    const tip = m4.transformPoint(gripCap.world, [0, 0.14, 0]);
    const p = m4.transformPoint(camera.viewProj, tip);
    const W = window.innerWidth, H = window.innerHeight;
    const w = leverTooltipEl.offsetWidth;
    const half = w / 2 + 10;
    const x = Math.min(W - half, Math.max(half, (p[0] * 0.5 + 0.5) * W));
    const y = Math.max(leverTooltipEl.offsetHeight + 10, (0.5 - p[1] * 0.5) * H - 10);
    leverTooltipEl.style.left = `${x.toFixed(1)}px`;
    leverTooltipEl.style.top = `${y.toFixed(1)}px`;
  }

  const MSG_INVALID = 'FORMULATE A CORRECT QUESTION.';
  const MSG_NOT_DECISION = 'SORRY, THIS IS NOT A QUESTION ABOUT A LIFE DECISION.';

  const KEYBOARD_RUNS = (() => {
    const runs = [];
    const add = (row, len) => {
      for (const r of [row, [...row].reverse().join('')]) {
        for (let i = 0; i + len <= r.length; i++) runs.push(r.slice(i, i + len));
      }
    };
    add('qwertyuiop', 5);
    add('asdfghjkl', 4);
    add('zxcvbnm', 4);
    add('qazwsxedc', 4);
    return runs;
  })();
  const RARE_BIGRAMS = new Set(('bq bx cj cv cx dx fq fv fx fz gq gx hx jb jc jf jg jh jk jl jq jv jw jx jz ' +
    'kq kx kz lx mx mz pq px pz qb qc qd qf qg qh qj qk ql qm qn qp qq qr qs qt qv qw qx qy qz ' +
    'sx vb vf vh vj vk vm vp vq vw vx wq wx xj xk xz yq zf zj zq zx').split(' '));
  const NOT_DECISION_FIRST = new Set([
    'what', 'whats', "what's", 'how', 'when', 'where', 'who', 'whom', 'whose', 'why', 'which',
    'is', 'are', 'am', 'was', 'were', 'does', 'did', 'can', 'could', 'will', 'would', 'shall',
    'should', 'may', 'might', 'must', 'isnt', "isn't", 'arent', "aren't"
  ]);
  const NOT_DECISION_PATTERNS = [
    /\d\s*[-+*/x×÷=^]\s*\d/,
    /\b(what time|capital of|how many|how much is|meaning of|population of|square root)\b/
  ];

  const KEYBOARD_TRIGRAMS = (() => {
    const set = new Set();
    for (const row of ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']) {
      for (const r of [row, [...row].reverse().join('')]) {
        for (let i = 0; i + 3 <= r.length; i++) set.add(r.slice(i, i + 3));
      }
    }
    return set;
  })();
  const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
  const JUNK_WORDS = new Set(('test testing tests asdf lol lmao rofl xd ok okay k yes no maybe hi hello hey yo ' +
    'bla blah blabla haha hehe hihi hmm hm idk whatever nothing something anything random text word words ' +
    'lorem ipsum dolor foo bar baz qwerty sth tak nie dupa cos coś nic').split(' '));
  const SHORT_VERBS = new Set(['go', 'do', 'be']);

  function wordBadness(w) {
    if (w.length > 24) return 1;
    if (/^(.)\1+$/u.test(w)) return 1;
    if (w.length >= 4 && /^(.{1,4})\1+$/u.test(w)) return 1;
    if (KEYBOARD_RUNS.some((run) => w.includes(run))) return 1;
    if (w.length >= 3 && w.length <= 4 && KEYBOARD_TRIGRAMS.has(w.slice(0, 3)) && KEYBOARD_TRIGRAMS.has(w.slice(-3))) return 1;
    if (w.length >= 3 && ALPHABET.includes(w)) return 1;
    if (!/^[a-z]+$/.test(w)) return 0;
    if (w.length >= 3 && !/[aeiouy]/.test(w)) return 1;
    if (/[bcdfghjklmnpqrstvwxz]{5,}/.test(w)) return 1;
    let rare = 0;
    for (let i = 0; i + 2 <= w.length; i++) if (RARE_BIGRAMS.has(w.slice(i, i + 2))) rare++;
    if (rare >= 2 || (rare === 1 && w.length <= 5)) return 1;
    if (w.length >= 6 && new Set(w).size / w.length <= 0.5) return 0.5;
    return 0;
  }

  function classifyQuestion(raw) {
    const core = raw.normalize('NFC').replace(/\s+/g, ' ').trim().replace(/[\s?!.,;:…]+$/u, '');
    const compact = core.replace(/\s/g, '');
    const lower = core.toLowerCase();
    const letters = lower.match(/\p{L}/gu) || [];
    if (letters.length < 2 || letters.length / Math.max(1, compact.length) < 0.6) return 'invalid';
    if (/(.)\1{3,}/u.test(compact.toLowerCase())) return 'invalid';
    const words = lower.match(/\p{L}+(?:['’]\p{L}+)*/gu) || [];
    if (!words.length) return 'invalid';
    if (words.every((w) => JUNK_WORDS.has(w.replace(/’/g, "'")))) return 'invalid';
    if (words.length === 1 && words[0].length <= 2 && !SHORT_VERBS.has(words[0])) return 'invalid';
    const latin = letters.filter((c) => /[a-z]/.test(c));
    if (latin.length >= 6 && latin.length === letters.length &&
        latin.filter((c) => 'aeiouy'.includes(c)).length / latin.length < 0.15) return 'invalid';
    const badness = words.reduce((sum, w) => sum + wordBadness(w), 0);
    if (badness > 0 && badness >= words.length / 2) return 'invalid';
    if (NOT_DECISION_FIRST.has(words[0].replace(/’/g, "'"))) return 'not-decision';
    if (NOT_DECISION_PATTERNS.some((re) => re.test(lower))) return 'not-decision';
    return 'ok';
  }
  window.classifySlotQuestion = classifyQuestion;

  let questionVerdict = 'ok';
  let spinMessage = null;

  const HINT_PHRASES = [
    'call him?',
    'change my job?',
    'marry her?',
    ['drop everything and move somewhere new?', 'move somewhere new?'],
    'ask your question'
  ];
  const HINT_HOLD = 2600, HINT_ERASE = 420, HINT_GAP = 140, HINT_TYPE = 620;
  const hintText = questionHintEl.querySelector('.question-hint__text');
  const hintBar = questionHintEl.querySelector('.question-hint__bar');
  let hintIndex = 0;
  let hintTimer = null;
  let hintAnims = [];

  const hintIdle = () => !questionInput.value && !questionField.classList.contains('locked');

  function setHint(entry) {
    const variants = Array.isArray(entry) ? entry : [entry];
    const avail = questionInput.clientWidth;
    hintText.style.fontSize = '';
    for (const text of variants) {
      hintText.textContent = text;
      if (!(avail > 0) || hintText.offsetWidth <= avail) return hintText.offsetWidth;
    }
    const size = parseFloat(getComputedStyle(hintText).fontSize);
    hintText.style.fontSize = `${Math.max(9, ((size * avail) / hintText.offsetWidth) * 0.98).toFixed(2)}px`;
    return hintText.offsetWidth;
  }
  window.addEventListener('resize', () => setHint(HINT_PHRASES[hintIndex]));

  function scheduleHint(delay) {
    clearTimeout(hintTimer);
    hintTimer = setTimeout(swapHint, delay);
  }

  function swapHint() {
    if (!hintIdle() || document.hidden) {
      scheduleHint(HINT_HOLD);
      return;
    }
    hintIndex = (hintIndex + 1) % HINT_PHRASES.length;
    const next = HINT_PHRASES[hintIndex];
    hintAnims.forEach((a) => a.cancel());
    hintAnims = [];
    if (reduceMotion() || !hintText.animate) {
      setHint(next);
      scheduleHint(HINT_HOLD);
      return;
    }
    const linear = { easing: 'linear', fill: 'forwards' };
    const w0 = hintText.offsetWidth;
    const eraseMs = Math.max(HINT_ERASE, w0 / 0.45);
    const erase = hintText.animate(
      [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 100% 0 0)' }],
      Object.assign({ duration: eraseMs }, linear)
    );
    hintAnims.push(erase, hintBar.animate(
      [{ opacity: 1, transform: `translateX(${w0}px)` }, { opacity: 1, transform: 'translateX(0)' }],
      Object.assign({ duration: eraseMs }, linear)
    ));
    erase.onfinish = () => {
      const w1 = setHint(next);
      const typeMs = Math.max(HINT_TYPE, w1 / 0.3);
      setTimeout(() => {
        hintAnims.forEach((a) => a.cancel());
        hintAnims = [
          hintText.animate(
            [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
            Object.assign({ duration: typeMs }, linear)
          ),
          hintBar.animate(
            [
              { opacity: 1, transform: 'translateX(0)' },
              { opacity: 1, transform: `translateX(${w1}px)`, offset: 0.88 },
              { opacity: 0, transform: `translateX(${w1}px)` }
            ],
            Object.assign({ duration: typeMs / 0.88 }, linear)
          )
        ];
        scheduleHint(HINT_HOLD);
      }, HINT_GAP);
    };
  }

  function syncFieldValue() {
    questionField.classList.toggle('has-value', questionInput.value.length > 0);
  }

  questionField.addEventListener('click', (e) => {
    if (e.target !== questionInput && !questionField.classList.contains('locked')) questionInput.focus();
  });

  scheduleHint(HINT_HOLD);

  let staleQuestion = false;

  function holdQuestionForSpin() {
    if (sendTimer) {
      clearTimeout(sendTimer);
      sendTimer = null;
    }
    hideQuestionTooltip();
    hasSentQuestion = false;
    spinBtn.classList.add('awaiting-question');
  }

  function releaseQuestionAfterSpin() {
    questionInput.readOnly = false;
    questionField.classList.remove('locked');
    staleQuestion = true;
  }

  function startNewQuestion() {
    staleQuestion = false;
    resetOrbPulse();
    hideQuestionTooltip();
    hasSentQuestion = false;
    askBtn.classList.remove('sending', 'sent');
    askBtn.textContent = 'Ask Your Question';
    spinBtn.classList.add('awaiting-question');
    drumTexCtrl.setFaceText(faceIdx, INTRO_TEXT);
    drumTexCtrl.render(null);
    ctaInitialEl.style.display = 'flex';
    ctaPostDrawEl.classList.remove('visible');
  }

  questionInput.addEventListener('beforeinput', (e) => {
    if (!staleQuestion || isSpinning || questionInput.readOnly) return;
    if (!/^(insert|delete)/.test(e.inputType || '')) return;
    questionInput.value = '';
    startNewQuestion();
  });

  function resetQuestionForm() {
    staleQuestion = false;
    if (sendTimer) {
      clearTimeout(sendTimer);
      sendTimer = null;
    }
    hideQuestionTooltip();
    hasSentQuestion = false;
    questionInput.readOnly = false;
    questionField.classList.remove('locked');
    questionInput.value = '';
    syncFieldValue();
    scheduleHint(HINT_HOLD);
    askBtn.classList.remove('sending', 'sent');
    askBtn.textContent = 'Ask Your Question';
    spinBtn.classList.add('awaiting-question');
  }

  function triggerPull(source) {
    if (isSpinning) return;
    if (!hasSentQuestion) {
      showQuestionTooltip(source);
      return;
    }
    isSpinning = true;
    spinStartTime = performance.now();
    dStart = drum.rotation[0];

    const step = (Math.PI * 2) / drumTexCtrl.slotCount;
    totalSpinSteps = 22 + Math.floor(Math.random() * 6);
    if (totalSpinSteps % drumTexCtrl.slotCount === 0) {
      totalSpinSteps += 1;
    }

    spinStartFaceIdx = faceIdx;
    spinStartPhraseOffset = Math.floor(Math.random() * drumPhrases.length);
    lastUpdatedStep = 0;

    faceIdx = (spinStartFaceIdx + totalSpinSteps) % drumTexCtrl.slotCount;
    idx = (spinStartPhraseOffset + totalSpinSteps) % drumPhrases.length;

    drumTexCtrl.setFaceText((spinStartFaceIdx + 1) % drumTexCtrl.slotCount, drumPhrases[(spinStartPhraseOffset + 1) % drumPhrases.length]);
    drumTexCtrl.setFaceText((spinStartFaceIdx + 2) % drumTexCtrl.slotCount, drumPhrases[(spinStartPhraseOffset + 2) % drumPhrases.length]);

    dTarget = dStart + totalSpinSteps * step;
    lastTickStep = Math.floor(dStart / (step * 0.5));

    spinMessage = questionVerdict === 'invalid' ? MSG_INVALID
      : questionVerdict === 'not-decision' ? MSG_NOT_DECISION : null;

    playLeverClack();
    resetOrbPulse();
    holdQuestionForSpin();

    drumTexCtrl.render(null);
    spinBtn.classList.add('spinning');
    ctaInitialEl.style.display = 'flex';
    ctaPostDrawEl.classList.remove('visible');
  }

  window.triggerSlotPull = triggerPull;

  spinBtn.addEventListener('click', triggerPull);
  spinAgainBtn.addEventListener('click', () => {
    if (isSpinning) return;
    resetOrbPulse();
    resetQuestionForm();
    drumTexCtrl.setFaceText(faceIdx, INTRO_TEXT);
    drumTexCtrl.render(null);
    ctaInitialEl.style.display = 'flex';
    ctaPostDrawEl.classList.remove('visible');
    questionInput.focus();
  });

  questionInput.addEventListener('input', () => {
    syncFieldValue();
    if (questionInput.value.trim().length > 0) {
      hideQuestionTooltip();
    }
  });

  const questionForm = document.getElementById('question-form');
  if (questionForm) {
    questionForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (isSpinning || askBtn.classList.contains('sending') || askBtn.classList.contains('sent')) return;
      const q = questionInput.value.trim();
      if (!q) {
        questionInput.focus();
        return;
      }
      questionVerdict = classifyQuestion(q);
      hideQuestionTooltip();
      resetOrbPulse();
      drumTexCtrl.setFaceText(faceIdx, INTRO_TEXT);
      drumTexCtrl.render(null);
      questionInput.readOnly = true;
      questionField.classList.add('locked');
      questionInput.blur();
      askBtn.classList.add('sending');
      askBtn.innerHTML = '<span class="ask-spinner"></span><span>Sending...</span>';
      sendTimer = setTimeout(() => {
        askBtn.classList.remove('sending');
        askBtn.classList.add('sent');
        askBtn.textContent = 'SENT';
        hasSentQuestion = true;
        spinBtn.classList.remove('awaiting-question');
        ctaInitialEl.style.display = 'flex';
        ctaPostDrawEl.classList.remove('visible');
        sendTimer = null;
      }, 650);
    });
  }

  let pointerDownPos = { x: 0, y: 0 };
  const mouseNorm = { x: 0, y: 0 };
  let isHoveringLever = false;
  const leverTargets = [goldGrip, gripCap, leverHit];

  function rayFromPointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / (rect.width || 1)) * 2 - 1;
    const y = -((clientY - rect.top) / (rect.height || 1)) * 2 + 1;
    const near = m4.transformPoint(camera.invViewProj, [x, y, -1]);
    const far = m4.transformPoint(camera.invViewProj, [x, y, 1]);
    return { origin: near, dir: v3.normalize(v3.sub(far, near)) };
  }

  window.addEventListener('pointermove', (e) => {
    mouseNorm.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouseNorm.y = -(e.clientY / window.innerHeight) * 2 + 1;
    if (!renderer) return;
    if (spin.dragging) {
      container.style.cursor = 'grabbing';
      return;
    }
    const ray = rayFromPointer(e.clientX, e.clientY);
    isHoveringLever = QA.raycast(ray.origin, ray.dir, leverTargets) && hasSentQuestion;
    container.style.cursor = isHoveringLever ? 'pointer' : 'grab';
  });

  function resetPointerParallax() {
    mouseNorm.x = 0;
    mouseNorm.y = 0;
    isHoveringLever = false;
  }
  window.addEventListener('pointerleave', resetPointerParallax);
  document.addEventListener('mouseleave', resetPointerParallax);
  window.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') resetPointerParallax(); });
  window.addEventListener('pointercancel', resetPointerParallax);

  const SPIN_YAW_MAX = Math.PI * 0.35;
  const SPIN_PITCH_MIN = -Math.PI * 0.14, SPIN_PITCH_MAX = Math.PI * 0.2;
  const SPIN_PER_PX = 0.8 * Math.PI;
  const SPIN_RETURN_DELAY = 1500;
  const spin = {
    yaw: 0, pitch: 0,
    shownYaw: 0, shownPitch: 0,
    vYaw: 0, vPitch: 0,
    dragging: false, id: null, lastX: 0, lastY: 0, lastT: 0, lastFrame: performance.now(), lastTouch: 0
  };

  function updateSpin() {
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - spin.lastFrame) / 1000));
    spin.lastFrame = now;
    if (!spin.dragging) {
      spin.yaw += spin.vYaw * dt;
      spin.pitch += spin.vPitch * dt;
      const fade = Math.exp(-dt * 3.2);
      spin.vYaw *= fade;
      spin.vPitch *= fade;
      if (isSpinning || now - spin.lastTouch > SPIN_RETURN_DELAY) {
        const back = 1 - Math.exp(-dt * (isSpinning ? 3.0 : 1.6));
        spin.yaw = lerp(spin.yaw, 0, back);
        spin.pitch = lerp(spin.pitch, 0, back);
        spin.vYaw *= 1 - back;
        spin.vPitch *= 1 - back;
      }
    }
    spin.yaw = clamp(spin.yaw, -SPIN_YAW_MAX, SPIN_YAW_MAX);
    spin.pitch = clamp(spin.pitch, SPIN_PITCH_MIN, SPIN_PITCH_MAX);
    const k = 1 - Math.exp(-dt * 9);
    spin.shownYaw = lerp(spin.shownYaw, spin.yaw, k);
    spin.shownPitch = lerp(spin.shownPitch, spin.pitch, k);
    spinRig.rotation[0] = spin.shownPitch;
    spinRig.rotation[1] = spin.shownYaw;
  }

  const pickSurface = renderer ? canvas : container;
  pickSurface.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
    if (!renderer || (e.pointerType === 'mouse' && e.button !== 0)) return;
    spin.dragging = true;
    spin.id = e.pointerId;
    spin.lastX = e.clientX;
    spin.lastY = e.clientY;
    spin.lastT = performance.now();
    spin.vYaw = spin.vPitch = 0;
    try { pickSurface.setPointerCapture(e.pointerId); } catch (err) {  }
  });

  pickSurface.addEventListener('pointermove', (e) => {
    if (!spin.dragging || e.pointerId !== spin.id) return;
    const now = performance.now();
    const h = window.innerHeight || 1;
    const dYaw = ((e.clientX - spin.lastX) / h) * SPIN_PER_PX;
    const dPitch = ((e.clientY - spin.lastY) / h) * SPIN_PER_PX;
    spin.yaw += dYaw;
    spin.pitch += dPitch;
    const dt = Math.max(0.008, (now - spin.lastT) / 1000);
    spin.vYaw = clamp(lerp(spin.vYaw, dYaw / dt, 0.5), -2.2, 2.2);
    spin.vPitch = clamp(lerp(spin.vPitch, dPitch / dt, 0.5), -1.6, 1.6);
    spin.lastX = e.clientX;
    spin.lastY = e.clientY;
    spin.lastT = now;
    spin.lastTouch = now;
  });

  function endSpinDrag(e) {
    if (!spin.dragging || (e && e.pointerId !== spin.id)) return;
    spin.dragging = false;
    spin.lastTouch = performance.now();
    if (performance.now() - spin.lastT > 90) spin.vYaw = spin.vPitch = 0;
    try { pickSurface.releasePointerCapture(spin.id); } catch (err) {  }
    container.style.cursor = isHoveringLever ? 'pointer' : 'grab';
  }
  pickSurface.addEventListener('pointercancel', endSpinDrag);

  pickSurface.addEventListener('pointerup', (e) => {
    endSpinDrag(e);
    if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
    if (!renderer || stage.phase === 'closed') return;
    const ray = rayFromPointer(e.clientX, e.clientY);
    if (QA.raycast(ray.origin, ray.dir, leverTargets)) triggerPull('lever');
  });

  // Lever showcase: once, after the whole page has loaded and the opening has finished, the ball
  // turns its lever side towards the viewer, holds a moment and swings back, so the lever gets
  // noticed. It rides on top of the drag rotation; grabbing the ball or pulling the lever hands
  // the pose over to the drag rig without a jump. Skipped with reduced motion.
  const SHOW_YAW = -1.0, SHOW_PITCH = 0;
  const SHOW_DELAY = 0.6, SHOW_RISE = 0.9, SHOW_HOLD = 0.8, SHOW_BACK = 1.05;
  const leverShow = {
    state: renderer && !curtainsOn && !/[?&]still\b/.test(location.search) ? 'wait' : 'off',
    at: 0, yaw: 0, pitch: 0, userTurned: false
  };
  let pageLoaded = document.readyState === 'complete';
  if (!pageLoaded) window.addEventListener('load', () => { pageLoaded = true; }, { once: true });

  function handOverLeverShow() {
    spin.yaw += leverShow.yaw;
    spin.shownYaw += leverShow.yaw;
    spin.pitch += leverShow.pitch;
    spin.shownPitch += leverShow.pitch;
    spin.lastTouch = performance.now();
    leverShow.yaw = leverShow.pitch = 0;
    leverShow.state = 'off';
  }
  pickSurface.addEventListener('pointerdown', () => {
    if (leverShow.state === 'run') handOverLeverShow();
  });
  pickSurface.addEventListener('pointermove', (e) => {
    if (spin.dragging && Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) leverShow.userTurned = true;
  });

  function updateLeverShow(now) {
    const s = leverShow;
    if (s.state === 'off') return;
    if (s.state === 'wait') {
      if (!pageLoaded || intro.active || loaderEl.isConnected) return;
      s.state = 'armed';
      s.at = now + SHOW_DELAY * 1000;
      return;
    }
    if (s.state === 'armed') {
      if (reduceMotion() || s.userTurned) { s.state = 'off'; return; }
      if (now < s.at || spin.dragging || isSpinning || now - spin.lastTouch < SPIN_RETURN_DELAY + 800) return;
      s.state = 'run';
      s.at = now;
    }
    if (isSpinning) { handOverLeverShow(); return; }
    const t = (now - s.at) / 1000;
    let k;
    if (t < SHOW_RISE) k = easeS2(t / SHOW_RISE);
    else if (t < SHOW_RISE + SHOW_HOLD) k = 1;
    else if (t < SHOW_RISE + SHOW_HOLD + SHOW_BACK) k = 1 - easeS2((t - SHOW_RISE - SHOW_HOLD) / SHOW_BACK);
    else { k = 0; s.state = 'off'; }
    s.yaw = SHOW_YAW * k;
    s.pitch = SHOW_PITCH * k;
    spinRig.rotation[0] += s.pitch;
    spinRig.rotation[1] += s.yaw;
  }

  // Typewriter lead: the text above the field is typed one letter at a time, silently, at a
  // typist's pace. Every letter already sits in its final place (hidden until typed), so nothing
  // reflows. Screen readers get the whole text at once. It starts when the lead would appear (in
  // the opening, or as soon as the loader has gone). A typewriter bell rings once at the end;
  // browsers keep sound off until the visitor first taps, clicks or presses a key.
  const leadEl = document.querySelector('.hero-lead');
  const leadLines = leadEl ? [...leadEl.querySelectorAll('.lead-line')] : [];
  const typer = { state: 'off', chars: [], i: 0, nextAt: 0 };
  if (leadLines.length && !reduceMotion() && !/[?&]still\b/.test(location.search)) {
    const full = document.createElement('span');
    full.className = 'sr-only';
    full.textContent = leadLines.map((el) => el.textContent.trim()).join(' ');
    leadLines.forEach((line, li) => {
      const text = line.textContent;
      line.textContent = '';
      line.setAttribute('aria-hidden', 'true');
      for (let c = 0; c < text.length; c++) {
        const ch = document.createElement('span');
        ch.className = 'tw-ch';
        ch.textContent = text[c];
        line.appendChild(ch);
        typer.chars.push({ el: ch, ch: text[c], lineEnd: c === text.length - 1 && li < leadLines.length - 1 });
      }
    });
    leadEl.appendChild(full);
    leadEl.classList.add('tw');
    typer.state = 'wait';
  }

  function typeDelay(c) {
    let d = 80 + Math.random() * 60;
    if (c.ch === ' ') d *= 0.8;
    if (/[?!.,]/.test(c.ch)) d += 240;
    if (c.lineEnd) d += 160;
    if (Math.random() < 0.06) d += 120 + Math.random() * 120;
    return d;
  }

  // The typewriter's bell, rung once when the typing ends, as the carriage would be pushed back:
  // a small struck bell (a few inharmonic partials, the lowest one slightly detuned so it
  // shimmers) with a short metallic tap at the strike.
  function playTypeBell() {
    const ctx = audioCtx;
    if (!ctx || ctx.state !== 'running' || !audioOut) return;
    const t0 = ctx.currentTime + 0.005;
    const F0 = 1760;
    const partials = [[1, 0.09, 1.6], [1.004, 0.06, 1.4], [2.32, 0.05, 0.9], [4.25, 0.025, 0.5], [6.63, 0.012, 0.3]];
    partials.forEach(([ratio, peak, decay]) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(F0 * ratio, t0);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      o.connect(g).connect(audioOut);
      o.start(t0);
      o.stop(t0 + decay + 0.02);
    });
    {
      const len = Math.floor(ctx.sampleRate * 0.01);
      const tap = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = tap.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = tap;
      const f = ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 4500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.08, t0 + 0.001);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.006);
      src.connect(f).connect(g).connect(audioOut);
      src.start(t0);
      src.stop(t0 + 0.01);
    }
  }

  function updateLeadTyping(now) {
    const s = typer;
    if (s.state === 'off') return;
    if (s.state === 'wait') {
      if (curtainsOn || intro.active ? !leadLines[0].classList.contains('is-in') : loaderEl.isConnected) return;
      s.state = 'run';
      s.nextAt = now;
      getAudioCtx();
    }
    if (now < s.nextAt) return;
    if (s.state === 'bell') {
      playTypeBell();
      s.state = 'off';
      return;
    }
    const c = s.chars[s.i++];
    c.el.classList.add('is-typed');
    if (s.i >= s.chars.length) {
      s.state = 'bell';
      s.nextAt = now + 260;
      return;
    }
    s.nextAt = now + typeDelay(c);
  }

  const DEFAULT_OFFSET = v3.sub(defaultCamPos, defaultTarget);
  const D0 = v3.length(DEFAULT_OFFSET);
  const DEFAULT_DIR = v3.normalize(DEFAULT_OFFSET);
  const TAN_V = Math.tan(FOV / 2);
  const BOUND_POINTS = (() => {
    const pts = [];
    const c = BALL_CENTER, r = BALL_R * 1.08 + FLOAT_AMP;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      pts.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]]);
      pts.push([c[0] + Math.cos(a) * r * 0.7, c[1] + Math.sin(a) * r * 0.7, c[2] + r * 0.7]);
    }
    const p = leverPivot.position;
    pts.push([p[0] + 0.42 + 0.12, p[1] + 1.56 + 0.12 + FLOAT_AMP, p[2]]);
    pts.push([p[0] + 0.42 + 0.12, p[1] + 1.2, p[2]]);
    pts.push([p[0] + 0.52, p[1] + 0.75, p[2]]);
    pts.push([c[0] - BALL_R - 0.17, c[1], c[2]]);
    return pts;
  })();
  const CROWN_TOP_Y = BALL_CENTER[1] + BALL_R + FLOAT_AMP, CROWN_FRONT_Z = BALL_CENTER[2] + 0.25;
  const LEVER_TOP_Y = BALL_CENTER[1] + 1.56 + 0.115 + FLOAT_AMP, LEVER_FRONT_Z = BALL_CENTER[2] + 0.12;
  const SLOGAN_X = 0.08, SLOGAN_Y = 3.14, SLOGAN_Z = -1.15, SLOGAN_BOB = 0.055;

  const layout = { d: D0, shiftX: 0, shiftY: 0, sloganScale: 1, sloganY: SLOGAN_Y };
  // Opening: the camera never moves. Light reveals the scene: the glow inside the ball first while
  // dust and smoke gather into it and the drum turns into place, then the backdrop (which settles
  // on its own, apart from the ball), the glass rim, the gold grip, a soft pulse of the halo when
  // the ball is complete, the slogan and finally the interface. Every value ends at the live page's.
  const INTRO_END = 5.8;
  const introOn = !!renderer && !curtainsOn && !/[?&](nointro|still)\b/.test(location.search) && !reduceMotion();
  const FX_FINAL = {
    core: 1, mist: 1, gust: 0, glitter: 1, gather: 0, smoke: 1, smokeSpread: 0, hole: 1, back: 1,
    drift: 0, env: 1, sweep: 0, sweepAngle: 1, aura: 1, reflect: 1, drum: 1, drumTurn: 0,
    grip: 1, gripFlash: 0, halo: 0, haloGrow: 1, slogan: 1
  };
  const DRUM_REST = drum.rotation[0], DRUM_TURN = Math.PI / 2;
  const SMOKE_BACK_SCALE = smokeBack.scale.slice(), SMOKE_FRONT_SCALE = smokeFront.scale.slice();
  const introFx = Object.assign({}, FX_FINAL);
  if (curtainsOn) {
    introFx.slogan = 0;
    sloganMesh.material.opacity = 0;
  }
  const bokehFx = sprites.map(() => 1);
  const spriteBase = sprites.map((s) => ({ opacity: s.material.opacity, position: s.position.slice() }));
  const BOKEH_ORDER = sprites.map((_, i) => (i * 7) % sprites.length);
  const intro = { active: introOn, start: 0, skipAt: -1, skipFx: null, skipBokeh: null };
  // Review aid: ?introAt=2.4 holds the opening at that second.
  const introAtMatch = /[?&]introAt=([\d.]+)/.exec(location.search);
  const INTRO_HOLD = introOn && introAtMatch ? parseFloat(introAtMatch[1]) : -1;
  const introUi = [
    ...document.querySelectorAll('.hero-lead .lead-line'),
    questionField, askBtn, ctaInitialEl
  ];
  const UI_TIMES = [3.95, 4.1, 4.25, 4.4, 4.6, 4.72, 4.95];
  let introVeil = null;
  if (introOn) {
    document.documentElement.classList.add('cb-intro');
    introVeil = document.createElement('div');
    introVeil.className = 'intro-veil';
    document.body.insertBefore(introVeil, document.querySelector('.hero-overlay'));
  }

  const easeS = (t) => t * t * (3 - 2 * t);
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const easeS2 = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const rise = (t, a, b) => easeS2(seg(t, a, b));
  const hump = (t, a, m, b) => (t < m ? rise(t, a, m) : 1 - rise(t, m, b));

  function introFxAt(t, out) {
    const ignite = rise(t, 0.4, 2.2);
    out.core = ignite + 0.15 * hump(t, 1.6, 2.5, 3.4);
    out.mist = rise(t, 0.6, 2.6);
    out.gust = 0.75 * hump(t, 0.4, 1.6, 3.4);
    out.glitter = rise(t, 0.5, 2.8);
    out.gather = 1 - easeOutCubic(seg(t, 0.4, 2.9));
    out.smoke = rise(t, 0.8, 3.2);
    out.smokeSpread = 1 - easeOutCubic(seg(t, 0.6, 3.4));
    out.drum = 0.12 * ignite + 0.88 * rise(t, 1.0, 3.0);
    out.drumTurn = 1 - easeOutCubic(seg(t, 0.9, 3.5));
    out.hole = easeInOutCubic(seg(t, 1.2, 3.9));
    out.back = rise(t, 1.4, 4.0);
    out.drift = 1 - easeOutCubic(seg(t, 0.8, INTRO_END));
    out.env = rise(t, 1.7, 3.8);
    out.sweepAngle = easeInOutCubic(seg(t, 1.7, 3.2));
    out.sweep = rise(t, 1.7, 2.0) * (1 - rise(t, 2.8, 3.4));
    out.aura = rise(t, 1.9, 3.3);
    out.reflect = rise(t, 2.0, 3.6);
    out.grip = rise(t, 2.9, 3.7);
    out.gripFlash = hump(t, 3.0, 3.22, 4.0);
    out.halo = hump(t, 3.7, 3.95, 5.4);
    out.haloGrow = easeOutCubic(seg(t, 3.7, 5.2));
    out.slogan = rise(t, 3.6, 5.0);
    return out;
  }

  function skipIntro() {
    if (!intro.active || intro.skipAt >= 0) return;
    intro.skipAt = performance.now();
    intro.skipFx = Object.assign({}, introFx);
    intro.skipBokeh = bokehFx.slice();
    document.documentElement.classList.add('cb-intro-fast');
    introUi.forEach((el) => el.classList.add('is-in'));
  }
  const SKIP_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  if (introOn && INTRO_HOLD < 0) SKIP_EVENTS.forEach((ev) => window.addEventListener(ev, skipIntro, { passive: true }));

  function endIntro() {
    intro.active = false;
    Object.assign(introFx, FX_FINAL);
    bokehFx.fill(1);
    SKIP_EVENTS.forEach((ev) => window.removeEventListener(ev, skipIntro));
    introUi.forEach((el) => el.classList.add('is-in'));
    if (introVeil) introVeil.remove();
    setTimeout(() => {
      document.documentElement.classList.remove('cb-intro', 'cb-intro-fast');
      introUi.forEach((el) => el.classList.remove('is-in'));
    }, 1400);
  }

  function updateIntro(now) {
    if (!intro.start) intro.start = now;
    const t = INTRO_HOLD >= 0 ? INTRO_HOLD : (now - intro.start) / 1000;
    if (intro.skipAt >= 0) {
      const k = easeS(clamp((now - intro.skipAt) / 500, 0, 1));
      for (const key in FX_FINAL) introFx[key] = lerp(intro.skipFx[key], FX_FINAL[key], k);
      introFx.sweepAngle = intro.skipFx.sweepAngle;
      for (let i = 0; i < bokehFx.length; i++) bokehFx[i] = lerp(intro.skipBokeh[i], 1, k);
      if (k >= 1) endIntro();
      return;
    }
    introFxAt(t, introFx);
    for (let i = 0; i < bokehFx.length; i++) {
      const d = 2.4 + BOKEH_ORDER[i] * 0.09;
      bokehFx[i] = rise(t, d, d + 1.2);
    }
    for (let i = 0; i < introUi.length; i++) {
      if (t >= UI_TIMES[i]) introUi[i].classList.add('is-in');
    }
    if (t >= INTRO_END && INTRO_HOLD < 0) endIntro();
  }

  function applyIntroScene() {
    const b = introFx.back;
    backdropMesh.material.color = [b, b, b];
    backdropExt.material.color = [b, b, b];
    const dz = introFx.drift * 1.6, dx = introFx.drift * 0.35;
    backdropMesh.position[0] = dx;
    backdropMesh.position[2] = -1.5 + dz;
    backdropExt.position[0] = dx;
    backdropExt.position[2] = -1.5 + dz;
    for (let i = 0; i < sprites.length; i++) {
      const s = sprites[i], base = spriteBase[i];
      s.position[0] = base.position[0] + dx;
      s.position[2] = base.position[2] + dz;
      s.material.opacity = base.opacity * bokehFx[i] * b;
    }
    sloganMesh.material.opacity = SLOGAN_OPACITY * introFx.slogan;
    if (!isSpinning) {
      drumTexCtrl.tint(introFx.drum);
      drum.rotation[0] = DRUM_REST - DRUM_TURN * introFx.drumTurn;
    }
    const gs = 1 + 0.9 * introFx.gather;
    glitter.scale = [gs, gs, gs];
    const ss = 1 + 0.3 * introFx.smokeSpread;
    smokeBack.scale = [SMOKE_BACK_SCALE[0] * ss, SMOKE_BACK_SCALE[1] * ss, 1];
    smokeFront.scale = [SMOKE_FRONT_SCALE[0] * ss, SMOKE_FRONT_SCALE[1] * ss, 1];
    const as = AURA_SIZE * 2 * (1 + 0.05 * introFx.halo);
    aura.scale = [as, as, 1];
    const g = introFx.gripFlash;
    matGripGold.emissive = [1.0 * g * 1.1, 0.62 * g * 1.1, 0.18 * g * 1.1];
    gripFlare.material.opacity = Math.min(1, g * 0.6);
    gripFlare.visible = g > 0.002;
    const fs = 0.45 + 0.3 * g;
    gripFlare.scale[0] = gripFlare.scale[1] = fs;
  }

  // ---- Curtains, screen 2 --------------------------------------------------------------------------
  // The page comes in on the opening's own rhythm, as if its first 3.6 s had already played.
  const REVEAL_UI = UI_TIMES.map((t) => t - 3.6);

  // The inner edges of the backdrop's side curtains (drawCurtainSide, px across the backdrop canvas),
  // and where they stand on screen: each as a line through its top and bottom, in CSS px, left first,
  // with how wide (soft, CSS px) their blurred edge melts into the backdrop behind the ball.
  const BACKDROP_CURTAIN_EDGES = [710, 1338];
  const BACKDROP_CURTAIN_SOFT = 40;   // px of the backdrop canvas
  function backdropCurtainLines() {
    const W = window.innerWidth || 1, H = window.innerHeight || 1, pos = backdropMesh.position;
    const toScreen = (th, y) => {
      const n = m4.transformPoint(camera.viewProj, [pos[0] + BACKDROP_R * Math.sin(th), pos[1] + y, pos[2] + BACKDROP_R * Math.cos(th)]);
      return [(n[0] + 1) / 2 * W, (1 - n[1]) / 2 * H];
    };
    const thetaAt = (px) => BACKDROP_THETA0 + (px / backdropCanvas.width) * BACKDROP_THETA;
    return BACKDROP_CURTAIN_EDGES.map((px) => {
      const th = thetaAt(px);
      const a = toScreen(th, BACKDROP_H / 2), b = toScreen(th, -BACKDROP_H / 2);
      const body = thetaAt(px + (px < backdropCanvas.width / 2 ? -1 : 1) * BACKDROP_CURTAIN_SOFT);
      const soft = Math.abs(toScreen(th, 0)[0] - toScreen(body, 0)[0]);
      return { x0: a[0], y0: a[1], x1: b[0], y1: b[1], soft };
    }).sort((a, b) => a.x0 + a.x1 - b.x0 - b.x1);
  }

  function updateStage(now) {
    const dt = stage.lastT ? Math.min(0.1, (now - stage.lastT) / 1000) : 0;
    stage.lastT = now;
    if (curtainsApi.active) {
      curtainsApi.park(backdropCurtainLines());
      for (const b of stage.bare) b.material.opacity = curtainsApi.cover;
    }
    if (stage.phase === 'closed') {
      const p = Math.max(curtainsApi.progress[0], curtainsApi.progress[1]);
      const want = clamp((p - 0.25) / 0.75, 0, 1);
      stage.grow += (want - stage.grow) * (1 - Math.exp(-dt * 7));
      if (curtainsApi.opened) startReveal(now);
      return;
    }
    if (stage.phase !== 'reveal') return;
    stage.grow += (1 - stage.grow) * (1 - Math.exp(-dt * 7));
    if (stage.grow > 0.9995) stage.grow = 1;
    const t = (now - stage.revealAt) / 1000;
    introFx.slogan = rise(t, 0.1, 1.5);
    sloganMesh.material.opacity = SLOGAN_OPACITY * introFx.slogan;
    for (let i = 0; i < introUi.length; i++) {
      if (t >= REVEAL_UI[i]) introUi[i].classList.add('is-in');
    }
    if (!stage.uiDone && t >= REVEAL_UI[REVEAL_UI.length - 1] + 1.4) {
      stage.uiDone = true;
      document.documentElement.classList.remove('cb-intro');
      introUi.forEach((el) => el.classList.remove('is-in'));
      if (leverShow.state === 'off' && !/[?&]still\b/.test(location.search)) leverShow.state = 'wait';
    }
    if (curtainsApi.finished && stage.layer.visible) {
      stage.layer.visible = false;
      backgroundList.splice(backgroundList.indexOf(stage.layer), 1);
      for (const b of stage.bare) {
        b.visible = false;
        backgroundList.splice(backgroundList.indexOf(b), 1);
      }
      curtainsApi.cancel();
    }
    if (stage.uiDone && stage.grow === 1 && !stage.layer.visible) {
      stage.phase = 'done';
      placeStageBall();
    }
  }

  function startReveal(now) {
    stage.phase = 'reveal';
    stage.revealAt = now;
    curtainsApi.toScene();
    stage.layer.visible = true;
    sloganMesh.visible = true;
    document.documentElement.classList.remove('cb-curtains');
  }

  // Apparent size grows evenly from the far, small ball to the full one; sideways it drifts from
  // the middle of the screen to its usual place.
  function placeStageBall() {
    const D = layout.d, g = stage.grow;
    const size = lerp(D / (D + stage.ballBack), 1, g);
    spinRig.position[0] = BALL_CENTER[0] + stage.ballX * (1 - g);
    spinRig.position[2] = BALL_CENTER[2] - (D / size - D);
  }

  // Called after scene.updateWorld: the rim light faces the camera wherever the ball floats,
  // and the veil's opening follows the ball on screen.
  function updateIntroOverlays() {
    const p = ball.worldPosition();
    rimSweep.visible = introFx.sweep > 0.002;
    if (rimSweep.visible) {
      const v = v3.normalize(v3.sub(camera.position, p));
      rimSweep.position = p.slice();
      rimSweep.rotation = [Math.atan2(-v[1], v[2]), Math.asin(clamp(v[0], -1, 1)), 2.35 - introFx.sweepAngle * Math.PI * 1.9];
      rimSweep.material.opacity = introFx.sweep;
      rimSweep.updateWorld(null);
    }
    if (!introVeil || !intro.active) return;
    const W = window.innerWidth || 1, H = window.innerHeight || 1;
    const m = camera.viewProj;
    const cx = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
    const cy = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
    const cw = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    const sx = (cx / cw * 0.5 + 0.5) * W;
    const sy = (0.5 - cy / cw * 0.5) * H;
    const rBall = (BALL_R * camera.proj[5] * 0.5 * H) / cw;
    const far = Math.hypot(Math.max(sx, W - sx), Math.max(sy, H - sy));
    const h = introFx.hole;
    const r = lerp(rBall * 1.05, far * 1.05, h);
    const soft = lerp(rBall * 1.1, far * 0.9, h);
    introVeil.style.background = 'radial-gradient(circle at ' + sx.toFixed(1) + 'px ' + sy.toFixed(1) + 'px, ' +
      'rgba(1, 3, 8, 0) ' + r.toFixed(1) + 'px, ' +
      'rgba(1, 3, 8, 0.45) ' + (r + soft * 0.35).toFixed(1) + 'px, ' +
      'rgba(1, 3, 8, 0.84) ' + (r + soft * 0.7).toFixed(1) + 'px, ' +
      'rgb(1, 3, 8) ' + (r + soft).toFixed(1) + 'px)';
  }

  const _view = m4.create(), _proj = m4.create(), _vp = m4.create();

  function sloganLayoutFor(d, aspect, usableX, centerNdc) {
    const camY = defaultTarget[1] + DEFAULT_DIR[1] * d;
    const camZ = defaultTarget[2] + DEFAULT_DIR[2] * d;
    const visibleW = 2 * (camZ - SLOGAN_Z) * TAN_V * aspect * Math.max(0.2, usableX - Math.abs(centerNdc || 0));
    const s = Math.min(1, visibleW / sloganMetrics.width);
    const behind = (y, z) => camY + ((y - camY) * (camZ - SLOGAN_Z)) / (camZ - z);
    const occluded = Math.max(behind(CROWN_TOP_Y, CROWN_FRONT_Z), behind(LEVER_TOP_Y, LEVER_FRONT_Z));
    const lifted = occluded + sloganMetrics.descent * s + 0.12;
    const t = smoothstep(0.86, 0.6, s);
    return { s, y: SLOGAN_Y + Math.max(0, lifted - SLOGAN_Y) * t };
  }

  function boundsFor(d, aspect, sloganUsableX, sloganCenterNdc) {
    const cam = v3.add(defaultTarget, v3.scale(DEFAULT_DIR, d));
    m4.lookAt(_view, cam, defaultTarget, [0, 1, 0]);
    m4.perspective(_proj, FOV, aspect, 0.1, 100, 0, 0);
    m4.multiply(_vp, _proj, _view);
    const b = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    for (const pt of BOUND_POINTS) {
      const p = m4.transformPoint(_vp, pt);
      b.minX = Math.min(b.minX, p[0]); b.maxX = Math.max(b.maxX, p[0]);
      b.minY = Math.min(b.minY, p[1]); b.maxY = Math.max(b.maxY, p[1]);
    }
    const sl = sloganLayoutFor(d, aspect, sloganUsableX, sloganCenterNdc);
    b.sloganCenterX = m4.transformPoint(_vp, [SLOGAN_X, SLOGAN_Y, SLOGAN_Z])[0];
    const top = m4.transformPoint(_vp, [SLOGAN_X, sl.y + sloganMetrics.ascent * sl.s + SLOGAN_BOB, SLOGAN_Z]);
    const bottom = m4.transformPoint(_vp, [SLOGAN_X, sl.y - sloganMetrics.descent * sl.s - SLOGAN_BOB, SLOGAN_Z]);
    b.minY = Math.min(b.minY, bottom[1]);
    b.maxY = Math.max(b.maxY, top[1]);
    b.slogan = sl;
    return b;
  }

  function computeLayout() {
    const W = window.innerWidth || container.clientWidth || 1;
    const H = window.innerHeight || container.clientHeight || 1;
    const aspect = W / H;
    const topRect = heroTopEl.getBoundingClientRect();
    const botRect = bottomBarEl.getBoundingClientRect();
    const gap = Math.max(10, H * 0.015);
    let safeTop = topRect.bottom + gap;
    let safeBottom = botRect.top - gap;
    if (safeBottom - safeTop < H * 0.3) {
      const mid = (safeTop + safeBottom) / 2;
      safeTop = mid - H * 0.15;
      safeBottom = mid + H * 0.15;
    }
    const mx = Math.max(12, W * 0.035, Math.min(W * 0.07, 28));
    const usableX = 1 - (2 * mx) / W;
    const sloganUsableX = 1 - (2 * Math.max(16, W * 0.05)) / W;
    const yTop = 1 - (2 * safeTop) / H;
    const yBot = 1 - (2 * safeBottom) / H;
    const fits = (b) => b.maxX - b.minX <= 2 * usableX && b.maxY - b.minY <= yTop - yBot;

    let d = D0;
    let b = boundsFor(d, aspect, sloganUsableX, 0);
    if (!fits(b)) {
      let lo = D0, hi = D0 * 4;
      for (let i = 0; i < 26; i++) {
        const mid = (lo + hi) / 2;
        if (fits(boundsFor(mid, aspect, sloganUsableX, 0))) hi = mid;
        else lo = mid;
      }
      d = hi;
      b = boundsFor(d, aspect, sloganUsableX, 0);
    }

    const minimalShift = (lo, hi, low, high) => {
      let s = 0;
      if (hi + s > high) s = high - hi;
      if (lo + s < low) s = low - lo;
      return s;
    };
    const t = clamp((d / D0 - 1) / 0.15, 0, 1);
    const sy0 = minimalShift(b.minY, b.maxY, yBot, yTop);
    const syC = (yTop + yBot) / 2 - (b.maxY + b.minY) / 2;
    const sx0 = minimalShift(b.minX, b.maxX, -usableX, usableX);
    const sxC = -(b.maxX + b.minX) / 2;

    layout.d = d;
    layout.shiftX = lerp(sx0, sxC, t);
    layout.shiftY = lerp(sy0, syC, t);
    const sl = sloganLayoutFor(d, aspect, sloganUsableX, b.sloganCenterX + layout.shiftX);
    layout.sloganScale = sl.s;
    layout.sloganY = sl.y;

    // On narrow screens the framing shifts the scene sideways (the lever on the right pulls the
    // ball left) and the slogan would go with it: move it back to the middle of the screen.
    // Same size; wide screens (t = 0) keep the original placement.
    const c0 = b.sloganCenterX;
    const c1 = m4.transformPoint(_vp, [SLOGAN_X + 1, SLOGAN_Y, SLOGAN_Z])[0];
    const centredX = Math.abs(c1 - c0) > 1e-6 ? SLOGAN_X - (c0 + layout.shiftX) / (c1 - c0) : SLOGAN_X;
    sloganMesh.position[0] = lerp(SLOGAN_X, centredX, t);

    // Behind the curtains the ball stands far back on the stage, in the middle of the screen.
    if (curtainsOn) {
      stage.ballBack = Math.min(d * 1.75, 15.5);
      const bz = BALL_CENTER[2] - stage.ballBack;
      const b0 = m4.transformPoint(_vp, [BALL_CENTER[0], BALL_CENTER[1], bz])[0];
      const b1 = m4.transformPoint(_vp, [BALL_CENTER[0] + 1, BALL_CENTER[1], bz])[0];
      stage.ballX = Math.abs(b1 - b0) > 1e-6 ? -(b0 + layout.shiftX) / (b1 - b0) : 0;
    }

    sloganMesh.scale = [layout.sloganScale, layout.sloganScale, 1];
    return { W, H };
  }

  let layoutQueued = false;
  function resize() {
    layoutQueued = false;
    const { W, H } = computeLayout();
    if (renderer) renderer.setSize(W * pixelRatio(), H * pixelRatio());
    else resize2D(W, H);
  }
  function queueResize() {
    layoutQueued = true;
  }
  window.addEventListener('resize', queueResize);
  window.addEventListener('orientationchange', queueResize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', queueResize);
  if (window.ResizeObserver) new ResizeObserver(queueResize).observe(heroTopEl);

  function onFontsReady() {
    drawSloganTexture();
    if (!isSpinning) drumTexCtrl.rebuildCache();
    queueResize();
  }
  if (document.fonts && document.fonts.load) {
    Promise.all([
      document.fonts.load('100 248px "Montserrat"'),
      document.fonts.load('700 38px "Space Grotesk"')
    ]).catch(() => {}).then(() => document.fonts.ready).then(onFontsReady, onFontsReady);
  }

  let ctx2d = null, canvas2d = null;
  function resize2D(W, H) {
    if (!canvas2d) {
      canvas2d = document.createElement('canvas');
      canvas2d.setAttribute('aria-hidden', 'true');
      container.appendChild(canvas2d);
      ctx2d = canvas2d.getContext('2d');
    }
    canvas2d.width = Math.round(W * pixelRatio());
    canvas2d.height = Math.round(H * pixelRatio());
  }

  function render2D() {
    if (!ctx2d) return;
    const W = canvas2d.width, H = canvas2d.height;
    const g = ctx2d;
    const coverScale = Math.max(W / backdropCanvas.width, H / backdropCanvas.height);
    g.fillStyle = '#010308';
    g.fillRect(0, 0, W, H);
    g.drawImage(backdropCanvas, (W - backdropCanvas.width * coverScale) / 2, (H - backdropCanvas.height * coverScale) / 2,
      backdropCanvas.width * coverScale, backdropCanvas.height * coverScale);
    const top = heroTopEl.getBoundingClientRect().bottom * pixelRatio();
    const bottom = bottomBarEl.getBoundingClientRect().top * pixelRatio();
    const pr = pixelRatio();
    const avail = Math.max(1, bottom - top);
    let sw = Math.min(W * 0.92, 1100 * pr);
    let sh = (sw * sloganCanvas.height) / sloganCanvas.width;
    if (sh > avail * 0.24) {
      sh = avail * 0.24;
      sw = (sh * sloganCanvas.width) / sloganCanvas.height;
    }
    const cx = W / 2;
    const ballTop = top + 4 * pr + sh * 0.9;
    const br = Math.max(40, Math.min(W * 0.42, (bottom - ballTop) * 0.46, 380 * pr));
    const cy = ballTop + (bottom - ballTop) / 2;
    const faceW = br * 1.32, faceH = faceW / 2;
    g.save();
    g.globalAlpha = SLOGAN_OPACITY;
    g.drawImage(sloganCanvas, cx - sw / 2, top + 4 * pr, sw, sh);
    g.restore();
    const pos = (drum.rotation[0] - Math.PI / 4) / (Math.PI / 2);
    g.save();
    g.beginPath();
    g.rect(cx - faceW / 2, cy - faceH / 2, faceW, faceH);
    g.clip();
    for (let k = Math.floor(pos) - 1; k <= Math.floor(pos) + 1; k++) {
      const face = ((k % 4) + 4) % 4;
      const y = cy + (pos - k) * faceH;
      g.save();
      g.translate(cx, y);
      g.rotate(-Math.PI / 2);
      g.drawImage(drumTexCtrl.faceCanvas(face), -faceH / 2, -faceW / 2, faceH, faceW);
      const col = drumTexCtrl.faceColor(face);
      if (col[0] < 1) {
        g.fillStyle = 'rgba(40, 24, 6, 0.55)';
        g.fillRect(-faceH / 2, -faceW / 2, faceH, faceW);
      }
      g.restore();
    }
    g.restore();
    const halo = g.createRadialGradient(cx, cy, br * 0.9, cx, cy, br * 1.28);
    halo.addColorStop(0, 'rgba(255, 200, 120, 0.4)');
    halo.addColorStop(0.3, 'rgba(70, 140, 255, 0.25)');
    halo.addColorStop(1, 'rgba(20, 60, 160, 0)');
    g.fillStyle = halo;
    g.beginPath();
    g.arc(cx, cy, br * 1.28, 0, Math.PI * 2);
    g.arc(cx, cy, br * 0.9, 0, Math.PI * 2, true);
    g.fill();
    const sheen = g.createRadialGradient(cx - br * 0.35, cy - br * 0.45, 0, cx, cy, br);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    sheen.addColorStop(0.35, 'rgba(160, 200, 255, 0.05)');
    sheen.addColorStop(0.85, 'rgba(60, 120, 255, 0.05)');
    sheen.addColorStop(1, 'rgba(150, 200, 255, 0.4)');
    g.fillStyle = sheen;
    g.beginPath();
    g.arc(cx, cy, br, 0, Math.PI * 2);
    g.fill();
  }

  function easeOutQuart(t) {
    return 1 - Math.pow(1 - t, 4);
  }

  function spinDrumEase(t) {
    const a = 0.06;
    const b = 0.56;
    const area = 0.5 * a + (b - a) + (1 - b) / 3;
    if (t < a) {
      return ((t * t) / (2 * a)) / area;
    }
    if (t <= b) {
      return (0.5 * a + (t - a)) / area;
    }
    const u = (t - b) / (1 - b);
    return 1 - (((1 - b) / 3) * Math.pow(1 - u, 3)) / area;
  }

  const lightScratch = {
    pointPos: new Float32Array(9),
    pointColor: new Float32Array(9),
    pointDistance: new Float32Array(3),
    pointDecay: new Float32Array(3)
  };
  const pointLights = [cyanBayLight, goldGripLight, orbLight];

  function updateCamera() {
    camera.position = v3.add(defaultTarget, v3.scale(DEFAULT_DIR, layout.d));
    camera.target = defaultTarget.slice();
    const W = window.innerWidth || 1, H = window.innerHeight || 1;
    m4.lookAt(camera.view, camera.position, camera.target, [0, 1, 0]);
    m4.perspective(camera.proj, FOV, W / H, 0.1, 100, layout.shiftX, layout.shiftY);
    m4.multiply(camera.viewProj, camera.proj, camera.view);
    m4.invert(camera.invViewProj, camera.viewProj);
  }

  function renderFrame() {
    const fx = introFx;
    const lightGain = [fx.env, fx.grip * (1 + 1.5 * fx.gripFlash), fx.core];
    for (let i = 0; i < 3; i++) {
      const L = pointLights[i];
      if (!L) {
        lightScratch.pointColor.fill(0, i * 3, i * 3 + 3);
        lightScratch.pointDistance[i] = 1;
        lightScratch.pointDecay[i] = 2;
        continue;
      }
      const p = L.node.worldPosition();
      lightScratch.pointPos.set(p, i * 3);
      lightScratch.pointColor.set(v3.scale(L.color, L.intensity * lightGain[i]), i * 3);
      lightScratch.pointDistance[i] = L.distance;
      lightScratch.pointDecay[i] = L.decay;
    }
    const camPos = camera.position;
    const distSq = (m) => v3.distSq(m.worldPosition(), camPos);
    const transparent = transparentList.slice().sort((a, b) => distSq(b) - distSq(a));

    renderer.render({
      camera,
      clearColor: SCENE_BACKGROUND,
      fog: FOG,
      envIntensity: ENVIRONMENT_INTENSITY * fx.env,
      exposure: TONE_MAPPING_EXPOSURE,
      bloom: BLOOM,
      lights: {
        hemiSky: v3.scale(hemiLight.sky, hemiLight.intensity * fx.env),
        hemiGround: v3.scale(hemiLight.ground, hemiLight.intensity * fx.env),
        dirColor: v3.scale(keyLight.color, keyLight.intensity * fx.env),
        dirDir: keyDir,
        pointPos: lightScratch.pointPos,
        pointColor: lightScratch.pointColor,
        pointDistance: lightScratch.pointDistance,
        pointDecay: lightScratch.pointDecay
      },
      shadow: { casters: shadowCasters, viewProj: shadowViewProj, matrix: shadowMatrix, bias: -0.0004 },
      background: backgroundList,
      opaque: opaqueList,
      transparent,
      glass: glassList,
      points: pointsList,
      overlay: overlayList,
      time: fxTime,
      phase: fxPhase,
      turb: turbTime,
      spin: spinFlow,
      gust
    });
  }

  const DRUM_TOP_SPEED = 10.5;
  let fxTime = 0, fxPhase = 0, turbTime = 0, spinFlow = 0, gust = 0;
  let prevDrumAngle = null, lastFrame = performance.now();
  const prevTurn = [0, 0];

  function updateOrb(calm) {
    const now = performance.now();
    const rawDt = Math.max(1e-3, (now - lastFrame) / 1000);
    const dt = Math.min(0.05, rawDt);
    lastFrame = now;

    const angle = drum.rotation[0];
    const drumSpeed = prevDrumAngle === null ? 0 : Math.abs(angle - prevDrumAngle) / rawDt;
    prevDrumAngle = angle;
    const turn = Math.hypot(spinRig.rotation[0] - prevTurn[0], spinRig.rotation[1] - prevTurn[1]) / rawDt;
    prevTurn[0] = spinRig.rotation[0];
    prevTurn[1] = spinRig.rotation[1];
    const target = Math.min(1.4, Math.max(drumSpeed / DRUM_TOP_SPEED, turn / 2.5, introFx.gust));
    const tau = target > gust ? 0.6 : 2.6;
    gust += (target - gust) * (1 - Math.exp(-dt / tau));
    if (!calm) {
      fxTime += dt;
      fxPhase += dt * 0.16;
      const puff = 0.8 + 0.35 * Math.sin(fxTime * 2.3) * Math.sin(fxTime * 1.37 + 1.0);
      turbTime += dt * (1 + gust * 2.4 * puff);
      spinFlow += dt * (0.06 + gust * 2.4 * puff);
    }

    const breathe = calm ? 1 : 0.92 + 0.08 * Math.sin(fxTime * 1.3);
    const fx = introFx;
    const halo = fx.halo;
    glassMat.glow = (1 + orbPulse * 1.2 + gust * 0.3) * breathe * fx.core * (1 + 0.45 * halo);
    glassMat.mist = fx.mist;
    glassMat.reflect = GLASS_REFLECT * fx.reflect;
    glassMat.studio = fx.reflect;
    glitterMat.intensity = (0.9 + orbPulse * 1.6 + gust * 0.7) * fx.glitter * (1 + 1.0 * halo);
    aura.material.opacity = 0.8 * breathe * (1 + orbPulse * 1.0) * fx.aura * (1 + 1.3 * halo);
    coreGlow.material.opacity = 0.8 * (1 + orbPulse * 0.45) * Math.min(1.25, fx.core);
    smokeBack.material.intensity = (1 + orbPulse * 0.6 + gust * 0.35) * breathe * fx.smoke;
    smokeFront.material.intensity = 0.75 * (1 + orbPulse * 0.6 + gust * 0.35) * breathe * fx.smoke;

    const f = goldFlash;
    glassMat.flash = f;
    flashRing.visible = f > 0.002 || halo > 0.002;
    if (f > 0.002) {
      const grow = 1 + 0.55 * (1 - Math.exp(-flashAge / 0.45));
      flashRing.scale[0] = flashRing.scale[1] = AURA_SIZE * 2 * grow;
      flashRing.material.opacity = Math.min(1, f * 0.85);
      flashRing.material.color = FLASH_RING_COLOR;
    } else if (halo > 0.002) {
      // Intro: a faint, cooler ring of dust drifts out of the halo as it pulses.
      flashRing.scale[0] = flashRing.scale[1] = AURA_SIZE * 2 * (1 + 0.4 * fx.haloGrow);
      flashRing.material.opacity = Math.min(1, halo * 0.5);
      flashRing.material.color = HALO_RING_COLOR;
    }
    coreGlow.material.color = [CORE_GLOW + f * 0.8, CORE_GLOW + f * 0.45, CORE_GLOW - f * 0.2];
    glitterMat.colorA = mix3(GLITTER_BLUE, GLITTER_GOLD, f);
    for (const m of [smokeBack.material, smokeFront.material]) {
      m.colorA = mix3(SMOKE_COLORS.a, SMOKE_GOLD.a, f * 0.8);
      m.colorB = mix3(SMOKE_COLORS.b, SMOKE_GOLD.b, f * 0.8);
      m.colorC = mix3(SMOKE_COLORS.c, SMOKE_GOLD.c, f * 0.8);
    }
    if (!isSpinning && orbPulseStart >= 0) drumTexCtrl.glow(faceIdx, f);

    machine.position[1] = calm ? 0 : Math.sin(fxTime * 0.9) * FLOAT_AMP;
  }

  let running = true;

  function animate() {
    if (!running) return;
    requestAnimationFrame(animate);
    if (layoutQueued) resize();

    const nowSec = performance.now() * 0.001;
    const calm = reduceMotion();
    const introWasActive = intro.active;
    if (intro.active) {
      updateIntro(performance.now());
      applyIntroScene();
    }
    const sloganIn = 1 - easeOutCubic(introFx.slogan);
    sloganMesh.scale[0] = layout.sloganScale * (1 + 0.07 * sloganIn);
    sloganMesh.position[1] = layout.sloganY - 0.08 * sloganIn + (calm ? 0 : Math.sin(nowSec * 1.15) * SLOGAN_BOB);
    sloganMesh.rotation[2] = calm ? 0 : Math.sin(nowSec * 0.7) * 0.004;

    if (!isHoveringLever) {
      const mx = calm ? 0 : mouseNorm.x;
      const my = calm ? 0 : mouseNorm.y;
      const targetRotY = mx * 0.28;
      const targetRotX = -my * 0.14;
      const targetPosX = mx * 0.55;
      const targetPosZ = my * 0.28;

      const moved =
        Math.abs(targetRotY - machine.rotation[1]) > 0.0004 ||
        Math.abs(targetRotX - machine.rotation[0]) > 0.0004 ||
        Math.abs(targetPosX - machine.position[0]) > 0.0004 ||
        Math.abs(targetPosZ - machine.position[2]) > 0.0004;

      if (moved) {
        machine.rotation[1] = lerp(machine.rotation[1], targetRotY, 0.085);
        machine.rotation[0] = lerp(machine.rotation[0], targetRotX, 0.085);
        machine.position[0] = lerp(machine.position[0], targetPosX, 0.085);
        machine.position[2] = lerp(machine.position[2], targetPosZ, 0.085);
      }
    }

    if (isSpinning) {
      const dt = (performance.now() - spinStartTime) / 1000;

      if (dt < 0.36) {
        leverPivot.rotation[0] = Math.sin((dt / 0.36) * Math.PI * 0.5) * 0.55;
      } else if (dt < 0.85) {
        const backT = (dt - 0.36) / 0.49;
        leverPivot.rotation[0] = (1 - easeOutQuart(backT)) * 0.55;
      } else {
        leverPivot.rotation[0] = 0;
      }

      const t = Math.min(1, dt / 5.5);
      drum.rotation[0] = lerp(dStart, dTarget, spinDrumEase(t));

      const step = (Math.PI * 2) / drumTexCtrl.slotCount;
      const currentSpinStep = Math.floor((drum.rotation[0] - dStart) / step);
      while (lastUpdatedStep < currentSpinStep && lastUpdatedStep + 2 <= totalSpinSteps) {
        lastUpdatedStep += 1;
        const futureStep = lastUpdatedStep + 2;
        const targetFace = (spinStartFaceIdx + futureStep) % drumTexCtrl.slotCount;
        const targetPhrase = futureStep === totalSpinSteps && spinMessage
          ? spinMessage
          : drumPhrases[(spinStartPhraseOffset + futureStep) % drumPhrases.length];
        drumTexCtrl.setFaceText(targetFace, targetPhrase);
      }

      const tickStep = step * 0.5;
      const currentTickStep = Math.floor(drum.rotation[0] / tickStep);
      if (currentTickStep > lastTickStep) {
        lastTickStep = currentTickStep;
        playReelTick(t);
      }

      if (t >= 1) {
        isSpinning = false;
        releaseQuestionAfterSpin();
        spinBtn.classList.remove('spinning');
        ctaInitialEl.style.display = 'none';
        ctaPostDrawEl.classList.add('visible');
        drumTexCtrl.render(faceIdx);
        orbPulseStart = performance.now();
        playWinChime();
      }
    }

    if (orbPulseStart >= 0) {
      flashAge = (performance.now() - orbPulseStart) / 1000;
      if (flashAge < FLASH_LEN) {
        goldFlash = flashAge < FLASH_RISE
          ? smoothstep(0, FLASH_RISE, flashAge)
          : Math.exp(-(flashAge - FLASH_RISE) / FLASH_DECAY);
        orbPulse = goldFlash * 0.45;
      } else {
        resetOrbPulse();
      }
    }
    updateOrb(calm);

    updateSpin(calm);
    updateLeverShow(performance.now());
    updateLeadTyping(performance.now());
    updateCamera();
    if (stage.phase !== 'off' && stage.phase !== 'done') {
      updateStage(performance.now());
      if (stage.phase !== 'done') placeStageBall();
    }
    scene.updateWorld(null);
    if (stage.layer && stage.layer.visible) {
      stage.layer.world.set(camera.invViewProj);
      if (curtainsApi.drawScene()) refreshTexture(stage.tex, curtainsApi.canvas);
    }
    if (introWasActive) updateIntroOverlays();
    if (leverTooltipEl && leverTooltipEl.classList.contains('visible')) positionLeverTooltip();
    if (renderer) renderFrame();
    else render2D();
  }

  if (renderer) {
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      running = false;
    });
    canvas.addEventListener('webglcontextrestored', () => window.location.reload());
  }

  if (/[?&]still\b/.test(location.search) || /[?&]nointro\b/.test(location.search)) loaderEl.remove();

  resize();
  animate();
  requestAnimationFrame(() => {
    if (!loaderEl.isConnected) return;
    if (introOn) {
      // The first frames are already black, so the loader can go at once.
      loaderEl.remove();
    } else {
      loaderEl.style.transitionDuration = '0.6s';
      loaderEl.classList.add('fade-out');
      setTimeout(() => loaderEl.remove(), 700);
    }
  });
})();
