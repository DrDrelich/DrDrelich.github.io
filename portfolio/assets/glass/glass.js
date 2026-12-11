/* Ribbed glass pane over the homepage.
   - The pane refracts a snapshot of the live page through vertical ribs, heavily frosted
     (25 % of the view stays sharp).
   - Every pointer stroke leaves a scratch along its exact path.
   - A scratch longer than 1 cm cracks the pane 1 s after the scratch began: the crack runs
     along the scratch in both directions to the edges, micro-cracks split the glass around
     it into small fragments, then all pieces fall under gravity.
   - The view is fully clear at most 3 s after the scratch began.
   The real page stays underneath, so whatever the pieces uncover is the live site. */
(function () {
  'use strict';
  // a refresh always shows the glass again, even after it was broken in this visit
  function reloaded() {
    try { var n = performance.getEntriesByType('navigation')[0]; return !!n && n.type === 'reload'; } catch (e) { return false; }
  }
  // the "break the glass" sign stuck on the pane; loaded once, so a re-boot can draw it at once
  var signImg = new Image();
  signImg.decoding = 'async';
  signImg.src = (function () {
    var me = document.currentScript && document.currentScript.src;
    return me ? me.replace(/glass\.js(\?[^#]*)?$/, 'sign.png?v=2') : 'assets/glass/sign.png?v=2';
  })();

  // boot() builds one pane; a light/dark switch boots a fresh one once the last was broken
  function boot(again) {

  var root = document.documentElement;
  var PRESETS = {
    // v1: wide vertical ribs, heavily frosted (25 % of the view stays sharp)  ->  ?glass=v1
    v1: { rib: 22, orient: 0, lens: 0.45, clear: 0.25, frost: 11, aniso: [0.7, 1], ca: 1.5, tex: 1.5, vary: 0,
          shade: [0.09, 0.05, 0.06, 0.16], shapeW: [0.78, 0.34, 0.07, 0.07],
          veilLight: [0.985, 0.98, 0.975, 0.30], veilDark: [0.72, 0.78, 0.76, 0.14] },
    // v2: fine, clear vertical reeds; each reed magnifies its strip, colour fringes  ->  ?glass=v2
    v2: { rib: 8, orient: 0, lens: -0.3, clear: 0.9, frost: 3.5, aniso: [0.7, 1], ca: 2.4, tex: 2, vary: 0,
          shade: [0.06, 0.03, 0.06, 0.12], shapeW: [0.70, 0.40, 0.16, 0.16],
          veilLight: [1, 1, 1, 0.05], veilDark: [0.80, 0.85, 0.85, 0.04] },
    // v3: fine horizontal reeded glass (5 px reeds): each reed squeezes a taller band of the page,
    // smeared across the reeds only, cool grey-green glass tint, reeds slightly uneven
    v3: { rib: 5, orient: 1, lens: 0.7, clear: 0.2, frost: 6, aniso: [1, 0.15], lod: 0.6, ca: 0.8, tex: 1.5, vary: 1,
          shade: [0.10, 0.06, 0.14, 0.18], shapeW: [0.72, 0.38, 0.12, 0.14],
          veilLight: [0.80, 0.845, 0.835, 0.20], veilDark: [0.62, 0.68, 0.67, 0.11] },
    // v4: v3 with grooves twice as wide (10 px reeds), the default; v3 stays at ?glass=v3
    v4: { rib: 10, orient: 1, lens: 0.7, clear: 0.2, frost: 6, aniso: [1, 0.15], lod: 0.6, ca: 0.8, tex: 1.5, vary: 1,
          shade: [0.10, 0.06, 0.14, 0.18], shapeW: [0.72, 0.38, 0.12, 0.14],
          veilLight: [0.80, 0.845, 0.835, 0.20], veilDark: [0.62, 0.68, 0.67, 0.11] }
  };
  var ALIAS = { frost: 'v1', reeded: 'v2' };
  var pick = /[?&]glass=(\w+)/.exec(location.search);
  var PRESET = pick ? (ALIAS[pick[1]] || pick[1]) : 'v4';
  if (!PRESETS[PRESET]) PRESET = 'v4';
  var P = PRESETS[PRESET];
  var DBG = window.__glass = { timeScale: 1, preset: PRESET, p: P };
  if (/[?&]shot\b/.test(location.search)) { root.classList.add('gl-done'); return; }
  // once per visit: after the pane has been broken, coming back to the homepage in this tab
  // skips it; a refresh, a ?glass= link or a light/dark switch shows it again
  // (the inline check in index.html hides the CSS cover early)
  var SEEN = 'gl-seen';
  try {
    if (!again && sessionStorage.getItem(SEEN) === '1' && !pick && !reloaded()) { root.classList.add('gl-done'); return; }
  } catch (e) {}
  root.classList.remove('gl-done');
  root.classList.add('gl-live');
  if (PRESET !== 'v4') root.classList.add('gl-' + PRESET);

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var TEX = Math.min(window.devicePixelRatio || 1, P.tex);
  var T_CRACK = 1000;      // ms from the first point of the scratch to the first crack
  var T_END = 3000;        // ms from the first point of the scratch to a clear view
  var PAUSE = 110;         // ms without movement ends a stroke
  var CAP = 1000;          // a stroke still under 1 cm after this long starts over
  var CM = cmInPx();

  var W = 0, H = 0, PW = 0, PH = 0;
  var state = 'intact';    // intact -> armed -> cracking -> done
  var T0 = 0, armedStroke = null, F = null;
  var stroke = null, lastMove = -1e9, strokeChanged = false;
  var marksUp = true, lineUp = true, synth = null, raf = 0;

  /* ---------- elements ---------- */
  var pane = document.createElement('div');
  pane.id = 'gl-pane';
  pane.setAttribute('aria-hidden', 'true');
  var cv = document.createElement('canvas');
  pane.appendChild(cv);
  document.body.appendChild(pane);

  var markC = document.createElement('canvas'), markX = markC.getContext('2d');
  var lineC = document.createElement('canvas'), lineX = lineC.getContext('2d');

  var gl = null;
  try { if (!/[?&]glass-nogl\b/.test(location.search)) gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true }); } catch (e) { gl = null; }
  if (!gl) { cv.remove(); pane.appendChild(markC); pane.appendChild(lineC); }

  sizeCanvases(false);

  /* ---------- the sign on the glass ---------- */
  // It is drawn into the marks layer, which lives in glass coordinates: it sits on the pane,
  // scratches and cracks run over it, and its pieces fall with the glass.
  var signAt = null;
  function signRect() {
    var nw = signImg.naturalWidth, nh = signImg.naturalHeight;
    var grid = document.querySelector('.canvas > .grid');
    // 72 to 117 CSS px wide; the PNG is drawn at 2x, so it stays sharp on retina screens
    var w = clamp((grid ? grid.getBoundingClientRect().width : W) * 0.0766, 72, 117);
    var h = w * nh / nw;
    var cx = W / 2, cy = H * 0.867;
    // between the Native Mobile Apps and SaaS Dashboard cards, its lower edge level with
    // the middle of their buttons
    var a = document.querySelector('#native-mobile-apps > .card');
    var b = document.querySelector('#saas-dashboard-workflow > .card');
    if (a && b) {
      var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      var ctas = a.querySelectorAll('.cta'), cta = ctas.length ? ctas[ctas.length - 1].getBoundingClientRect() : null;
      var y = cta ? (cta.top + cta.bottom) / 2 - h / 2 : Math.min(ra.bottom, rb.bottom) - w * 0.68;
      if (rb.left >= ra.right - 1 && Math.abs(ra.bottom - rb.bottom) < 40 && y > h / 2 + 8 && y < H - h / 2 - 8) {
        cx = (ra.right + rb.left) / 2;
        cy = y;
      }
    }
    cx = clamp(cx, w / 2 + 8, W - w / 2 - 8);
    cy = clamp(cy, h / 2 + 8, H - h / 2 - 8);
    return { x: cx - w / 2, y: cy - h / 2, w: w, h: h, W: W, H: H };
  }
  function drawSign() {
    if (!signImg.complete || !signImg.naturalWidth) return;
    if (signAt) {
      // a resize stretched the old copy along with the marks: clear it before drawing anew
      var sx = W / signAt.W, sy = H / signAt.H;
      markX.clearRect(signAt.x * sx - 2, signAt.y * sy - 2, signAt.w * sx + 4, signAt.h * sy + 4);
    }
    signAt = signRect();
    markX.save();
    markX.imageSmoothingEnabled = true;
    markX.imageSmoothingQuality = 'high';
    markX.drawImage(signImg, signAt.x, signAt.y, signAt.w, signAt.h);
    markX.restore();
    marksUp = true;
  }
  if (signImg.complete && signImg.naturalWidth) drawSign();
  else signImg.addEventListener('load', function () {
    if (state === 'intact' || state === 'armed') { drawSign(); kick(); }
  }, { once: true });
  DBG.sign = function () { return signAt; };

  /* ---------- helpers ---------- */
  function cmInPx() {
    var d = document.createElement('div');
    d.style.cssText = 'position:absolute;left:-200px;top:0;width:1cm;height:1px;visibility:hidden';
    document.body.appendChild(d);
    var w = d.getBoundingClientRect().width;
    d.remove();
    return w > 10 ? w : 37.8;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function snap(v) { return Math.round(v * 64) / 64; }

  function sizeCanvases(keep) {
    var oldW = W, oldH = H;
    W = window.innerWidth; H = window.innerHeight;
    PW = Math.max(1, Math.round(W * DPR)); PH = Math.max(1, Math.round(H * DPR));
    cv.width = PW; cv.height = PH;
    [markC, lineC].forEach(function (c) {
      var old = null;
      if (keep && c.width > 1) {
        old = document.createElement('canvas');
        old.width = c.width; old.height = c.height;
        old.getContext('2d').drawImage(c, 0, 0);
      }
      c.width = PW; c.height = PH;
      var x = c.getContext('2d');
      x.setTransform(DPR, 0, 0, DPR, 0, 0);
      if (old) x.drawImage(old, 0, 0, oldW, oldH);
    });
    marksUp = lineUp = true;
  }

  /* ---------- scratches ---------- */
  function drawScratch(ctx, st) {
    var p = st.pts, n = p.length, i, a, b, seg, s, L = st.len;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (n < 2 || L < 1.5) {
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.arc(p[0].x, p[0].y, 0.7, 0, 6.2832); ctx.fill();
      ctx.restore();
      return;
    }
    function trace(ox, oy) {
      ctx.beginPath();
      ctx.moveTo(p[0].x + ox, p[0].y + oy);
      for (var k = 1; k < n - 1; k++) {
        ctx.quadraticCurveTo(p[k].x + ox, p[k].y + oy, (p[k].x + p[k + 1].x) / 2 + ox, (p[k].y + p[k + 1].y) / 2 + oy);
      }
      ctx.lineTo(p[n - 1].x + ox, p[n - 1].y + oy);
    }
    // powdery band of ground glass along the groove
    trace(0, 0); ctx.strokeStyle = 'rgba(255,255,255,.30)'; ctx.lineWidth = 5.4; ctx.stroke();
    // soft shade beside the groove, so the scratch reads on light glass too
    trace(0.8, 1.0); ctx.strokeStyle = 'rgba(20,28,38,.15)'; ctx.lineWidth = 3.2; ctx.stroke();
    trace(0, 0); ctx.strokeStyle = 'rgba(255,255,255,.38)'; ctx.lineWidth = 2.2; ctx.stroke();
    // shadow wall of the groove
    trace(0.5, 0.65); ctx.strokeStyle = 'rgba(16,24,34,.52)'; ctx.lineWidth = 1.2; ctx.stroke();
    // bright, slightly jagged core: width varies and tapers at both ends
    ctx.strokeStyle = '#fff';
    s = 0;
    var jx = 0, jy = 0;
    for (i = 1; i < n; i++) {
      a = p[i - 1]; b = p[i];
      seg = Math.hypot(b.x - a.x, b.y - a.y);
      if (seg < 0.01) continue;
      var sm = s + seg / 2; s += seg;
      var rj = rng(st.seed * 31 + i * 613);
      var nx2 = -(b.y - a.y) / seg, ny2 = (b.x - a.x) / seg, jo = (rj() - 0.5) * 0.7;
      var bx2 = b.x + nx2 * jo - 0.3, by2 = b.y + ny2 * jo - 0.3;
      var taper = Math.min(1, sm / 9, (L - sm) / 9 + 0.2);
      var wv = 0.6 + 1.0 * (0.5 + 0.5 * Math.sin(sm * 0.083 + st.seed)) * (0.65 + 0.35 * Math.sin(sm * 0.29 + st.seed * 1.7));
      ctx.lineWidth = Math.max(0.35, wv * taper);
      ctx.beginPath(); ctx.moveTo(i === 1 ? a.x - 0.3 : jx, i === 1 ? a.y - 0.3 : jy); ctx.lineTo(bx2, by2); ctx.stroke();
      jx = bx2; jy = by2;
    }
    // chips, flecks and chatter marks along the groove (same for every redraw)
    for (i = 1; i < n; i++) {
      a = p[i - 1]; b = p[i];
      seg = Math.hypot(b.x - a.x, b.y - a.y);
      if (seg < 0.01) continue;
      var r = rng(st.seed * 131 + i * 977);
      var tx = (b.x - a.x) / seg, ty = (b.y - a.y) / seg;
      var k = Math.floor(seg * 0.32 + r());
      for (var j = 0; j < k; j++) {
        var t = r(), x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
        var kind = r();
        if (kind < 0.45) {
          var off = (r() - 0.5) * 5, sz = 0.5 + r() * r() * 2.2;
          x += -ty * off; y += tx * off;
          ctx.fillStyle = 'rgba(255,255,255,' + (0.55 + r() * 0.45).toFixed(2) + ')';
          ctx.beginPath();
          ctx.moveTo(x + sz, y); ctx.lineTo(x - sz * 0.6, y + sz * 0.8); ctx.lineTo(x - sz * 0.4, y - sz * 0.9);
          ctx.fill();
          if (sz > 1.1) {
            ctx.strokeStyle = 'rgba(16,24,34,.28)'; ctx.lineWidth = 0.45;
            ctx.beginPath(); ctx.moveTo(x - sz * 0.6, y + sz * 0.8); ctx.lineTo(x + sz, y); ctx.stroke();
          }
        } else if (kind < 0.62) {
          var o2 = (r() - 0.5) * 3.2;
          ctx.fillStyle = 'rgba(14,20,30,.36)';
          ctx.fillRect(x - ty * o2, y + tx * o2, 0.8, 0.8);
        } else {
          var rad = 1.6 + r() * 2.2, ang = Math.atan2(ty, tx);
          ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 + r() * 0.4).toFixed(2) + ')';
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.arc(x - tx * rad, y - ty * rad, rad, ang - 0.95, ang + 0.95);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(16,24,34,.22)';
          ctx.beginPath();
          ctx.arc(x - tx * rad + 0.5, y - ty * rad + 0.6, rad, ang - 0.8, ang + 0.8);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function startStroke(x, y, now) {
    stroke = { pts: [{ x: x, y: y }], len: 0, inLen: 0, zone: contentZone(), t0: now, seed: (Math.random() * 1e9) | 0 };
    strokeChanged = true;
  }
  function endStroke() {
    if (!stroke) return;
    drawScratch(markX, stroke);
    marksUp = true;
    var done = stroke;
    stroke = null;
    strokeChanged = true;
    if (done === armedStroke && !F) setTimeout(function () { if (!F && state === 'armed') F = buildFracture(); }, 0);
  }
  function addPoint(x, y, now) {
    if (state !== 'intact' && state !== 'armed') return;
    if (state === 'armed' && now - T0 >= T_CRACK * DBG.timeScale) return;
    if (stroke && now - lastMove > PAUSE) endStroke();
    if (stroke && stroke !== armedStroke && now - stroke.t0 > CAP) {
      var lp0 = stroke.pts[stroke.pts.length - 1];
      endStroke();
      startStroke(lp0.x, lp0.y, now);
    }
    if (!stroke) startStroke(x, y, now);
    else {
      var lp = stroke.pts[stroke.pts.length - 1];
      var d = Math.hypot(x - lp.x, y - lp.y);
      if (d >= 0.6) {
        stroke.pts.push({ x: x, y: y });
        stroke.len += d;
        stroke.inLen += lengthInside(lp.x, lp.y, x, y, stroke.zone);
        strokeChanged = true;
      }
    }
    lastMove = now;
    // every stroke scratches; only 1 cm of scratch inside the content area cracks the pane
    if (state === 'intact' && stroke.inLen > CM) { arm(stroke); DBG.armedAt = now; }
    kick();
  }
  // the content area: header, cards and the banner, within the viewport
  function contentZone() {
    var l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    [].forEach.call(document.querySelectorAll('.canvas > .header, .canvas > .grid, .dz-toast'), function (el) {
      var q = el.getBoundingClientRect();
      if (q.width < 1 || q.height < 1 || getComputedStyle(el).visibility === 'hidden') return;
      l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom);
    });
    if (l === Infinity) return { l: 0, t: 0, r: W, b: H };
    return { l: Math.max(0, l), t: Math.max(0, t), r: Math.min(W, r), b: Math.min(H, b) };
  }
  // length of the segment that lies inside the rectangle (Liang-Barsky clipping)
  function lengthInside(x0, y0, x1, y1, z) {
    var dx = x1 - x0, dy = y1 - y0, t0 = 0, t1 = 1;
    var p = [-dx, dx, -dy, dy], q = [x0 - z.l, z.r - x0, y0 - z.t, z.b - y0];
    for (var i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) return 0; continue; }
      var t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return 0; if (t > t0) t0 = t; }
      else { if (t < t0) return 0; if (t < t1) t1 = t; }
    }
    return Math.hypot(dx, dy) * (t1 - t0);
  }
  DBG.zone = contentZone;

  function arm(st) {
    state = 'armed';
    armedStroke = st;
    T0 = st.t0;
    // timers back up the frame loop, so the timeline holds even when frames are throttled
    var left = T0 - performance.now();
    setTimeout(function () { if (state === 'armed') { startCrack(); kick(); } }, Math.max(0, left + T_CRACK * DBG.timeScale));
    setTimeout(function () { if (state !== 'done') finish(); }, Math.max(0, left + T_END * DBG.timeScale));
  }

  /* ---------- fracture ---------- */
  function buildFracture() {
    var tb = performance.now();
    try { return buildFracture0(); } finally { DBG.buildMs = performance.now() - tb; }
  }
  function buildFracture0() {
    var R = rng((Math.random() * 1e9) | 0);
    var src = armedStroke.pts, i, j, k;

    // scratch resampled to ~5 px
    var sp = [{ x: src[0].x, y: src[0].y }], acc = 0;
    for (i = 1; i < src.length; i++) {
      var ax = src[i - 1].x, ay = src[i - 1].y, bx = src[i].x, by = src[i].y;
      var sl = Math.hypot(bx - ax, by - ay), pos = 0;
      while (acc + (sl - pos) >= 5) {
        pos += 5 - acc; acc = 0;
        sp.push({ x: ax + (bx - ax) * pos / sl, y: ay + (by - ay) * pos / sl });
      }
      acc += sl - pos;
    }
    var lastSrc = src[src.length - 1];
    if (Math.hypot(lastSrc.x - sp[sp.length - 1].x, lastSrc.y - sp[sp.length - 1].y) > 0.5) sp.push({ x: lastSrc.x, y: lastSrc.y });
    if (sp.length < 2) sp.push({ x: sp[0].x + 1, y: sp[0].y });

    function tangentAt(pts, idx, back) {
      var a = pts[idx], m = idx, dist = 0;
      while (dist < 22) {
        var nm = back ? m + 1 : m - 1;
        if (nm < 0 || nm >= pts.length) break;
        dist += Math.hypot(pts[nm].x - pts[m].x, pts[nm].y - pts[m].y);
        m = nm;
      }
      var dx = a.x - pts[m].x, dy = a.y - pts[m].y, l = Math.hypot(dx, dy) || 1;
      return [dx / l, dy / l];
    }
    function extend(x, y, d) {
      var out = [], ang = Math.atan2(d[1], d[0]), drift = 0;
      for (var n = 0; n < 700; n++) {
        drift = drift * 0.82 + (R() - 0.5) * 0.11;
        ang += drift * 0.5;
        x += Math.cos(ang) * 9; y += Math.sin(ang) * 9;
        out.push({ x: x, y: y });
        if (x < -30 || y < -30 || x > W + 30 || y > H + 30) break;
      }
      return out;
    }
    var e1 = extend(sp[sp.length - 1].x, sp[sp.length - 1].y, tangentAt(sp, sp.length - 1, false));
    var e0 = extend(sp[0].x, sp[0].y, tangentAt(sp, 0, true));
    var crack = e0.slice().reverse().concat(sp, e1);
    var cum = [0];
    for (i = 1; i < crack.length; i++) cum.push(cum[i - 1] + Math.hypot(crack[i].x - crack[i - 1].x, crack[i].y - crack[i - 1].y));
    var sA = cum[e0.length], sB = cum[e0.length + sp.length - 1], sMid = (sA + sB) / 2, total = cum[cum.length - 1];
    var vMain = Math.max(sMid, total - sMid, 1) / 0.32;   // front reaches both edges in 320 ms

    function near(x, y) {
      var best = 1e18, bs = 0, bx = crack[0].x, by = crack[0].y;
      for (var q = 0; q < crack.length - 1; q++) {
        var a = crack[q], b = crack[q + 1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
        var t = l2 ? clamp(((x - a.x) * dx + (y - a.y) * dy) / l2, 0, 1) : 0;
        var px = a.x + dx * t, py = a.y + dy * t, d2 = (x - px) * (x - px) + (y - py) * (y - py);
        if (d2 < best) { best = d2; bs = cum[q] + Math.sqrt(l2) * t; bx = px; by = py; }
      }
      return { d: Math.sqrt(best), s: bs, x: bx, y: by };
    }
    function frontAt(s) { return Math.abs(s - sMid) / vMain * 1000; }
    function pointAt(s) {
      var q = 0;
      while (q < cum.length - 2 && cum[q + 1] < s) q++;
      var l = cum[q + 1] - cum[q] || 1, t = clamp((s - cum[q]) / l, 0, 1);
      return { x: crack[q].x + (crack[q + 1].x - crack[q].x) * t, y: crack[q].y + (crack[q + 1].y - crack[q].y) * t,
               tx: (crack[q + 1].x - crack[q].x) / l, ty: (crack[q + 1].y - crack[q].y) / l };
    }

    // seeds: mirrored pairs along the crack (so the crack is a cell border), small fragments
    // around the scratch, larger pieces further out
    var sx = [], sy = [], pair = [];
    function seed(x, y) {
      if (x < -60 || y < -60 || x > W + 60 || y > H + 60) return -1;
      sx.push(x); sy.push(y); pair.push(-1);
      return sx.length - 1;
    }
    var s = 0;
    while (s <= total) {
      var inS = s >= sA && s <= sB;
      var away = inS ? 0 : Math.min(Math.abs(s - sA), Math.abs(s - sB));
      var step = inS ? 12 + R() * 6 : 20 + Math.min(away, 700) * 0.07 + R() * 14;
      var dd = inS ? 4.5 + R() * 4 : 8 + Math.min(away, 700) * 0.035 + R() * 8;
      var P = pointAt(s), jt = (R() - 0.5) * step * 0.25;
      var a1 = seed(P.x - P.ty * dd + P.tx * jt, P.y + P.tx * dd + P.ty * jt);
      var a2 = seed(P.x + P.ty * dd + P.tx * jt, P.y - P.tx * dd + P.ty * jt);
      if (a1 >= 0 && a2 >= 0) { pair[a1] = a2; pair[a2] = a1; }
      s += step;
    }
    var scrLen = sB - sA;
    for (k = 0; k < scrLen / 7; k++) {
      var Q = pointAt(sA + R() * scrLen), side = R() < 0.5 ? -1 : 1, od = 13 + R() * R() * 62;
      seed(Q.x - Q.ty * od * side, Q.y + Q.tx * od * side);
    }
    var G = clamp(Math.sqrt(W * H / 36), 105, 215);
    for (var gy = -0.5; gy < H / G + 0.5; gy++) {
      for (var gx = -0.5; gx < W / G + 0.5; gx++) {
        var fx = (gx + 0.15 + R() * 0.7) * G, fy = (gy + 0.15 + R() * 0.7) * G;
        if (near(fx, fy).d > G * 0.42) seed(fx, fy);
      }
    }
    // drop seeds closer than 2.5 px to an earlier one
    var keep = [];
    for (i = 0; i < sx.length; i++) {
      var ok = true;
      for (j = 0; j < keep.length; j++) {
        var kk = keep[j];
        if (Math.abs(sx[kk] - sx[i]) < 2.5 && Math.abs(sy[kk] - sy[i]) < 2.5) { ok = false; break; }
      }
      if (ok) keep.push(i);
    }
    var remap = {}, nx = [], ny = [], np = [];
    keep.forEach(function (o, n) { remap[o] = n; nx.push(sx[o]); ny.push(sy[o]); });
    keep.forEach(function (o) { np.push(pair[o] >= 0 && remap[pair[o]] !== undefined ? remap[pair[o]] : -1); });
    sx = nx; sy = ny; pair = np;
    var N = sx.length;

    // Voronoi cells by half-plane clipping; each vertex carries the neighbour of its outgoing edge
    function clip(poly, a, b, c, tag) {
      var out = [], n = poly.length;
      for (var q = 0; q < n; q++) {
        var Pp = poly[q], Qq = poly[(q + 1) % n];
        var fp = a * Pp.x + b * Pp.y - c, fq = a * Qq.x + b * Qq.y - c;
        var pin = fp <= 0, qin = fq <= 0;
        if (pin) out.push(Pp);
        if (pin !== qin) {
          var t = fp / (fp - fq);
          out.push({ x: Pp.x + (Qq.x - Pp.x) * t, y: Pp.y + (Qq.y - Pp.y) * t, e: pin ? tag : Pp.e });
        }
      }
      return out;
    }
    var polys = new Array(N), order = [];
    for (i = 0; i < N; i++) order.push(i);
    for (i = 0; i < N; i++) {
      var xi = sx[i], yi = sy[i];
      var d2 = order.map(function (q) { var dx = sx[q] - xi, dy = sy[q] - yi; return dx * dx + dy * dy; });
      var nb = order.slice().sort(function (p1, p2) { return d2[p1] - d2[p2]; });
      var poly = [{ x: 0, y: 0, e: -1 }, { x: W, y: 0, e: -1 }, { x: W, y: H, e: -1 }, { x: 0, y: H, e: -1 }];
      var maxR2 = 1e18;
      for (k = 0; k < N; k++) {
        j = nb[k];
        if (j === i) continue;
        if (d2[j] > 4 * maxR2) break;
        var dx = sx[j] - xi, dy = sy[j] - yi;
        poly = clip(poly, dx, dy, (dx * (xi + sx[j]) + dy * (yi + sy[j])) / 2, j);
        if (poly.length < 3) break;
        maxR2 = 0;
        for (var v = 0; v < poly.length; v++) {
          var ex = poly[v].x - xi, ey = poly[v].y - yi;
          if (ex * ex + ey * ey > maxR2) maxR2 = ex * ex + ey * ey;
        }
      }
      if (poly.length < 3) { polys[i] = null; continue; }
      var clean = [];
      for (v = 0; v < poly.length; v++) {
        var pv = { x: snap(poly[v].x), y: snap(poly[v].y), e: poly[v].e };
        var nxt = poly[(v + 1) % poly.length];
        if (Math.abs(snap(nxt.x) - pv.x) < 1e-9 && Math.abs(snap(nxt.y) - pv.y) < 1e-9) continue;
        clean.push(pv);
      }
      polys[i] = clean.length >= 3 ? clean : null;
    }

    // irregular crack edges, identical for both cells that share them
    function edgePts(i1, i2, A, B) {
      if (i2 < 0) return [];
      var lo = Math.min(i1, i2), hi = Math.max(i1, i2);
      var flip = A.x > B.x || (A.x === B.x && A.y > B.y);
      var P0 = flip ? B : A, P1 = flip ? A : B;
      var dx = P1.x - P0.x, dy = P1.y - P0.y, len = Math.hypot(dx, dy);
      var n = Math.floor(len / 9);
      if (n < 2) return [];
      var nxx = -dy / len, nyy = dx / len;
      var r = rng(lo * 7919 + hi * 104729 + 17);
      var ph1 = r() * 6.2832, ph2 = r() * 6.2832, f2 = 2 + r() * 3;
      var amp = Math.min(2.6, len * 0.035) * (pair[lo] === hi ? 0.35 : 1);
      var out = [];
      for (var q = 1; q < n; q++) {
        var t = q / n, env = Math.sin(Math.PI * t);
        var o = amp * env * (0.65 * Math.sin(ph1 + t * 6.2832) + 0.35 * Math.sin(ph2 + t * 6.2832 * f2));
        out.push({ x: snap(P0.x + dx * t + nxx * o), y: snap(P0.y + dy * t + nyy * o) });
      }
      return flip ? out.reverse() : out;
    }

    var maxD = 1;
    [[0, 0], [W, 0], [0, H], [W, H]].forEach(function (c) { maxD = Math.max(maxD, near(c[0], c[1]).d); });

    var shards = [], items = [], cellOf = {}, cellEnd = {};
    for (i = 0; i < N; i++) {
      var pg = polys[i];
      if (!pg) continue;
      var outline = [];
      var A2 = 0, Cx = 0, Cy = 0;
      for (v = 0; v < pg.length; v++) {
        var V0 = pg[v], V1 = pg[(v + 1) % pg.length];
        var cr = V0.x * V1.y - V1.x * V0.y;
        A2 += cr; Cx += (V0.x + V1.x) * cr; Cy += (V0.y + V1.y) * cr;
        var mid = edgePts(i, V0.e, V0, V1);
        outline.push({ x: V0.x, y: V0.y });
        for (k = 0; k < mid.length; k++) outline.push(mid[k]);
        if (V0.e > i) {
          var poly2 = [{ x: V0.x, y: V0.y }].concat(mid, [{ x: V1.x, y: V1.y }]);
          items.push({ a: i, b: V0.e, pts: poly2, kind: pair[i] === V0.e ? 'main' : 'edge' });
        }
      }
      if (Math.abs(A2) < 1e-6) continue;
      Cx /= 3 * A2; Cy /= 3 * A2;
      var tris = [], rmax = 0;
      for (v = 0; v < outline.length; v++) {
        var O0 = outline[v], O1 = outline[(v + 1) % outline.length];
        var ex2 = O1.x - O0.x, ey2 = O1.y - O0.y, el = Math.hypot(ex2, ey2) || 1;
        var dc = Math.abs(ex2 * (Cy - O0.y) - ey2 * (Cx - O0.x)) / el;
        tris.push(O0.x, O0.y, O1.x, O1.y, dc);
        rmax = Math.max(rmax, Math.hypot(O0.x - Cx, O0.y - Cy));
      }
      var nr = near(Cx, Cy);
      var sh = { id: i, cx: Cx, cy: Cy, r: rmax, tris: tris, d: nr.d, nx: Cx - nr.x, ny: Cy - nr.y };
      cellOf[i] = sh; cellEnd[i] = T_CRACK;
      shards.push(sh);
    }

    // timing of each crack edge: the front runs along the crack, then spreads outwards
    var vEdge = 2600;
    items.forEach(function (it) {
      var A = it.pts[0], B = it.pts[it.pts.length - 1];
      var nA = near(A.x, A.y), nB = near(B.x, B.y);
      var kA = frontAt(nA.s) + nA.d / maxD * 320, kB = frontAt(nB.s) + nB.d / maxD * 320;
      if (kB < kA) { it.pts.reverse(); kA = kB; }
      it.cum = [0];
      for (var q = 1; q < it.pts.length; q++) it.cum.push(it.cum[q - 1] + Math.hypot(it.pts[q].x - it.pts[q - 1].x, it.pts[q].y - it.pts[q - 1].y));
      it.len = it.cum[it.cum.length - 1];
      it.t0 = T_CRACK + kA;
      it.v = it.kind === 'main' ? vMain * 1.4 : vEdge;
      it.drawn = 0;
      var end = it.t0 + it.len / it.v * 1000;
      if (cellOf[it.a]) cellEnd[it.a] = Math.max(cellEnd[it.a], end);
      if (cellOf[it.b]) cellEnd[it.b] = Math.max(cellEnd[it.b], end);
    });

    // hairline micro-cracks off the scratch
    for (k = 0; k < scrLen / 16; k++) {
      var sb = sA + R() * scrLen, B0 = pointAt(sb), sd = R() < 0.5 ? -1 : 1;
      var ang = Math.atan2(B0.ty, B0.tx) + sd * (Math.PI / 2 + (R() - 0.5) * 1.2);
      var hl = 4 + R() * R() * 20, hp = [{ x: B0.x, y: B0.y }], hx = B0.x, hy = B0.y, done = 0;
      while (done < hl) {
        ang += (R() - 0.5) * 0.6;
        var st2 = 2.5 + R() * 2;
        hx += Math.cos(ang) * st2; hy += Math.sin(ang) * st2; done += st2;
        hp.push({ x: hx, y: hy });
      }
      var hc = [0];
      for (var q = 1; q < hp.length; q++) hc.push(hc[q - 1] + Math.hypot(hp[q].x - hp[q - 1].x, hp[q].y - hp[q - 1].y));
      items.push({ kind: 'hair', pts: hp, cum: hc, len: hc[hc.length - 1], t0: T_CRACK + frontAt(sb) + 15 + R() * 90, v: 200 + R() * 180, drawn: 0 });
    }

    // when each piece lets go, and how it falls
    var gBase = 3.0 * H;
    shards.forEach(function (sh) {
      var tDet = cellEnd[sh.id] + 40 + R() * 120 + (1 - sh.cy / H) * 140 + sh.d / maxD * 100;
      sh.tDet = clamp(tDet, T_CRACK + 200, T_CRACK + 1080);
      sh.tCracked = cellEnd[sh.id];
      var l = Math.hypot(sh.nx, sh.ny);
      var ox = l > 0.5 ? sh.nx / l : R() - 0.5, oy = l > 0.5 ? sh.ny / l : R() - 0.5;
      var small = clamp(60 / Math.max(sh.r, 4), 0.4, 2.5);
      var vOut = (25 + R() * 90) * small;
      sh.vx = ox * vOut + (R() - 0.5) * 30;
      sh.vy = oy * vOut * 0.6 - R() * 40 * small;
      sh.vz = -(50 + R() * 160) * Math.min(small, 1.6);
      sh.wx = (R() - 0.5) * 2 * (0.8 + 2.4 * R()) * Math.min(small, 1.8);
      sh.wy = (R() - 0.5) * 2 * (0.6 + 2.0 * R()) * Math.min(small, 1.8);
      sh.wz = (R() - 0.5) * 2 * (0.3 + 1.6 * R()) * small;
      var tau = (T_END - 60 - sh.tDet) / 1000;
      var D = H - sh.cy + sh.r * 1.8 + 40;
      sh.g = Math.max(gBase, 2 * (D - sh.vy * tau) / (tau * tau));
    });
    var firstDet = Infinity;
    shards.forEach(function (sh) { firstDet = Math.min(firstDet, sh.tDet); });

    var nVerts = 0;
    shards.forEach(function (sh) { nVerts += sh.tris.length / 5 * 3; });
    return { shards: shards, items: items, nVerts: nVerts, firstDet: firstDet };
  }

  /* ---------- crack drawing (into the glass marks, so they travel with the pieces) ---------- */
  var CRACK_STYLE = {
    main: [['rgba(255,255,255,.18)', 3.4, 0, 0], ['rgba(176,182,188,.60)', 1.8, 0.35, 0.45], ['rgba(234,237,240,.98)', 1.1, 0, 0]],
    edge: [['rgba(172,178,184,.50)', 1.3, 0.35, 0.4], ['rgba(228,232,236,.95)', 0.85, 0, 0]],
    hair: [['rgba(172,178,184,.40)', 0.9, 0.3, 0.35], ['rgba(232,235,238,.85)', 0.55, 0, 0]]
  };
  function addPartial(ctx, it, from, to, ox, oy) {
    var p = it.pts, c = it.cum, q = 0;
    while (q < c.length - 2 && c[q + 1] < from) q++;
    var l = c[q + 1] - c[q] || 1, t = (from - c[q]) / l;
    ctx.moveTo(p[q].x + (p[q + 1].x - p[q].x) * t + ox, p[q].y + (p[q + 1].y - p[q].y) * t + oy);
    while (q < c.length - 2 && c[q + 1] < to) { q++; ctx.lineTo(p[q].x + ox, p[q].y + oy); }
    l = c[q + 1] - c[q] || 1; t = clamp((to - c[q]) / l, 0, 1);
    ctx.lineTo(p[q].x + (p[q + 1].x - p[q].x) * t + ox, p[q].y + (p[q + 1].y - p[q].y) * t + oy);
  }
  function drawCracks(t) {
    var groups = { main: [], edge: [], hair: [] }, any = false;
    F.items.forEach(function (it) {
      if (it.done || t < it.t0) return;
      var L = Math.min(it.len, (t - it.t0) / 1000 * it.v);
      if (L <= it.drawn + 0.05 && L < it.len) return;
      groups[it.kind].push([it, it.drawn, L]);
      it.drawn = L;
      if (L >= it.len) it.done = true;
      any = true;
    });
    if (!any) return;
    markX.save();
    markX.lineCap = 'butt'; markX.lineJoin = 'round';
    ['hair', 'edge', 'main'].forEach(function (kind) {
      var list = groups[kind];
      if (!list.length) return;
      CRACK_STYLE[kind].forEach(function (st) {
        markX.beginPath();
        list.forEach(function (g) { addPartial(markX, g[0], g[1], g[2], st[2], st[3]); });
        markX.strokeStyle = st[0]; markX.lineWidth = st[1];
        markX.stroke();
      });
    });
    markX.restore();
    marksUp = true;
  }

  /* ---------- WebGL ---------- */
  var prog, buf, verts, U = {}, texA, texB, texMarks, texLine;
  var hasPage = false, glassA = 0, glassFadeT = -1, mix = 0, mixT = -1;
  var STRIDE = 14;
  if (gl) initGL();

  function initGL() {
    var vs = '#version 300 es\n' +
      'in vec3 aPos; in vec2 aLocal; in float aD; in vec4 aLight; in vec4 aRot;\n' +
      'uniform vec2 uRes;\n' +
      'out vec2 vLocal; out float vD; out vec4 vLight; out vec4 vRot;\n' +
      'void main(){\n' +
      '  vec2 ndc = vec2(aPos.x / uRes.x * 2.0 - 1.0, 1.0 - aPos.y / uRes.y * 2.0);\n' +
      '  gl_Position = vec4(ndc * aPos.z, 0.0, aPos.z);\n' +
      '  vLocal = aLocal; vD = aD; vLight = aLight; vRot = aRot;\n' +
      '}';
    var fs = '#version 300 es\n' +
      'precision highp float;\n' +
      'uniform sampler2D uPageA, uPageB, uMarks, uLine;\n' +
      'uniform vec2 uRes; uniform float uCanvasH, uDpr, uMix, uHasPage, uGlass, uRib, uClear, uLod, uFrost, uLens, uCA, uOrient, uVary;\n' +
      'uniform vec4 uVeil, uShade, uShapeW; uniform vec3 uRimCol, uRimMove; uniform vec2 uAniso; uniform float uRimW;\n' +
      'in vec2 vLocal; in float vD; in vec4 vLight; in vec4 vRot;\n' +
      'out vec4 outColor;\n' +
      'vec3 pageAt(vec2 p, float lod){\n' +
      '  vec2 uv = clamp(p / uRes, vec2(0.0), vec2(1.0));\n' +
      '  vec3 a = textureLod(uPageA, uv, lod).rgb;\n' +
      '  if (uMix > 0.001) a = mix(a, textureLod(uPageB, uv, lod).rgb, uMix);\n' +
      '  return a;\n' +
      '}\n' +
      'void main(){\n' +
      '  vec2 screen = vec2(gl_FragCoord.x, uCanvasH - gl_FragCoord.y) / uDpr;\n' +
      '  vec2 ax = vRot.xy, ay = vec2(-ax.y, ax.x);\n' +
      '  bool hz = uOrient > 0.5;\n' +
      '  float coord = hz ? vLocal.y : vLocal.x;\n' +
      '  vec2 nrm = hz ? ay : ax;\n' +
      '  vec2 along = hz ? ax : ay;\n' +
      '  float reed = fract(sin(floor(coord / uRib) * 12.9898) * 43758.5453);\n' +
      '  float u = fract(coord / uRib) * 2.0 - 1.0;\n' +
      '  float lens = sin(u * 1.5707963) * (1.0 + uVary * (reed - 0.5) * 0.8);\n' +
      '  vec2 base = screen + nrm * (lens * uRib * uLens) + vRot.zw * 16.0;\n' +
      '  vec3 col;\n' +
      '  if (uHasPage > 0.5) {\n' +
      '    vec2 ca = nrm * lens * uCA;\n' +
      '    vec3 sharp = vec3(pageAt(base + ca, 0.0).r, pageAt(base, 0.0).g, pageAt(base - ca, 0.0).b);\n' +
      '    vec3 fr = vec3(0.0);\n' +
      '    for (int i = 0; i < 12; i++) {\n' +
      '      float fi = float(i);\n' +
      '      float an = fi * 2.39996;\n' +
      '      float r = sqrt((fi + 0.5) / 12.0) * uFrost;\n' +
      '      fr += pageAt(base + (nrm * cos(an) * uAniso.x + along * sin(an) * uAniso.y) * r, uLod);\n' +
      '    }\n' +
      '    fr /= 12.0;\n' +
      '    col = mix(fr, sharp, uClear);\n' +
      '  } else {\n' +
      '    col = uVeil.rgb;\n' +
      '  }\n' +
      '  col = mix(col, uVeil.rgb, uVeil.a);\n' +
      '  float au = abs(u);\n' +
      '  float groove = smoothstep(uShapeW.x, 1.0, au);\n' +
      '  float qb = (u + 0.30) / uShapeW.y, qg = (u - 0.58) / uShapeW.z;\n' +
      '  float body = exp(-qb * qb);\n' +
      '  float glint = exp(-qg * qg);\n' +
      '  float seam = 1.0 - smoothstep(0.0, uShapeW.w, 1.0 - au);\n' +
      '  col *= 1.0 - uShade.x * groove;\n' +
      '  col += uShade.y * body + uShade.z * glint;\n' +
      '  col = mix(col, vec3(1.0), uShade.w * seam);\n' +
      '  col += 0.025 * (1.0 - (vLocal.x / uRes.x * 0.6 + vLocal.y / uRes.y * 0.4));\n' +
      '  col += uVary * (reed - 0.5) * 0.05;\n' +
      '  col = col * vLight.y + vLight.x * 0.6;\n' +
      '  float ga = uGlass * (uHasPage > 0.5 ? 1.0 : 0.62);\n' +
      '  vec4 c = vec4(clamp(col, 0.0, 1.0) * ga, ga);\n' +
      '  vec2 muv = vLocal / uRes;\n' +
      '  vec4 ml = texture(uLine, muv);\n' +
      '  vec4 mm = texture(uMarks, muv);\n' +
      '  vec4 m = ml + mm * (1.0 - ml.a);\n' +
      '  m.rgb = min(m.rgb * (1.0 + vLight.x * 1.5), vec3(m.a));\n' +
      '  c = m + c * (1.0 - m.a);\n' +
      '  bool falling = vLight.w > 0.99;\n' +
      '  float rim = (1.0 - smoothstep(0.0, falling ? uRimW : 1.8, vD)) * vLight.w;\n' +
      '  c.rgb = mix(c.rgb, (falling ? uRimMove : uRimCol) * c.a, clamp(rim * (0.55 + vLight.x * 2.0), 0.0, 1.0));\n' +
      '  outColor = c * vLight.z;\n' +
      '}';
    function sh(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    ['aPos', 'aLocal', 'aD', 'aLight', 'aRot'].forEach(function (n, i) { gl.bindAttribLocation(prog, i, n); });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    ['uPageA', 'uPageB', 'uMarks', 'uLine', 'uRes', 'uCanvasH', 'uDpr', 'uMix', 'uHasPage', 'uGlass', 'uRib', 'uClear',
     'uLod', 'uFrost', 'uLens', 'uCA', 'uOrient', 'uVary', 'uAniso', 'uVeil', 'uShade', 'uShapeW', 'uRimCol', 'uRimMove', 'uRimW'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.uniform1i(U.uPageA, 0); gl.uniform1i(U.uPageB, 1); gl.uniform1i(U.uMarks, 2); gl.uniform1i(U.uLine, 3);

    buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    var sizes = [3, 2, 1, 4, 4], off = 0;
    sizes.forEach(function (n, i) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, off * 4);
      off += n;
    });
    verts = new Float32Array(6 * STRIDE);

    function tex(mip) {
      var t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return t;
    }
    texA = tex(true); texB = tex(true); texMarks = tex(false); texLine = tex(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  function uploadCanvas(t, canvas, premul) {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  }

  function uploadPage(canvas) {
    var now = performance.now();
    try {
      if (!hasPage) {
        uploadCanvas(texA, canvas, false);
        gl.generateMipmap(gl.TEXTURE_2D);
        hasPage = true;
        glassFadeT = now;
      } else {
        if (mixT >= 0) { var tt = texA; texA = texB; texB = tt; mix = 0; mixT = -1; }
        uploadCanvas(texB, canvas, false);
        gl.generateMipmap(gl.TEXTURE_2D);
        mixT = now;
      }
    } catch (e) {
      console.warn('[glass] page texture refused', e);
      return;
    }
    kick();
  }

  // falling pieces keep their light edges; on the light page they get deeper shading when
  // tilted, or they melt into the background
  var FALL;
  function fallLook() {
    return root.dataset.theme === 'dark'
      ? { base: 1, shade: 0.84, rim: [0.84, 0.95, 0.91], rimW: 1.8 }
      : { base: 0.9, shade: 0.62, rim: [0.84, 0.95, 0.91], rimW: 1.8 };
  }
  function veil() {
    return root.dataset.theme === 'dark' ? P.veilDark : P.veilLight;
  }

  function put(o, sx, sy, w, lx, ly, d, spec, shade, alpha, rim, ax, ay, nx, ny) {
    verts[o] = sx; verts[o + 1] = sy; verts[o + 2] = w; verts[o + 3] = lx; verts[o + 4] = ly; verts[o + 5] = d;
    verts[o + 6] = spec; verts[o + 7] = shade; verts[o + 8] = alpha; verts[o + 9] = rim;
    verts[o + 10] = ax; verts[o + 11] = ay; verts[o + 12] = nx; verts[o + 13] = ny;
    return o + STRIDE;
  }
  function quadVerts() {
    if (verts.length < 6 * STRIDE) verts = new Float32Array(6 * STRIDE);
    var o = 0, c = [[0, 0], [W, 0], [0, H], [W, 0], [W, H], [0, H]];
    c.forEach(function (p) { o = put(o, p[0], p[1], 1, p[0], p[1], 1e4, 0, 1, 1, 0, 1, 0, 0, 0); });
    return 6;
  }

  // light from the upper left, in front of the pane
  var LX = -0.4, LY = -0.65, LZ = -0.65, LL = Math.hypot(LX, LY, LZ);
  LX /= LL; LY /= LL; LZ /= LL;
  var HX = LX, HY = LY, HZ = LZ - 1, HL = Math.hypot(HX, HY, HZ);
  HX /= HL; HY /= HL; HZ /= HL;

  function shardVerts(t) {
    var S = F.shards, i, k, gone = 0, rm = reduce.matches;
    FALL = fallLook();
    var FOC = 1.8 * Math.max(W, H), cxs = W / 2, cys = H / 2;
    if (verts.length < F.nVerts * STRIDE) verts = new Float32Array(F.nVerts * STRIDE);
    for (i = 0; i < S.length; i++) {
      var sh = S[i], tau = (t - sh.tDet) / 1000;
      sh.alpha = 1; sh.z = 0; sh.moving = tau > 0;
      sh.rim = clamp((t - sh.tCracked) / 120, 0, 1) * 0.35;
      if (!sh.moving) continue;
      sh.rim = 1;
      if (rm) {
        sh.alpha = Math.max(0, 1 - tau / 0.45);
        sh.dx = sh.dy = sh.dz = sh.ax = sh.ay = sh.az = 0;
      } else {
        sh.dx = sh.vx * tau; sh.dy = sh.vy * tau + 0.5 * sh.g * tau * tau; sh.dz = sh.vz * tau;
        sh.ax = sh.wx * tau; sh.ay = sh.wy * tau; sh.az = sh.wz * tau;
      }
      sh.z = sh.dz;
    }
    var ord = S.slice().sort(function (a, b) { return b.z - a.z; });
    var o = 0, n = 0;
    for (i = 0; i < ord.length; i++) {
      var s = ord[i], T = s.tris;
      if (s.alpha <= 0) { gone++; continue; }
      if (!s.moving) {
        for (k = 0; k < T.length; k += 5) {
          o = put(o, s.cx, s.cy, 1, s.cx, s.cy, T[k + 4], 0, 1, 1, s.rim, 1, 0, 0, 0);
          o = put(o, T[k], T[k + 1], 1, T[k], T[k + 1], 0, 0, 1, 1, s.rim, 1, 0, 0, 0);
          o = put(o, T[k + 2], T[k + 3], 1, T[k + 2], T[k + 3], 0, 0, 1, 1, s.rim, 1, 0, 0, 0);
          n += 3;
        }
        continue;
      }
      var cx = Math.cos(s.ax), sx = Math.sin(s.ax), cy = Math.cos(s.ay), sy = Math.sin(s.ay), cz = Math.cos(s.az), sz = Math.sin(s.az);
      var m00 = cz * cy, m01 = cz * sy * sx - sz * cx, m02 = cz * sy * cx + sz * sx;
      var m10 = sz * cy, m11 = sz * sy * sx + cz * cx, m12 = sz * sy * cx - cz * sx;
      var m20 = -sy, m21 = cy * sx, m22 = cy * cx;
      var wcx = s.cx + s.dx, wcy = s.cy + s.dy;
      var scC = FOC / Math.max(FOC + s.dz, 1);
      if (cys + (wcy - cys) * scC - s.r * 1.6 * scC > H + 10) { gone++; continue; }
      var nxn = -m02, nyn = -m12, nzn = -m22;
      var spec = Math.pow(Math.abs(nxn * HX + nyn * HY + nzn * HZ), 48);
      // a piece darkens as it comes loose (over 150 ms) and more when it tilts; edges stay light
      var loose = clamp((t - s.tDet) / 150, 0, 1);
      var shade = (1 - (1 - FALL.base) * loose) * (FALL.shade + (1 - FALL.shade) * Math.abs(nzn));
      var al = Math.hypot(m00, m10) || 1, axx = m00 / al, axy = m10 / al;
      var pts = [];
      for (k = 0; k < T.length; k += 5) pts.push(s.cx, s.cy, T[k + 4], T[k], T[k + 1], 0, T[k + 2], T[k + 3], 0);
      for (k = 0; k < pts.length; k += 3) {
        var lx = pts[k], ly = pts[k + 1], px = lx - s.cx, py = ly - s.cy;
        var X = wcx + m00 * px + m01 * py, Y = wcy + m10 * px + m11 * py, Z = s.dz + m20 * px + m21 * py;
        var sc = FOC / Math.max(FOC + Z, 1);
        o = put(o, cxs + (X - cxs) * sc, cys + (Y - cys) * sc, 1 / sc, lx, ly, pts[k + 2], spec, shade, s.alpha, s.rim, axx, axy, nxn, nyn);
        n++;
      }
    }
    return { n: n, allGone: gone === S.length };
  }

  function render(t, now) {
    if (glassFadeT >= 0) {
      glassA = clamp((now - glassFadeT) / 250, 0, 1);
      if (glassA >= 1) { glassFadeT = -1; root.classList.add('gl-webgl'); }
    }
    if (mixT >= 0) {
      mix = clamp((now - mixT) / 300, 0, 1);
      if (mix >= 1) { var tt = texA; texA = texB; texB = tt; mix = 0; mixT = -1; }
    }
    if (marksUp) { uploadCanvas(texMarks, markC, true); marksUp = false; }
    if (lineUp) { uploadCanvas(texLine, lineC, true); lineUp = false; }

    var n, allGone = false;
    if (state === 'cracking' && t >= F.firstDet) {
      var r = shardVerts(t);
      n = r.n; allGone = r.allGone;
    } else n = quadVerts();

    gl.viewport(0, 0, PW, PH);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texA);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texB);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texMarks);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, texLine);
    var v = veil();
    gl.uniform2f(U.uRes, W, H);
    gl.uniform1f(U.uCanvasH, PH);
    gl.uniform1f(U.uDpr, PW / W);
    gl.uniform1f(U.uMix, mix);
    gl.uniform1f(U.uHasPage, hasPage ? 1 : 0);
    gl.uniform1f(U.uGlass, hasPage ? glassA : (state === 'cracking' ? 1 : 0));
    gl.uniform1f(U.uRib, P.rib);
    gl.uniform1f(U.uClear, P.clear);
    gl.uniform1f(U.uFrost, P.frost);
    gl.uniform1f(U.uLens, P.lens);
    gl.uniform1f(U.uCA, P.ca);
    gl.uniform1f(U.uLod, P.lod != null ? P.lod : Math.max(0, Math.log2(P.frost * TEX / 3.2)));
    gl.uniform1f(U.uOrient, P.orient);
    gl.uniform1f(U.uVary, P.vary);
    gl.uniform2f(U.uAniso, P.aniso[0], P.aniso[1]);
    gl.uniform4f(U.uVeil, v[0], v[1], v[2], v[3]);
    gl.uniform4f(U.uShade, P.shade[0], P.shade[1], P.shade[2], P.shade[3]);
    gl.uniform4f(U.uShapeW, P.shapeW[0], P.shapeW[1], P.shapeW[2], P.shapeW[3]);
    gl.uniform3f(U.uRimCol, 0.84, 0.95, 0.91);
    var fl = FALL || fallLook();
    gl.uniform3f(U.uRimMove, fl.rim[0], fl.rim[1], fl.rim[2]);
    gl.uniform1f(U.uRimW, fl.rimW);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, verts.subarray(0, n * STRIDE), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, n);
    return !allGone;
  }

  /* ---------- timeline ---------- */
  function kick() { if (!raf && state !== 'done') raf = requestAnimationFrame(frame); }

  function startCrack() {
    DBG.times = { first: T0, crack: performance.now() };
    if (stroke) endStroke();
    if (!F) F = buildFracture();
    state = 'cracking';
    glassA = 1; glassFadeT = -1;
    root.classList.add('gl-webgl');
    if (!gl) root.classList.add('gl-fall');
  }

  function finish() {
    state = 'done';
    if (DBG.times) DBG.times.clear = performance.now();
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', onResize);
    if (gl) { var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
    pane.remove();
    root.classList.remove('gl-live', 'gl-webgl', 'gl-fall');
    root.classList.add('gl-done');
    try { sessionStorage.setItem(SEEN, '1'); } catch (e) {}
    if (themeMO) themeMO.disconnect();
  }

  function frame(now) {
    raf = 0;
    if (state === 'done') return;
    var live = false;
    if (synth) { feedSynth(now); live = true; }
    if (stroke) { if (now - lastMove > PAUSE) endStroke(); else live = true; }
    if (strokeChanged) {
      lineX.clearRect(0, 0, W, H);
      if (stroke) drawScratch(lineX, stroke);
      lineUp = true; strokeChanged = false;
    }
    var t = state === 'intact' ? 0 : (now - T0) / DBG.timeScale;
    if (state === 'armed') { live = true; if (t >= T_CRACK) startCrack(); }
    if (state === 'cracking') {
      live = true;
      if (gl) drawCracks(t);
      if (t >= T_END) { finish(); return; }
    }
    if (glassFadeT >= 0 || mixT >= 0) live = true;
    if (gl && !render(t, now)) { finish(); return; }
    if (live) kick();
  }

  /* ---------- input ---------- */
  pane.addEventListener('pointermove', function (e) {
    var now = performance.now();
    var list = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
    if (!list.length) list = [e];
    for (var i = 0; i < list.length; i++) addPoint(list[i].clientX, list[i].clientY, now);
  });
  pane.addEventListener('pointerdown', function (e) {
    endStroke();
    addPoint(e.clientX, e.clientY, performance.now());
    try { pane.setPointerCapture(e.pointerId); } catch (err) {}
  });
  pane.addEventListener('pointerup', function (e) { addPoint(e.clientX, e.clientY, performance.now()); endStroke(); kick(); });
  pane.addEventListener('pointercancel', function () { endStroke(); kick(); });
  pane.addEventListener('pointerleave', function () { endStroke(); kick(); });
  pane.addEventListener('wheel', function (e) { e.preventDefault(); }, { passive: false });

  // keyboard users: the first navigation key scratches the pane across the middle
  function onKey(e) {
    if (state !== 'intact' || synth) return;
    if (!/^(Tab|Enter| |Spacebar|ArrowDown|ArrowUp|ArrowLeft|ArrowRight|PageDown|PageUp|Home|End)$/.test(e.key)) return;
    trigger(W * 0.36, H * 0.42, W * 0.64, H * 0.56, 200);
  }
  window.addEventListener('keydown', onKey, true);

  function trigger(x0, y0, x1, y1, ms) {
    var pts = [], n = 48;
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      pts.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * (y1 - y0) * 0.35 });
    }
    endStroke();
    synth = { pts: pts, i: 0, t0: performance.now(), ms: ms || 200 };
    kick();
  }
  function feedSynth(now) {
    var want = Math.min(synth.pts.length, Math.floor((now - synth.t0) / synth.ms * synth.pts.length) + 1);
    while (synth.i < want) { addPoint(synth.pts[synth.i].x, synth.pts[synth.i].y, now); synth.i++; }
    lastMove = now;
    if (synth.i >= synth.pts.length) { synth = null; endStroke(); }
  }
  DBG.trigger = trigger;
  DBG.redraw = kick;

  var resizeT = 0;
  function onResize() {
    if (state !== 'intact') return;
    sizeCanvases(true);
    drawSign();
    clearTimeout(resizeT);
    resizeT = setTimeout(snapPage, 200);
    kick();
  }
  window.addEventListener('resize', onResize);

  /* ---------- page snapshot (DOM -> SVG foreignObject -> canvas) ---------- */
  var urlCache = {}, sheetCache = new WeakMap(), snapping = false, snapAgain = false;
  var FREEZE = '\n*,*::before,*::after{animation-delay:-30s!important;animation-duration:1ms!important;' +
    'animation-iteration-count:1!important;transition:none!important;caret-color:transparent!important}\n';

  function dataUrl(url) {
    if (!urlCache[url]) {
      urlCache[url] = fetch(url).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.blob();
      }).then(function (b) {
        return new Promise(function (res, rej) {
          var fr = new FileReader();
          fr.onload = function () { res(fr.result); };
          fr.onerror = rej;
          fr.readAsDataURL(b);
        });
      }).catch(function () { return null; });
    }
    return urlCache[url];
  }
  var URL_RE = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;
  function inlineUrls(text, base) {
    var found = {}, m;
    URL_RE.lastIndex = 0;
    while ((m = URL_RE.exec(text))) {
      var u = m[2].trim();
      if (!/^(data:|#|about:)/i.test(u)) found[u] = 1;
    }
    var keys = Object.keys(found);
    return Promise.all(keys.map(function (u) {
      var abs;
      try { abs = new URL(u, base).href; } catch (e) { return null; }
      return dataUrl(abs);
    })).then(function (vals) {
      var map = {};
      keys.forEach(function (k, i) { map[k] = vals[i]; });
      return text.replace(URL_RE, function (all, q, u) { var v = map[u.trim()]; return v ? 'url("' + v + '")' : all; });
    });
  }
  function onlyLatin(text) {
    return text.replace(/@font-face\s*\{[^}]*\}/g, function (block) {
      var m = /unicode-range:\s*([^;}]+)/.exec(block);
      if (!m) return block;
      return /U\+0000-00FF|U\+0100-0[0-9A-F]{3}/i.test(m[1]) ? block : '';
    });
  }
  function rulesOf(sheet) {
    try { return [].map.call(sheet.cssRules, function (r) { return r.cssText; }).join('\n'); } catch (e) { return ''; }
  }
  function sheetCss(sheet) {
    var node = sheet.ownerNode;
    if (sheet.href && /assets\/glass\//.test(sheet.href)) return Promise.resolve('');
    var key = node || sheet;
    var raw = node && !sheet.href ? node.textContent : null;
    var c = sheetCache.get(key);
    if (c && c.raw === raw) return c.p;
    var p = (sheet.href
      ? fetch(sheet.href).then(function (r) { return r.ok ? r.text() : rulesOf(sheet); }).catch(function () { return rulesOf(sheet); })
      : Promise.resolve(raw !== null ? raw : rulesOf(sheet))
    ).then(function (text) {
      text = onlyLatin(text);
      var media = sheet.media && sheet.media.mediaText;
      if (media && media !== 'all') text = '@media ' + media + '{' + text + '}';
      return inlineUrls(text, sheet.href || location.href);
    });
    sheetCache.set(key, { raw: raw, p: p });
    return p;
  }

  function buildMarkup(w, h) {
    var sheets = [].filter.call(document.styleSheets, function (s) { return !s.disabled; });
    return Promise.all(sheets.map(sheetCss)).then(function (parts) {
      var css = parts.join('\n') + FREEZE;
      var body = document.body.cloneNode(true);
      var oi = document.body.getElementsByTagName('img'), ci = body.getElementsByTagName('img');
      var jobs = [], i;
      for (i = 0; i < oi.length && i < ci.length; i++) {
        (function (o, c) {
          var src = o.currentSrc || o.src;
          c.removeAttribute('srcset'); c.removeAttribute('sizes'); c.removeAttribute('loading');
          if (!src || /^data:/.test(src)) return;
          jobs.push(dataUrl(src).then(function (d) { if (d) c.setAttribute('src', d); else c.removeAttribute('src'); }));
        })(oi[i], ci[i]);
      }
      // canvases cannot be copied: keep their box, drop the pixels
      var oc = document.body.getElementsByTagName('canvas'), cc = [].slice.call(body.getElementsByTagName('canvas'));
      for (i = 0; i < cc.length; i++) {
        var o = oc[i], d = document.createElement('div');
        ['class', 'id', 'style'].forEach(function (a) { if (cc[i].hasAttribute(a)) d.setAttribute(a, cc[i].getAttribute(a)); });
        if (o) d.style.width = o.offsetWidth + 'px', d.style.height = o.offsetHeight + 'px';
        cc[i].parentNode.replaceChild(d, cc[i]);
      }
      [].forEach.call(body.querySelectorAll('[style*="url("]'), function (el) {
        jobs.push(inlineUrls(el.getAttribute('style'), location.href).then(function (s) { el.setAttribute('style', s); }));
      });
      [].forEach.call(body.querySelectorAll('script, noscript, iframe, video, audio, #gl-pane'), function (n) { n.remove(); });
      return Promise.all(jobs).then(function () {
        var html = document.createElement('html');
        [].forEach.call(root.attributes, function (a) { html.setAttribute(a.name, a.value); });
        html.classList.remove('gl-live', 'gl-webgl', 'gl-fall');
        var bg = getComputedStyle(document.body).backgroundColor;
        if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') bg = getComputedStyle(root).backgroundColor;
        if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') bg = '#fff';
        html.setAttribute('style', (root.getAttribute('style') || '') + ';width:' + w + 'px;height:' + h + 'px;overflow:hidden;background:' + bg + ';');
        var head = document.createElement('head'), st = document.createElement('style');
        st.textContent = css;
        head.appendChild(st);
        html.appendChild(head);
        if (window.scrollX || window.scrollY) body.style.transform = 'translate(' + (-window.scrollX) + 'px,' + (-window.scrollY) + 'px)';
        html.appendChild(body);
        return { markup: new XMLSerializer().serializeToString(html), bg: bg };
      });
    });
  }

  var webkitOnly = /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|CriOS|Edg|OPR|Android/.test(navigator.userAgent);
  function rasterize(doc, w, h) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '">' +
      '<foreignObject x="0" y="0" width="100%" height="100%">' + doc.markup + '</foreignObject></svg>';
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () { res(img); };
      img.onerror = function () { rej(new Error('snapshot image failed')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }).then(function (img) {
      var c = document.createElement('canvas');
      c.width = Math.round(w * TEX); c.height = Math.round(h * TEX);
      var x = c.getContext('2d');
      function draw() { x.fillStyle = doc.bg; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); }
      draw();
      if (!webkitOnly) return c;
      return new Promise(function (res) { setTimeout(function () { draw(); res(c); }, 60); });
    });
  }

  function snapPage() {
    if (!gl || state !== 'intact') return;
    if (snapping) { snapAgain = true; return; }
    snapping = true;
    var w = W, h = H;
    buildMarkup(w, h).then(function (doc) { return rasterize(doc, w, h); }).then(function (c) {
      if (state !== 'done' && w === W && h === H) uploadPage(c);
    }).catch(function (e) {
      console.warn('[glass] snapshot failed', e);
    }).then(function () {
      snapping = false;
      if (snapAgain) { snapAgain = false; snapPage(); }
    });
  }

  if (gl) {
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(snapPage);
    var later = function () { setTimeout(snapPage, 60); setTimeout(snapPage, 1500); setTimeout(snapPage, 3200); setTimeout(snapPage, 5000); };
    if (document.readyState === 'complete') later(); else window.addEventListener('load', later, { once: true });
    var themeMO = new MutationObserver(function () { if (state === 'intact') { snapPage(); kick(); } });
    themeMO.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  }
  kick();
  }

  boot(false);
  // light/dark switch after the glass was broken: a new pane goes up in the same instant the
  // theme changes, so the circular reveal of the new mode already carries the glass
  if (!/[?&]shot\b/.test(location.search)) {
    var html = document.documentElement, mode = html.dataset.theme || 'light';
    new MutationObserver(function () {
      var now = html.dataset.theme || 'light';
      if (now === mode) return;          // the same mode set again is not a switch
      mode = now;
      if (html.classList.contains('gl-done')) boot(true);
    }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  }
})();
