/*!
 * Q&A — Sovereign MK-II slot machine
 * app.js — scene, interaction and audio, ported 1:1 from the original
 * Stitch export (sections keep the original numbering). Rendering goes
 * through engine.js instead of three.js; the responsive camera framing
 * (section 14) is the only new behaviour.
 */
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

  // -------------------------------------------------------------------------
  // 1. Renderer, Scene & Camera
  // -------------------------------------------------------------------------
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

  const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 2);
  const TONE_MAPPING_EXPOSURE = 1.12;
  const SCENE_BACKGROUND = lin(0x010308); // top colour of the backdrop artwork (seamless on tall screens)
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

  const controls = new QA.OrbitControls(renderer ? canvas : container, defaultCamPos, defaultTarget);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.minDistance = 4.6;
  controls.maxDistance = 13.0;
  controls.minPolarAngle = Math.PI * 0.24;
  controls.maxPolarAngle = Math.PI * 0.52;
  controls.minAzimuthAngle = -Math.PI * 0.35;
  controls.maxAzimuthAngle = Math.PI * 0.35;
  controls.update();

  // -------------------------------------------------------------------------
  // 2. Clean Industrial Studio Environment Map (PMREM)
  // -------------------------------------------------------------------------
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
        // Overhead crisp white studio softbox (14 x 8, rotated flat)
        { center: [0, 8, 1], normal: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], half: [7, 4], color: lin(0xffffff, 2.6) },
        // Left cool-blue studio fill panel
        lookAtPanel([-9, 3, 4], [0, 1.2, 0], 6, 10, lin(0x9ecaff, 1.8)),
        // Right warm-neutral rim strip
        lookAtPanel([9, 3.5, -1], [0, 1.2, 0], 4, 10, lin(0xffe7c2, 2.1))
      ]
    });
  }
  const ENVIRONMENT_INTENSITY = 1.15;

  // -------------------------------------------------------------------------
  // 3. Studio Lighting & Desk
  // -------------------------------------------------------------------------
  const hemiLight = { sky: lin(0xe2ecff), ground: lin(0x181b22), intensity: 0.7 };
  const keyLight = { color: lin(0xffffff), intensity: 2.5, position: [-3.5, 8.5, 5.5], target: [0, 0, 0] };

  // Cool blue under-desk & drum-bay glow
  const cyanBayLight = { color: lin(0x1ea7ff), intensity: 5.5, distance: 5.5, decay: 1.6, node: new Node() };
  cyanBayLight.node.position = [0.65, 1.05, 1.35];
  scene.add(cyanBayLight.node);

  // Warm spotlight on the knurled gold grip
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

  // Dark matte architectural studio desk
  const desk = addMesh(scene, geo.roundedBox(16, 0.4, 7, 3, 0.03), pbr({
    color: lin(0x16181d), roughness: 0.36, metalness: 0.25, clearcoat: 0.35
  }));
  desk.position = [0, -0.2, 0];
  desk.receiveShadow = true;

  // Studio front desk bevel edge catching cool blue rim
  const deskFrontFace = addMesh(scene, geo.plane(16, 2.5), pbr({ color: lin(0x13171f), roughness: 0.55, metalness: 0.2 }));
  deskFrontFace.position = [0, -1.65, 3.5];

  // -------------------------------------------------------------------------
  // 4. Photorealistic Shallow-DOF Electric-Blue Lounge Backdrop with Curtains
  // -------------------------------------------------------------------------

  // Canvas `filter: blur()` is not available in every browser (e.g. older Safari).
  // Where it is missing, the same blur is reproduced with a 3-pass box blur so the
  // artwork looks the same everywhere.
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

  /* Draws `paint(ctx)` through a Gaussian blur of `radius` px onto ctx. */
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

    // Deep obsidian-navy to rich midnight-cobalt vertical gradient
    const bg = ctx.createLinearGradient(0, 0, 0, c.height);
    bg.addColorStop(0, '#010308');
    bg.addColorStop(0.32, '#020918');
    bg.addColorStop(0.62, '#061a3c');
    bg.addColorStop(0.84, '#04122b');
    bg.addColorStop(1, '#01040b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);

    // Center-stage atmospheric cobalt-cyan halo behind the machine silhouette
    const centerHalo = ctx.createRadialGradient(1024, 540, 40, 1024, 540, 560);
    centerHalo.addColorStop(0, 'rgba(38, 152, 245, 0.28)');
    centerHalo.addColorStop(0.45, 'rgba(18, 86, 184, 0.16)');
    centerHalo.addColorStop(1, 'rgba(2, 8, 22, 0)');
    ctx.fillStyle = centerHalo;
    ctx.fillRect(0, 0, c.width, c.height);

    // Softly out-of-focus architectural light pools & recessed lounge glow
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

      // Blurred horizontal distant lounge bar-shelf & architectural cove-light strips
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

    // Soft photographic lens bokeh disc (creamy Gaussian-like falloff)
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

    // Intentional architectural bokeh clusters framed between the curtains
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

    // Soft draped midnight-blue velvet curtains framing the left & right sides
    function drawCurtainSide(g, startX, endX, foldCount, inwardDir) {
      const totalW = Math.abs(endX - startX);
      const foldW = totalW / foldCount;
      const minX = Math.min(startX, endX);

      // Deep velvet curtain base shadow
      const baseGrad = g.createLinearGradient(startX, 0, endX, 0);
      baseGrad.addColorStop(0, 'rgba(1, 3, 10, 0.96)');
      baseGrad.addColorStop(0.72, 'rgba(3, 10, 26, 0.88)');
      baseGrad.addColorStop(1, 'rgba(4, 14, 34, 0)');
      g.fillStyle = baseGrad;
      g.fillRect(minX, 0, totalW, c.height);

      // Undulating vertical velvet pleats catching soft cobalt & cyan rim light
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

    withBlur(ctx, 9, (g) => {
      drawCurtainSide(g, 420, 710, 7, 1);
      drawCurtainSide(g, 1628, 1338, 7, -1);
    });

    return c;
  }

  const makeTexture = (cnv, opts) => (renderer ? renderer.createTexture(cnv, opts) : { canvas: cnv });
  const refreshTexture = (tex, cnv) => { if (renderer) renderer.updateTexture(tex, cnv); };

  const backdropCanvas = createBlueBokehBackdropTexture();
  const backdropMesh = addMesh(
    scene,
    geo.cylinder(18, 18, 15, 48, 1, true, Math.PI * 0.58, Math.PI * 0.84),
    { type: 'basic', color: [1, 1, 1], map: makeTexture(backdropCanvas, { srgb: true }), side: 'back', fog: false }
  );
  backdropMesh.position = [0, 3.2, -1.5];

  // Giant ultra-bold modern slogan in pearl-ceramic white behind the top of the machine
  const sloganCanvas = document.createElement('canvas');
  sloganCanvas.width = 2560;
  sloganCanvas.height = 520;
  const slCtx = sloganCanvas.getContext('2d');
  const SLOGAN_PLANE_W = 10.8, SLOGAN_PLANE_H = 2.2;
  const sloganMetrics = { width: SLOGAN_PLANE_W * 0.94, ascent: 0.42, descent: 0.42 };
  let sloganTex = null;

  function drawSloganTexture() {
    slCtx.clearRect(0, 0, sloganCanvas.width, sloganCanvas.height);
    const text = 'DISCOVER YOUR DESTINY';
    let fontSize = 248;
    let tracking = 4;
    let widths = [];
    let totalWidth = 0;

    for (; fontSize >= 150; fontSize -= 4) {
      slCtx.font = `400 ${fontSize}px "Anton", "Archivo Black", sans-serif`;
      tracking = fontSize * 0.015;
      widths = [...text].map((ch) => slCtx.measureText(ch).width);
      totalWidth = widths.reduce((a, b) => a + b, 0) + tracking * (text.length - 1);
      if (totalWidth <= sloganCanvas.width - 80) break;
    }

    slCtx.textBaseline = 'middle';
    slCtx.textAlign = 'left';

    let cursorX = (sloganCanvas.width - totalWidth) / 2;
    const centerY = sloganCanvas.height / 2;

    const textGrad = slCtx.createLinearGradient(0, centerY - 120, 0, centerY + 120);
    textGrad.addColorStop(0, '#f4f6fa');
    textGrad.addColorStop(0.55, '#e5e8ed');
    textGrad.addColorStop(1, '#c8d0dc');

    slCtx.save();
    slCtx.shadowColor = 'rgba(2, 10, 28, 0.65)';
    slCtx.shadowBlur = 24;
    slCtx.shadowOffsetY = 8;
    slCtx.fillStyle = textGrad;

    [...text].forEach((ch, idx) => {
      slCtx.fillText(ch, cursorX, centerY);
      cursorX += widths[idx] + tracking;
    });
    slCtx.restore();

    // measured extents, used by the responsive framing (section 14)
    const m = slCtx.measureText(text);
    const unit = SLOGAN_PLANE_H / sloganCanvas.height;
    sloganMetrics.width = (totalWidth * SLOGAN_PLANE_W) / sloganCanvas.width;
    sloganMetrics.ascent = (m.actualBoundingBoxAscent || fontSize * 0.4) * unit;
    sloganMetrics.descent = (m.actualBoundingBoxDescent || fontSize * 0.4) * unit;

    if (sloganTex) refreshTexture(sloganTex, sloganCanvas);
  }

  drawSloganTexture();
  sloganTex = makeTexture(sloganCanvas, { srgb: true, anisotropy: renderer ? renderer.maxAnisotropy : 1 });

  const sloganMesh = new Mesh(geo.plane(SLOGAN_PLANE_W, SLOGAN_PLANE_H), {
    type: 'basic', color: [1, 1, 1], map: sloganTex, transparent: true, depthWrite: false, fog: false, blending: 'normal'
  });
  sloganMesh.position = [0.08, 3.14, -1.15];
  scene.add(sloganMesh);

  // Soft optical-disc bokeh sprites for subtle 3D parallax depth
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

  // -------------------------------------------------------------------------
  // 5. Shared Industrial-Luxury Materials
  // -------------------------------------------------------------------------
  // (three.js r169 replaces each material's envMapIntensity with
  //  scene.environmentIntensity when scene.environment is used, so the
  //  per-material values of the original all render at 1.15.)
  const matCeramicWhite = pbr({ color: lin(0xe5e8ed), metalness: 0.08, roughness: 0.32, clearcoat: 0.35, clearcoatRoughness: 0.2 });
  const matGunmetal = pbr({ color: lin(0x262a30), metalness: 0.82, roughness: 0.28, clearcoat: 0.25 });
  const matTitanium = pbr({ color: lin(0x7a818c), metalness: 0.92, roughness: 0.2 });
  const matKnurledGold = pbr({ color: lin(0xe6a122), metalness: 0.94, roughness: 0.24, clearcoat: 0.4 });
  const matCobaltCollar = pbr({ color: lin(0x1678ff), metalness: 0.88, roughness: 0.22 });

  // -------------------------------------------------------------------------
  // 6. Upright Industrial-Luxury Dual-Drum Slot Machine
  // -------------------------------------------------------------------------
  const machine = new Node();
  scene.add(machine);

  // Gunmetal base plinth
  const basePlinth = addMesh(machine, geo.roundedBox(2.48, 0.36, 1.56, 5, 0.06), matGunmetal);
  basePlinth.position = [0, 0.18, 0];
  basePlinth.castShadow = true;

  // Main upright matte pearl-ceramic cabinet
  const mainBody = addMesh(machine, geo.roundedBox(2.22, 2.66, 1.38, 8, 0.22), matCeramicWhite);
  mainBody.position = [0, 1.62, 0];
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;

  // Dark gunmetal anodized top crown armor
  const topArmor = addMesh(machine, geo.roundedBox(2.26, 0.56, 1.42, 6, 0.14), matGunmetal);
  topArmor.position = [0, 2.74, 0.01];
  topArmor.castShadow = true;

  // Emissive cobalt-blue lamp strip across crown
  const matCrownLamp = pbr({
    color: lin(0x1678ff), metalness: 0.78, roughness: 0.2, emissive: lin(0x38bdf8), emissiveIntensity: 0.12
  });
  const crownRib = addMesh(machine, geo.roundedBox(1.6, 0.06, 0.12, 3, 0.02), matCrownLamp);
  crownRib.position = [0, 2.76, 0.7];
  // (The original also flashed a point light in front of the strip, which put a
  //  blinking hot spot on the crown. Removed on request: only the strip itself blinks.)

  // Horizontal cooling louver vents below front deck
  const ventGeo = geo.box(1.36, 0.024, 0.04);
  for (let v = 0; v < 4; v++) {
    const vent = addMesh(machine, ventGeo, matGunmetal);
    vent.position = [0, 0.68 - v * 0.06, 0.69];
  }

  // -------------------------------------------------------------------------
  // 7. Centered Electric-Blue Dual-Drum Bay
  // -------------------------------------------------------------------------
  const windowBezel = addMesh(machine, geo.roundedBox(1.92, 1.16, 0.18, 6, 0.24), matGunmetal);
  windowBezel.position = [0, 1.62, 0.64];
  windowBezel.castShadow = true;

  const chamberBack = addMesh(machine, geo.roundedBox(1.74, 0.96, 0.2, 4, 0.18), { type: 'basic', color: lin(0x052d6e) });
  chamberBack.position = [0, 1.62, 0.58];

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
    const DIM = lin(0x6b82a8);

    function drawSlotToCanvas(canvas, text) {
      const sctx = canvas.getContext('2d');
      const grad = sctx.createLinearGradient(0, 0, slotW, 0);
      grad.addColorStop(0, '#176ec9');
      grad.addColorStop(0.2, '#40a8f5');
      grad.addColorStop(0.5, '#8ce0ff');
      grad.addColorStop(0.8, '#40a8f5');
      grad.addColorStop(1, '#176ec9');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, slotW, slotH);

      sctx.fillStyle = '#031530';
      sctx.fillRect(0, 0, 7, slotH);

      sctx.save();
      sctx.translate(slotW / 2, slotH / 2);
      sctx.rotate(Math.PI / 2);
      sctx.textAlign = 'center';
      sctx.textBaseline = 'middle';
      sctx.shadowColor = 'rgba(255, 255, 255, 0.38)';
      sctx.shadowOffsetY = 1;
      sctx.shadowBlur = 0;
      sctx.fillStyle = '#030712';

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
      drumGroup, render, setFaceText, rebuildCache, slotCount,
      faceCanvas: (i) => getSlotEntry(faceTexts[i]).canvas,
      faceColor: (i) => faceMeshes[i].material.color
    };
  }

  // Taller 4-face wide reel: main answer fills most of the window while adjacent drums peek slightly
  const drumTexCtrl = createCyberDrumController(drumPhrases);
  const drum = drumTexCtrl.drumGroup;
  drum.position = [0, 1.62, 0.50];
  drum.rotation[0] = Math.PI / 4;
  machine.add(drum);

  // Fine protective mesh overlay over the two drums
  const meshCanvas = document.createElement('canvas');
  meshCanvas.width = 64;
  meshCanvas.height = 64;
  const mCtx = meshCanvas.getContext('2d');
  mCtx.clearRect(0, 0, 64, 64);
  mCtx.strokeStyle = 'rgba(8, 16, 30, 0.06)';
  mCtx.lineWidth = 4;
  mCtx.beginPath();
  mCtx.moveTo(0, 0); mCtx.lineTo(64, 64);
  mCtx.moveTo(64, 0); mCtx.lineTo(0, 64);
  mCtx.stroke();
  const meshTex = makeTexture(meshCanvas, { srgb: false, repeat: true });

  const windowMeshOverlay = new Mesh(geo.roundedBox(1.72, 0.92, 0.02, 2, 0.16), {
    type: 'basic', color: [1, 1, 1], map: meshTex, uvRepeat: [28, 12], transparent: true, depthWrite: false, blending: 'normal'
  });
  windowMeshOverlay.position = [0, 1.62, 0.88];
  machine.add(windowMeshOverlay);

  // -------------------------------------------------------------------------
  // 9. Easy-to-Reach Vertical Pull Lever with Knurled Amber-Gold Grip
  // -------------------------------------------------------------------------
  const leverPivot = new Node();
  leverPivot.position = [1.18, 1.56, 0.05];
  machine.add(leverPivot);

  const pivotHub = addMesh(leverPivot, geo.cylinder(0.18, 0.2, 0.18, 28), matGunmetal);
  pivotHub.rotation[2] = Math.PI / 2;

  // Curved heavy-duty titanium arm rising cleanly on the right side
  const armMesh = addMesh(leverPivot, geo.tube([
    [0.06, 0.0, 0],
    [0.38, 0.16, 0],
    [0.46, 0.75, 0],
    [0.42, 1.24, 0]
  ], 40, 0.055, 18), matTitanium);
  armMesh.castShadow = true;

  // Knurled amber-gold cylindrical grip handle at top of lever
  const goldGrip = addMesh(leverPivot, geo.cylinder(0.115, 0.115, 0.36, 32), matKnurledGold);
  goldGrip.position = [0.42, 1.38, 0];
  goldGrip.castShadow = true;

  // Rounded gold cap + cobalt-blue anodized collar at base of grip
  const gripCap = addMesh(leverPivot, geo.sphere(0.115, 24, 24), matKnurledGold);
  gripCap.position = [0.42, 1.56, 0];

  const collar = addMesh(leverPivot, geo.cylinder(0.125, 0.125, 0.06, 32), matCobaltCollar);
  collar.position = [0.42, 1.18, 0];

  // Invisible generous hit target for easy clicking
  const leverHit = new Mesh(geo.cylinder(0.32, 0.32, 1.6, 12), { type: 'none' });
  leverHit.position = [0.42, 0.95, 0];
  leverHit.visible = false;
  leverPivot.add(leverHit);

  // -------------------------------------------------------------------------
  // 11. Post-Processing Pipeline (ACES + Crisp Bloom)
  // -------------------------------------------------------------------------
  // UnrealBloomPass(strength 0.32, radius 0.5, threshold 0.85). With radius 0.5
  // every mip factor lerps to 0.6, so the composite is 0.32 * 0.6 * sum(mips).
  const BLOOM = { strength: 0.32, factor: 0.6, threshold: 0.85 };

  // Directional-light shadow camera (left -5, right 5, top 5, bottom -2, near 1, far 25)
  const shadowView = m4.lookAt(m4.create(), keyLight.position, keyLight.target, [0, 1, 0]);
  const shadowProj = m4.ortho(m4.create(), -5, 5, -2, 5, 1, 25);
  const shadowViewProj = m4.multiply(m4.create(), shadowProj, shadowView);
  const shadowBiasMatrix = new Float32Array([0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, 0.5, 0.5, 0.5, 1]);
  const shadowMatrix = m4.multiply(m4.create(), shadowBiasMatrix, shadowViewProj);
  const shadowCasters = meshes.filter((m) => m.castShadow);
  const keyDir = v3.normalize(v3.sub(keyLight.position, keyLight.target));

  const opaqueList = meshes.filter((m) => m.material.type === 'pbr' || m.material.type === 'basic');
  const transparentList = [...sprites, sloganMesh, windowMeshOverlay];

  // -------------------------------------------------------------------------
  // 12. Pull Lever Animation, Lottery Audio & Interaction API
  // -------------------------------------------------------------------------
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

    // Filtered mechanical flapper transient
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

    // Subtle low-end wooden/metal body tap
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
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66]; // C5 E5 G5 B5 D6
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
  let crownBlinkStart = -1;

  function resetCrownLamp() {
    crownBlinkStart = -1;
    matCrownLamp.emissiveIntensity = 0.12;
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

  /* near = 'lever': show the hint next to the gold grip instead of above the button */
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

  /* keeps the lever hint just above the grip cap, inside the viewport */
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

  // -------------------------------------------------------------------------
  // 12a. Question checks (all local, nothing leaves the browser)
  // The question is always "Should I …", so a valid continuation is a decision
  // by construction. Two cases still get a message on the drum instead of an
  // answer: gibberish, and continuations that turn it into a factual question
  // ("Should I what is 2+2?"). When unsure, the question is accepted.
  // -------------------------------------------------------------------------
  const MSG_INVALID = 'FORMULATE A CORRECT QUESTION.';
  const MSG_NOT_DECISION = 'SORRY, THIS IS NOT A QUESTION ABOUT A LIFE DECISION.';

  const KEYBOARD_RUNS = (() => {
    const runs = [];
    const add = (row, len) => {
      for (const r of [row, [...row].reverse().join('')]) {
        for (let i = 0; i + len <= r.length; i++) runs.push(r.slice(i, i + len));
      }
    };
    add('qwertyuiop', 5); // 5 letters: 4-letter runs occur in real words ("property")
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

  // whole-word keyboard / alphabet fragments ("asd", "qwe", "abc", "xyz", "abcdef")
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
  // filler / test words: an input made only of these is not a question
  const JUNK_WORDS = new Set(('test testing tests asdf lol lmao rofl xd ok okay k yes no maybe hi hello hey yo ' +
    'bla blah blabla haha hehe hihi hmm hm idk whatever nothing something anything random text word words ' +
    'lorem ipsum dolor foo bar baz qwerty sth tak nie dupa cos coś nic').split(' '));
  const SHORT_VERBS = new Set(['go', 'do', 'be']);

  /* 0 = looks like a word, 0.5 = suspicious, 1 = clearly not a word */
  function wordBadness(w) {
    if (w.length > 24) return 1;
    if (/^(.)\1+$/u.test(w)) return 1;                       // "aaa", "dd"
    if (w.length >= 4 && /^(.{1,4})\1+$/u.test(w)) return 1;  // "asdasd", "hahaha", "jiji"
    if (KEYBOARD_RUNS.some((run) => w.includes(run))) return 1;
    if (w.length >= 3 && w.length <= 4 && KEYBOARD_TRIGRAMS.has(w.slice(0, 3)) && KEYBOARD_TRIGRAMS.has(w.slice(-3))) return 1;
    if (w.length >= 3 && ALPHABET.includes(w)) return 1;    // "abc", "xyz", "abcdef"
    if (!/^[a-z]+$/.test(w)) return 0;                       // accented / other scripts: generic checks only
    if (w.length >= 3 && !/[aeiouy]/.test(w)) return 1;
    if (/[bcdfghjklmnpqrstvwxz]{5,}/.test(w)) return 1;
    let rare = 0;
    for (let i = 0; i + 2 <= w.length; i++) if (RARE_BIGRAMS.has(w.slice(i, i + 2))) rare++;
    if (rare >= 2 || (rare === 1 && w.length <= 5)) return 1;
    if (w.length >= 6 && new Set(w).size / w.length <= 0.5) return 0.5; // "sadasd", "ewrwer"
    return 0;
  }

  /* 'ok' | 'invalid' | 'not-decision' for the text typed after "Should I" */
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
  window.classifySlotQuestion = classifyQuestion; // handy for checking phrases in the console

  let questionVerdict = 'ok';
  let spinMessage = null;

  // -------------------------------------------------------------------------
  // 12b. Rotating hint after "Should I" — wiped out to the left, then wiped
  // in to the right behind a playhead (the portfolio's Interaction Design motion)
  // -------------------------------------------------------------------------
  // an array = [full, short]: the short wording is used when the full one does not fit (phones)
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

  /* shows the longest wording that fits the field; shrinks the last one only as a final resort */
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
    // constant wipe speed, so long hints take proportionally longer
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

  // The asked question stays in the field during the spin and after the answer,
  // until "Ask again" or until the user starts typing a new one.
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

  /* typing over the previous question starts a new round, like "Ask again" */
  function startNewQuestion() {
    staleQuestion = false;
    resetCrownLamp();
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

    // the drum still spins for every question, but lands on a message when the check failed
    spinMessage = questionVerdict === 'invalid' ? MSG_INVALID
      : questionVerdict === 'not-decision' ? MSG_NOT_DECISION : null;

    playLeverClack();
    resetCrownLamp();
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
    resetCrownLamp();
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
      resetCrownLamp();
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
  const leverTargets = [goldGrip, gripCap, collar, armMesh, leverHit];
  const clickTargets = [goldGrip, gripCap, collar, armMesh, leverHit, windowMeshOverlay];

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
  // touch has no hover: let the machine settle back once the finger lifts
  window.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') resetPointerParallax(); });
  window.addEventListener('pointercancel', resetPointerParallax);

  const pickSurface = renderer ? canvas : container;
  pickSurface.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  pickSurface.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
    if (!renderer) {
      triggerPull();
      return;
    }
    const ray = rayFromPointer(e.clientX, e.clientY);
    if (QA.raycast(ray.origin, ray.dir, leverTargets)) triggerPull('lever');
    else if (QA.raycast(ray.origin, ray.dir, clickTargets)) triggerPull();
  });

  // -------------------------------------------------------------------------
  // 14. Responsive framing (RWD)
  // Desktop keeps the original camera exactly. When the machine would not fit
  // between the question form and the button (phones, tablets, short windows),
  // the camera dollies out along its original direction and the lens is
  // shifted so the machine sits in the free area. On narrow screens the
  // slogan is scaled to stay fully readable and lifted above the crown.
  // -------------------------------------------------------------------------
  const DEFAULT_OFFSET = v3.sub(defaultCamPos, defaultTarget);
  const D0 = v3.length(DEFAULT_OFFSET);
  const DEFAULT_DIR = v3.normalize(DEFAULT_OFFSET);
  const TAN_V = Math.tan(FOV / 2);
  const MACHINE_MIN = [-1.24, 0, -0.78];
  const MACHINE_MAX = [1.74, 3.24, 0.9];
  const CROWN_TOP_Y = 3.02, CROWN_FRONT_Z = 0.72;
  const LEVER_TOP_Y = 3.24, LEVER_FRONT_Z = 0.17;
  const SLOGAN_X = 0.08, SLOGAN_Y = 3.14, SLOGAN_Z = -1.15, SLOGAN_BOB = 0.055;

  const layout = { d: D0, shiftX: 0, shiftY: 0, sloganScale: 1, sloganY: SLOGAN_Y };
  const _view = m4.create(), _proj = m4.create(), _vp = m4.create();

  // usableX: share of the half-width the slogan may use; centerNdc: where its
  // centre lands on screen after the lens shift (so it never runs off an edge)
  function sloganLayoutFor(d, aspect, usableX, centerNdc) {
    const camY = defaultTarget[1] + DEFAULT_DIR[1] * d;
    const camZ = defaultTarget[2] + DEFAULT_DIR[2] * d;
    const visibleW = 2 * (camZ - SLOGAN_Z) * TAN_V * aspect * Math.max(0.2, usableX - Math.abs(centerNdc || 0));
    const s = Math.min(1, visibleW / sloganMetrics.width);
    // height on the slogan plane hidden behind the crown / lever grip, seen from the camera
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
    for (let i = 0; i < 8; i++) {
      const p = m4.transformPoint(_vp, [
        i & 1 ? MACHINE_MAX[0] : MACHINE_MIN[0],
        i & 2 ? MACHINE_MAX[1] : MACHINE_MIN[1],
        i & 4 ? MACHINE_MAX[2] : MACHINE_MIN[2]
      ]);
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
    const mx = Math.max(12, W * 0.035, Math.min(W * 0.07, 28)); // side margin for the machine
    const usableX = 1 - (2 * mx) / W;
    const sloganUsableX = 1 - (2 * Math.max(12, W * 0.012)) / W;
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
    // re-fit the slogan now that its on-screen centre (after the shift) is known
    const sl = sloganLayoutFor(d, aspect, sloganUsableX, b.sloganCenterX + layout.shiftX);
    layout.sloganScale = sl.s;
    layout.sloganY = sl.y;

    controls.setDistanceScale(D0, 4.6, 13.0, d / D0);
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
  // applied at the start of the next animation frame, right before it renders,
  // so a resize never shows a cleared (black) canvas for a frame
  function queueResize() {
    layoutQueued = true;
  }
  window.addEventListener('resize', queueResize);
  window.addEventListener('orientationchange', queueResize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', queueResize);
  if (window.ResizeObserver) new ResizeObserver(queueResize).observe(heroTopEl);

  // Web fonts: redraw the canvas artwork once Anton / Space Grotesk are ready
  function onFontsReady() {
    drawSloganTexture();
    if (!isSpinning) drumTexCtrl.rebuildCache();
    queueResize();
  }
  if (document.fonts && document.fonts.load) {
    Promise.all([
      document.fonts.load('400 248px "Anton"'),
      document.fonts.load('700 38px "Space Grotesk"')
    ]).catch(() => {}).then(() => document.fonts.ready).then(onFontsReady, onFontsReady);
  }

  // -------------------------------------------------------------------------
  // 2D fallback (only when WebGL 2 is unavailable): the same drum faces,
  // painted flat, driven by the same spin state.
  // -------------------------------------------------------------------------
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
    const cx = W / 2, cy = (top + bottom) / 2;
    const faceW = Math.min(W * 0.86, 620 * pixelRatio()), faceH = faceW / 2;
    const sw = Math.min(W * 0.92, faceW * 1.25), sh = (sw * sloganCanvas.height) / sloganCanvas.width;
    g.drawImage(sloganCanvas, cx - sw / 2, cy - faceH * 0.5 - sh * 0.92, sw, sh);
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
        g.fillStyle = 'rgba(5, 20, 50, 0.55)';
        g.fillRect(-faceH / 2, -faceW / 2, faceH, faceW);
      }
      g.restore();
    }
    g.restore();
    g.strokeStyle = 'rgba(38, 42, 48, 1)';
    g.lineWidth = 10 * pixelRatio();
    g.strokeRect(cx - faceW / 2, cy - faceH / 2, faceW, faceH);
  }

  // -------------------------------------------------------------------------
  // 13. Animation Loop
  // -------------------------------------------------------------------------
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
  const pointLights = [cyanBayLight, goldGripLight]; // the shader has 3 slots; unused ones stay black

  function updateCamera() {
    camera.position = controls.position.slice();
    camera.target = controls.target.slice();
    const W = window.innerWidth || 1, H = window.innerHeight || 1;
    m4.lookAt(camera.view, camera.position, camera.target, [0, 1, 0]);
    m4.perspective(camera.proj, FOV, W / H, 0.1, 100, layout.shiftX, layout.shiftY);
    m4.multiply(camera.viewProj, camera.proj, camera.view);
    m4.invert(camera.invViewProj, camera.viewProj);
  }

  function renderFrame() {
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
      lightScratch.pointColor.set(v3.scale(L.color, L.intensity), i * 3);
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
      envIntensity: ENVIRONMENT_INTENSITY,
      exposure: TONE_MAPPING_EXPOSURE,
      bloom: BLOOM,
      lights: {
        hemiSky: v3.scale(hemiLight.sky, hemiLight.intensity),
        hemiGround: v3.scale(hemiLight.ground, hemiLight.intensity),
        dirColor: v3.scale(keyLight.color, keyLight.intensity),
        dirDir: keyDir,
        pointPos: lightScratch.pointPos,
        pointColor: lightScratch.pointColor,
        pointDistance: lightScratch.pointDistance,
        pointDecay: lightScratch.pointDecay
      },
      shadow: { casters: shadowCasters, viewProj: shadowViewProj, matrix: shadowMatrix, bias: -0.0004 },
      opaque: opaqueList,
      transparent
    });
  }

  let running = true;

  function animate() {
    if (!running) return;
    requestAnimationFrame(animate);
    if (layoutQueued) resize();

    const nowSec = performance.now() * 0.001;
    const calm = reduceMotion();
    // Gentle hovering motion on the 3D slogan behind the machine
    sloganMesh.position[1] = layout.sloganY + (calm ? 0 : Math.sin(nowSec * 1.15) * SLOGAN_BOB);
    sloganMesh.rotation[2] = calm ? 0 : Math.sin(nowSec * 0.7) * 0.004;

    // Expressive mouse-responsive spatial movement & tilt; locks smoothly when hovering the lever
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
        crownBlinkStart = performance.now();
        playWinChime();
      }
    }

    if (crownBlinkStart >= 0) {
      const blinkDt = (performance.now() - crownBlinkStart) / 1000;
      if (blinkDt < 1.6) {
        const phase = (blinkDt % 0.4) / 0.4;
        const pulse = Math.pow(Math.sin(phase * Math.PI), 2);
        matCrownLamp.emissiveIntensity = 0.12 + pulse * 4.8;
      } else {
        resetCrownLamp();
      }
    }

    controls.update();
    updateCamera();
    scene.updateWorld(null);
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

  resize();
  animate();
  requestAnimationFrame(() => {
    setTimeout(() => {
      loaderEl.classList.add('fade-out');
    }, 250);
  });
})();
