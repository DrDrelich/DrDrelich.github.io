(async () => {
  const W = 393;
  const PACE = {wolno: 4, zwykle: 5, szybko: 6};
  const DEF = {walk: 'zwykle', stay: 5, buf: 2, loc: true};
  const pref = {...DEF};
  try { if (localStorage.getItem('nearby-start-gps') === '0') pref.loc = false; } catch (err) {}
  const org = {x: 0, y: 0, label: ''};
  const when = {t: '', k: ''};

  const ICON = {
    kaw: '<path d="M3.33 6h7.34v3.33a3.33 3.33 0 0 1-3.34 3.34h-.66a3.33 3.33 0 0 1-3.34-3.34V6Z" stroke-width="1.8"/><path d="M10.67 7.33h1a1.67 1.67 0 0 1 0 3.34h-1" stroke-width="1.8"/><path d="M5.67 2.33V4M8 2.33V4" stroke-width="1.8"/>',
    spo: '<path d="M2.67 6.67h10.66l-1.06 6H3.73l-1.06-6Z" stroke-width="1.8"/><path d="M6 6.67l1.33-3.34M10 6.67 8.67 3.33M6.67 9v1.67M9.33 9v1.67" stroke-width="1.8"/>',
    pie: '<path d="M2.67 7.33a2.67 2.67 0 0 1 2.66-2.66h5.34a2.67 2.67 0 0 1 .66 5.26v2.74H4.67V9.93a2.67 2.67 0 0 1-2-2.6Z" stroke-width="1.8"/><path d="M6.67 7.33v2M9.33 7.33v2" stroke-width="1.8"/>',
    apt: '<path d="M5 3.33h6a2.33 2.33 0 0 1 2.33 2.34v4.66A2.33 2.33 0 0 1 11 12.67H5a2.33 2.33 0 0 1-2.33-2.34V5.67A2.33 2.33 0 0 1 5 3.33Z" stroke-width="1.8"/><path d="M8 5.87v4.26M5.87 8h4.26" stroke-width="1.8"/>',
    ban: '<path d="M3.33 4.67h9.34c.73 0 1.33.6 1.33 1.33v4c0 .74-.6 1.33-1.33 1.33H3.33C2.6 11.33 2 10.74 2 10V6c0-.74.6-1.33 1.33-1.33Z" stroke-width="1.8"/><path d="M9.53 8a1.53 1.53 0 1 1-3.06 0 1.53 1.53 0 0 1 3.06 0Z" stroke-width="1.8"/><path d="M4.33 8h.01M11.67 8h.01" stroke-width="2.4"/>',
    pac: '<path d="M2.67 5.33 8 2.67l5.33 2.66v5.34L8 13.33l-5.33-2.66V5.33Z" stroke-width="1.8"/><path d="M2.67 5.33 8 8m0 0 5.33-2.67M8 8v5.33" stroke-width="1.8"/>',
    kwi: '<path d="M4.67 3l1.66 1.67L8 2.67l1.67 2L11.33 3v3.33a3.33 3.33 0 0 1-6.66 0V3Z" stroke-width="1.8"/><path d="M8 9.67V14" stroke-width="1.8"/><path d="M8 12.67c0-1.47 1.2-2.34 3-2.34 0 1.47-1.2 2.34-3 2.34Z" stroke-width="1.8"/>',
    mon: '<path d="M5.33 2h5.34l-.34 3.33a2.33 2.33 0 0 1-4.66 0L5.33 2Z" stroke-width="1.8"/><path d="M8 7.67v5.66M5.67 13.33h4.66" stroke-width="1.8"/>',
    res: '<path d="M3.67 2.67v2.66a2 2 0 0 0 4 0V2.67M5.67 2.67v10.66" stroke-width="1.8"/><path d="M12 13.33V2.67c-1.47.66-2.33 2.33-2.33 4.33v2H12" stroke-width="1.8"/>',
    sta: '<path d="M3.33 13.33v-10c0-.37.3-.66.67-.66h4c.37 0 .67.3.67.66v10M2.67 13.33h6.66M4.67 5.33h2.66" stroke-width="1.8"/><path d="M8.67 6.67h1c.55 0 1 .44 1 1V10a1 1 0 0 0 2 0V5.67L11.33 4.33" stroke-width="1.8"/>'
  };

  const CATS = [
    {id: 'kaw', name: 'Kawiarnie', noun: 'Kawiarnia', own: true, col: '#76A9C9', open: 'Otwarte do 22:00', near: 40, n: [4, 37, 45, 40, 60, 30]},
    {id: 'spo', name: 'Spożywcze', noun: 'Sklep spożywczy', col: '#C87892', open: 'Otwarte do 23:00', near: 70, n: [1, 13, 22, 35, 70, 35]},
    {id: 'pie', name: 'Piekarnie', noun: 'Piekarnia', own: true, col: '#A3BD72', open: 'Otwarte do 19:00', near: 165, n: [0, 5, 8, 12, 25, 12]},
    {id: 'apt', name: 'Apteki', noun: 'Apteka', own: true, col: '#14202B', open: 'Otwarte do 20:00', near: 95, n: [1, 4, 6, 9, 20, 10]},
    {id: 'ban', name: 'Bankomaty', noun: 'Bankomat', col: '#2B5B84', open: 'Czynny całą dobę', near: 40, n: [4, 16, 18, 20, 40, 20]},
    {id: 'pac', name: 'Paczkomaty', noun: 'Paczkomat', col: '#447A58', open: 'Czynny całą dobę', near: 340, n: [0, 0, 7, 14, 30, 15]},
    {id: 'kwi', name: 'Kwiaciarnie', noun: 'Kwiaciarnia', own: true, col: '#8FC8D3', open: 'Otwarte do 18:00', near: 95, n: [1, 4, 5, 6, 12, 6]},
    {id: 'mon', name: 'Monopolowe', noun: 'Sklep monopolowy', col: '#569792', open: 'Otwarte do 23:00', near: 90, n: [1, 6, 8, 12, 25, 12]},
    {id: 'res', name: 'Restauracje', noun: 'Restauracja', col: '#DEC05B'},
    {id: 'sta', name: 'Stacje paliw', noun: 'Stacja paliw', col: '#6A4C7D', open: 'Otwarte całą dobę', near: 830, n: [0, 0, 0, 2, 6, 4]}
  ];
  const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
  const ALPHA = CATS.map(c => c.id).sort((a, b) => CAT[a].name.localeCompare(CAT[b].name, 'pl'));

  const TAGS = [
    {name: 'Alkohol', cats: ['kaw', 'mon', 'bar', 'res', 'spo', 'sta'], main: 'mon'},
    {name: 'Gotówka', cats: ['ban'], main: 'ban'},
    {name: 'Jedzenie', cats: ['kaw', 'pie', 'res', 'spo', 'sta'], main: 'res'},
    {name: 'Kawa', cats: ['kaw', 'pie', 'res', 'spo', 'sta'], main: 'kaw'},
    {name: 'Kwiaty', cats: ['kwi'], main: 'kwi'},
    {name: 'Leki', cats: ['apt', 'sta'], main: 'apt'},
    {name: 'Paczka', cats: ['pac'], main: 'pac'},
    {name: 'Paliwo', cats: ['sta'], main: 'sta'},
    {name: 'Papierosy', cats: ['mon', 'spo', 'sta'], main: 'mon'},
    {name: 'Pieczywo', cats: ['kaw', 'pie', 'spo', 'sta'], main: 'pie'},
    {name: 'Przekąska', cats: ['kaw', 'mon', 'pie', 'bar', 'res', 'spo', 'sta'], main: 'spo'},
    {name: 'Spożywcze', cats: ['mon', 'pie', 'spo', 'sta'], main: 'spo'},
    {name: 'Toaleta', cats: ['kaw', 'bar', 'res', 'sta'], main: 'sta'}
  ];

  const DETOUR = 1.3;
  const walk = () => PACE[pref.walk] * 1000 / 60 / DETOUR;
  const trip = d => Math.round(2 * d / walk() + pref.stay + pref.buf);
  const leg = R => Math.round(R / walk() * 2) / 2;
  const fmt = x => String(x).replace('.', ',');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const plural = n => {
    if (n === 1) return 'miejsce';
    const a = n % 10, b = n % 100;
    return a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'miejsca' : 'miejsc';
  };
  const minWord = n => {
    const a = n % 10, b = n % 100;
    return a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'minuty' : 'minut';
  };
  const rLin = k => W * (0.25 + 0.65 * (k - 1) / 9) / 2;

  const esc = v => String(v).replace(/[&<>"]/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[ch]));
  const DATA = await fetch('dane/miejsca.json?v=4').then(r => r.json());
  const parseH = h => h === 1 ? 'all' : h ? h.split('|').map(d => d === 'x' ? null : d ? d.split(',').map(r => r.split('-').map(Number)) : []) : null;
  const ALL = DATA.poi.map(([cat, la, ln, name, addr, h, bar]) => ({cat, kind: bar ? 'bar' : cat, lat: la / 1e5, lng: ln / 1e5, name: esc(name), addr: esc(addr), h: parseH(h), x: 0, y: 0, d: 0}));
  const pt5 = a => ({...a, text: a.label, num: true, label: esc(a.label), lat: a.lat / 1e5, lng: a.lng / 1e5});
  const HOME = pt5(DATA.start);
  const ME = {lat: HOME.lat, lng: HOME.lng, area: HOME.label + ', Kraków'};
  const BB = DATA.bbox.map(v => v / 1e5);
  const O = {lat: 0, lng: 0, mx: 1, my: 1};
  function setRef(lat, lng) {
    const f = lat * Math.PI / 180;
    Object.assign(O, {lat, lng, mx: 111412.84 * Math.cos(f) - 93.5 * Math.cos(3 * f), my: 111132.954 - 559.822 * Math.cos(2 * f) + 1.175 * Math.cos(4 * f)});
  }
  const toLL = (x, y) => ({lat: O.lat - y / O.my, lng: O.lng + x / O.mx});
  let POIS = [];
  function project() {
    for (const p of ALL) { p.x = (p.lng - O.lng) * O.mx; p.y = (O.lat - p.lat) * O.my; p.d = Math.hypot(p.x, p.y); }
    POIS = ALL.filter(p => p.d <= 3000).sort((a, b) => a.d - b.d);
  }
  setRef(HOME.lat, HOME.lng);
  project();

  const PATHS = {};
  for (const id in ICON) {
    PATHS[id] = [...ICON[id].matchAll(/d="([^"]+)" stroke-width="([\d.]+)"/g)].map(m => [new Path2D(m[1]), +m[2]]);
  }
  const iconSvg = (id, size) => `<svg viewBox="0 0 16 16" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${ICON[id]}</svg>`;

  const $ = s => document.querySelector(s);
  const device = $('#device'), app = $('#app'), canvas = $('#map'), ctx = canvas.getContext('2d');
  const sheet = $('#sheet'), grab = $('#grab'), body = $('#body'), mini = $('#mini');
  const gps = $('#gps'), chip = $('#rangeChip'), chipIn = $('#rangeChipIn'), home = $('#home'), growPill = $('#growPill');
  const btnSet = $('#btnSet'), btnAddr = $('#btnAddr'), rangeCtl = $('#rangeCtl');
  const tiles = $('#tiles'), mePulse = $('#mePulse'), osmAttr = $('#osmAttr');
  let map = null, mapKey = '';

  const params = new URLSearchParams(location.search), STAGE = params.get('stage') === 'map';
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const DARK_Q = matchMedia('(prefers-color-scheme: dark)');
  const LOOKS = ['auto', 'jasny', 'ciemny'];
  let look = 'auto', dark = false;
  try { const v = localStorage.getItem('nearby-wyglad'); if (LOOKS.includes(v)) look = v; } catch (err) {}
  const LOOK_URL = {light: 'jasny', dark: 'ciemny'}[new URLSearchParams(location.search).get('theme')];
  if (LOOK_URL) look = LOOK_URL;
  const DARK_HUE = {'#14202B': '#E5E5EA', '#2B5B84': '#5B8DBE', '#447A58': '#5A9B71', '#6A4C7D': '#9A7BB0'};
  for (const c of CATS) c.base = c.col;
  const PAL = {
    light: {lit: 'rgba(255,255,255,0.475)', ring: '#FFFFFF', icon: '#FFFFFF', num: '#FFFFFF', farFill: 'rgba(255,255,255,0.92)', farStroke: '#E1E3E6', farText: '#A3A8AD', dash: '#14202B', shadow: 'rgba(20,31,43,0.14)', shadow2: 'rgba(20,31,43,0.2)'},
    dark: {lit: 'rgba(255,255,255,0.07)', ring: '#1C1C1E', icon: '#14202B', num: '#14202B', farFill: 'rgba(44,44,46,0.92)', farStroke: '#48484A', farText: '#98989F', dash: '#FFFFFF', shadow: 'rgba(0,0,0,0.45)', shadow2: 'rgba(0,0,0,0.5)'}
  };
  let T = PAL.light;
  const ASSET = ($('link[href*="style.css"]')?.getAttribute('href') || '').replace(/style\.css.*$/, '');
  const mapStyle = () => ASSET + (dark ? 'mapa-ciemna.json?v=1' : 'mapa.json?v=2');
  let BOLD = params.get('pogrubiony') === 'tak', TS = 1;
  const settings = {
    center: params.get('srodek') === 'jedzie' ? 'jedzie' : 'stoi'
  };

  const L = {k: 1, H: 852, ti: 54, FREE: 104, FULL: 80, HALF: 405, COLL: 682, dpr: 1};
  const K0 = 5;
  const state = {k: K0};
  const ui = {sheetY: 405, st: 'half'};
  const cam = {ox: W / 2, oy: 254, rc: rLin(K0), ls: Math.log(rLin(K0) / (K0 * 100))};
  const sel = new Set();
  let confirmed = false;
  const openState = new Map(), moreN = new Map();
  let mode = 'idle', drag = null, sd = null, pan = null, tapAt = null;
  let tapSel = null, tapSelT = -1e9, lastCl = [], veilKey = '', camSave = null;
  let activeU = null, chipVisible = false, chipTimer = 0, chipU = {x: 1, y: 0};
  let pulseT = -1e9, dirty = true, lastSheetY = null, growKey = '';
  let tNow = 0, fadeEnd = 0, sonarT = -1e9, blinkT = -1e9, pillTimer = 0, rollOn = false;
  const FADE = 160, SON = 600, HOP = 260, BLINK = 450, rb = {v: 0}, gv = {k: 0};

  function layout() {
    const phone = innerWidth < 560;
    document.body.classList.toggle('phone', phone);
    if (phone) {
      L.k = innerWidth / W;
      L.H = Math.round(innerHeight / L.k);
      L.ti = 8;
    } else {
      L.k = Math.min(1, (innerHeight - 48) / 852, STAGE && innerWidth >= 600 ? (innerWidth - 380) / 393 : 1);
      L.H = 852;
      L.ti = 54;
    }
    L.FREE = L.ti + 50 + (pillOn() ? 44 : 0);
    L.FULL = L.ti + 26;
    sheet.style.setProperty('--b', '0');
    L.COLL = L.H - (grab.offsetHeight + 16 + Math.round(35 * TS) + 58);
    L.HALF = L.H - Math.min(447, Math.round(L.H * 0.525));
    L.dpr = Math.min(3, window.devicePixelRatio || 1);
    device.style.width = W * L.k + 'px';
    device.style.height = L.H * L.k + 'px';
    app.style.width = W + 'px';
    app.style.height = L.H + 'px';
    app.style.transform = `scale(${L.k})`;
    app.style.setProperty('--ti', L.ti + 'px');
    canvas.width = Math.round(W * L.k * L.dpr);
    canvas.height = Math.round(L.H * L.k * L.dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = L.H + 'px';
    tiles.style.width = W + 'px';
    tiles.style.height = L.H + 'px';
    if (map) {
      if (map.setPixelRatio) map.setPixelRatio(Math.min(3, L.dpr * L.k));
      map.resize();
      mapKey = '';
    }
    sheet.style.height = (L.H - L.FULL + 40) + 'px';
    home.style.top = (L.H - 14) + 'px';
    dirty = true;
  }

  const snapY = st => st === 'full' ? L.FULL : st === 'coll' ? L.COLL : L.HALF;

  function needCats() {
    return confirmed && sel.size ? new Set([...sel].flatMap(i => TAGS[i].cats)) : null;
  }
  function grow(k) {
    const R = k * 100;
    if (!needCats()) {
      const p = POIS[0];
      if (!p || p.d <= R || p.d > 1000) return null;
      return {k: Math.ceil(p.d / 100), p, miss: [{name: '', p}], cats: null};
    }
    const miss = [];
    for (const i of [...sel].sort((a, b) => a - b)) {
      const t = TAGS[i], p = POIS.find(q => t.cats.includes(q.kind));
      if (p && p.d > R && p.d <= 1000) miss.push({name: t.name, cats: t.cats, p});
    }
    if (!miss.length) return null;
    miss.sort((a, b) => a.p.d - b.p.d);
    const far = miss[miss.length - 1].p;
    return {k: Math.ceil(far.d / 100), p: far, miss, cats: new Set(miss.flatMap(m => m.cats))};
  }
  function pillText(gx) {
    const R = state.k * 100, plus = x => Math.max(1, trip(x.p.d) - trip(R)), tail = n => `+${n} min ponad Twój zasięg`;
    if (gx.miss.length > 1) {
      const t = tail(Math.max(...gx.miss.map(plus)));
      return [gx.miss.map(x => x.name).join(', ') + ': ' + t, t];
    }
    const x = gx.miss[0], t = tail(plus(x));
    return [gx.cats && sel.size > 1 ? x.name + ': ' + t : t, t];
  }
  function fitGrow(rc, k, lim) {
    const gx = grow(k);
    return gx ? Math.min(rc, Math.max(16, lim * k / gx.k)) : rc;
  }
  function rule(top, k) {
    const eff = Math.max(top, L.FREE + 200);
    const free = eff - L.FREE;
    const rc = fitGrow(Math.max(40, Math.min(rLin(k), W / 2 - 16, free / 2 - 12)), k, Math.min(W / 2 - 4, free / 2 - 2));
    return {ox: W / 2, oy: L.FREE + free / 2, rc, ls: Math.log(rc / (k * 100))};
  }
  function capDrag(ox, oy) {
    return Math.min(ox - 14, W - ox - 14, oy - (L.ti + 8), L.COLL - oy - 14);
  }
  function dragRadius(k, c) {
    return Math.max(Math.min(rLin(k), 40), Math.min(rLin(k), capDrag(c.ox, c.oy)));
  }

  const anims = [];
  const easeOut = p => 1 - Math.pow(1 - p, 3);
  function animate(obj, props, dur, ease = easeOut) {
    const now = performance.now();
    for (const key in props) {
      for (let i = anims.length - 1; i >= 0; i--) if (anims[i].obj === obj && anims[i].key === key) anims.splice(i, 1);
      anims.push({obj, key, a: obj[key], b: props[key], t0: now, dur, ease});
    }
    dirty = true;
  }
  function stop(obj) {
    for (let i = anims.length - 1; i >= 0; i--) if (anims[i].obj === obj) anims.splice(i, 1);
  }
  let away = false, locating = false, noGps = false;
  const pillOn = () => !!(org.label || when.k || when.t || noGps);
  function setAway(v) {
    away = v;
    const off = noGps && !locating;
    gps.classList.toggle('away', v || !!org.label || !ME.gps);
    gps.classList.toggle('off', off);
    gps.setAttribute('aria-label', off ? 'Brak GPS, ustal moją lokalizację' : org.label ? 'Wróć do mojej lokalizacji' : v ? 'Wróć na punkt startu' : 'Widok na punkcie startu');
  }
  function recenter(target, dur) {
    setAway(false);
    animate(cam, target, dur);
  }
  function runAnims(now) {
    for (let i = anims.length - 1; i >= 0; i--) {
      const an = anims[i];
      const p = Math.min(1, (now - an.t0) / an.dur);
      an.obj[an.key] = an.a + (an.b - an.a) * an.ease(p);
      if (p >= 1) anims.splice(i, 1);
    }
    if (anims.length) dirty = true;
  }

  function setSheet(st, dur = 300) {
    ui.st = st;
    animate(ui, {sheetY: snapY(st)}, dur);
  }

  function applySheet() {
    const y = ui.sheetY;
    if (y === lastSheetY) return;
    lastSheetY = y;
    sheet.style.transform = `translateY(${y}px)`;
    const pc = clamp((y - L.HALF) / (L.COLL - L.HALF), 0, 1);
    const pf = clamp((L.HALF - y) / (L.HALF - L.FULL), 0, 1);
    const b = 1 - Math.max(pc, pf);
    sheet.style.setProperty('--b', b.toFixed(3));
    sheet.style.setProperty('--pc', pc.toFixed(3));
    const top = grab.offsetHeight + 16;
    body.style.top = top + 'px';
    body.style.height = Math.max(0, L.H - y - top) + 'px';
    body.style.pointerEvents = pc > 0.5 ? 'none' : '';
    mini.style.top = top + 'px';
    mini.style.pointerEvents = pc > 0.5 ? '' : 'none';
    gps.style.transform = `translateY(${y - 16 - 52}px)`;
    gps.style.opacity = y < L.FREE + 190 ? 0 : 1;
    gps.style.pointerEvents = y < L.FREE + 190 ? 'none' : '';
    osmAttr.style.transform = `translateY(${y - 16 - 16}px)`;
    osmAttr.style.opacity = y < L.FREE + 190 ? 0 : 1;
    osmAttr.style.pointerEvents = y < L.FREE + 190 ? 'none' : '';
  }

  const SPR = {};
  const SD = 58;
  function sprite(fill, paths) {
    const S = 3, c = document.createElement('canvas');
    c.width = c.height = SD * S;
    const g = c.getContext('2d');
    g.scale(S, S);
    g.shadowColor = T.shadow;
    g.shadowBlur = 12 * S;
    g.shadowOffsetY = 4 * S;
    g.beginPath(); g.arc(SD / 2, SD / 2, 15, 0, Math.PI * 2); g.fillStyle = T.ring; g.fill();
    g.shadowColor = 'transparent';
    g.beginPath(); g.arc(SD / 2, SD / 2, 13, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
    if (paths) {
      g.save();
      g.translate(SD / 2 - 8, SD / 2 - 8);
      g.strokeStyle = T.icon; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [p, w] of paths) { g.lineWidth = w; g.stroke(p); }
      g.restore();
    }
    return c;
  }
  function buildSprites() {
    for (const c of CATS) SPR[c.id] = sprite(c.col, PATHS[c.id]);
    for (const c of CATS) SPR['cl_' + c.id] = sprite(c.col);
  }
  buildSprites();

  function rrect(x, y, w, h, r) {
    if (w <= 0 || h <= 0) return;
    if (ctx.roundRect) { ctx.moveTo(x + r, y); ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
    else ctx.rect(x, y, w, h);
  }

  function clusters(s, gx) {
    const R = state.k * 100, gR = gx ? (gv.k || gx.k) * 100 : 0, cats = needCats(), cell = 44, grid = new Map(), out = [];
    for (const p of POIS) {
      const sx = cam.ox + (p.x - org.x) * s, sy = cam.oy + (p.y - org.y) * s;
      if (sx < -30 || sx > W + 30 || sy < -30 || sy > L.H + 30) continue;
      const match = !cats || cats.has(p.kind);
      const lit = match && (p.d <= R || (gx && p.d <= gR && (!gx.cats || gx.cats.has(p.kind))));
      const inside = lit ? 'in' : p.d <= R ? 'dim' : 'out';
      if (p._st !== inside) {
        if (p._st) { p._pv = p._st; p._t = tNow; fadeEnd = tNow + FADE; }
        p._st = inside;
      }
      const cx = Math.floor(sx / cell), gy = Math.floor(sy / cell);
      const lim = inside === 'out' ? 44 : 30;
      let hit = null;
      for (let dx = -1; dx <= 1 && !hit; dx++) for (let dy = -1; dy <= 1 && !hit; dy++) {
        for (const c of grid.get((cx + dx) + ',' + (gy + dy)) || []) {
          if (c.inside === inside && (inside !== 'in' || !cats || c.p.cat === p.cat) && Math.hypot(c.sx - sx, c.sy - sy) < lim) { hit = c; break; }
        }
      }
      if (hit) { hit.n++; hit.ps.push(p); hit.cats[p.cat] = (hit.cats[p.cat] || 0) + 1; hit.far = hit.far || p.d > R; continue; }
      const c = {sx, sy, inside, n: 1, p, ps: [p], cats: {[p.cat]: 1}, far: p.d > R};
      const key = cx + ',' + gy;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(c);
      out.push(c);
    }
    return cats ? joinClusters(out) : out;
  }
  function joinClusters(list) {
    const needs = [...sel].map(i => TAGS[i].cats), res = [], lit = [];
    for (const c of list) {
      if (c.inside !== 'in') { res.push(c); continue; }
      const kinds = [...new Set(c.ps.map(p => p.kind))];
      c.nd = needs.filter(n => kinds.every(k => n.includes(k)));
      const h = lit.find(q => q.far === c.far && Math.hypot(q.sx - c.sx, q.sy - c.sy) < 30 && q.nd.some(n => c.nd.includes(n)));
      if (!h) { lit.push(c); res.push(c); continue; }
      h.n += c.n;
      h.ps.push(...c.ps);
      h.nd = h.nd.filter(n => c.nd.includes(n));
      for (const id in c.cats) h.cats[id] = (h.cats[id] || 0) + c.cats[id];
    }
    for (const c of lit) c.ps.sort((a, b) => a.d - b.d);
    return res;
  }
  function lead(c) {
    let best = c.p.cat;
    for (const id in c.cats) if (c.cats[id] > c.cats[best]) best = id;
    return best;
  }

  const FLY_OUT = 140, FLY_IN = 220, RHO = 1.42;
  let fly = null;
  function flyTo(lat, lng, label = '', wait = 0) {
    const d = Math.hypot((lng - O.lng) * O.mx, (lat - O.lat) * O.my);
    if (fly && !fly.go) { Object.assign(fly, {lat, lng, label}); return; }
    if (fly || RM.matches || !map || d < 40 || mode !== 'idle') { setOrigin(lat, lng, label); return; }
    const b = RHO * RHO * d * Math.exp(cam.ls) / (2 * W);
    fly = {t0: performance.now() + wait, a: {lat: O.lat, lng: O.lng}, lat, lng, label, dur: clamp(500 + 500 * Math.asinh(b), 700, 1600), go: false, pins: 1, p: 0};
    dirty = true;
  }
  function stepFly(now) {
    const t = Math.max(0, now - fly.t0) - FLY_OUT;
    dirty = true;
    if (t < 0) { fly.pins = -t / FLY_OUT; return; }
    fly.pins = clamp((t - fly.dur) / FLY_IN, 0, 1);
    fly.p = easeInOut(Math.min(1, t / fly.dur));
    if (!fly.go) { fly.go = true; setOrigin(fly.lat, fly.lng, fly.label); }
    if (t >= fly.dur + FLY_IN) fly = null;
  }
  function endFly() {
    if (!fly) return;
    const f = fly;
    fly = null;
    if (!f.go) setOrigin(f.lat, f.lng, f.label);
    dirty = true;
  }
  window.addEventListener('pointerdown', endFly, true);
  function flyView(s) {
    const x = (fly.a.lng - O.lng) * O.mx, y = (O.lat - fly.a.lat) * O.my, d = Math.hypot(x, y);
    if (d < 1) return {x: 0, y: 0, s};
    const w = W / s, b = RHO * RHO * d / (2 * w), r = Math.asinh(b), a = r * (2 * fly.p - 1);
    const rest = 1 - (w / (RHO * RHO) * (Math.cosh(r) * Math.tanh(a) + Math.sinh(r))) / d;
    return {x: x * rest, y: y * rest, s: s * Math.cosh(a) / Math.cosh(r)};
  }
  function syncMap(s, cx, cy) {
    if (!map) return;
    const v = fly && fly.go ? flyView(s) : {x: 0, y: 0, s};
    s = v.s;
    const ll = toLL(org.x + v.x + (W / 2 - cx) / s, org.y + v.y + (L.H / 2 - cy) / s);
    const zoom = Math.log2(O.mx * s * 360 / 512);
    const key = ll.lat.toFixed(7) + ',' + ll.lng.toFixed(7) + ',' + zoom.toFixed(4);
    if (key === mapKey) return;
    mapKey = key;
    map.jumpTo({center: [ll.lng, ll.lat], zoom});
  }
  function initMap() {
    if (!window.maplibregl) return;
    try {
      map = new maplibregl.Map({container: tiles, style: mapStyle(), interactive: false, attributionControl: false, pixelRatio: Math.min(3, L.dpr * L.k), fadeDuration: 0, center: [O.lng, O.lat], zoom: 14});
      map.on('load', () => { mapKey = ''; dirty = true; fitStage(); });
    } catch (err) {
      map = null;
    }
  }
  const stageTiles = $('#stageTiles'), EMBED = window.self !== window.top && !STAGE;
  let stageMap = null, stageReady = false;
  function fitStage(dur = 0) {
    if (EMBED || !map) return;
    const on = !document.body.classList.contains('phone');
    document.body.classList.toggle('mapped', on && stageReady);
    if (!on) return;
    const w = innerWidth / L.k, h = innerHeight / L.k, r = rule(L.HALF, K0), s = Math.exp(r.ls);
    const top = device.getBoundingClientRect().top / L.k + r.oy;
    const zoom = Math.log2(O.mx * s * 360 / 512), n = 512 * 2 ** zoom;
    const y = Math.asinh(Math.tan(O.lat * Math.PI / 180)) - (h / 2 - top) / n * 2 * Math.PI;
    const view = {center: [O.lng, Math.atan(Math.sinh(y)) * 180 / Math.PI], zoom};
    stageTiles.style.width = w + 'px';
    stageTiles.style.height = h + 'px';
    stageTiles.style.transform = `scale(${L.k})`;
    const ratio = Math.min(2, L.dpr * L.k);
    if (!stageMap) {
      try {
        stageMap = new maplibregl.Map({container: stageTiles, style: mapStyle(), interactive: false, attributionControl: false, pixelRatio: ratio, fadeDuration: 0, ...view});
        stageMap.once('load', () => { stageReady = true; fitStage(); });
      } catch (err) {
        stageMap = null;
      }
      return;
    }
    stageMap.setPixelRatio(ratio);
    stageMap.resize();
    if (dur) stageMap.flyTo({...view, duration: dur, curve: RHO, easing: easeInOut});
    else stageMap.jumpTo(view);
  }

  function draw(now) {
    const s = Math.exp(cam.ls), cx = cam.ox, cy = cam.oy, K = L.k * L.dpr;
    tNow = now;
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.clearRect(0, 0, W, L.H);
    syncMap(s, cx, cy);

    const rc = Math.max(12, cam.rc + rb.v), gx = grow(state.k), gR = gx ? (gv.k || gx.k) * 100 * s : 0;
    const fR = gx ? gR : rc;
    ctx.beginPath(); ctx.arc(cx, cy, fR, 0, Math.PI * 2);
    ctx.fillStyle = T.lit; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, Math.max(0, fR - 0.5), 0, Math.PI * 2);
    ctx.lineWidth = 1; ctx.strokeStyle = '#FF6A2B'; ctx.stroke();
    if (gx) {
      ctx.beginPath(); ctx.arc(cx, cy, rc, 0, Math.PI * 2);
      ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.strokeStyle = T.dash; ctx.stroke(); ctx.setLineDash([]);
    }
    const pp = (now - pulseT) / 320;
    if (pp < 1) { ctx.lineWidth = 2; ctx.strokeStyle = `rgba(255,106,43,${0.6 * (1 - pp)})`; ctx.stroke(); }
    const so = Math.max(0, now - sonarT);
    if (so > 0 && so < SON) {
      const q = so / SON;
      ctx.beginPath(); ctx.arc(cx, cy, fR * q, 0, Math.PI * 2);
      ctx.lineWidth = 12; ctx.strokeStyle = `rgba(255,106,43,${0.14 * (1 - q)})`; ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = `rgba(255,106,43,${0.75 * (1 - q)})`; ctx.stroke();
    }
    const fq = c => c.p._t && now - c.p._t < FADE ? (now - c.p._t) / FADE : 1;
    const bt = now - blinkT;
    const ghost = (c, q) => {
      ctx.globalAlpha = pa * (c.p._pv === 'in' ? 1 : 0.45) * (1 - q);
      ctx.drawImage(SPR[c.p.cat], c.sx - SD / 2, c.sy - SD / 2, SD, SD);
    };

    const pa = fly ? fly.pins : 1, cl = pa > 0 ? clusters(s, gx) : [];
    lastCl = cl;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '500 11px "Radio Canada Big"';
    for (const c of cl) {
      if (c.inside !== 'out') continue;
      const q = fq(c);
      if (q < 1) ghost(c, q);
      ctx.globalAlpha = pa * q;
      if (c.n > 1) {
        ctx.beginPath(); ctx.arc(c.sx, c.sy, 10, 0, Math.PI * 2);
        ctx.fillStyle = T.farFill; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = T.farStroke; ctx.stroke();
        ctx.fillStyle = T.farText; ctx.fillText(String(c.n), c.sx, c.sy + 0.5);
      } else {
        ctx.globalAlpha = pa * 0.45 * q;
        ctx.drawImage(SPR[c.p.cat], c.sx - SD / 2, c.sy - SD / 2, SD, SD);
      }
      ctx.globalAlpha = 1;
    }
    const drawPass = pass => {
      ctx.font = '500 12px "Radio Canada Big"';
      const base = pass === 'dim' ? 0.45 : 1;
      for (const c of cl) {
        if (c.inside !== pass) continue;
        const q = fq(c);
        if (q < 1) ghost(c, q);
        ctx.globalAlpha = pa * base * q * (pass === 'in' && c.far && bt >= 0 && bt < 3 * BLINK ? 0.575 + 0.425 * Math.cos(2 * Math.PI * bt / BLINK) : 1);
        let z = SD;
        if (pass === 'in' && so < SON + HOP) {
          const l = so - Math.hypot(c.sx - cx, c.sy - cy) / Math.max(fR, 1) * SON;
          if (l > 0 && l < HOP) z = SD * (1 + 0.25 * Math.sin(Math.PI * l / HOP));
        }
        ctx.drawImage(c.n > 1 ? SPR['cl_' + lead(c)] : SPR[c.p.cat], c.sx - z / 2, c.sy - z / 2, z, z);
        if (c.n > 1) { ctx.fillStyle = T.num; ctx.fillText(String(c.n), c.sx, c.sy + 0.5); }
      }
      ctx.globalAlpha = 1;
    };
    const lift = !!needCats(), live = !org.label && !!ME.gps;
    mePulse.classList.toggle('on', live);
    if (live) mePulse.style.transform = `translate(${cx}px, ${cy}px)`;
    drawPass('dim');
    if (!lift) drawPass('in');

    if (org.label || (!ME.gps && !locating)) {
      ctx.save();
      ctx.shadowColor = T.shadow2; ctx.shadowBlur = 8 * K; ctx.shadowOffsetY = 3 * K;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.bezierCurveTo(cx - 3, cy - 7, cx - 12, cy - 12, cx - 12, cy - 21);
      ctx.arc(cx, cy - 21, 12, Math.PI, 0);
      ctx.bezierCurveTo(cx + 12, cy - 12, cx + 3, cy - 7, cx, cy);
      ctx.closePath(); ctx.fillStyle = '#FF6A2B'; ctx.fill();
      ctx.restore();
      ctx.lineWidth = 2; ctx.strokeStyle = '#FFFFFF'; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy - 21, 4.5, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    } else {
      ctx.save();
      ctx.shadowColor = T.shadow2; ctx.shadowBlur = 6 * K; ctx.shadowOffsetY = K;
      ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fillStyle = ME.gps ? '#FF6A2B' : '#8E8E93'; ctx.fill();
    }

    const drawHandle = u => {
      const hx = cx + u.x * rc, hy = cy + u.y * rc, act = activeU === u;
      if (act) {
        ctx.beginPath(); ctx.arc(hx, hy, 22, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,106,43,0.14)'; ctx.fill();
      }
      ctx.save();
      ctx.shadowColor = T.shadow; ctx.shadowBlur = 12 * K; ctx.shadowOffsetY = 4 * K;
      ctx.beginPath(); ctx.arc(hx, hy, act ? 11 : 7, 0, Math.PI * 2); ctx.fillStyle = '#FF6A2B'; ctx.fill();
      ctx.restore();
    };
    for (const u of DIRS) if (activeU !== u) drawHandle(u);
    if (lift) drawPass('in');
    if (activeU) drawHandle(activeU);

    if (tapSel) {
      const a = tapSel.p, px = cx + (a.x - org.x) * s, py = cy + (a.y - org.y) * s;
      const q = RM.matches ? 1 : Math.min(1, (now - tapSelT) / 200), f = 1 + 0.45 * easeOut(q), z = SD * f;
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (tapSel.ps.length > 1 && tapSel.out) {
        ctx.beginPath(); ctx.arc(px, py, 10 * f, 0, Math.PI * 2);
        ctx.fillStyle = T.farFill; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = T.farStroke; ctx.stroke();
        ctx.font = `500 ${Math.round(11 * f)}px "Radio Canada Big"`;
        ctx.fillStyle = T.farText; ctx.fillText(String(tapSel.ps.length), px, py + 0.5);
      } else {
        ctx.drawImage(tapSel.ps.length > 1 ? SPR['cl_' + tapSel.lead] : SPR[a.cat], px - z / 2, py - z / 2, z, z);
        if (tapSel.ps.length > 1) {
          ctx.font = `500 ${Math.round(12 * f)}px "Radio Canada Big"`;
          ctx.fillStyle = T.num; ctx.fillText(String(tapSel.ps.length), px, py + 0.5);
        }
      }
      const vk = Math.round(px) + ',' + Math.round(py);
      if (vk !== veilKey && !tapSel.flat) {
        veilKey = vk;
        const m = `radial-gradient(circle at ${Math.round(px)}px ${Math.round(py)}px, transparent 26px, #000 33px)`;
        scrim.style.webkitMaskImage = m;
        scrim.style.maskImage = m;
      }
    }

    if (chipVisible) {
      const u = activeU || chipU;
      const hx = cx + u.x * rc, hy = cy + u.y * rc;
      const w = chip.offsetWidth || 170, h = 41;
      const x = clamp(hx - w / 2, 12, W - 12 - w);
      const y = Math.max(L.ti + 4, hy - 30 - h);
      chip.style.transform = `translate(${x}px, ${y}px)`;
    }

    if (gx) {
      const h = 29, gTop = ui.sheetY - 68, gRight = 313;
      ctx.font = '500 13px "Radio Canada Big"';
      const size = t => Math.ceil(ctx.measureText(t || '').width) + 24;
      const yFor = (x, w) => {
        const hit = y => cl.some(c => c.inside === 'in' && c.sx > x - 15 && c.sx < x + w + 15 && c.sy > y - 15 && c.sy < y + h + 15);
        let y = Math.max(L.FREE, Math.min(cy + gR - h / 2, ui.sheetY - h - 36));
        if (hit(y)) { const y2 = Math.max(L.FREE, cy - gR - h / 2); if (!hit(y2)) y = y2; }
        return y;
      };
      let txt = growPill.dataset.f, w = size(txt);
      if (w > W - 24) { txt = growPill.dataset.s; w = size(txt); }
      let x = clamp(cx - w / 2, 12, W - 12 - w), y = yFor(x, w);
      if (ui.sheetY >= L.FREE + 190 && y < gTop + 52 && y + h > gTop) {
        if (w > gRight - 12) { txt = growPill.dataset.s; w = size(txt); }
        x = clamp(cx - w / 2, 12, gRight - w);
      }
      if (growPill.textContent !== txt) growPill.textContent = txt;
      growPill.style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  const DIRS = [{x: 0, y: -1}, {x: 1, y: 0}, {x: 0, y: 1}, {x: -1, y: 0}];

  function frame(now) {
    runAnims(now);
    if (intro) stepIntro(now);
    if (fly) stepFly(now);
    applySheet();
    if (guide) stepGuide(now);
    if (now - pulseT < 340 || now < fadeEnd || now - sonarT < SON + HOP || now - blinkT < 3 * BLINK || now - tapSelT < 220) dirty = true;
    if (dirty) { dirty = false; draw(now); }
    requestAnimationFrame(frame);
  }

  function chipText() {
    const R = state.k * 100;
    chipIn.textContent = `do ${trip(R)} min / ${R} m`;
  }
  function showChip(u) {
    clearTimeout(chipTimer);
    if (u) chipU = u;
    chipText();
    chipVisible = true;
    chip.classList.add('show');
    dirty = true;
  }
  function hideChipSoon(ms = 1000) {
    clearTimeout(chipTimer);
    chipTimer = setTimeout(() => {
      chip.classList.remove('show');
      setTimeout(() => { if (!chip.classList.contains('show')) chipVisible = false; }, 220);
    }, ms);
  }
  function bumpChip() {
    chip.classList.remove('bump');
    void chip.offsetWidth;
    chip.classList.add('bump');
  }

  function setStep(k, opts = {}) {
    k = clamp(k, 1, 10);
    if (k === state.k) return false;
    state.k = k;
    pulseT = RM.matches ? -1e9 : performance.now();
    if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(6);
    if (opts.center) {
      const rc = dragRadius(k, opts.center);
      animate(cam, {rc, ls: Math.log(rc / (k * 100))}, 180);
    } else {
      recenter(rule(snapY(ui.st), k), 220);
    }
    chipText();
    bumpChip();
    updatePanel();
    return true;
  }

  const INTRO = [[1, 650, 200], [10, 1100, 250], [K0, 750, 0]];
  const easeInOut = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(2 - 2 * p, 3) / 2;
  let intro = null, introOff = false;
  function introAt(k) {
    stop(cam);
    Object.assign(cam, rule(ui.sheetY, k));
    const n = Math.round(k);
    if (n !== state.k) {
      state.k = n;
      chipText();
      updatePanel();
    }
    dirty = true;
  }
  function startIntro() {
    if (introOff || RM.matches || mode !== 'idle' || panel) return;
    introOff = true;
    setAway(false);
    showChip({x: 1, y: 0});
    intro = {t0: performance.now()};
  }
  function stepIntro(now) {
    let t = Math.max(0, now - intro.t0), from = K0;
    for (const [to, dur, hold] of INTRO) {
      if (t < dur + hold) { introAt(from + (to - from) * easeInOut(Math.min(1, t / dur))); return; }
      t -= dur + hold;
      from = to;
    }
    intro = null;
    introAt(K0);
    hideChipSoon(1000);
  }
  function endIntro() {
    introOff = true;
    if (!intro) return;
    intro = null;
    introAt(K0);
    hideChipSoon(0);
  }
  window.addEventListener('pointerdown', endIntro, true);
  window.addEventListener('keydown', endIntro, true);

  function capture(el, id) {
    try { el.setPointerCapture(id); } catch (err) {}
  }

  function pt(e) {
    const r = app.getBoundingClientRect();
    return {x: (e.clientX - r.left) / L.k, y: (e.clientY - r.top) / L.k};
  }

  canvas.addEventListener('pointerdown', e => {
    if (mode !== 'idle') return;
    tapAt = null;
    closePanel();
    const p = pt(e);
    let best = null, bd = 26;
    for (const u of DIRS) {
      const d = Math.hypot(p.x - (cam.ox + u.x * cam.rc), p.y - (cam.oy + u.y * cam.rc));
      if (d < bd) { bd = d; best = u; }
    }
    if (best) { const c = hitPin(p); if (c && Math.hypot(c.sx - p.x, c.sy - p.y) < bd) best = null; }
    capture(canvas, e.pointerId);
    if (best) {
      mode = 'handle';
      activeU = best;
      const c = settings.center === 'jedzie' ? {ox: W / 2, oy: (L.FREE + L.COLL) / 2} : {ox: cam.ox, oy: cam.oy};
      drag = {id: e.pointerId, p0: p, u: best, k0: state.k, prev: ui.st, c};
      showChip(best);
      if (ui.st !== 'coll') setSheet('coll', 280);
      const rc = dragRadius(state.k, c);
      animate(cam, {ox: c.ox, oy: c.oy, rc, ls: Math.log(rc / (state.k * 100))}, 280);
    } else {
      mode = 'pan';
      stop(cam);
      pan = {id: e.pointerId, last: p, p0: p, t0: performance.now(), mv: 0};
      canvas.classList.add('grabbing');
    }
    dirty = true;
  });
  canvas.addEventListener('pointermove', e => {
    const p = pt(e);
    if (mode === 'idle' && e.pointerType === 'mouse') canvas.style.cursor = hitPin(p) ? 'pointer' : '';
    if (mode === 'handle' && drag && e.pointerId === drag.id) {
      const proj = (p.x - drag.p0.x) * drag.u.x + (p.y - drag.p0.y) * drag.u.y;
      const want = rLin(drag.k0) + proj, lo = rLin(1), hi = rLin(10), o = want > hi ? want - hi : want < lo ? want - lo : 0;
      stop(rb);
      const dim = o > 0 ? 40 : 20;
      rb.v = RM.matches ? 0 : o * dim * 0.55 / (dim + 0.55 * Math.abs(o));
      dirty = true;
      let best = 1, be = 1e9;
      for (let k = 1; k <= 10; k++) { const er = Math.abs(rLin(k) - want); if (er < be) { be = er; best = k; } }
      if (best !== state.k && be < Math.abs(rLin(state.k) - want) - 2) setStep(best, {center: drag.c});
    } else if (mode === 'pan' && pan && e.pointerId === pan.id) {
      cam.ox += p.x - pan.last.x;
      cam.oy += p.y - pan.last.y;
      pan.last = p;
      pan.mv = Math.max(pan.mv, Math.abs(p.x - pan.p0.x) + Math.abs(p.y - pan.p0.y));
      if (Math.abs(p.x - pan.p0.x) + Math.abs(p.y - pan.p0.y) > 4) setAway(true);
      dirty = true;
    }
  });
  function endCanvas(e) {
    if (mode === 'handle' && drag && e.pointerId === drag.id) {
      mode = 'idle';
      activeU = null;
      animate(rb, {v: 0}, 260);
      hideChipSoon(1000);
      setSheet(drag.prev, 320);
      recenter(rule(snapY(drag.prev), state.k), 320);
      if (state.k !== drag.k0) cardUsed();
      drag = null;
      dirty = true;
    } else if (mode === 'pan' && pan && e.pointerId === pan.id) {
      const tap = e.type === 'pointerup' && pan.mv < (e.pointerType === 'mouse' ? 8 : 14) && performance.now() - pan.t0 < 600;
      tapAt = tap ? pan.p0 : null;
      mode = 'idle';
      pan = null;
      canvas.classList.remove('grabbing');
    }
  }
  canvas.addEventListener('pointerup', endCanvas);
  canvas.addEventListener('pointercancel', endCanvas);
  canvas.addEventListener('click', () => {
    const c = tapAt && hitPin(tapAt);
    tapAt = null;
    if (c) { openPick(c); cardUsed(); }
  });

  grab.addEventListener('pointerdown', e => {
    if (mode !== 'idle') return;
    closePanel();
    const p = pt(e);
    mode = 'sheet';
    capture(grab, e.pointerId);
    stop(ui); stop(cam);
    const r = rule(ui.sheetY, state.k);
    sd = {id: e.pointerId, y0: ui.sheetY, p0: p.y, last: p.y, t: performance.now(), v: 0, moved: false, off: {x: cam.ox - r.ox, y: cam.oy - r.oy}};
  });
  grab.addEventListener('pointermove', e => {
    if (mode !== 'sheet' || !sd || e.pointerId !== sd.id) return;
    const p = pt(e), now = performance.now();
    const dy = p.y - sd.p0;
    if (Math.abs(dy) > 4) sd.moved = true;
    let y = sd.y0 + dy;
    if (y < L.FULL) y = L.FULL - (L.FULL - y) * 0.3;
    if (y > L.COLL) y = L.COLL + (y - L.COLL) * 0.3;
    const dt = Math.max(1, now - sd.t);
    sd.v = 0.7 * sd.v + 0.3 * ((p.y - sd.last) / dt);
    sd.last = p.y; sd.t = now;
    ui.sheetY = y;
    const r = rule(y, state.k);
    cam.ox = r.ox + sd.off.x; cam.oy = r.oy + sd.off.y; cam.rc = r.rc; cam.ls = r.ls;
    dirty = true;
  });
  function endSheet(e) {
    if (mode !== 'sheet' || !sd || e.pointerId !== sd.id) return;
    mode = 'idle';
    let st;
    if (!sd.moved) st = ui.st === 'half' ? 'full' : 'half';
    else {
      const proj = ui.sheetY + sd.v * 160;
      st = [['full', L.FULL], ['half', L.HALF], ['coll', L.COLL]].reduce((a, b) => Math.abs(b[1] - proj) < Math.abs(a[1] - proj) ? b : a)[0];
    }
    setSheet(st, 300);
    const r = rule(snapY(st), state.k);
    animate(cam, {ox: r.ox + sd.off.x, oy: r.oy + sd.off.y, rc: r.rc, ls: r.ls}, 300);
    sd = null;
  }
  grab.addEventListener('pointerup', endSheet);
  grab.addEventListener('pointercancel', endSheet);

  gps.addEventListener('click', () => {
    if (org.label && ME.gps) flyTo(ME.lat, ME.lng);
    recenter(rule(snapY(ui.st), state.k), 320);
    if (pref.loc || !ME.gps) startMe(true);
  });

  function resetView() {
    closePanel(true);
    sel.clear();
    confirmed = false;
    openState.clear();
    moreN.clear();
    when.t = ''; when.k = '';
    state.k = K0;
    if (!pref.loc) { atHome(); noGps = true; }
    setOrigin(ME.lat, ME.lng, '');
    body.scrollTop = 0;
    tagsEl.scrollLeft = 0;
    miniTags.scrollLeft = 0;
    hideChipSoon(0);
    setSheet('half', 320);
    recenter(rule(L.HALF, K0), 320);
    if (pref.loc) findMe().then(() => { if (!org.label) setOrigin(ME.lat, ME.lng, ''); });
  }
  $('#logoBtn').addEventListener('click', resetView);

  function keyStep(dir) {
    if (mode !== 'idle') return;
    if (setStep(state.k + dir)) { showChip({x: 1, y: 0}); hideChipSoon(1200); }
  }
  document.addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input, textarea, .wheel')) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); keyStep(1); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); keyStep(-1); }
    else if (e.key === 'Escape') { if (!timePop.hidden) closePop(); else closePanel(); }
  });

  const hNum = $('#hNum'), hM = $('#hM'), hCount = $('#hCount');
  const bTam = $('#bTam'), bPob = $('#bPob'), bPow = $('#bPow'), bBuf = $('#bBuf'), lTam = $('#lTam'), lPow = $('#lPow'), lPob = $('#lPob'), lBuf = $('#lBuf');
  const tagsEl = $('#tags'), miniTags = $('#miniTags'), needsTitle = $('#needsTitle'), clearBtn = $('#clear');
  const resTitle = $('#resTitle'), groupsEl = $('#groups');

  function tagOrder() {
    const idx = TAGS.map((t, i) => i);
    if (!confirmed || !sel.size) return idx;
    return [...idx.filter(i => sel.has(i)), ...idx.filter(i => !sel.has(i))];
  }
  function renderTags(el, counts, line) {
    const order = tagOrder();
    const key = order.join(',') + (line ? 'l' : 'w');
    el.classList.toggle('line', line);
    if (el.dataset.key !== key) {
      el.dataset.key = key;
      el.innerHTML = order.map(i => `<button class="chip" data-tag="${i}">${TAGS[i].name}<em></em></button>`).join('');
      if (line) el.scrollLeft = 0;
    }
    for (const b of el.querySelectorAll('.chip')) {
      const i = +b.dataset.tag, n = counts[i], on = sel.has(i);
      roll(b.querySelector('em'), String(n));
      b.classList.toggle('on', on);
      b.classList.toggle('zero', !on && n === 0);
      b.setAttribute('aria-pressed', on);
    }
  }

  const chev = open => `<svg class="chev${open ? ' up' : ''}" viewBox="0 0 24 24" width="24" height="24" fill="none"><path d="M6 9.5l6 6 6-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const TW = '<svg class="tw" viewBox="0 0 16 14" role="img" aria-label="tam i z powrotem"><use href="#tw"/></svg>';
  const WALK_ICON = '<svg class="walk" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="4" r="1"/><path d="M7 21l3-4M16 21l-2-4-3-3 1-6M6 12l2-3 4-1 3 3 3 1"/></svg>';
  function navUrl(p) {
    const lat = p.lat.toFixed(6), lng = p.lng.toFixed(6);
    return IOS ? `https://maps.apple.com/?daddr=${lat},${lng}&dirflg=w` : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`;
  }
  const INK = {};
  function ink(hex) {
    const key = (dark ? 'd' : 'l') + hex;
    if (INK[key]) return INK[key];
    const ch = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const lum = rgb => { const l = rgb.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; };
    const a = ch(hex), d = dark ? [255, 255, 255] : ch('#14202B'), bg = dark ? lum([44, 44, 46]) + .05 : 1.05;
    let out = a;
    for (let t = 0; t <= 1; t += .02) {
      out = a.map((v, i) => Math.round(v + (d[i] - v) * t));
      const l = lum(out) + .05;
      if ((dark ? l / bg : bg / l) >= 4.5) break;
    }
    return INK[key] = '#' + out.map(v => v.toString(16).padStart(2, '0')).join('');
  }
  const FG = {};
  function fg(hex) {
    if (FG[hex]) return FG[hex];
    const l = [1, 3, 5].map(i => { let v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    const L = .2126 * l[0] + .7152 * l[1] + .0722 * l[2];
    return FG[hex] = 1.05 / (L + .05) >= (L + .05) / .0636 ? '#FFFFFF' : '#14202B';
  }
  function rowHTML(p, R, col, at) {
    const c = CAT[p.cat];
    const over = p.d > R ? `<span class="over">+${Math.max(1, trip(p.d) - trip(R))} min ponad Twój zasięg</span>` : '';
    return `<div class="row pc-row"><button class="pc-open" ${at} aria-label="Szczegóły: ${p.name}"></button><div class="tile" style="background:${c.col}">${iconSvg(p.cat, 22)}</div><div class="desc"><div class="nm">${p.name}</div><div class="ad">${p.addr ? p.addr + ', ' : ''}<span class="dist">${Math.round(p.d / 5) * 5} m</span></div>${statusHTML(p)}${over}</div><div class="tm"><div class="mm"><b>${trip(p.d)}</b><span>min</span>${TW}</div><a class="nav" style="--nc:${col};--nt:${ink(col)}" href="${navUrl(p)}" target="_blank" rel="noopener" aria-label="Nawiguj do: ${p.name}">${WALK_ICON}Nawiguj</a></div></div>`;
  }
  function groupHTML(g, R, gx0) {
    const gx = gx0 && (!gx0.cats || g.all.some(p => gx0.cats.has(p.kind))) ? gx0 : null;
    const open = openState.has(g.key) ? openState.get(g.key) : g.defOpen;
    const info = g.inn.length ? `najbliżej ${trip(g.inn[0].d)} min` : gx && g.all.length ? `najbliżej ${trip(g.all[0].d)} min` : 'brak w zasięgu';
    let rows = '';
    if (open) {
      if (g.inn.length) {
        const lim = moreN.get(g.key) || 5;
        rows = g.inn.slice(0, lim).map(p => rowHTML(p, R, g.col, `data-p="${POIS.indexOf(p)}"`)).join('');
        const more = g.inn.length - lim;
        if (more > 0) {
          const nx = Math.min(10, more), lab = nx === 1 ? 'Pokaż ostatnie' : `Pokaż kolejne ${nx}`, aria = nx === 1 ? `Pokaż ostatnie miejsce, ${g.label}` : `Pokaż kolejne ${nx} ${plural(nx)}, ${g.label}`;
          rows += `<div class="more"><span>i jeszcze ${more} ${plural(more)} w zasięgu</span><button class="more-btn" data-more="${g.key}" aria-label="${aria}">${lab}</button></div>`;
        }
      } else if (g.all.length) {
        const near = gx ? g.all.filter(p => p.d <= gx.k * 100).slice(0, 5) : [];
        rows = (near.length ? near : [g.all[0]]).map(p => rowHTML(p, R, g.col, `data-p="${POIS.indexOf(p)}"`)).join('');
      }
    }
    return `<div class="group${open ? ' open' : ''}"><button class="gh${g.key[0] === 't' ? ' need"' : `" style="background:${g.col};color:${dark ? '#14202B' : g.col === '#569792' ? '#FFFFFF' : fg(g.col)}"`} data-key="${g.key}" aria-expanded="${open}"><span class="nm">${g.label}</span><span class="ct">${g.inn.length}</span><span class="sp"></span><span class="nb">${info}</span>${chev(open)}</button>${rows}</div>`;
  }
  function renderGroups(R) {
    let gs;
    if (confirmed && sel.size) {
      gs = [...sel].sort((a, b) => a - b).map(i => {
        const t = TAGS[i], all = POIS.filter(p => t.cats.includes(p.kind));
        return {key: 't' + i, label: t.name, col: CAT[t.main].col, all, inn: all.filter(p => p.d <= R), defOpen: true, ord: i};
      });
    } else {
      gs = CATS.map(c => {
        const all = POIS.filter(p => p.cat === c.id);
        return {key: 'c' + c.id, label: c.name, col: c.col, all, inn: all.filter(p => p.d <= R), defOpen: false, ord: ALPHA.indexOf(c.id)};
      });
    }
    gs.sort((a, b) => {
      if (!a.key.startsWith('t')) return a.ord - b.ord;
      const ea = a.inn.length ? 0 : 1, eb = b.inn.length ? 0 : 1;
      if (ea !== eb) return ea - eb;
      if (!ea) return trip(a.inn[0].d) - trip(b.inn[0].d) || a.ord - b.ord;
      return a.ord - b.ord;
    });
    const gx = grow(state.k);
    groupsEl.innerHTML = gs.map(g => groupHTML(g, R, gx)).join('');
    return gs;
  }

  function updatePanel() {
    const R = state.k * 100, T = trip(R), tam = leg(R);
    const inR = POIS.filter(p => p.d <= R);
    roll(hNum, String(T));
    roll(hM, String(R));
    const n0 = hCount.dataset.n === undefined ? null : +hCount.dataset.n;
    if (n0 !== inR.length) {
      hCount.dataset.n = inR.length;
      hCount.innerHTML = `<span class="rn">${inR.length}</span> ${plural(inR.length)} w zasięgu`;
      if (n0 !== null) roll(hCount.firstChild, null, n0);
    }
    bTam.style.flexGrow = tam; bPob.style.flexGrow = pref.stay; bPow.style.flexGrow = tam; bBuf.style.flexGrow = pref.buf;
    lTam.textContent = `tam ${fmt(tam)} min`;
    lPow.textContent = `powrót ${fmt(tam)} min`;
    lPob.textContent = `pobyt ${pref.stay} min`;
    lBuf.textContent = `+/- ${pref.buf} min`;
    const counts = TAGS.map(t => inR.filter(p => t.cats.includes(p.kind)).length);
    confirmed = sel.size > 0;
    renderTags(tagsEl, counts, confirmed);
    renderTags(miniTags, counts, true);
    needsTitle.textContent = confirmed ? `Wybrane potrzeby (${sel.size})` : 'Zaznacz, czego potrzebujesz';
    needsTitle.parentNode.classList.toggle('done', confirmed);
    clearBtn.hidden = !confirmed;
    resTitle.hidden = !confirmed;
    const gs = renderGroups(R);
    if (confirmed) {
      const ids = new Set();
      for (const g of gs) for (const q of g.inn) ids.add(q);
      const extra = gs.filter(g => !g.inn.length && g.all.length).length;
      resTitle.textContent = `Miejsca wybrane wg Twoich kryteriów (${ids.size}${extra ? '+' + extra + ' ponad Twój zasięg' : ''})`;
    }
    const gx = grow(state.k);
    if (gx) [growPill.dataset.f, growPill.dataset.s] = pillText(gx);
    const gk = gx ? gx.k + '/' + state.k : '';
    if (gk !== growKey) {
      const from = growKey ? gv.k : state.k;
      growKey = gk;
      clearTimeout(pillTimer);
      stop(gv);
      const t = performance.now();
      if (!gx) { gv.k = 0; blinkT = -1e9; growPill.classList.remove('show'); }
      else if (RM.matches || from >= gx.k) {
        gv.k = gx.k;
        growPill.classList.add('show');
        if (from < gx.k) blinkT = t;
      } else {
        blinkT = t + Math.max(400, sonarT + SON + HOP - t);
        gv.k = from;
        animate(gv, {k: gx.k}, 400);
        growPill.classList.remove('show');
        pillTimer = setTimeout(() => { if (grow(state.k)) growPill.classList.add('show'); }, 400);
      }
      if (mode === 'idle' && !panel) recenter(rule(snapY(ui.st), state.k), 320);
    }
    dirty = true;
    rangeCtl.setAttribute('aria-valuenow', R);
    rangeCtl.setAttribute('aria-valuetext', `do ${T} ${minWord(T)}, ${R} metrów, ${inR.length} ${plural(inR.length)}`);

    renderPrefs();
    rollOn = true;
  }

  function roll(el, txt, from) {
    const old = from === undefined ? +el.textContent : from;
    if (txt !== null) {
      if (el.textContent === txt) return;
      const empty = el.textContent === '';
      el.textContent = txt;
      if (empty) return;
    }
    const now = txt === null ? null : +txt;
    if (!rollOn || RM.matches || (now !== null && now === old)) return;
    el.classList.remove('roll-up', 'roll-dn');
    void el.offsetWidth;
    el.classList.add((now === null ? +el.textContent : now) > old ? 'roll-up' : 'roll-dn');
  }

  function onTag(e) {
    const b = e.target.closest('.chip');
    if (!b) return;
    const i = +b.dataset.tag;
    if (sel.has(i)) sel.delete(i);
    else { sel.add(i); if (!RM.matches) sonarT = performance.now(); }
    updatePanel();
    cardUsed();
    const nb = e.currentTarget.querySelector(`[data-tag="${i}"]`);
    if (nb && e.detail === 0 && document.activeElement !== nb) nb.focus();
  }
  tagsEl.addEventListener('click', onTag);
  miniTags.addEventListener('click', onTag);
  clearBtn.addEventListener('click', () => {
    sel.clear();
    confirmed = false;
    for (const key of [...openState.keys()]) if (key.startsWith('t')) openState.delete(key);
    for (const key of [...moreN.keys()]) if (key.startsWith('t')) moreN.delete(key);
    updatePanel();
  });
  groupsEl.addEventListener('click', e => {
    const m = e.target.closest('[data-more]');
    if (m) {
      const key = m.dataset.more;
      moreN.set(key, (moreN.get(key) || 5) + 10);
      updatePanel();
      const nb = groupsEl.querySelector(`[data-more="${key}"]`);
      if (nb && e.detail === 0) nb.focus();
      return;
    }
    const o = e.target.closest('[data-p]');
    if (o) {
      const p = POIS[+o.dataset.p], full = ui.st === 'full';
      openPick({p, ps: [p], cats: {[p.cat]: 1}, inside: p.d <= state.k * 100 ? 'in' : 'out'}, full);
      if (!e.detail) { pickFrom = o; placePanel.querySelector('[data-close]').focus(); }
      return;
    }
    const h = e.target.closest('.gh');
    if (!h) return;
    const key = h.dataset.key;
    const cur = openState.has(key) ? openState.get(key) : key.startsWith('t');
    openState.set(key, !cur);
    if (cur) moreN.delete(key);
    updatePanel();
    cardUsed();
  });

  const KINDS = [['pow', 'Powszedni', 'dzień powszedni', 'W dni powszednie zamknięte'], ['sob', 'Sobota', 'sobota', 'W soboty zamknięte'], ['nd', 'Niedziela lub święto', 'niedziela lub święto', 'W niedziele i święta zamknięte']];
  const hm = m => m === 1440 ? '24:00' : `${Math.floor(m % 1440 / 60)}:${String(m % 60).padStart(2, '0')}`;
  const kindIx = k => KINDS.findIndex(x => x[0] === k);
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const x = h + l - 7 * m + 114;
    return new Date(y, Math.floor(x / 31) - 1, (x % 31) + 1);
  }
  function holiday(d) {
    const md = (d.getMonth() + 1) * 100 + d.getDate();
    if ([101, 106, 501, 503, 815, 1101, 1111, 1224, 1225, 1226].includes(md)) return true;
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return [0, 1, 49, 60].includes(Math.round((day - easter(d.getFullYear())) / 864e5));
  }
  function todayKind() {
    const d = new Date();
    return holiday(d) || d.getDay() === 0 ? 'nd' : d.getDay() === 6 ? 'sob' : 'pow';
  }
  const pad = n => String(n).padStart(2, '0');
  const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const WD = ['poniedziałki', 'wtorki', 'środy', 'czwartki', 'piątki', 'soboty', 'niedziele'];
  const wday = d => (d.getDay() + 6) % 7;
  function dayIx() {
    const d = new Date();
    if (when.k === 'sob') return {i: 5, p: 4};
    if (when.k === 'nd') return {i: 6, p: 5};
    if (when.k === 'pow') {
      const x = new Date(d);
      while (wday(x) > 4 || holiday(x)) x.setDate(x.getDate() + 1);
      return {i: wday(x), p: (wday(x) + 6) % 7};
    }
    return {i: holiday(d) ? 7 : wday(d), p: (wday(d) + 6) % 7, today: true};
  }
  const slots = (h, i) => h[i] || (i === 7 ? h[6] : []);
  function statusHTML(p) {
    const h = p.h, he = p.cat === 'ban' || p.cat === 'pac' ? 'Czynny' : 'Otwarte';
    if (!h) return '<div class="st na">Brak danych o godzinach</div>';
    if (h === 'all') return `<div class="st">${he} całą dobę</div>`;
    const D = dayIx(), [th, tm] = (when.t || nowHM()).split(':').map(Number), t = th * 60 + tm, day = slots(h, D.i);
    const open = c => `<div class="st">${he} do ${hm(c)}</div>`;
    for (const [, c] of slots(h, D.p)) if (c > 1440 && t < c - 1440) return open(c);
    for (const [o, c] of day) if (t >= o && t < c) return open(c);
    if (!day.length) return `<div class="st shut${D.i >= 6 ? ' sun' : ''}">${D.today ? 'Dziś zamknięte' : when.k === 'nd' ? 'W niedziele i święta zamknięte' : 'W ' + WD[D.i] + ' zamknięte'}</div>`;
    const nx = day.find(([o]) => o > t) || day[0];
    return `<div class="st shut">${when.t ? 'Zamknięte o ' + when.t : 'Teraz zamknięte'}<br>Czynne ${hm(nx[0])}–${hm(nx[1])}</div>`;
  }

  const X_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  const PIN_ICON = s => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" aria-hidden="true"><path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.2" stroke="currentColor" stroke-width="1.8"/></svg>`;
  const ARROW_ICON = '<svg viewBox="0 0 22 22" width="20" height="20" fill="none" aria-hidden="true"><path d="M18.33 3.67 3.67 10.08l6.41 1.84 1.84 6.41 6.41-14.66Z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const chipsHTML = (key, opts) => opts.map(([v, t]) => `<button class="chip" data-p="${key}" data-v="${v}">${t}</button>`).join('');
  const headHTML = t => `<div class="handle"></div><div class="ps-head"><h2>${t}</h2><button class="xbtn" data-close="1" aria-label="Zamknij">${X_ICON}</button></div>`;
  const PREFS = [
    {key: 'walk', title: 'Tempo marszu', opts: [['wolno', 'Wolno'], ['zwykle', 'Zwykle'], ['szybko', 'Szybko']]},
    {key: 'stay', title: 'Czas na miejscu', opts: [2, 5, 10, 15].map(v => [v, v + ' min'])},
    {key: 'buf', title: 'Zapas na niespodzianki', opts: [0, 1, 2, 3, 5].map(v => [v, v + ' min'])}
  ];
  const CHEV_R = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M9.5 6l6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const setPanel = $('#setSheet'), addrPanel = $('#addrSheet'), scrim = $('#scrim');
  setPanel.innerHTML = headHTML('Ustawienia') + `<div class="ps-body">
    <div class="pv"><div class="pv-top"><span class="pv-cap" id="pvCap"></span><span class="pv-min"><span class="h-do">do</span><b id="pvNum"></b><span class="h-do">min</span>${TW}</span></div>
      <div class="bar"><i id="pvTam" style="background:var(--surface-accent)"></i><i id="pvPob" style="background:var(--action-primary)"></i><i id="pvPow" style="background:var(--surface-accent)"></i><i id="pvBuf" style="background:var(--surface-buffer)"></i></div>
      <div class="legend"><span><i style="background:var(--surface-accent)"></i><b id="pvLTam"></b></span><span><i style="background:var(--action-primary)"></i><b id="pvLPob"></b></span><span><i style="background:var(--surface-accent)"></i><b id="pvLPow"></b></span><span><i style="background:var(--surface-buffer)"></i><b id="pvLBuf"></b></span></div></div>
    ${PREFS.map(p => `<div class="pgroup"><div class="pg-top"><span>${p.title}</span>${p.key === 'walk' ? '<b id="pvKmh"></b>' : ''}</div><div class="tags">${chipsHTML(p.key, p.opts)}</div></div>`).join('')}
    <div class="prow"><span class="pr-t">Startuj z mojej lokalizacji</span><button class="switch" id="locSwitch" role="switch" aria-label="Startuj z mojej lokalizacji"><i></i></button></div>
    <div class="pgroup"><div class="pg-top"><span>Wygląd</span></div><div class="tags">${[['auto', 'Automatyczny'], ['jasny', 'Jasny'], ['ciemny', 'Ciemny']].map(([v, t]) => `<button class="chip" data-look="${v}">${t}</button>`).join('')}</div></div>
    <div class="ios-card"><button class="ios-row ios-open" id="gShow" type="button"><span>Pokaż przewodnik</span>${CHEV_R}</button></div>
    <div class="pgroup"><div class="pg-top"><span>W Ustawieniach iOS</span></div>
      <div class="ios-card"><div class="ios-row"><span>Język</span><a class="ios-lang" href="en/"><b>Polski</b></a></div><div class="ios-row"><span>Dostęp do lokalizacji</span><b>Podczas używania</b></div><button class="ios-row ios-open" type="button">Otwórz Ustawienia iOS${CHEV_R}</button></div></div>
  </div>`;
  const pv = id => setPanel.querySelector('#' + id);
  function renderPrefs() {
    for (const b of setPanel.querySelectorAll('[data-p]')) {
      const on = String(pref[b.dataset.p]) === b.dataset.v;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    }
    const R = state.k * 100, tam = leg(R);
    pv('pvCap').textContent = `Twój wypad przy ${R} m`;
    pv('pvNum').textContent = trip(R);
    pv('pvKmh').textContent = PACE[pref.walk] + ' km/h';
    pv('pvTam').style.flexGrow = tam; pv('pvPob').style.flexGrow = pref.stay; pv('pvPow').style.flexGrow = tam; pv('pvBuf').style.flexGrow = pref.buf;
    pv('pvLTam').textContent = `tam ${fmt(tam)} min`;
    pv('pvLPob').textContent = `pobyt ${pref.stay} min`;
    pv('pvLPow').textContent = `powrót ${fmt(tam)} min`;
    pv('pvLBuf').textContent = `+/- ${pref.buf} min`;
    const sw = pv('locSwitch');
    sw.classList.toggle('on', pref.loc);
    sw.setAttribute('aria-checked', pref.loc);
    for (const b of setPanel.querySelectorAll('[data-look]')) {
      b.classList.toggle('on', b.dataset.look === look);
      b.setAttribute('aria-pressed', b.dataset.look === look);
    }
  }
  setPanel.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) { closePanel(); return; }
    if (e.target.closest('#gShow')) { startGuide(); return; }
    if (e.target.closest('#locSwitch')) {
      pref.loc = !pref.loc;
      try { localStorage.setItem('nearby-start-gps', pref.loc ? '1' : '0'); } catch (err) {}
      renderPrefs();
      if (pref.loc) startMe();
      return;
    }
    const lk = e.target.closest('[data-look]');
    if (lk) {
      look = lk.dataset.look;
      try { localStorage.setItem('nearby-wyglad', look); } catch (err) {}
      applyLook();
      renderPrefs();
      updatePanel();
      return;
    }
    const b = e.target.closest('[data-p]');
    if (!b) return;
    const k = b.dataset.p;
    pref[k] = typeof DEF[k] === 'number' ? +b.dataset.v : b.dataset.v;
    chipText();
    updatePanel();
  });

  const norm = s => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let ADDR = null, OBJ = [], addrLoad = null;
  const KIND = {ul: 'ul.', ulica: 'ul.', pl: 'pl.', plac: 'pl.', al: 'al.', aleja: 'al.', aleje: 'al.', os: 'os.', osiedle: 'os.'};
  const KIND_RE = /^\s*(ulica|ul|plac|pl|aleja|aleje|al|osiedle|os)(?:\.\s*|\s+)/i;
  const ABBR = {sw: ['swietego', 'swietej', 'swietych'], ks: ['ksiedza', 'ksiecia'], gen: ['generala'], prof: ['profesora'], dr: ['doktora'], plk: ['pulkownika'], ppor: ['podporucznika'], por: ['porucznika'], mjr: ['majora'], kpt: ['kapitana'], rtm: ['rotmistrza'], marsz: ['marszalka'], bp: ['biskupa'], abp: ['arcybiskupa'], kard: ['kardynala'], hm: ['harcmistrza', 'harcmistrzyni'], inz: ['inzyniera'], bl: ['blogoslawionego', 'blogoslawionej']};
  const plain = v => norm(v).replace(/([a-z])\./g, '$1 ').replace(/(^|\s)(im|imienia)\s+/g, '$1').replace(/\s+/g, ' ').trim();
  const expand = name => {
    let all = [''];
    for (const w of name.split(' ')) all = all.flatMap(a => (ABBR[w] || [w]).map(x => a ? a + ' ' + x : x)).slice(0, 6);
    return all;
  };
  const SHORT = Object.entries(ABBR).flatMap(([a, l]) => l.map(w => [w, a]));
  const fold = v => SHORT.reduce((t, [w, a]) => t.replace(new RegExp('(^|\\s)' + w + '(?=\\s|$)', 'g'), '$1' + a), v.replace(/["„”“'’]/g, '').replace(/(^|\s)pw\s+/g, '$1'));
  const mkKey = (key, name) => {
    const words = key.split(/[\s-]+/);
    return {key, name, words, starts: [0, ...[...key.matchAll(/[\s-]+/g)].map(m => m.index + m[0].length)]};
  };
  const inOrder = (words, name) => {
    let i = 0;
    for (const w of name.split(/[\s-]+/)) {
      while (i < words.length && !words[i].startsWith(w)) i++;
      if (i++ >= words.length) return false;
    }
    return true;
  };
  const inRange = (v, n) => {
    if (!/^\d+$/.test(n)) return false;
    const x = +n, m = v.match(/^(\d+)[a-z]?\s*-\s*(\d+)[a-z]?$/);
    if (m) return x >= +m[1] && x <= +m[2] && (x - m[1]) % 2 === 0;
    return /[;,]/.test(v) && v.replace(/"/g, '').split(/[;,]/).some(p => p.trim() === n);
  };
  function loadAddr() {
    if (!addrLoad) addrLoad = fetch('dane/adresy.json?v=3').then(r => r.json()).then(j => {
      const row = (r, part) => {
        const keys = [r[0], ...(j.inne[r[0]] || [])].map(v => mkKey(plain(v.replace(KIND_RE, '')), v));
        return {base: r[0], key: keys[0].key, keys, part, lat: r[1], lng: r[2], nums: r.slice(3)};
      };
      ADDR = [...j.ulice.map(r => row(r, false)), ...j.dzielnice.map(r => row(r, true))];
      const obj = (names, lat, lng, area, own, en) => ({obj: true, own, area: area || 'Kraków', lat, lng, key: norm(names[0]), keys: names.map(v => mkKey(fold(plain(v.replace(KIND_RE, ''))), v)).concat(en ? {...mkKey(fold(plain(en)), en), en: names[0]} : [])});
      const per = {}, food = DATA.poi.filter(p => (p[0] === 'res' || p[0] === 'kaw') && !['Kawiarnia', 'Restauracja', 'Fast food', 'Bar', 'Pub'].includes(p[3]));
      for (const p of food) per[p[3]] = (per[p[3]] || 0) + 1;
      OBJ = [...j.obiekty.map(r => obj([r[0], ...r.slice(5)], r[1], r[2], r[3], 0.25, r[4])), ...food.filter(p => per[p[3]] < 4).map(p => obj([p[3]], p[1], p[2], p[4], 0.4))];
      if (ME.gps) ME.area = nearAddr(ME.lat, ME.lng) || ME.area;
      if (panel === addrPanel) renderAddr();
    }).catch(() => { addrLoad = null; });
    return addrLoad;
  }
  const mkA = (st, i, name) => st.obj
    ? {text: name, num: true, label: esc(name), area: esc(st.area), lat: st.lat / 1e5, lng: st.lng / 1e5}
    : i < 0
    ? {text: st.base, num: st.part, label: esc(st.base), area: 'Kraków', lat: st.lat / 1e5, lng: st.lng / 1e5}
    : {text: st.base + ' ' + st.nums[i], num: true, label: esc(st.base + ' ' + st.nums[i]), area: 'Kraków', lat: (st.lat + st.nums[i + 1]) / 1e5, lng: (st.lng + st.nums[i + 2]) / 1e5};
  const raw = v => new DOMParser().parseFromString(v, 'text/html').body.textContent;
  const R_KEY = 'nearby-ostatnie';
  let recents = [];
  try {
    const v = JSON.parse(localStorage.getItem(R_KEY));
    if (Array.isArray(v)) recents = v.filter(a => a && typeof a.text === 'string' && a.lat >= BB[0] && a.lat <= BB[2] && a.lng >= BB[1] && a.lng <= BB[3]).slice(0, 3).map(a => ({text: a.text, num: !!a.num, label: esc(a.text), area: typeof a.area === 'string' ? esc(a.area) : 'Kraków', lat: a.lat, lng: a.lng, me: !!a.me}));
  } catch (err) {}
  function remember(a) {
    recents = [a, ...recents.filter(r => !(r.label === a.label && r.area === a.area) && !(a.me && r.me && Math.hypot(r.lat - a.lat, (r.lng - a.lng) * 0.643) * 111200 < 60))].slice(0, 3);
    try { localStorage.setItem(R_KEY, JSON.stringify(recents.map(({text, num, area, lat, lng, me}) => ({text, num, area: raw(area), lat, lng, me})))); } catch (err) {}
    if (panel === addrPanel) renderAddr();
  }
  function fuzzy(a, b, k) {
    const n = a.length, m = b.length;
    let p2 = null, p = Array.from({length: m + 1}, (_, j) => j);
    for (let i = 1; i <= n; i++) {
      const c = [i];
      let low = i;
      for (let j = 1; j <= m; j++) {
        let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        c.push(v);
        if (v < low) low = v;
      }
      if (low > k) return null;
      p2 = p; p = c;
    }
    const best = Math.min(...p);
    return best > k ? null : {d: best, full: p[m] <= k};
  }
  function score(st, name, digits, k) {
    let best = null;
    for (const {key, words, starts, name: full, en} of st.keys) {
      if (!digits.every(d => words.some(w => w.includes(d)))) continue;
      const sc = key === name ? 0 : key.startsWith(name) ? 1 : words.some(w => w.startsWith(name)) ? 2 : key.includes(name) || inOrder(words, name) ? 3 : -1;
      if (sc >= 0) { if (!best || sc < best[0]) best = [sc, !sc, en && sc > 1 ? en : full]; continue; }
      if (!k || !digits.every(d => words.includes(d))) continue;
      for (const s of starts) {
        const r = fuzzy(name, key.slice(s), k);
        if (r && (!best || 4 + r.d < best[0] || (4 + r.d === best[0] && r.full && !best[1]))) best = [4 + r.d, r.full, en || full];
      }
    }
    return best;
  }
  function suggest(q) {
    if (!ADDR) return [];
    const pre0 = q.match(KIND_RE), kind = pre0 ? KIND[pre0[1].toLowerCase()] : '';
    const rest = (pre0 ? q.slice(pre0[0].length) : q).replace(/(\d)\.(?=\s|$)/g, '$1').replace(/\s+(blok|bl\.?|numer|nr\.?)\s*(?=\d)/i, ' ').replace(/\s+/g, ' ').trim();
    const reads = [[rest, '']];
    for (const m of rest.matchAll(/\d+\s*[a-z]?([\/-]\d+[a-z]?)?/gi)) reads.push([rest.slice(0, m.index).replace(/[\s,]+$/, ''), m[0].replace(/\s+/g, '').toLowerCase()]);
    const hits = [];
    for (const [part, num] of reads) {
      const typed = plain(part);
      if (!typed) continue;
      const names = expand(typed), wide = names[0] !== typed || names.length > 1, from = hits.length;
      for (const [name, near] of [...(wide ? names.map(n => [n, false]) : []), ...names.map(n => [n, true])]) {
        if (wide && near && hits.length > from && !hits[from].near) break;
        const k = !near ? 0 : name.length >= 8 ? 2 : name.length >= 4 ? 1 : 0, digits = name.match(/\d+/g) || [];
        for (const st of ADDR) {
          const own = kind && st.base.startsWith(kind) ? 0.5 : 0, best = score(st, name, digits, k);
          if (best && !(st.part && num && best[0])) hits.push(Object.assign([best[0] - own, st, best[1], num], {near}));
        }
      }
      if (num) continue;
      const name = fold(typed), digits = name.match(/\d+/g) || [], k = name.length >= 8 ? 2 : name.length >= 4 ? 1 : 0;
      for (const st of OBJ) {
        const best = score(st, name, digits, k);
        if (best) hits.push([best[0] + st.own, st, best[1], '', best[2]]);
      }
    }
    hits.sort((a, b) => a[0] - b[0] || (b[1].nums || '').length - (a[1].nums || '').length || a[1].key.localeCompare(b[1].key, 'pl'));
    const out = [];
    const add = a => { if (out.length < 5 && !out.some(o => o.label === a.label && o.area === a.area)) out.push(a); };
    for (const [, st, full, num, name] of hits) {
      if (out.length >= 5) break;
      if (!num) { add(mkA(st, -1, name)); continue; }
      let exact = -1, range = -1;
      const pre = [];
      for (let i = 0; i < st.nums.length; i += 3) {
        const n = st.nums[i].toLowerCase();
        if (n === num) { exact = i; break; }
        if (range < 0 && inRange(n, num)) range = i;
        else if (n.startsWith(num)) pre.push(i);
      }
      if (exact < 0) exact = range;
      if (exact >= 0) add(mkA(st, exact));
      else if (full && !pre.length) add(mkA(st, -1));
      else for (const i of pre.slice(0, 2)) add(mkA(st, i));
    }
    if (!out.length) for (const [sc, st] of hits) if (sc < 4 && out.length < 3) add(mkA(st, -1));
    return out;
  }
  function nearPt(lat, lng) {
    if (!ADDR) return null;
    let best = null, bd = 60;
    for (const st of ADDR) {
      for (let i = 0; i < st.nums.length; i += 3) {
        const d = Math.hypot((st.lat + st.nums[i + 1]) / 1e5 - lat, ((st.lng + st.nums[i + 2]) / 1e5 - lng) * 0.643) * 111200;
        if (d < bd) { bd = d; best = [st, i]; }
      }
    }
    return best && mkA(best[0], best[1]);
  }
  function nearAddr(lat, lng) {
    const a = nearPt(lat, lng);
    return a ? a.label + ', Kraków' : '';
  }

  addrPanel.innerHTML = headHTML('Punkt startu') + `<div class="ps-body">
    <div class="mebox" id="meBox"></div>
    <div class="pgroup"><div class="pg-top"><span>lub inne miejsce</span></div><div class="aerr" id="addrErr" role="status" aria-live="polite"></div><label class="afield"><span class="apin">${PIN_ICON(20)}</span><input id="addrIn" type="text" placeholder="Skąd startujesz? Adres lub miejsce" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="Adres lub miejsce startu" aria-describedby="addrErr"><button class="aclear" id="addrClear" type="button" hidden aria-label="Wyczyść">${X_ICON}</button></label></div>
    <div class="pgroup"><div class="pg-top"><span>Dzień</span></div><div class="tags">${KINDS.map(k => `<button class="chip" data-w="${k[0]}">${k[1]}</button>`).join('')}</div>
      <div class="when-box">
        <div class="prow"><span class="pr-l">Godzina</span><span class="tpick"><button class="tnow" id="timeBtn" type="button" aria-haspopup="dialog" aria-expanded="false"><span id="timeTxt">Teraz</span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M6 9.5l6 6 6-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="treset" id="timeReset" type="button" hidden aria-label="Wróć do teraz">${X_ICON}</button><div class="tpop" id="timePop" role="dialog" aria-label="Wybór godziny" hidden><div class="tband"></div><div class="wheel" id="wheelH" tabindex="0" role="spinbutton" aria-label="Godzina"></div><div class="wheel" id="wheelM" tabindex="0" role="spinbutton" aria-label="Minuty"></div></div></span></div>
      </div></div>
    <div class="alist" id="addrList"></div>
    <div class="attr">Adresy: © OpenStreetMap</div>
  </div>`;
  const ap = id => addrPanel.querySelector('#' + id);
  const addrGroup = ap('addrIn').closest('.pgroup'), dayGroup = addrPanel.querySelector('[data-w]').closest('.pgroup');
  const meBox = ap('meBox'), addrErr = ap('addrErr'), addrIn = ap('addrIn'), addrClear = ap('addrClear'), addrList = ap('addrList'), timeBtn = ap('timeBtn'), timeTxt = ap('timeTxt'), timeReset = ap('timeReset'), timePop = ap('timePop');
  const draft = {k: 'pow', t: ''};
  let shown = [], picked = null;
  let lastCheck = null, ckCls = '';
  const CHECK = () => '<span class="acheck' + ckCls + '"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="vh">wybrano</span></span>';
  const rowA = (a, i, icon, cls, on) => `<button class="arow" data-i="${i}"><span class="adisc${cls || ''}">${icon || PIN_ICON(20)}</span><span class="atx"><b>${a.label}</b><span>${a.area}</span></span>${on ? CHECK() : ''}</button>`;
  function renderWhen() {
    for (const b of addrPanel.querySelectorAll('[data-w]')) {
      const on = b.dataset.w === draft.k;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    }
    const now = draft.k === todayKind();
    timeTxt.textContent = draft.t || (now ? 'Teraz' : 'Wybierz');
    timeBtn.classList.toggle('on', !!draft.t || now);
    timeReset.hidden = !draft.t;
    if (!draft.t) closePop();
  }
  function renderAddr() {
    const q = addrIn.value.trim(), typing = q.length >= 2, ck = org.label || '';
    ckCls = lastCheck !== null && lastCheck !== ck ? ' draw' : '';
    lastCheck = ck;
    addrClear.hidden = !q;
    meBox.innerHTML = `<button class="arow" id="meRow"><span class="adisc me">${ARROW_ICON}</span><span class="atx"><b>Moja lokalizacja</b><span>${ME.area}</span></span>${org.label ? '' : CHECK()}</button>` + (geoNote ? `<div class="aempty geo" role="status">${geoNote}</div>` : '');
    shown = typing ? suggest(q) : recents;
    const miss = q.length >= 3 && !!ADDR && !shown.length;
    addrErr.textContent = miss ? 'Nie znamy takiego adresu ani miejsca w Krakowie. W tej wersji dane obejmują tylko Kraków.' : '';
    addrIn.setAttribute('aria-invalid', miss);
    const at = typing ? addrGroup : dayGroup;
    if (addrList.previousElementSibling !== at) at.after(addrList);
    if (!typing) {
      addrList.innerHTML = !recents.length ? '' : '<div class="alabel">Ostatnie</div>' + recents.map((a, i) => rowA(a, i, '', '', !!org.label && a.text === org.label)).join('');
    } else {
      addrList.innerHTML = shown.length ? '<div class="alabel">Podpowiedzi</div>' + shown.map((a, i) => rowA(a, i)).join('') : ADDR ? '' : '<div class="aempty">Wczytuję adresy Krakowa…</div>';
    }
  }
  let geoBusy = false, geoNote = '';
  const inCity = c => c.latitude >= BB[0] - 0.01 && c.latitude <= BB[2] + 0.01 && c.longitude >= BB[1] - 0.01 && c.longitude <= BB[3] + 0.01;
  let geo = navigator.geolocation, geoBox = null, geoDenied = false;
  const freshGeo = () => {
    geoDenied = false;
    if (!IOS || !geo) return;
    if (geoBox) geoBox.remove();
    geoBox = document.createElement('iframe');
    geoBox.allow = 'geolocation';
    geoBox.title = '';
    geoBox.tabIndex = -1;
    geoBox.setAttribute('aria-hidden', 'true');
    geoBox.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden';
    document.body.append(geoBox);
    geo = geoBox.contentWindow.navigator.geolocation || navigator.geolocation;
  };
  const locate = hi => new Promise((res, rej) => geo ? geo.getCurrentPosition(q => res(q.coords), rej, hi ? {enableHighAccuracy: true, timeout: 15000, maximumAge: 30000} : {enableHighAccuracy: false, timeout: 10000, maximumAge: 120000}) : rej({code: 1}));
  const GEO_TXT = {
    poza: 'Jesteś poza Krakowem. Dane obejmują tylko Kraków, więc start zostaje przy ul. Józefa 12.',
    odmowa: 'Dostęp do Twojej lokalizacji jest niedostępny, punkt\npoczątkowy pozostaje przy ul. Józefa 12 w Krakowie.\nWłącz lokalizację w przeglądarce.',
    blad: 'Nie udało się ustalić Twojej lokalizacji.\nWłącz GPS w Twoim urządzeniu.'
  };
  const GEO_NOTE = {
    poza: GEO_TXT.poza,
    odmowa: 'Brak dostępu do lokalizacji, więc start zostaje przy ul. Józefa 12. Możesz też wpisać adres.',
    blad: 'Nie udało się ustalić lokalizacji. Spróbuj ponownie albo wpisz adres.'
  };
  const atHome = () => Object.assign(ME, {lat: HOME.lat, lng: HOME.lng, area: HOME.label + ', Kraków', gps: false});
  let geoReq = null;
  function findMe() {
    if (geoReq) return geoReq;
    if (geoDenied) freshGeo();
    locating = true;
    setAway(away);
    dirty = true;
    let first = null;
    const fine = locate(true), rough = locate(false).then(c => inCity(c) ? c : Promise.reject({code: 2}));
    fine.then(c => {
      if (!first || first === c || !inCity(c)) return;
      setMe(c);
      if (!org.label) setOrigin(ME.lat, ME.lng, '');
    }, () => {});
    geoReq = new Promise((res, rej) => {
      fine.then(res, e => rough.then(res, () => rej(e)));
      rough.then(res, () => {});
    }).then(c => {
      first = c;
      if (!inCity(c)) { atHome(); return 'poza'; }
      setMe(c);
      return 'ok';
    }, e => {
      if (e && e.code === 1) { geoDenied = true; atHome(); return 'odmowa'; }
      return 'blad';
    }).finally(() => { geoReq = null; locating = false; noGps = !ME.gps; setAway(away); dirty = true; });
    Promise.all([geoReq, fine.catch(() => {})]).then(([r]) => r === 'ok' && loadAddr().then(() => {
      const a = ME.gps && nearPt(ME.lat, ME.lng);
      if (a) remember({...a, me: true});
    }));
    return geoReq;
  }
  const startMe = back => {
    const t = setTimeout(() => { if (back || !org.label) showToast('Ustalam Twoją lokalizację…', 30000); }, 800);
    return findMe().then(r => {
      clearTimeout(t);
      hideToast();
      if (org.label && !back) return;
      if (back) flyTo(ME.lat, ME.lng);
      else setOrigin(ME.lat, ME.lng, '');
      if (r !== 'ok') showToast(GEO_TXT[r], 12000);
    });
  };
  const toast = $('#geoToast');
  let toastT = 0;
  function hideToast() {
    clearTimeout(toastT);
    toast.classList.remove('show');
  }
  function showToast(t, ms = 5000) {
    toast.textContent = t;
    toast.classList.toggle('low', !pill.hidden);
    toast.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(hideToast, ms);
  }
  function applyWhen() {
    when.k = draft.k === todayKind() ? '' : draft.k;
    when.t = draft.t;
  }
  function setMe(c) {
    ME.lat = c.latitude; ME.lng = c.longitude; ME.gps = true;
    ME.area = nearAddr(ME.lat, ME.lng) || 'Twoja lokalizacja, Kraków';
    if (!ADDR) loadAddr();
  }
  function useMe() {
    if (geoBusy) return;
    geoBusy = true;
    addrIn.value = '';
    picked = null;
    geoNote = 'Ustalam lokalizację…';
    renderAddr();
    findMe().then(r => {
      applyWhen();
      if (r === 'ok') { geoNote = ''; closePanel(); flyTo(ME.lat, ME.lng, '', 180); return; }
      setOrigin(ME.lat, ME.lng, '');
      geoNote = GEO_NOTE[r];
      if (panel === addrPanel) renderAddr();
    }).finally(() => { geoBusy = false; });
  }
  function pick(a) {
    if (!a) return;
    if (a.gps) { useMe(); return; }
    picked = a;
    addrIn.value = a.text + (a.num ? '' : ' ');
    renderAddr();
    if (!a.num) { addrIn.focus(); addrIn.setSelectionRange(addrIn.value.length, addrIn.value.length); }
  }
  function resolveAddr() {
    const q = addrIn.value.trim();
    if (q.length < 2) return null;
    if (picked && picked.text === q) return picked;
    return suggest(q)[0] || null;
  }
  function commitAddr() {
    const a = resolveAddr();
    addrIn.value = '';
    picked = null;
    if (!a) return;
    flyTo(a.lat, a.lng, a.text, 180);
    cardUsed();
    remember({...a, me: false});
  }
  addrIn.addEventListener('input', renderAddr);
  addrIn.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (addrIn.value.trim().length < 2 || resolveAddr()) { closePanel(); return; }
    if (RM.matches) return;
    const f = addrIn.closest('.afield');
    f.classList.remove('shake');
    void f.offsetWidth;
    f.classList.add('shake');
  });
  addrClear.addEventListener('click', e => { e.preventDefault(); addrIn.value = ''; picked = null; renderAddr(); addrIn.focus(); });
  addrPanel.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) { closePanel(); return; }
    if (!timePop.hidden && !e.target.closest('.tpick')) { closePop(); return; }
    const w = e.target.closest('[data-w]');
    if (w) { draft.k = w.dataset.w; renderWhen(); commitWhen(); return; }
    if (e.target.closest('#meRow')) { useMe(); return; }
    const r = e.target.closest('.arow');
    if (r) pick(shown[+r.dataset.i]);
  });
  const ROW = 34, HRS = Array.from({length: 24}, (_, i) => pad(i)), MINS = ['00', '15', '30', '45'];
  function wheel(el, values, copies, onChange) {
    const n = values.length, mid = Math.floor(copies / 2) * n, step = 18 * Math.PI / 180, R = ROW / step;
    el.innerHTML = Array.from({length: n * copies}, (_, i) => `<div class="wi">${values[i % n]}</div>`).join('');
    const items = [...el.children];
    let idx = mid, timer = 0, drag = null, moved = false;
    const paint = () => {
      const c = el.scrollTop / ROW;
      for (let i = Math.max(0, Math.floor(c) - 4); i <= Math.min(items.length - 1, Math.ceil(c) + 4); i++) {
        const d = i - c, a = clamp(d * step, -Math.PI / 2, Math.PI / 2);
        items[i].style.transform = `translateY(${(R * Math.sin(a) - d * ROW).toFixed(2)}px) rotateX(${(-a * 180 / Math.PI).toFixed(1)}deg)`;
        items[i].style.opacity = Math.abs(d) > 3 ? 0 : (1 - Math.abs(d) * 0.28).toFixed(2);
      }
    };
    const aria = () => { el.setAttribute('aria-valuetext', values[idx % n]); el.setAttribute('aria-valuenow', idx % n); };
    const settle = () => {
      let i = clamp(Math.round(el.scrollTop / ROW), 0, items.length - 1);
      const j = mid + (i % n);
      if (j !== i) { el.scrollTop += (j - i) * ROW; i = j; paint(); }
      if (i !== idx) { idx = i; aria(); onChange(); } else aria();
    };
    const go = i => el.scrollTo({top: i * ROW, behavior: 'smooth'});
    el.addEventListener('scroll', () => { paint(); clearTimeout(timer); timer = setTimeout(settle, 120); }, {passive: true});
    el.addEventListener('pointerdown', e => {
      moved = false;
      if (e.pointerType !== 'mouse') return;
      drag = {y: e.clientY, top: el.scrollTop};
      el.setPointerCapture(e.pointerId);
      el.classList.add('dragging');
    });
    el.addEventListener('pointermove', e => {
      if (!drag) return;
      const dy = (e.clientY - drag.y) / L.k;
      if (Math.abs(dy) > 3) moved = true;
      el.scrollTop = drag.top - dy;
    });
    const end = () => {
      if (!drag) return;
      drag = null;
      el.classList.remove('dragging');
      if (moved) go(Math.round(el.scrollTop / ROW));
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('click', e => {
      if (moved) { moved = false; return; }
      const r = el.getBoundingClientRect(), y = (e.clientY - r.top) / L.k - el.clientHeight / 2;
      const k = Math.round(y / ROW);
      if (k) go(clamp(Math.round(el.scrollTop / ROW) + k, 0, items.length - 1));
    });
    el.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); go(clamp(Math.round(el.scrollTop / ROW) + (e.key === 'ArrowDown' ? 1 : -1), 0, items.length - 1)); }
      else if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); closePop(); timeBtn.focus(); }
    });
    return {
      set(v) { idx = mid + v; el.scrollTop = idx * ROW; paint(); aria(); },
      get: () => idx % n
    };
  }
  const syncTime = () => { draft.t = `${HRS[wH.get()]}:${MINS[wM.get()]}`; renderWhen(); commitWhen(); };
  const wH = wheel(ap('wheelH'), HRS, 5, syncTime), wM = wheel(ap('wheelM'), MINS, 9, syncTime);
  function openPop() {
    if (!draft.t) {
      const d = new Date(), m = Math.ceil((d.getHours() * 60 + d.getMinutes() + 1) / 15) * 15 % 1440;
      draft.t = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
      renderWhen();
      commitWhen();
    }
    const [h, m] = draft.t.split(':').map(Number);
    timePop.hidden = false;
    timeBtn.classList.add('open');
    timeBtn.setAttribute('aria-expanded', 'true');
    wH.set(h);
    wM.set(Math.round(m / 15) % 4);
  }
  function closePop() {
    if (timePop.hidden) return;
    timePop.hidden = true;
    timeBtn.classList.remove('open');
    timeBtn.setAttribute('aria-expanded', 'false');
  }
  timeBtn.addEventListener('click', () => { if (timePop.hidden) openPop(); else closePop(); });
  timeReset.addEventListener('click', () => { draft.t = ''; renderWhen(); commitWhen(); });

  const pill = $('#startPill'), pillTxt = $('#spTxt');
  function renderPill() {
    const on = pillOn();
    pill.hidden = !on;
    pill.classList.toggle('plain', !(org.label || when.k || when.t));
    pillTxt.textContent = (org.label || (noGps ? `${HOME.text}, bez GPS` : 'Moja lokalizacja')) + (when.k || when.t ? `, ${when.k ? KINDS[kindIx(when.k)][2] : 'dziś'}${when.t ? ' ' + when.t : ''}` : '');
    L.FREE = L.ti + 50 + (on ? 44 : 0);
  }
  function commitWhen() {
    const k = draft.k === todayKind() ? '' : draft.k;
    if (k === when.k && draft.t === when.t) return;
    when.k = k; when.t = draft.t;
    renderPill();
    updatePanel();
    dirty = true;
  }
  function setOrigin(lat, lng, label) {
    org.label = label;
    setRef(lat, lng);
    project();
    mapKey = '';
    setAway(away);
    const free = L.FREE;
    renderPill();
    if (free !== L.FREE && !away && mode === 'idle' && !panel) recenter(rule(snapY(ui.st), state.k), 320);
    chipText();
    updatePanel();
    dirty = true;
    fitStage(fly && fly.go ? fly.dur : 0);
  }
  $('#spOpen').addEventListener('click', () => openPanel('addr'));
  $('#spX').addEventListener('click', () => {
    when.t = ''; when.k = '';
    flyTo(ME.lat, ME.lng);
    recenter(rule(snapY(ui.st), state.k), 320);
  });

  function ruleAbove(top, k) {
    const free = Math.max(80, top - L.FREE);
    const rc = fitGrow(Math.max(28, Math.min(rLin(k), W / 2 - 16, free / 2 - 10)), k, Math.min(W / 2 - 4, free / 2 - 2));
    return {ox: W / 2, oy: L.FREE + free / 2, rc, ls: Math.log(rc / (k * 100))};
  }
  let panel = null;
  function openPanel(which) {
    const el = which === 'set' ? setPanel : addrPanel;
    if (panel === el) { closePanel(); return; }
    if (panel) closePanel(true);
    panel = el;
    el.hidden = false;
    scrim.hidden = false;
    if (which === 'set') {
      renderPrefs();
      el.style.maxHeight = (L.H - L.FREE - 110) + 'px';
    } else {
      draft.k = when.k || todayKind();
      draft.t = when.t;
      addrIn.value = '';
      picked = null;
      geoNote = geoBusy ? geoNote : '';
      loadAddr();
      renderWhen();
      renderAddr();
      el.style.height = (L.H - L.ti - 66) + 'px';
    }
    void el.offsetHeight;
    el.classList.add('open');
    (which === 'set' ? btnSet : btnAddr).setAttribute('aria-expanded', 'true');
    if (which === 'set') recenter(ruleAbove(L.H - el.offsetHeight, state.k), 320);
  }
  function closePanel(quick) {
    if (!panel) return;
    const el = panel;
    panel = null;
    if (el === addrPanel) commitAddr();
    el.classList.remove('open');
    closePop();
    scrim.hidden = true;
    if (el === placePanel) {
      tapSel = null;
      veilKey = '';
      scrim.classList.remove('veil');
      scrim.style.webkitMaskImage = '';
      scrim.style.maskImage = '';
      if (camSave) animate(cam, camSave, 320);
      camSave = null;
      dirty = true;
    }
    btnSet.setAttribute('aria-expanded', 'false');
    btnAddr.setAttribute('aria-expanded', 'false');
    if (document.activeElement && el.contains(document.activeElement)) document.activeElement.blur();
    if (pickFrom && pickFrom.isConnected && !quick) pickFrom.focus();
    pickFrom = null;
    setTimeout(() => { if (panel !== el) el.hidden = true; }, quick ? 0 : 320);
    if (!quick && el !== placePanel) recenter(rule(snapY(ui.st), state.k), 320);
  }
  app.addEventListener('scroll', () => { if (app.scrollLeft || app.scrollTop) { app.scrollLeft = 0; app.scrollTop = 0; } });
  btnSet.addEventListener('click', () => openPanel('set'));
  btnAddr.addEventListener('click', () => openPanel('addr'));
  scrim.addEventListener('click', () => closePanel());
  function sheetDrag(el) {
    let d = null;
    el.addEventListener('pointerdown', e => {
      if (e.target.closest('button') || !(e.target === el || e.target.closest('.handle, .ps-head'))) return;
      const now = performance.now();
      d = {id: e.pointerId, y0: e.clientY, last: e.clientY, t: now, dy: 0, v: 0};
      capture(el, e.pointerId);
      el.style.transition = 'none';
    });
    el.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      const now = performance.now();
      d.dy = Math.max(0, (e.clientY - d.y0) / L.k);
      d.v = 0.7 * d.v + 0.3 * ((e.clientY - d.last) / L.k / Math.max(1, now - d.t));
      d.last = e.clientY; d.t = now;
      el.style.transform = `translateY(${d.dy}px)`;
    });
    const end = e => {
      if (!d || e.pointerId !== d.id) return;
      const close = d.dy > Math.min(120, el.offsetHeight * 0.25) || (d.v > 0.5 && d.dy > 12);
      d = null;
      el.style.transition = '';
      if (close) closePanel();
      if (close && RM.matches) setTimeout(() => { el.style.transform = ''; }, 340);
      else el.style.transform = '';
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  sheetDrag(setPanel);
  sheetDrag(addrPanel);

  const placePanel = $('#placeSheet');
  const CHEV_L = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><path d="M14.5 6l-6 6 6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const HERE = {kaw: ['kawiarnie', 'kawiarni'], spo: ['sklepy spożywcze', 'sklepów spożywczych'], pie: ['piekarnie', 'piekarni'], apt: ['apteki', 'aptek'], ban: ['bankomaty', 'bankomatów'], pac: ['paczkomaty', 'paczkomatów'], kwi: ['kwiaciarnie', 'kwiaciarni'], mon: ['sklepy monopolowe', 'sklepów monopolowych'], res: ['restauracje', 'restauracji'], sta: ['stacje paliw', 'stacji paliw']};
  const hereTitle = (n, cat) => { const a = n % 10, b = n % 100, few = a >= 2 && a <= 4 && (b < 12 || b > 14); return `Tutaj ${n} ${cat ? HERE[cat][few ? 0 : 1] : plural(n)}`; };
  const DAYS = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'];
  const headPick = (t, back) => back ? headHTML(t).replace('<h2>', `<button class="xbtn pc-back" data-back="1" aria-label="Wróć do listy">${CHEV_L}</button><h2>`) : headHTML(t);
  function hitPin(p) {
    for (const pass of ['in', 'dim', 'out']) {
      let best = null, bd = 22;
      for (const c of lastCl) {
        if (c.inside !== pass) continue;
        const d = Math.hypot(c.sx - p.x, c.sy - p.y);
        if (d < bd) { bd = d; best = c; }
      }
      if (best) return best;
    }
    return null;
  }
  function hoursHTML(p) {
    const h = p.h;
    if (!Array.isArray(h)) return '';
    const key = i => { const sl = slots(h, i); return sl.length ? sl.map(([o, c]) => `${hm(o)}–${hm(c)}`).join(', ') : 'zamknięte'; };
    const hol = key(7) === key(6), rows = [];
    for (let i = 0; i < 7; i++) {
      const k = key(i), last = rows[rows.length - 1];
      if (last && last.k === k && last.b === i - 1) last.b = i;
      else rows.push({a: i, b: i, k});
    }
    if (!hol) rows.push({a: 7, b: 7, k: key(7)});
    const D = dayIx(), cur = D.i === 7 && hol ? 6 : D.i;
    const lab = r => r.a === 7 ? 'Święta' : r.a === 0 && r.b === 6 ? 'Codziennie' : (r.a === 0 && r.b === 4 ? 'Dni robocze' : r.a === r.b ? DAYS[r.a] : `${DAYS[r.a]}–${DAYS[r.b].toLowerCase()}`) + (hol && r.b === 6 ? ' i święta' : '');
    return `<div class="pc-hours"><div class="pg-top"><span>Godziny otwarcia</span></div>${rows.map(r => `<div class="pc-h${cur >= r.a && cur <= r.b ? ' on' : ''}"><span>${lab(r)}</span><span>${r.k}</span></div>`).join('')}</div>`;
  }
  function cardHTML(p, back) {
    const R = state.k * 100, c = CAT[p.cat], tam = leg(p.d);
    const over = p.d > R ? `<span class="over">+${Math.max(1, trip(p.d) - trip(R))} min ponad Twój zasięg</span>` : '';
    return headPick(p.name, back) + `<div class="ps-body">
    <div class="pc-meta"><div class="tile" style="background:${c.col}">${iconSvg(p.cat, 22)}</div><div class="desc"><div class="nm">${c.noun}</div><div class="ad">${p.addr ? p.addr + ', ' : ''}<span class="dist">${Math.round(p.d / 5) * 5} m</span></div>${statusHTML(p)}${over}</div></div>
    <div class="pv"><div class="pv-top"><span class="pv-cap">Cały wypad. Tam i z powrotem</span><span class="pv-min"><b>${trip(p.d)}</b><span class="h-do">min</span>${TW}</span></div>
      <div class="bar"><i style="flex-grow:${tam};background:var(--surface-accent)"></i><i style="flex-grow:${pref.stay};background:var(--action-primary)"></i><i style="flex-grow:${tam};background:var(--surface-accent)"></i><i style="flex-grow:${pref.buf};background:var(--surface-buffer)"></i></div>
      <div class="legend"><span><i style="background:var(--surface-accent)"></i><b>${`tam ${fmt(tam)} min`}</b></span><span><i style="background:var(--action-primary)"></i><b>${`pobyt ${pref.stay} min`}</b></span><span><i style="background:var(--surface-accent)"></i><b>${`powrót ${fmt(tam)} min`}</b></span><span><i style="background:var(--surface-buffer)"></i><b>+/- ${pref.buf} min</b></span></div></div>
    <a class="pc-nav" style="--nc:${c.col};--nt:${ink(c.col)}" href="${navUrl(p)}" target="_blank" rel="noopener">${WALK_ICON}Nawiguj</a>
    ${hoursHTML(p)}
  </div>`;
  }
  function listHTML() {
    const R = state.k * 100;
    return headPick(hereTitle(tapSel.ps.length, tapSel.cat), false) + `<div class="ps-body"><div class="group open pc-list">${tapSel.ps.map((p, i) => rowHTML(p, R, CAT[p.cat].col, `data-i="${i}"`)).join('')}</div></div>`;
  }
  function renderPick() {
    placePanel.innerHTML = tapSel.one ? cardHTML(tapSel.one, tapSel.ps.length > 1) : listHTML();
    placePanel.setAttribute('aria-label', tapSel.one ? tapSel.one.name : hereTitle(tapSel.ps.length, tapSel.cat));
    placePanel.style.maxHeight = Math.min(L.H - L.FREE - 150, Math.round(L.H * 0.6)) + 'px';
  }
  function fitPick() {
    const s = Math.exp(cam.ls), a = tapSel.p, top = guide ? guide.bottom : L.FREE, bottom = L.H - placePanel.offsetHeight;
    const px = cam.ox + (a.x - org.x) * s, py = cam.oy + (a.y - org.y) * s;
    let dx = 0, dy = 0;
    if (py < top + 34 || py > bottom - 40) dy = (top + bottom) / 2 - py;
    if (px < 34) dx = 34 - px;
    else if (px > W - 34) dx = W - 34 - px;
    if (!dx && !dy) return;
    if (!camSave) camSave = {ox: cam.ox, oy: cam.oy};
    animate(cam, {ox: cam.ox + dx, oy: cam.oy + dy}, 320);
  }
  let pickFrom = null;
  function openPick(c, flat) {
    if (panel && panel !== placePanel) closePanel(true);
    const cats = Object.keys(c.cats);
    tapSel = {p: c.p, ps: c.ps.slice(), lead: lead(c), cat: cats.length === 1 ? cats[0] : null, out: c.inside === 'out', one: c.ps.length === 1 ? c.ps[0] : null, flat};
    tapSelT = performance.now();
    canvas.style.cursor = '';
    renderPick();
    if (panel !== placePanel) {
      panel = placePanel;
      placePanel.hidden = false;
      scrim.hidden = false;
      scrim.classList.add('veil');
      void placePanel.offsetHeight;
      placePanel.classList.add('open');
    }
    if (!flat) fitPick();
    dirty = true;
  }
  placePanel.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) { closePanel(); return; }
    if (!tapSel) return;
    if (e.target.closest('[data-back]')) {
      const i = tapSel.ps.indexOf(tapSel.one);
      tapSel.one = null;
      renderPick();
      fitPick();
      if (!e.detail) { const b = placePanel.querySelector(`[data-i="${i}"]`); if (b) b.focus(); }
      return;
    }
    const b = e.target.closest('[data-i]');
    if (b) {
      tapSel.one = tapSel.ps[+b.dataset.i];
      renderPick();
      fitPick();
      if (!e.detail) { const k = placePanel.querySelector('[data-back]'); if (k) k.focus(); }
    }
  });
  sheetDrag(placePanel);

  const GUIDE = [
    ['Przeciągnij okrąg', 'Od razu widzisz, ile minut zajmie cały wypad, tam i\u00a0z\u00a0powrotem.'],
    ['Wysuń listę w\u00a0górę', 'Zobaczysz wszystkie kategorie. Dotknij jednej, a\u00a0rozwiną się najbliższe miejsca.'],
    ['Zaznacz, czego potrzebujesz', 'Mapa i\u00a0lista pokażą tylko te miejsca, od najszybszego wypadu.'],
    ['Dotknij ikony na mapie', 'Zobaczysz godziny, czas wypadu i\u00a0przycisk Nawiguj.'],
    ['Ruszasz z\u00a0innego miejsca?', 'Ustaw adres, dzień i\u00a0godzinę startu. Do\u00a0przewodnika wrócisz w\u00a0Ustawieniach.']
  ];
  const gCard = $('#gCard'), gShield = $('#gShield'), gTip = $('#gTip'), gFinger = $('#gFinger'), gNext = $('#gNext'), gEnd = $('#gEnd'), gNever = $('#gNever');
  const gHoles = [...gShield.querySelectorAll('mask .hole')], gVeil = gShield.querySelector('.gveil');
  const G_POI = '';
  const G_KEY = 'nearby-przewodnik';
  const gRead = () => { try { return localStorage.getItem(G_KEY) || ''; } catch (err) { return 'koniec'; } };
  const gWrite = v => { try { localStorage.setItem(G_KEY, v); return localStorage.getItem(G_KEY) === v; } catch (err) { return false; } };
  let gSeen = 0, lastTouch = 0;
  window.addEventListener('pointerdown', () => { lastTouch = performance.now(); }, true);
  const D = ms => RM.matches ? 1 : ms;
  const box = el => {
    const a = app.getBoundingClientRect(), r = el.getBoundingClientRect();
    return {x: (r.left - a.left) / L.k, y: (r.top - a.top) / L.k, w: r.width / L.k, h: r.height / L.k};
  };

  function foldCard(open) {
    if (open) gCard.hidden = false;
    const h = gCard.firstElementChild.offsetHeight + 50;
    gCard.style.height = (open ? 0 : h) + 'px';
    void gCard.offsetHeight;
    gCard.classList.toggle('show', open);
    gCard.style.height = (open ? h : 0) + 'px';
    setTimeout(() => {
      if (gCard.classList.contains('show')) gCard.style.height = '';
      else gCard.hidden = true;
    }, D(300));
  }
  function cardUsed() {
    if (guide || gCard.hidden || !gCard.classList.contains('show')) return;
    const c = box(gCard.firstElementChild), t = box(body.querySelector('.trip'));
    if (c.y + c.h > t.y + t.h) { foldCard(false); return; }
    const y = box(groupsEl).y;
    body.style.overflowAnchor = 'none';
    gCard.classList.remove('show');
    gCard.style.height = '';
    gCard.hidden = true;
    body.scrollTop += box(groupsEl).y - y;
    setTimeout(() => { body.style.overflowAnchor = ''; }, 300);
  }
  function offerGuide() {
    const v = gRead();
    if (v === 'koniec' || +v >= 2 || guide || sel.size) return;
    if (intro || panel || mode !== 'idle' || ui.st === 'coll' || body.scrollTop > 4 || performance.now() - lastTouch < 1200) { setTimeout(offerGuide, 400); return; }
    gSeen = (+v || 0) + 1;
    if (gWrite(String(gSeen))) foldCard(true);
  }
  gNever.addEventListener('click', () => {
    const on = gNever.getAttribute('aria-checked') !== 'true';
    gNever.setAttribute('aria-checked', on);
    gWrite(on ? 'koniec' : String(gSeen));
  });
  $('#gSkip').addEventListener('click', () => foldCard(false));
  $('#gGo').addEventListener('click', () => startGuide());

  let guide = null;
  const GONE = {};
  function gWait(ms) {
    const g = guide, t = g.tok;
    return new Promise((res, rej) => setTimeout(() => guide === g && g.tok === t ? res() : rej(GONE), ms));
  }
  async function gMove(x, y, ms = 520) {
    const f = guide.f;
    if (!f.on) { f.x = x + 26; f.y = y + 34; f.on = true; gFinger.classList.add('on'); }
    animate(f, {x, y}, D(ms), easeInOut);
    await gWait(ms + 60);
  }
  function gPress(v) { gFinger.classList.toggle('down', v); }
  function gLift() { gPress(false); guide.f.on = false; gFinger.classList.remove('on'); }
  async function gTap(x, y) {
    await gMove(x, y);
    gPress(true);
    await gWait(170);
    gPress(false);
  }
  function gBase() {
    if (panel) closePanel();
    sel.clear();
    confirmed = false;
    openState.clear();
    moreN.clear();
    activeU = null;
    state.k = K0;
    setSheet('half', D(360));
    updatePanel();
    recenter(rule(L.HALF, K0), D(360));
    animate(body, {scrollTop: 0}, D(260));
  }
  function gPlace(at) {
    guide.at = at;
    const h = gTip.offsetHeight, low = L.H - h - (document.body.classList.contains('phone') ? 12 : 26);
    let y = low;
    if (at === 'high') y = L.ti + 4;
    else if (at === 'top') y = L.ti + 62;
    else if (at === 'mid') y = Math.min(low, Math.max(low, 0) < guide.tagY + 48 ? guide.tagY - h - 10 : low);
    guide.y = y;
    guide.bottom = y + h;
    gTip.style.transform = `translateY(${y}px)`;
    gTip.classList.toggle('arrow', at === 'top' && guide.i === 4);
  }
  const ringHole = () => {
    const r = Math.max(cam.rc, (gv.k || 0) * 100 * Math.exp(cam.ls)) + 18;
    return [cam.ox - r, cam.oy - r, 2 * r, 2 * r, r];
  };
  const HOLES = [
    () => [ringHole(), [8, ui.sheetY + 22, W - 16, 98, 24]],
    () => [[0, ui.sheetY, W, L.H, 32]],
    () => { const t = box(tagsEl), l = tagsEl.classList.contains('line'); return [ringHole(), [6, t.y - (l ? 5 : 8), W - 12, t.h + (l ? 2 : 16), 26]]; },
    () => [ringHole()],
    () => { const b = box(btnAddr), r = b.w / 2 + 9; return [[b.x + b.w / 2 - r, b.y + b.h / 2 - r, 2 * r, 2 * r, r]]; }
  ];
  function stepGuide(now) {
    if (guide.tick) guide.tick();
    const g = guide, want = HOLES[g.i](), q = RM.matches || !g.holes ? 1 : 1 - Math.exp(-(now - g.last) / 70);
    g.last = now;
    if (!g.holes) g.holes = [];
    gHoles.forEach((el, i) => {
      const w = want[i], c = g.holes[i], to = w || (c ? [c[0] + c[2] / 2, c[1] + c[3] / 2, 0, 0, 0] : [W / 2, L.H / 2, 0, 0, 0]);
      const n = c ? c.map((v, j) => v + (to[j] - v) * q) : to;
      g.holes[i] = n;
      ['x', 'y', 'width', 'height', 'rx'].forEach((a, j) => el.setAttribute(a, Math.max(j < 2 ? -999 : 0, n[j]).toFixed(1)));
    });
    gVeil.classList.toggle('off', panel === placePanel);
    gFinger.style.transform = `translate(${g.f.x}px, ${g.f.y}px)`;
    dirty = true;
  }

  const SCENES = [
    async () => {
      const h = () => ({x: cam.ox + cam.rc, y: cam.oy});
      let p = h();
      await gMove(p.x, p.y);
      gPress(true);
      activeU = DIRS[1];
      await gWait(200);
      let from = K0;
      for (const [to, ms, hold] of [[8, 1300, 700], [2, 1700, 700], [K0, 1000, 300]]) {
        const v = {k: from};
        animate(v, {k: to}, D(ms), easeInOut);
        guide.tick = () => {
          introAt(v.k);
          p = h();
          guide.f.x = p.x; guide.f.y = p.y;
        };
        await gWait(D(ms) + 60 + (RM.matches ? 1600 : hold));
        guide.tick = null;
        from = to;
      }
      activeU = null;
      gLift();
      await gWait(1300);
    },
    async () => {
      await gMove(W / 2, ui.sheetY + 14);
      gPress(true);
      await gWait(160);
      setSheet('full', D(800));
      recenter(rule(L.FULL, state.k), D(800));
      gPlace('high');
      animate(guide.f, {y: Math.max(L.FULL + 14, guide.bottom + 60)}, D(800), easeOut);
      while (Math.abs(ui.sheetY - L.FULL) > 0.5) await gWait(60);
      await gWait(100);
      const heads = [...groupsEl.querySelectorAll('.gh')], aim = () => { const t = box(body.querySelector('.trip')); return Math.max(guide.bottom + 14, t.y + t.h + 8); };
      const up = Math.max(0, box(heads[0]).y - aim());
      gPress(false);
      await gMove(W * 0.62, Math.min(L.H - 70, guide.bottom + 60 + up), 380);
      gPress(true);
      await gWait(120);
      animate(body, {scrollTop: body.scrollTop + up}, D(900), easeInOut);
      animate(guide.f, {y: guide.f.y - up}, D(900), easeInOut);
      await gWait(960);
      gLift();
      await gWait(1700);
      const key = (heads.find(b => b.dataset.key === 'c' + G_POI && POIS.some(p => p.cat === G_POI && p.d <= state.k * 100)) || heads.find(b => POIS.some(p => 'c' + p.cat === b.dataset.key && p.d <= state.k * 100)) || heads[0]).dataset.key;
      let b = box(groupsEl.querySelector(`[data-key="${key}"]`));
      const below = b.y + b.h + 16 - L.H;
      if (below > 0) {
        animate(body, {scrollTop: body.scrollTop + below}, D(420), easeInOut);
        await gWait(500);
        b = box(groupsEl.querySelector(`[data-key="${key}"]`));
      }
      await gTap(b.x + b.w - 24, b.y + b.h / 2);
      openState.set(key, true);
      updatePanel();
      animate(body, {scrollTop: body.scrollTop + box(groupsEl.querySelector(`[data-key="${key}"]`)).y - aim()}, D(320));
      await gWait(320);
      gLift();
      await gWait(3200);
      openState.clear();
      updatePanel();
      setSheet('half', D(420));
      recenter(rule(L.HALF, state.k), D(420));
      animate(body, {scrollTop: 0}, D(300));
      await gWait(900);
    },
    async () => {
      const n = TAGS.map(t => POIS.filter(p => p.d <= state.k * 100 && t.cats.includes(p.kind)).length);
      const kaw = TAGS.findIndex(t => t.main === 'kaw'), i = n[kaw] ? kaw : n.indexOf(Math.max(...n));
      const b = box(tagsEl.querySelector(`[data-tag="${i}"]`));
      await gTap(b.x + b.w / 2, b.y + b.h / 2);
      sel.add(i);
      if (!RM.matches) sonarT = performance.now();
      updatePanel();
      await gWait(260);
      gLift();
      await gWait(3200);
      sel.clear();
      updatePanel();
      await gWait(1100);
    },
    async () => {
      const lo = guide.bottom + 22, hi = ui.sheetY - 22;
      const s = Math.exp(cam.ls), at = p => ({x: cam.ox + (p.x - org.x) * s, y: cam.oy + (p.y - org.y) * s});
      const timed = p => Array.isArray(p.h);
      let solo = null;
      TAGS.forEach((t, i) => {
        const ps = POIS.filter(p => p.d <= state.k * 100 && t.cats.includes(p.kind)).map(p => ({p, i, ...at(p)}));
        for (const a of ps) {
          if (!timed(a.p) || a.y < lo || a.y > hi || a.x < 40 || a.x > W - 40 || Math.hypot(a.x - cam.ox, a.y - cam.oy) < 34) continue;
          const tight = ps.some(b => b !== a && Math.hypot(a.x - b.x, a.y - b.y) < 46), fav = a.p.cat === G_POI;
          if (tight && !fav) continue;
          a.v = (tight ? 2e3 : 0) + (G_POI && !fav ? 1e4 : 0) + ps.length * 4 + Math.abs(a.x - W / 2);
          if (!solo || a.v < solo.v) solo = a;
        }
      });
      if (solo) {
        sel.add(solo.i);
        updatePanel();
        await gWait(500);
      }
      const near = lastCl.filter(c => c.inside === 'in' && c.ps.some(timed) && c.sy > lo && c.sy < hi && c.sx > 24 && c.sx < W - 24 && Math.hypot(c.sx - cam.ox, c.sy - cam.oy) > 24);
      const by = (a, b) => (solo ? (b.p === solo.p) - (a.p === solo.p) : 0) || (a.n > 1) - (b.n > 1) || Math.abs(a.sx - W / 2) - Math.abs(b.sx - W / 2);
      const c = near.sort(by)[0] || lastCl.filter(x => x.inside === 'in' && x.ps.some(timed)).sort(by)[0];
      if (!c) { await gWait(3000); return; }
      await gTap(c.sx, c.sy);
      openPick(c);
      if (!tapSel.one || !timed(tapSel.one)) {
        tapSel.one = c.ps.find(timed);
        renderPick();
        fitPick();
      }
      await gWait(200);
      gLift();
      await gWait(3800);
      closePanel();
      sel.clear();
      updatePanel();
      await gWait(1100);
    },
    async () => {
      const b = box(btnAddr);
      await gTap(b.x + b.w / 2, b.y + b.h / 2);
      await gWait(700);
      gLift();
      await gWait(1200);
    }
  ];
  async function gRun() {
    const g = guide, i = g.i;
    g.tok++;
    g.tick = null;
    if (g.f.on) gLift();
    gTip.querySelector('h2').textContent = GUIDE[i][0];
    gTip.querySelector('p').textContent = GUIDE[i][1];
    gTip.querySelector('.gn').textContent = `${i + 1} z ${GUIDE.length}`;
    gEnd.hidden = i === GUIDE.length - 1;
    gNext.textContent = i === GUIDE.length - 1 ? 'Gotowe' : 'Dalej';
    gBase();
    const t = box(tagsEl);
    g.tagY = L.HALF + (t.y - ui.sheetY) + body.scrollTop;
    gPlace(['low', 'low', 'mid', 'top', 'top'][i]);
    try {
      await gWait(620);
      if (i === 2) { g.tagY = box(tagsEl).y; gPlace('mid'); }
      do { await SCENES[i](); } while (!RM.matches);
    } catch (err) {
      if (err !== GONE) throw err;
    }
  }
  const gRest = () => [...app.children].filter(el => ![gShield, gTip, gFinger].includes(el));
  function startGuide() {
    if (guide) return;
    endIntro();
    endFly();
    hideToast();
    if (!gCard.hidden) { gCard.classList.remove('show'); gCard.hidden = true; }
    if (panel) closePanel();
    guide = {
      i: 0, tok: 0, last: performance.now(), holes: null, f: {x: W / 2, y: L.H / 2, on: false},
      back: {k: state.k, st: ui.st, sel: [...sel], open: [...openState], more: [...moreN], top: body.scrollTop, cam: away ? {ox: cam.ox, oy: cam.oy} : null}
    };
    for (const el of gRest()) el.inert = true;
    body.style.paddingBottom = L.H + 'px';
    gShield.hidden = gTip.hidden = gFinger.hidden = false;
    gTip.style.transition = 'none';
    gRun();
    void gTip.offsetHeight;
    gTip.style.transition = '';
    gShield.classList.add('on');
    gTip.classList.add('on');
    gNext.focus({preventScroll: true});
  }
  function endGuide() {
    if (!guide) return;
    const b = guide.back;
    gBase();
    gLift();
    stop(guide.f);
    guide = null;
    gWrite('koniec');
    for (const el of gRest()) el.inert = false;
    for (const i of b.sel) sel.add(i);
    for (const [k, v] of b.open) openState.set(k, v);
    for (const [k, v] of b.more) moreN.set(k, v);
    state.k = b.k;
    setSheet(b.st, D(360));
    chipText();
    updatePanel();
    recenter(rule(snapY(b.st), b.k), D(360));
    if (b.cam) { animate(cam, b.cam, D(360)); setAway(true); }
    stop(body);
    body.style.paddingBottom = '';
    body.scrollTop = b.top;
    gShield.classList.remove('on');
    gTip.classList.remove('on');
    setTimeout(() => { if (!guide) gShield.hidden = gTip.hidden = gFinger.hidden = true; }, 240);
  }
  gNext.addEventListener('click', () => {
    if (!guide) return;
    if (guide.i === GUIDE.length - 1) { endGuide(); return; }
    guide.i++;
    gRun();
  });
  gEnd.addEventListener('click', endGuide);
  gShield.addEventListener('click', () => {
    gTip.classList.remove('nudge');
    void gTip.offsetWidth;
    gTip.classList.add('nudge');
  });
  window.addEventListener('keydown', e => {
    if (!guide) return;
    if (e.key === 'Escape') { e.preventDefault(); endGuide(); }
    if (e.key === 'Escape' || e.key.startsWith('Arrow')) e.stopImmediatePropagation();
  }, true);
  window.addEventListener('resize', () => { if (guide) gRun(); });

  function place() {
    ui.sheetY = snapY(ui.st);
    lastSheetY = null;
    Object.assign(cam, rule(ui.sheetY, state.k));
    setAway(false);
  }
  window.addEventListener('resize', () => { layout(); place(); dirty = true; fitStage(); });
  const metaTheme = $('meta[name="theme-color"]');
  function applyLook() {
    dark = look === 'ciemny' || (look === 'auto' && DARK_Q.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    T = dark ? PAL.dark : PAL.light;
    for (const c of CATS) c.col = dark ? DARK_HUE[c.base] || c.base : c.base;
    buildSprites();
    if (metaTheme) metaTheme.content = dark ? '#1C1C1E' : '#E9EBEE';
    if (map) { map.setStyle(mapStyle()); mapKey = ''; }
    if (stageMap) {
      stageMap.once('style.load', () => fitStage());
      stageMap.setStyle(mapStyle());
    }
    dirty = true;
  }
  DARK_Q.addEventListener('change', () => { if (look === 'auto') { applyLook(); updatePanel(); } });
  applyLook();

  TS = (() => {
    const q = +params.get('tekst');
    if (q >= 80 && q <= 320) return q / 100;
    if (!IOS || !CSS.supports('font', '-apple-system-body')) return 1;
    const pr = document.createElement('span');
    pr.style.cssText = 'position:absolute;visibility:hidden;font:-apple-system-body';
    pr.textContent = 'A';
    document.body.appendChild(pr);
    const cs = getComputedStyle(pr), v = parseFloat(cs.fontSize) / 17;
    if (parseInt(cs.fontWeight, 10) >= 600) BOLD = true;
    pr.remove();
    return v > 0 ? clamp(v, 0.8, 3.2) : 1;
  })();
  app.style.setProperty('--ts', TS);
  app.style.setProperty('--tsd', Math.min(TS, 1.35));
  app.style.setProperty('--hl', TS > 2 ? 3 : TS > 1.15 ? 2 : 1);
  app.classList.toggle('bold', BOLD);
  app.classList.toggle('big', TS > 1.15);
  layout();
  const TOUCH = IOS || matchMedia('(pointer: coarse)').matches || document.body.classList.contains('phone');
  noGps = !(pref.loc && navigator.geolocation);
  renderPill();
  place();
  initMap();
  updatePanel();
  requestAnimationFrame(frame);
  setTimeout(loadAddr, 3000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && pref.loc && geoReady && (TOUCH || geoPerm !== 'denied') && !ME.gps && !org.label) startMe(); });
  const wait = ms => new Promise(res => setTimeout(res, ms));
  const mapReady = Promise.race([map ? new Promise(res => map.once('load', res)) : wait(300), wait(2500)]);
  let geoReady = null, geoPerm = '';
  const autoMe = () => {
    if (!pref.loc || org.label || ME.gps || geoReq) return;
    const free = L.FREE;
    noGps = false;
    renderPill();
    if (free !== L.FREE && mode === 'idle' && !panel) recenter(rule(snapY(ui.st), state.k), 320);
    geoReady = startMe();
  };
  const geoState = navigator.permissions ? navigator.permissions.query({name: 'geolocation'}).then(st => {
    geoPerm = st.state;
    st.addEventListener('change', () => { geoPerm = st.state; if (st.state === 'granted') autoMe(); });
    return st.state;
  }).catch(() => '') : Promise.resolve('');
  if (navigator.geolocation) autoMe();
  Promise.all([mapReady, geoState]).then(([, st]) => geoReady && (st === 'prompt' || !st ? (TOUCH ? geoReady : Promise.race([geoReady, wait(8000)])) : Promise.race([geoReady, wait(1500)]))).then(() => wait(350)).then(startIntro).then(() => wait(900)).then(offerGuide);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { dirty = true; });
})();
