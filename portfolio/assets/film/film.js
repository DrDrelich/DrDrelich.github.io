(function () {
  var Q = location.search;
  var root = document.documentElement;
  if (/[?&](shot|nofilm)\b/.test(Q)) { root.classList.remove('film-wait'); return; }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var NS = 'http://www.w3.org/2000/svg';
  var KEY = 'film-open';
  var INS = 3, R = 19, YS = 22, HALF = 21, C0 = 13;
  var CW = 1440, CH = 837, N = 28;
  var START = 0.5;
  var TILT = { 'b2b-saas': 2.5 };
  var WEAR = {
    'b2b-saas': { k: 1, fold: [[.56, 1.62], [.47, .06]], cr: 90, edge: 1, stain: 2, ear: 1 },
    'forex-withdrawal': { k: .75, fold: [[.38, 1.5]], cr: 55, edge: .65, stain: 1 },
    'ux-flow-maps': { k: .55, fold: [[.62, .1]], cr: 32, edge: .45, stain: 0 }
  };
  var PEEL = { 'native-mobile-apps': { s: 46, a: 36 }, 'design-system': { s: 90, a: 16, a2: 22, g: .06 } };
  var HINT_FIRST = 1200, HINT_EVERY = 3400, HINT_STAGGER = 160, HINT_AMP = 16, SWEEP = 64;
  var mods = [];
  var opened = readOpen();
  var hints = { on: !reduce.matches && !Object.keys(opened).length, timer: 0 };

  function navType() { try { return (performance.getEntriesByType('navigation')[0] || {}).type || ''; } catch (e) { return ''; } }
  function readOpen() {
    try {
      if (navType() === 'reload') { sessionStorage.removeItem(KEY); return {}; }
      return JSON.parse(sessionStorage.getItem(KEY) || '{}') || {};
    } catch (e) { return {}; }
  }
  function saveOpen() { try { sessionStorage.setItem(KEY, JSON.stringify(opened)); } catch (e) {} }
  function div(cls, parent, css) {
    var e = document.createElement('div');
    if (cls) e.className = cls;
    if (css) e.style.cssText = css;
    if (parent) parent.appendChild(e);
    return e;
  }
  function f(n) { return Math.round(n * 100) / 100; }
  function spts(a) { var s = ''; for (var i = 0; i < a.length; i++) s += (i ? ' ' : '') + f(a[i][0]) + ',' + f(a[i][1]); return s; }
  function cpts(a) { var s = ''; for (var i = 0; i < a.length; i++) s += (i ? ',' : '') + f(a[i][0]) + 'px ' + f(a[i][1]) + 'px'; return s; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed || 1; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function smooth(a, b, t) { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function roundRect(w, h, r) {
    return 'M' + r + ',0 H' + (w - r) + ' A' + r + ',' + r + ' 0 0 1 ' + w + ',' + r + ' V' + (h - r) +
      ' A' + r + ',' + r + ' 0 0 1 ' + (w - r) + ',' + h + ' H' + r + ' A' + r + ',' + r + ' 0 0 1 0,' + (h - r) +
      ' V' + r + ' A' + r + ',' + r + ' 0 0 1 ' + r + ',0 Z';
  }
  function barcode(seed) {
    var r = rng(seed), x = 0, rects = '';
    while (x < 96) {
      var bw = 0.6 + Math.floor(r() * 3) * 0.7, gap = 0.7 + Math.floor(r() * 3) * 0.6;
      rects += '<rect x="' + f(x) + '" y="0" width="' + f(bw) + '" height="24"/>';
      x += bw + gap;
    }
    return '<svg class="ftag__bar" viewBox="0 0 98 24" preserveAspectRatio="none" fill="#1B2659" aria-hidden="true">' + rects + '</svg>';
  }
  function canvasPos(el) {
    var canvas = document.querySelector('.canvas'), x = 0, y = 0, n = el;
    while (n && n !== canvas) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return [x, y];
  }
  function info(card, i) {
    var t = card.querySelector('.card__title'), s = card.querySelector('.card__sub'), g = card.querySelector('.card__foot .tag');
    return {
      n: ('0' + (i + 1)).slice(-2),
      title: t ? t.innerHTML : '',
      plain: t ? t.textContent.replace(/\s+/g, ' ').trim() : '',
      sub: s ? s.textContent : '',
      cat: g ? g.textContent.trim() : 'CASE STUDY',
      seed: hash(t ? t.textContent : String(i))
    };
  }

  function cEnd(m) { return m.W - C0; }
  function split(m, c) { return clamp((c - C0) * m.W / (m.W - 2 * C0), 0, m.W); }

  function build(m) {
    var card = m.card, W = card.offsetWidth - INS * 2, H = card.offsetHeight - INS * 2;
    if (W < 60 || H < 60) return;
    var ratio = m.W ? (m.c - C0) / (cEnd(m) - C0) : (m.start || 0);
    if (m.film) { m.film.remove(); m.fx.remove(); }
    m.W = W; m.H = H;
    m.c = C0 + clamp(ratio, 0, 1) * (cEnd(m) - C0);

    var film = m.film = div('film');
    var base = m.base = div('film__base', film);
    var gloss = m.gloss = div('film__gloss', base);
    var pos = canvasPos(card);
    gloss.style.backgroundSize = CW + 'px ' + CH + 'px, 100% 100%';
    gloss.style.backgroundPosition = -(pos[0] + INS) + 'px ' + -(pos[1] + INS) + 'px, 0 0';
    div('film__print', base).innerHTML = '<span>Protective film</span><span>Remove before use</span>';
    var r = rng(m.d.seed), d = m.d;
    var tag = div('ftag', base, 'width:' + Math.min(232, W - 64) + 'px;transform:translate(-50%,-50%) rotate(' + f(r() * 3 - 1.5 + (TILT[m.id] || 0)) + 'deg)');
    tag.innerHTML =
      '<div class="ftag__row"><span class="ftag__cat">' + d.cat + '</span></div>' +
      '<div class="ftag__title">' + d.title + '</div>' +
      '<div class="ftag__sub">' + d.sub + '</div>' + barcode(d.seed) +
      '<div class="ftag__code"><span>5 90' + (d.seed % 9000 + 1000) + '</span><span>' + (d.seed % 90000 + 10000) + '</span><span>' + d.n.slice(-1) + '</span></div>';

    m.roll = div('film__roll', film, 'display:none');
    var s = m.svg = document.createElementNS(NS, 'svg');
    s.setAttribute('width', W); s.setAttribute('height', H); s.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    s.setAttribute('aria-hidden', 'true');
    var id = 'fl' + m.i;
    s.innerHTML =
      '<defs><filter id="' + id + 's" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>' +
      '<pattern id="' + id + 'c" patternUnits="userSpaceOnUse" width="22" height="6" patternTransform="translate(4 ' + (YS - 3) + ')">' +
      '<path d="M10,1.2 l2.6,1.8 l-2.6,1.8" stroke="rgba(255,255,255,.9)" stroke-width=".9" fill="none"/></pattern>' +
      '<linearGradient id="' + id + 'g"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<clipPath id="' + id + 'k"><rect x="0" y="' + (YS - 3) + '" width="' + W + '" height="6"/></clipPath></defs>' +
      '<polygon class="f-rsh" filter="url(#' + id + 's)" transform="translate(2 5)"/>' +
      '<polyline class="f-esh" filter="url(#' + id + 's)" transform="translate(0 -3)"/>' +
      '<polygon class="f-b0"/><polygon class="f-b1"/><polygon class="f-b2"/>' +
      '<polyline class="f-rb"/><polyline class="f-fh"/><polyline class="f-fhl"/>' +
      '<rect class="f-bhs" x="0" y="' + (YS + 0.2) + '" height="5" filter="url(#' + id + 's)"/>' +
      '<rect class="f-bh" x="0" y="' + (YS - 3) + '" height="2.8"/>' +
      '<rect class="f-bhl" x="0" y="' + (YS - 3) + '" height="1"/>' +
      '<rect class="f-st" y="' + (YS - 3) + '" height="6"/>' +
      '<rect class="f-sth" y="' + (YS - 3) + '" height="1"/>' +
      '<rect class="f-std" y="' + (YS + 2) + '" height="1"/>' +
      '<rect class="f-stc" y="' + (YS - 3) + '" height="6" fill="url(#' + id + 'c)"/>' +
      '<g clip-path="url(#' + id + 'k)"><rect class="f-sw" y="' + (YS - 3) + '" width="' + SWEEP + '" height="6" fill="url(#' + id + 'g)" opacity="0"/></g>';
    film.appendChild(s);
    m.q = {};
    Array.prototype.forEach.call(s.querySelectorAll('[class]'), function (e) { m.q[e.getAttribute('class').slice(2)] = e; });

    var fx = m.fx = div('film-x');
    m.grip = div('film__grip', fx, 'display:none');
    var tab = m.tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'film__tab';
    tab.textContent = 'PULL';
    tab.setAttribute('aria-label', 'Pull the strip to open ' + d.plain);
    fx.appendChild(tab);
    card.appendChild(film);
    card.appendChild(fx);
    m.tag = tag;
    if (WEAR[m.id]) wear(tag, WEAR[m.id], d.seed);
    if (PEEL[m.id]) peel(tag, PEEL[m.id]);
    Array.prototype.forEach.call(card.children, function (ch) { if (ch !== film && ch !== fx) ch.inert = true; });
    bind(m);
    render(m);
  }

  function wear(tag, p, seed) {
    var w = tag.offsetWidth, h = tag.offsetHeight;
    if (!w || !h) return;
    var dpr = Math.max(2, Math.min(3, window.devicePixelRatio || 1));
    var cv = document.createElement('canvas');
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var x = cv.getContext('2d'), r = rng((seed ^ 0x5bd1e995) >>> 0), k = p.k, D = Math.hypot(w, h);
    x.scale(dpr, dpr);
    function rr(a, b) { return a + r() * (b - a); }
    function edgePt() {
      var s = r(), t = r(), m = rr(0, 10);
      return s < .25 ? [t * w, m] : s < .5 ? [t * w, h - m] : s < .75 ? [m, t * h] : [w - m, t * h];
    }
    function half(cx, cy, ang, col) {
      x.save(); x.translate(cx, cy); x.rotate(ang);
      x.fillStyle = col; x.fillRect(-D, 0, D * 2, D);
      x.restore();
    }
    function crease(cx, cy, ang, L, d, a, crisp) {
      x.save(); x.translate(cx, cy); x.rotate(ang);
      var g = x.createLinearGradient(0, -d, 0, 0);
      g.addColorStop(0, 'rgba(62,64,74,0)'); g.addColorStop(1, 'rgba(62,64,74,' + f(a) + ')');
      x.fillStyle = g; x.beginPath(); x.moveTo(-L / 2, 0); x.quadraticCurveTo(0, -d * 2, L / 2, 0); x.closePath(); x.fill();
      g = x.createLinearGradient(0, 0, 0, d * .8);
      g.addColorStop(0, 'rgba(255,255,255,' + f(Math.min(.95, a * 3)) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(-L / 2, 0); x.quadraticCurveTo(0, d * 1.6, L / 2, 0); x.closePath(); x.fill();
      if (crisp) {
        x.strokeStyle = 'rgba(72,74,84,' + f(crisp) + ')'; x.lineWidth = .55;
        x.beginPath(); x.moveTo(-L / 2, 0); x.quadraticCurveTo(0, rr(-1, 1), L / 2, 0); x.stroke();
      }
      x.restore();
    }
    x.fillStyle = 'rgba(112,114,120,' + f(.07 * k) + ')';
    x.fillRect(0, 0, w, h);
    for (var i = 0; i < Math.round(7 * k); i++) {
      half(rr(0, w), rr(0, h), rr(0, Math.PI * 2), r() < .5 ? 'rgba(70,72,82,' + f(rr(.015, .04) * k) + ')' : 'rgba(255,255,255,' + f(rr(.03, .08) * k) + ')');
    }
    (p.fold || []).forEach(function (q) {
      var cx = w * q[0], cy = h * (.35 + r() * .3), ang = q[1] + rr(-.04, .04);
      half(cx, cy, ang, 'rgba(70,72,82,' + f(.045 * k) + ')');
      crease(cx, cy, ang, D * 1.2, 7, .14 * k, .4 * k);
      for (var j = 0; j < 10 * k; j++) {
        var t = rr(-.5, .5) * D * .9;
        crease(cx + Math.cos(ang) * t, cy + Math.sin(ang) * t, ang + rr(-.9, .9), rr(6, 18), rr(1.2, 2.6), rr(.08, .16) * k, r() < .5 ? .3 * k : 0);
      }
    });
    for (i = 0; i < p.cr; i++) {
      var pt = r() < .55 ? edgePt() : [rr(0, w), rr(0, h)];
      crease(pt[0], pt[1], rr(0, Math.PI), rr(6, 42), rr(1.2, 4), rr(.05, .15) * k, r() < .2 ? rr(.1, .22) * k : 0);
    }
    if (p.ear) crease(rr(10, 16), h - rr(10, 16), -Math.PI / 4, 30, 3, .22, .45);
    for (i = 0; i < Math.round(5 * k); i++) {
      var sx = rr(0, w), sy = rr(0, h), sr = rr(6, 18);
      var g = x.createRadialGradient(sx, sy, 0, sx, sy, sr);
      g.addColorStop(0, 'rgba(255,255,255,' + f(rr(.35, .6) * k) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.save(); x.translate(sx, sy); x.scale(1.8, .7); x.translate(-sx, -sy);
      x.fillStyle = g; x.beginPath(); x.arc(sx, sy, sr, 0, 7); x.fill(); x.restore();
    }
    for (i = 0; i < (p.stain || 0); i++) {
      var tx = rr(.15, .85) * w, ty = rr(.15, .85) * h;
      for (var b = 0; b < 6; b++) {
        var bx = tx + rr(-14, 14), by = ty + rr(-9, 9), br = rr(8, 18);
        g = x.createRadialGradient(bx, by, 0, bx, by, br);
        g.addColorStop(0, 'rgba(146,140,124,.035)'); g.addColorStop(1, 'rgba(146,140,124,0)');
        x.fillStyle = g; x.beginPath(); x.arc(bx, by, br, 0, 7); x.fill();
      }
    }
    for (i = 0; i < Math.round(700 * k); i++) {
      x.strokeStyle = 'rgba(90,92,100,' + f(rr(.03, .09)) + ')'; x.lineWidth = .4;
      var fx0 = rr(0, w), fy0 = rr(0, h), fa = rr(0, 7), fl = rr(.6, 3);
      x.beginPath(); x.moveTo(fx0, fy0); x.lineTo(fx0 + Math.cos(fa) * fl, fy0 + Math.sin(fa) * fl); x.stroke();
    }
    var e = p.edge, sides = [[0, 0, 0, 5], [0, h, 0, h - 5], [0, 0, 5, 0], [w, 0, w - 5, 0]];
    sides.forEach(function (sd) {
      var g2 = x.createLinearGradient(sd[0], sd[1], sd[2], sd[3]);
      g2.addColorStop(0, 'rgba(96,92,88,' + f(.2 * e) + ')'); g2.addColorStop(1, 'rgba(96,92,88,0)');
      x.fillStyle = g2; x.fillRect(0, 0, w, h);
    });
    for (i = 0; i < Math.round(90 * e); i++) {
      var ep = edgePt(), er = rr(.8, 5);
      g = x.createRadialGradient(ep[0], ep[1], 0, ep[0], ep[1], er);
      g.addColorStop(0, 'rgba(92,88,84,' + f(rr(.06, .2) * e) + ')'); g.addColorStop(1, 'rgba(92,88,84,0)');
      x.fillStyle = g; x.beginPath(); x.arc(ep[0], ep[1], er, 0, 7); x.fill();
    }
    div('ftag__wear', tag, 'background-image:url(' + cv.toDataURL() + ')');
    var mk = document.createElement('canvas');
    mk.width = cv.width; mk.height = cv.height;
    var y = mk.getContext('2d');
    y.scale(dpr, dpr);
    y.fill(new Path2D(roundRect(w, h, 7)));
    y.globalCompositeOperation = 'destination-out';
    for (i = 0; i < Math.round(14 * e); i++) {
      var cp = edgePt(), cr2 = rr(.4, 1.3);
      cp = [cp[0] < 1 ? 0 : cp[0] > w - 1 ? w : cp[0], cp[1] < 1 ? 0 : cp[1] > h - 1 ? h : cp[1]];
      if (cp[0] > 0 && cp[0] < w && cp[1] > 0 && cp[1] < h) cp = r() < .5 ? [cp[0], r() < .5 ? 0 : h] : [r() < .5 ? 0 : w, cp[1]];
      y.beginPath(); y.ellipse(cp[0], cp[1], cr2 * rr(1, 3), cr2, r() < .5 ? 0 : Math.PI / 2, 0, 7); y.fill();
    }
    var mu = 'url(' + mk.toDataURL() + ')';
    tag.style.webkitMaskImage = tag.style.maskImage = mu;
    tag.style.webkitMaskSize = tag.style.maskSize = '100% 100%';
  }

  function peel(tag, p) {
    var w = tag._w = tag.offsetWidth, h = tag._h = tag.offsetHeight, s = Math.min(p.s, h - 4), a = p.a, a2 = p.a2 || 0, s2 = s / 2;
    if (!w || !h) return;
    function px(q) { return f(q[0]) + 'px ' + f(q[1]) + 'px'; }
    function poly(q) { return 'polygon(' + q.map(px).join(',') + ')'; }
    var cut = [[0, 0], [w, 0], [w, h - s + 1], [w - s + 1, h], [0, h]], tri = poly([[w - s, h], [w, h], [w, h - s]]);
    tag.style.clipPath = poly(cut);
    tag.style.boxShadow = 'none';
    var under = div('ftag-peel ftag-peel--under', null, 'width:' + w + 'px;height:' + h + 'px;transform:' + tag.style.transform);
    under.setAttribute('aria-hidden', 'true');
    tag.parentNode.insertBefore(under, tag);
    div('', div('ftag-peel__contact', under), 'clip-path:' + poly(cut));
    var cw = div('ftag-peel', tag.parentNode, 'width:' + w + 'px;height:' + h + 'px;transform:' + tag.style.transform);
    cw.setAttribute('aria-hidden', 'true');
    var rad = Math.PI / 180;
    var lift = a2 ? (s - s2) * Math.sin(a * rad) + s2 * Math.sin((a + a2) * rad) : s * Math.sin(a * rad);
    var sh = div('ftag-peel__sh', cw, 'filter:blur(' + f(1.2 + lift / 11) + 'px);transform:translate(' + f(lift / 14) + 'px,' + f(1 + lift / 9) + 'px)');
    div('', sh, 'clip-path:' + tri);
    function about(x, deg, flat) { return 'translate(' + f(x) + 'px,' + h + 'px) ' + (flat ? '' : 'perspective(420px) ') + 'rotate3d(1,-1,0,' + deg + 'deg) translate(' + f(-x) + 'px,' + (-h) + 'px)'; }
    function piece(clip, tf, shade) {
      var fl = tag.cloneNode(true);
      fl.className = 'ftag ftag--flap';
      fl.style.cssText = 'width:' + w + 'px;height:' + h + 'px;clip-path:' + clip + ';transform-origin:0 0;transform:' + tf;
      var tint = p.g ? ', linear-gradient(rgba(112,116,124,' + p.g + '), rgba(112,116,124,' + p.g + '))' : '';
      div('ftag-flap__shade', fl, 'background:linear-gradient(135deg, ' + shade + ')' + tint);
      cw.appendChild(fl);
    }
    function at(q) { return f(100 * (w + h - q) / (w + h)) + '%'; }
    var t1 = about(w - s, a);
    if (!a2) {
      piece(tri, t1, 'rgba(27,38,89,0) ' + at(s) + ', rgba(27,38,89,.13) ' + at(s) + ', rgba(27,38,89,.03) ' + at(s / 2) + ', rgba(255,255,255,.35) 100%');
    } else {
      piece(poly([[w - s, h], [w - s2, h], [w, h - s2], [w, h - s]]), t1, 'rgba(27,38,89,0) ' + at(s) + ', rgba(27,38,89,.06) ' + at(s2));
      piece(poly([[w - s2 - 0.8, h], [w, h], [w, h - s2 - 0.8]]), t1 + ' ' + about(w - s2, a2, true), 'rgba(27,38,89,.05) ' + at(s2) + ', rgba(255,255,255,.3) 100%');
    }
  }

  function setPts(el, v) { if (el._v !== v) { el.setAttribute('points', v); el._v = v; } }
  function setW(el, x, w) { el.setAttribute('x', f(x)); el.setAttribute('width', f(Math.max(0, w))); }

  function render(m) {
    var W = m.W, H = m.H, q = m.q, c = m.c;
    m.tab.style.transform = 'translate(' + f(c + (m.h || 0) - HALF) + 'px,' + f(YS - 8.5) + 'px)';
    var Xt = split(m, c);
    if (m.sw >= 0) {
      var sp = clamp((m.sw - 0.06) / 0.62, 0, 1), sx = c + HALF - SWEEP;
      setW(q.sw, sx + (W - sx) * (0.5 - 0.5 * Math.cos(Math.PI * sp)), SWEEP);
      q.sw.setAttribute('opacity', f(Math.sin(Math.PI * sp)));
    } else q.sw.setAttribute('opacity', 0);
    setW(q.st, Xt, W - Xt); setW(q.sth, Xt, W - Xt); setW(q.std, Xt, W - Xt); setW(q.stc, Xt, W - Xt);
    var bw = m.split ? 0 : Xt;
    setW(q.bh, 0, bw); setW(q.bhl, 0, bw); setW(q.bhs, 0, bw);
    if (Xt < 0.5) {
      m.base.style.clipPath = '';
      m.roll.style.display = 'none';
      m.grip.style.display = 'none';
      ['rsh', 'esh', 'b0', 'b1', 'b2', 'rb', 'fh', 'fhl'].forEach(function (k) { setPts(q[k], ''); });
      return;
    }
    var rel = m.relax || 0, D = 0.5 * (Xt / W) * Math.min(H, W * 1.15) * (1 - rel), th = Math.min(1, Xt / (W * 0.4)), lo = [], rb = [];
    for (var k = 0; k <= N; k++) {
      var x = Xt * k / N, u = Math.max(0, 1 - x / Xt), y = YS + 2 + D * Math.pow(u, 1.3) + (m.jit ? m.jit[k] * rel : 0);
      lo.push([k ? x : -1, y]);
      rb.push([k ? x : -1, y + (3 + 12 * Math.pow(u, 1.1) * th) * (1 - rel)]);
    }
    if (m.split) {
      var bp = 'M' + f(lo[0][0]) + ',' + f(lo[0][1]);
      for (k = 1; k <= N; k++) bp += ' L' + f(lo[k][0]) + ',' + f(lo[k][1]);
      bp += ' L' + W + ',' + f(lo[N][1]) + ' V' + (H - R) + ' A' + R + ',' + R + ' 0 0 1 ' + (W - R) + ',' + H + ' H' + R + ' A' + R + ',' + R + ' 0 0 1 0,' + (H - R) + ' Z';
      m.base.style.clipPath = 'path("' + bp + '")';
    } else {
      var hole = 'M-1,' + f(YS - 1.2) + ' L' + f(Xt) + ',' + f(YS - 1.2) + ' L' + f(Xt) + ',' + YS;
      for (k = N; k >= 0; k--) hole += ' L' + f(lo[k][0]) + ',' + f(lo[k][1]);
      m.base.style.clipPath = 'path(evenodd, "' + roundRect(W, H, R) + ' ' + hole + ' Z")';
    }
    m.roll.style.display = '';
    m.roll.style.clipPath = 'polygon(' + cpts(lo.concat(rb.slice().reverse())) + ')';
    if (m.state === 'closed') {
      m.grip.style.display = '';
      m.grip.style.clipPath = 'polygon(' + cpts(lo.map(function (p) { return [Math.max(0, p[0]), p[1] - 7]; }).concat(rb.map(function (p) { return [Math.max(0, p[0]), p[1] + 9]; }).reverse())) + ')';
    } else m.grip.style.display = 'none';
    function band(k0, k1) {
      var a = [], b = [];
      for (var j = 0; j <= N; j++) { var y0 = lo[j][1], y1 = rb[j][1]; a.push([lo[j][0], y0 + (y1 - y0) * k0]); b.push([lo[j][0], y0 + (y1 - y0) * k1]); }
      return spts(a.concat(b.reverse()));
    }
    setPts(q.rsh, band(0.5, 1.6));
    setPts(q.esh, spts(lo));
    setPts(q.b0, band(0, 0.22));
    setPts(q.b1, band(0.22, 0.58));
    setPts(q.b2, band(0.58, 1));
    setPts(q.rb, spts(rb));
    setPts(q.fh, spts(lo));
    setPts(q.fhl, spts(lo.map(function (p) { return [p[0], p[1] - 0.9]; })));
  }

  function localX(m, clientX) {
    var rect = m.film.getBoundingClientRect(), sc = rect.width / m.W || 1;
    return (clientX - rect.left) / sc;
  }
  function localY(m, clientY) {
    var rect = m.film.getBoundingClientRect(), sc = rect.height / m.H || 1;
    return (clientY - rect.top) / sc;
  }
  function moveTo(m, c) {
    m.c = clamp(Math.max(m.c, c), C0, cEnd(m));
    render(m);
    if (m.c >= cEnd(m) - 0.5) finish(m);
  }
  function quiet(m) { m.hint = null; m.h = 0; m.sw = -1; m.tab.classList.remove('is-hint'); }

  function bind(m) {
    var tab = m.tab;
    tab.addEventListener('pointerdown', function (e) {
      if (m.state !== 'closed' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault(); e.stopPropagation();
      quiet(m); render(m);
      try { tab.setPointerCapture(e.pointerId); } catch (err) {}
      m.drag = { id: e.pointerId, off: localX(m, e.clientX) - m.c };
      tab.classList.add('is-drag');
    });
    tab.addEventListener('pointermove', function (e) {
      if (!m.drag || e.pointerId !== m.drag.id) return;
      moveTo(m, localX(m, e.clientX) - m.drag.off);
    });
    function up() {
      if (!m.drag) return;
      m.drag = null; tab.classList.remove('is-drag'); grip.classList.remove('is-drag');
    }
    tab.addEventListener('pointerup', up);
    tab.addEventListener('pointercancel', up);
    tab.addEventListener('lostpointercapture', up);
    var grip = m.grip;
    grip.addEventListener('pointerdown', function (e) {
      if (m.state !== 'closed' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault(); e.stopPropagation();
      quiet(m); render(m);
      try { grip.setPointerCapture(e.pointerId); } catch (err) {}
      m.drag = { id: e.pointerId, x: localX(m, e.clientX), y: localY(m, e.clientY), c: m.c };
      grip.classList.add('is-drag'); tab.classList.add('is-drag');
    });
    grip.addEventListener('pointermove', function (e) {
      if (!m.drag || e.pointerId !== m.drag.id || m.drag.c == null) return;
      moveTo(m, m.drag.c + Math.max(localX(m, e.clientX) - m.drag.x, localY(m, e.clientY) - m.drag.y));
    });
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', up);
    grip.addEventListener('lostpointercapture', up);
    grip.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); });
    tab.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); });
    tab.addEventListener('keydown', function (e) {
      if (m.state !== 'closed') return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); quiet(m);
        slide(m, cEnd(m), reduce.matches ? 0 : 750);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault(); quiet(m);
        moveTo(m, m.c + (cEnd(m) - C0) * 0.1);
      }
    });
    m.film.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target.closest && e.target.closest('.ftag')) { open(m); return; }
      hint(m);
    });
  }

  function gentle(t) { return 0.5 - 0.5 * Math.cos(Math.PI * t); }
  function open(m) {
    if (m.state !== 'closed' || m.drag || m.auto) return;
    quiet(m); render(m);
    var left = (cEnd(m) - m.c) / (cEnd(m) - C0);
    slide(m, cEnd(m), reduce.matches ? 0 : Math.round(500 + 1000 * left), gentle);
  }
  function slide(m, to, ms, fn) {
    var from = m.c, t0 = performance.now();
    if (!ms) { moveTo(m, to); return; }
    fn = fn || ease;
    m.auto = true;
    (function step(now) {
      if (m.state !== 'closed' || m.drag) { m.auto = false; return; }
      var t = Math.min(1, (now - t0) / ms);
      moveTo(m, from + (to - from) * fn(t));
      if (t < 1 && m.state === 'closed') requestAnimationFrame(step); else m.auto = false;
    })(t0);
  }

  function tug1(p) {
    if (p < 0.28) return 1 - Math.pow(1 - p / 0.28, 3);
    var r = (p - 0.28) / 0.72;
    return Math.cos(r * Math.PI * 1.5) * Math.pow(1 - r, 2);
  }
  function tug(t) { return t < 0.5 ? tug1(t / 0.5) : t < 0.9 ? 0.6 * tug1((t - 0.5) / 0.4) : 0; }
  function hint(m) {
    if (m.state !== 'closed' || m.drag || m.auto || m.hint || reduce.matches) return;
    var t0 = performance.now(), DUR = 1250, me = m.hint = {}, room = cEnd(m) - m.c, amp = Math.min(HINT_AMP, room);
    m.tab.classList.remove('is-hint'); void m.tab.offsetWidth; m.tab.classList.add('is-hint');
    (function step(now) {
      if (m.hint !== me || m.state !== 'closed') return;
      var t = clamp((now - t0) / DUR, 0, 1);
      m.h = amp * tug(t);
      m.sw = room > 30 ? t : -1;
      render(m);
      if (t < 1) requestAnimationFrame(step);
      else { m.h = 0; m.sw = -1; m.hint = null; m.tab.classList.remove('is-hint'); render(m); }
    })(t0);
  }
  function nextHint() {
    if (!hints.on || !mods.length) return;
    mods.filter(function (m) {
      if (m.state !== 'closed' || m.drag || m.auto || m.hint || m.tab.matches(':hover')) return false;
      var r = m.film.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight;
    }).forEach(function (m, j) { setTimeout(function () { if (hints.on) hint(m); }, j * HINT_STAGGER); });
    hints.timer = setTimeout(nextHint, HINT_EVERY);
  }

  function makeCap(m) {
    var W = m.W, cap = div('film-cap', m.card, 'width:' + W + 'px;height:' + (YS + 2) + 'px');
    var b = div('film__base', cap), g = div('film__gloss', b);
    g.style.backgroundSize = m.gloss.style.backgroundSize;
    g.style.backgroundPosition = m.gloss.style.backgroundPosition;
    var p = ['0px 0px', W + 'px 0px'];
    for (var k = N; k >= 0; k--) p.push(f(W * k / N) + 'px ' + f(YS - 1.2 + m.jit[k] * 0.8) + 'px');
    b.style.clipPath = 'polygon(' + p.join(',') + ')';
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('width', W); s.setAttribute('height', YS + 2); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<rect x="0" y="' + (YS - 3) + '" width="' + W + '" height="2.8" fill="#A2A9B5"/>' +
      '<rect x="0" y="' + (YS - 3) + '" width="' + W + '" height="1" fill="rgba(255,255,255,.62)"/>';
    cap.appendChild(s);
    return cap;
  }
  function capMove(cap, T, gap) {
    var t = clamp((T - 40) / 560, 0, 1), o = 1 - smooth(0.1, 1, t);
    cap.style.transform = 'perspective(900px) translate3d(0,' + f(-2 * gap - 14 * ease(t)) + 'px,0) rotateX(' + f(22 * ease(t)) + 'deg)';
    for (var i = 0; i < cap.children.length; i++) cap.children[i].style.opacity = o;
  }

  function finish(m) {
    if (m.state !== 'closed') return;
    m.state = 'falling';
    m.drag = null; m.hint = null; m.h = 0; m.sw = -1; m.auto = false;
    m.tab.classList.remove('is-hint');
    m.c = cEnd(m);
    hints.on = false; clearTimeout(hints.timer);
    opened[m.id] = 1; saveOpen();
    var hadFocus = document.activeElement === m.tab;
    m.tab.disabled = true;
    m.tab.classList.remove('is-drag');
    m.mod.classList.add('film-falling');
    var jr = rng(m.d.seed + 7), k;
    m.jit = [];
    for (k = 0; k <= N; k++) m.jit.push((jr() - 0.5) * 1.4);
    m.split = true; m.relax = 0;
    render(m);
    var cap = makeCap(m);
    var rm = reduce.matches, W = m.W, H = m.H, dir = m.i % 2 ? 1 : -1;
    var END = rm ? 360 : 950;
    var fade = [m.base, m.roll, m.svg], tx0 = m.c - HALF, ty0 = YS - 8.5, t0 = performance.now();
    (function step(now) {
      var T = now - t0, i;
      if (rm) {
        var t = Math.min(1, T / END);
        m.relax = 1; render(m);
        fade.forEach(function (e) { e.style.opacity = 1 - t; });
        m.tab.style.opacity = 1 - t;
        for (i = 0; i < cap.children.length; i++) cap.children[i].style.opacity = 1 - t;
      } else {
        var gap = ease(clamp(T / 260, 0, 1));
        m.relax = gap; render(m);
        var tb = clamp(T / 820, 0, 1), o = 1 - smooth(0.32, 1, tb);
        m.film.style.transform = 'perspective(1200px) translate3d(0,' + f(3 * gap + H * 1.1 * (0.3 * tb + 0.7 * tb * tb)) + 'px,' + f(40 * tb) + 'px) rotateX(' + f(-24 * (1 - Math.pow(1 - tb, 2))) + 'deg) rotateZ(' + f(4.5 * dir * tb) + 'deg)';
        fade.forEach(function (e) { e.style.opacity = o; });
        var tt = clamp((T - 60) / 720, 0, 1);
        m.tab.style.transform = 'translate(' + f(tx0 + 26 * tt) + 'px,' + f(ty0 + 6 * tt + H * 1.3 * tt * tt) + 'px) rotate(' + f(-dir * 250 * tt) + 'deg)';
        m.tab.style.opacity = 1 - smooth(0.6, 1, tt);
        capMove(cap, T, gap);
      }
      if (T < END) { requestAnimationFrame(step); return; }
      m.film.remove(); m.fx.remove(); cap.remove();
      Array.prototype.forEach.call(m.card.children, function (ch) { ch.inert = false; });
      m.mod.classList.remove('film-falling');
      m.state = 'open';
      mods.splice(mods.indexOf(m), 1);
      if (!mods.length) root.classList.remove('film-on');
      if (typeof m.mod._play === 'function') m.mod._play();
      if (hadFocus) { var a = m.card.querySelector('a, button'); if (a) a.focus({ preventScroll: true }); }
    })(t0);
  }

  function refit() {
    mods.forEach(function (m) {
      if (m.state !== 'closed' || m.drag) return;
      var moved = PEEL[m.id] && m.tag && (m.tag.offsetWidth !== m.tag._w || m.tag.offsetHeight !== m.tag._h);
      if (moved || m.card.offsetWidth - INS * 2 !== m.W || m.card.offsetHeight - INS * 2 !== m.H) build(m);
    });
  }
  function start() {
    Array.prototype.forEach.call(document.querySelectorAll('.grid .module'), function (mod, i) {
      var card = mod.querySelector('.card');
      if (!card || opened[mod.id]) return;
      var m = { mod: mod, card: card, i: i, id: mod.id, c: C0, h: 0, sw: -1, state: 'closed', d: info(card, i) };
      if (i === 0) m.start = START;
      mods.push(m);
      build(m);
    });
    root.classList.remove('film-wait');
    if (!mods.length) return;
    root.classList.add('film-on');
    if (hints.on) hints.timer = setTimeout(nextHint, HINT_FIRST);
    var t = 0;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(refit, 150); });
    window.addEventListener('load', refit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
  }

  window.__film = { mods: mods, finish: function (i) { if (mods[i]) finish(mods[i]); }, hint: function (i) { if (mods[i]) hint(mods[i]); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
