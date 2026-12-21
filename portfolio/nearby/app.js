(() => {
  const W = 393;
  const PACE = {wolno: 4, zwykle: 5, szybko: 6};
  const DEF = {walk: 'zwykle', stay: 5, buf: 2, loc: true};
  const pref = {...DEF};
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
    kio: '<path d="M2.67 3.33h8v8.34c0 .55.44 1 1 1H4c-.73 0-1.33-.6-1.33-1.34v-8Z" stroke-width="1.8"/><path d="M10.67 6h2.66v5.67c0 .55-.44 1-1 1h-.66" stroke-width="1.8"/><path d="M4.67 6h4M4.67 8h4M4.67 10h2.66" stroke-width="1.8"/>',
    sta: '<path d="M3.33 13.33v-10c0-.37.3-.66.67-.66h4c.37 0 .67.3.67.66v10M2.67 13.33h6.66M4.67 5.33h2.66" stroke-width="1.8"/><path d="M8.67 6.67h1c.55 0 1 .44 1 1V10a1 1 0 0 0 2 0V5.67L11.33 4.33" stroke-width="1.8"/>'
  };

  const CATS = [
    {id: 'kaw', name: 'Kawiarnie', noun: 'Kawiarnia', own: true, col: '#76A9C9', open: 'Otwarte do 22:00', near: 40, n: [4, 37, 45, 40, 60, 30]},
    {id: 'spo', name: 'Spożywcze', noun: 'Sklep spożywczy', col: '#C87892', open: 'Otwarte do 23:00', near: 70, n: [1, 13, 22, 35, 70, 35]},
    {id: 'pie', name: 'Piekarnie', noun: 'Piekarnia', own: true, col: '#DEC05B', open: 'Otwarte do 19:00', near: 165, n: [0, 5, 8, 12, 25, 12]},
    {id: 'apt', name: 'Apteki', noun: 'Apteka', own: true, col: '#14202B', open: 'Otwarte do 20:00', near: 95, n: [1, 4, 6, 9, 20, 10]},
    {id: 'ban', name: 'Bankomaty', noun: 'Bankomat', col: '#2B5B84', open: 'Czynny całą dobę', near: 40, n: [4, 16, 18, 20, 40, 20]},
    {id: 'pac', name: 'Paczkomaty', noun: 'Paczkomat', col: '#A3BD72', open: 'Czynny całą dobę', near: 340, n: [0, 0, 7, 14, 30, 15]},
    {id: 'kwi', name: 'Kwiaciarnie', noun: 'Kwiaciarnia', own: true, col: '#569792', open: 'Otwarte do 18:00', near: 95, n: [1, 4, 5, 6, 12, 6]},
    {id: 'mon', name: 'Monopolowe', noun: 'Sklep monopolowy', col: '#447A58', open: 'Otwarte do 23:00', near: 90, n: [1, 6, 8, 12, 25, 12]},
    {id: 'kio', name: 'Kioski', noun: 'Kiosk', col: '#8FC8D3', open: 'Otwarte do 21:00', near: 170, n: [0, 2, 4, 7, 15, 8]},
    {id: 'sta', name: 'Stacje paliw', noun: 'Stacja paliw', col: '#6A4C7D', open: 'Otwarte całą dobę', near: 830, n: [0, 0, 0, 2, 6, 4]}
  ];
  const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
  const ALPHA = CATS.map(c => c.id).sort((a, b) => CAT[a].name.localeCompare(CAT[b].name, 'pl'));

  const TAGS = [
    {name: 'Alkohol', cats: ['mon'], main: 'mon'},
    {name: 'Gotówka', cats: ['ban'], main: 'ban'},
    {name: 'Kawa', cats: ['kaw'], main: 'kaw'},
    {name: 'Kwiaty', cats: ['kwi'], main: 'kwi'},
    {name: 'Leki', cats: ['apt'], main: 'apt'},
    {name: 'Paczka', cats: ['pac'], main: 'pac'},
    {name: 'Paliwo', cats: ['sta'], main: 'sta'},
    {name: 'Papierosy', cats: ['kio', 'mon'], main: 'kio'},
    {name: 'Pieczywo', cats: ['pie'], main: 'pie'},
    {name: 'Przekąska', cats: ['spo'], main: 'spo'},
    {name: 'Spożywcze', cats: ['spo'], main: 'spo'},
    {name: 'Toaleta', cats: ['sta'], main: 'sta'}
  ];

  const walk = () => PACE[pref.walk] * 1000 / 60;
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

  function mulberry(a) {
    return () => {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const rnd = mulberry(20261221);
  const rr = (a, b) => a + (b - a) * rnd();

  const H_ANCH = [
    {c: -204, w: 26, n: 'Józefa', lab: 'JÓZEFA', at: -90},
    {c: 24, w: 40, n: 'Dietla', lab: 'DIETLA', at: 150},
    {c: 224, w: 26, n: 'Szeroka', lab: 'SZEROKA', at: 150},
    {c: 418, w: 24, n: 'Miodowa', lab: 'MIODOWA', at: -270}
  ];
  const V_ANCH = [
    {c: -132, w: 28, n: 'Krakowska', lab: 'KRAKOWSKA', at: 560},
    {c: 60, w: 44, n: 'Starowiślna', lab: 'STAROWIŚLNA', at: -190}
  ];
  const H_UP = ['Meiselsa', 'Bożego Ciała', 'Św. Wawrzyńca', 'Gazowa', 'Bocheńska', 'Węgłowa'];
  const H_DOWN = ['Podgórska', 'Halicka', 'Brzozowa', 'Wąska', 'Rzeźnicza', 'Wietora'];
  const V_LEFT = ['Skawińska', 'Augustiańska', 'Paulińska', 'Bonifraterska', 'Trynitarska'];
  const V_RIGHT = ['Estery', 'Izaaka', 'Jakuba', 'Ciemna', 'Lewkowa'];

  function streets(anch, lo, hi, before, after) {
    const out = anch.map(a => ({...a}));
    let c = anch[0].c, i = 0;
    while (c > lo) { c -= rr(150, 215); out.unshift({c, w: rr(18, 28), n: before[i++ % before.length]}); }
    c = anch[anch.length - 1].c; i = 0;
    while (c < hi) { c += rr(150, 215); out.push({c, w: rr(18, 28), n: after[i++ % after.length]}); }
    return out;
  }
  const HS = streets(H_ANCH, -2300, 3900, H_UP, H_DOWN);
  const VS = streets(V_ANCH, -2700, 2700, V_LEFT, V_RIGHT);

  const RIVER = [[-3400, 1800], [-1800, 1380], [-440, 1030], [440, 790], [1500, 640], [2600, 690], [3400, 940]];
  const RW = 190;
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  }
  function riverDist(x, y) {
    let m = 1e9;
    for (let i = 0; i < RIVER.length - 1; i++) m = Math.min(m, segDist(x, y, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]));
    return m;
  }

  const PARKS = [[358, -94], [-228, 128]];
  const BLOCKS = [];
  function buildings(x0, y0, x1, y1) {
    const a = x0 + 10, b = y0 + 10, c = x1 - 10, d = y1 - 10, g = 8;
    if (c - a < 24 || d - b < 24) return [[a, b, c, d]];
    const r = rnd(), wide = c - a >= d - b;
    if (r < 0.22) return [[a, b, c, d]];
    if (r < 0.55) {
      if (wide) { const m = a + (c - a) * rr(0.38, 0.62); return [[a, b, m - g / 2, d], [m + g / 2, b, c, d]]; }
      const m = b + (d - b) * rr(0.38, 0.62); return [[a, b, c, m - g / 2], [a, m + g / 2, c, d]];
    }
    if (r < 0.86) {
      const mx = a + (c - a) * rr(0.4, 0.6), my = b + (d - b) * rr(0.4, 0.6);
      const q = [[a, b, mx - g / 2, my - g / 2], [mx + g / 2, b, c, my - g / 2], [a, my + g / 2, mx - g / 2, d], [mx + g / 2, my + g / 2, c, d]];
      if (rnd() < 0.25) q.splice(Math.floor(rnd() * 4), 1);
      return q;
    }
    if (wide) { const m1 = a + (c - a) / 3, m2 = a + (c - a) * 2 / 3; return [[a, b, m1 - g / 2, d], [m1 + g / 2, b, m2 - g / 2, d], [m2 + g / 2, b, c, d]]; }
    const m1 = b + (d - b) / 3, m2 = b + (d - b) * 2 / 3;
    return [[a, b, c, m1 - g / 2], [a, m1 + g / 2, c, m2 - g / 2], [a, m2 + g / 2, c, d]];
  }
  function addBlock(x0, y0, x1, y1) {
    if (x1 - x0 < 30 || y1 - y0 < 30) return;
    const pts = [[(x0 + x1) / 2, (y0 + y1) / 2], [x0, y0], [x1, y0], [x0, y1], [x1, y1]];
    if (Math.min(...pts.map(p => riverDist(p[0], p[1]))) < RW / 2 + 12) return;
    const hasOrigin = x0 < 0 && x1 > 0 && y0 < 0 && y1 > 0;
    const forced = PARKS.some(([px, py]) => px > x0 && px < x1 && py > y0 && py < y1);
    const park = !hasOrigin && (forced || rnd() < 0.06);
    const blk = {x0, y0, x1, y1, park, bld: [], trees: []};
    if (park) {
      const n = 6 + Math.floor(rnd() * 5);
      for (let i = 0; i < n; i++) blk.trees.push([rr(x0 + 14, x1 - 14), rr(y0 + 14, y1 - 14), rr(4, 8)]);
    } else blk.bld = buildings(x0, y0, x1, y1);
    BLOCKS.push(blk);
  }
  for (let i = 0; i < HS.length - 1; i++) {
    for (let j = 0; j < VS.length - 1; j++) {
      const x0 = VS[j].c + VS[j].w / 2, x1 = VS[j + 1].c - VS[j + 1].w / 2;
      const y0 = HS[i].c + HS[i].w / 2, y1 = HS[i + 1].c - HS[i + 1].w / 2;
      const w = x1 - x0, h = y1 - y0;
      if (w > 170 && rnd() < 0.35) { const m = x0 + w * rr(0.42, 0.58); addBlock(x0, y0, m - 8, y1); addBlock(m + 8, y0, x1, y1); }
      else if (h > 170 && rnd() < 0.3) { const m = y0 + h * rr(0.42, 0.58); addBlock(x0, y0, x1, m - 8); addBlock(x0, m + 8, x1, y1); }
      else addBlock(x0, y0, x1, y1);
    }
  }

  const GS = 250, GRID = new Map();
  for (const b of BLOCKS) {
    if (b.park) continue;
    for (let gx = Math.floor(b.x0 / GS); gx <= Math.floor(b.x1 / GS); gx++) {
      for (let gy = Math.floor(b.y0 / GS); gy <= Math.floor(b.y1 / GS); gy++) {
        const key = gx + ',' + gy;
        if (!GRID.has(key)) GRID.set(key, []);
        GRID.get(key).push(b);
      }
    }
  }
  function snap(x, y) {
    const gx = Math.floor(x / GS), gy = Math.floor(y / GS);
    let best = null, bd = 1e9;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      for (const b of GRID.get((gx + dx) + ',' + (gy + dy)) || []) {
        const d = Math.hypot(x - clamp(x, b.x0, b.x1), y - clamp(y, b.y0, b.y1));
        if (d < bd) { bd = d; best = b; }
      }
    }
    if (!best || bd > 60) return null;
    const b = best, ins = 6;
    let px = clamp(x, b.x0 + ins, b.x1 - ins), py = clamp(y, b.y0 + ins, b.y1 - ins);
    if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) {
      const dl = x - b.x0, dr = b.x1 - x, dt = y - b.y0, db = b.y1 - y, m = Math.min(dl, dr, dt, db);
      if (m === dl) px = b.x0 + ins; else if (m === dr) px = b.x1 - ins; else if (m === dt) py = b.y0 + ins; else py = b.y1 - ins;
    }
    return {x: px, y: py};
  }
  function streetName(x, y) {
    let best = HS[0], bd = 1e9;
    for (const s of HS) { const d = Math.abs(y - s.c); if (d < bd) { bd = d; best = s; } }
    for (const s of VS) { const d = Math.abs(x - s.c); if (d < bd) { bd = d; best = s; } }
    return best.n;
  }

  const POIS = [];
  const PG = new Map();
  const tooClose = q => {
    const gx = Math.floor(q.x / 20), gy = Math.floor(q.y / 20);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      for (const p of PG.get((gx + dx) + ',' + (gy + dy)) || []) if (Math.hypot(p.x - q.x, p.y - q.y) < 9) return true;
    }
    return false;
  };
  const POOL = {
    kaw: ['Ziarno', 'Filiżanka', 'Pianka', 'Dzbanek', 'Kubek', 'Spodek', 'Mielona', 'Czarna', 'Parzona', 'Cynamon'],
    pie: ['Kłos', 'Zakwas', 'Bochenek', 'Rogal', 'Żytnia', 'Skórka'],
    apt: ['Pod Wagą', 'Rodzinna', 'Centralna', 'Na Rogu', 'Zdrowie', 'Pod Lipą'],
    kwi: ['Tulipan', 'Bukiet', 'Konwalia', 'Storczyk', 'Piwonia']
  };
  const usedNames = new Set(), poolIdx = {};
  function poiName(c, st) {
    if (!c.own) return c.noun;
    let n = c.noun + ' ' + st;
    if (usedNames.has(n)) {
      const pool = POOL[c.id], i = poolIdx[c.id] = (poolIdx[c.id] || 0) + 1;
      n = c.noun + ' ' + pool[(i - 1) % pool.length] + (i > pool.length ? ' ' + (Math.floor((i - 1) / pool.length) + 1) : '');
    }
    usedNames.add(n);
    return n;
  }
  function addPoi(cat, q, d) {
    const c = CAT[cat], st = streetName(q.x, q.y);
    const p = {cat, x: q.x, y: q.y, d, name: '', st, addr: 'ul. ' + st + ' ' + (1 + Math.floor(rnd() * 58))};
    POIS.push(p);
    const key = Math.floor(q.x / 20) + ',' + Math.floor(q.y / 20);
    if (!PG.has(key)) PG.set(key, []);
    PG.get(key).push(p);
    return p;
  }
  const RINGS = [[0, 100], [100, 300], [300, 600], [600, 1000], [1000, 1900], [1900, 3200]];
  for (const c of CATS) {
    const want = [c.n[0], c.n[1] - c.n[0], c.n[2], c.n[3], c.n[4], c.n[5]];
    const ri = RINGS.findIndex(([lo, hi]) => c.near > lo && c.near <= hi);
    const [lo0, hi0] = RINGS[ri];
    let minD = 0;
    for (let t = 0; t < 400; t++) {
      const a = rnd() * Math.PI * 2;
      const q = snap(Math.cos(a) * c.near, Math.sin(a) * c.near);
      if (!q) continue;
      const d = Math.hypot(q.x, q.y);
      if (Math.abs(d - c.near) > 7 || trip(d) !== trip(c.near) || d <= lo0 || d > hi0 || tooClose(q)) continue;
      addPoi(c.id, q, d); want[ri]--; minD = d + 2; break;
    }
    RINGS.forEach(([lo, hi], i) => {
      for (let n = 0; n < want[i]; n++) {
        for (let t = 0; t < 400; t++) {
          const lo2 = Math.max(lo, minD);
          const r = Math.sqrt(rr(lo2 * lo2, hi * hi)), a = rnd() * Math.PI * 2;
          const q = snap(Math.cos(a) * r, Math.sin(a) * r);
          if (!q) continue;
          const d = Math.hypot(q.x, q.y);
          if (d <= lo || d > hi || d < minD || tooClose(q)) continue;
          addPoi(c.id, q, d); break;
        }
      }
    });
  }
  POIS.sort((a, b) => a.d - b.d);
  for (const p of POIS) p.name = poiName(CAT[p.cat], p.st);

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

  const params = new URLSearchParams(location.search);
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  let BOLD = params.get('pogrubiony') === 'tak', TS = 1;
  const settings = {
    center: params.get('srodek') === 'jedzie' ? 'jedzie' : 'stoi',
    label: params.get('etykieta') === 'nie' ? 'nie' : 'tak'
  };

  const L = {k: 1, H: 852, ti: 54, FREE: 104, FULL: 80, HALF: 405, COLL: 682, dpr: 1};
  const K0 = 3;
  const state = {k: K0};
  const ui = {sheetY: 405, st: 'half'};
  const cam = {ox: W / 2, oy: 254, rc: rLin(K0), ls: Math.log(rLin(K0) / (K0 * 100))};
  const sel = new Set();
  let confirmed = false;
  const openState = new Map();
  let mode = 'idle', drag = null, sd = null, pan = null;
  let activeU = null, chipVisible = false, chipTimer = 0, chipU = {x: 1, y: 0};
  let pulseT = -1e9, dirty = true, lastSheetY = null, growKey = '';

  function layout() {
    const phone = innerWidth < 560;
    document.body.classList.toggle('phone', phone);
    if (phone) {
      L.k = innerWidth / W;
      L.H = Math.round(innerHeight / L.k);
      L.ti = 8;
    } else {
      L.k = Math.min(1, (innerHeight - 48) / 852);
      L.H = 852;
      L.ti = 54;
    }
    L.FREE = L.ti + 50 + (org.label || when.k || when.t ? 44 : 0);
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
      const t = TAGS[i], p = POIS.find(q => t.cats.includes(q.cat));
      if (p && p.d > R && p.d <= 1000) miss.push({name: t.name, cats: t.cats, p});
    }
    if (!miss.length) return null;
    miss.sort((a, b) => a.p.d - b.p.d);
    const far = miss[miss.length - 1].p;
    return {k: Math.ceil(far.d / 100), p: far, miss, cats: new Set(miss.flatMap(m => m.cats))};
  }
  function pillText(gx) {
    const m = d => Math.round(d / 5) * 5;
    if (gx.miss.length > 1) return gx.miss.map(x => `${x.name} ${trip(x.p.d)} min`).join(', ');
    const x = gx.miss[0];
    return `${gx.cats && sel.size > 1 ? x.name + ': najbliżej' : 'Najbliżej'} ${trip(x.p.d)} min, ${m(x.p.d)} m`;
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
  let away = false;
  function setAway(v) {
    if (away === v) return;
    away = v;
    gps.classList.toggle('away', v);
    gps.setAttribute('aria-label', v ? 'Wróć na punkt startu' : 'Widok na punkcie startu');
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
  }

  const SPR = {};
  const SD = 58;
  function sprite(fill, paths) {
    const S = 3, c = document.createElement('canvas');
    c.width = c.height = SD * S;
    const g = c.getContext('2d');
    g.scale(S, S);
    g.shadowColor = 'rgba(20,31,43,0.14)';
    g.shadowBlur = 12 * S;
    g.shadowOffsetY = 4 * S;
    g.beginPath(); g.arc(SD / 2, SD / 2, 15, 0, Math.PI * 2); g.fillStyle = '#FFFFFF'; g.fill();
    g.shadowColor = 'transparent';
    g.beginPath(); g.arc(SD / 2, SD / 2, 13, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
    if (paths) {
      g.save();
      g.translate(SD / 2 - 8, SD / 2 - 8);
      g.strokeStyle = '#FFFFFF'; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [p, w] of paths) { g.lineWidth = w; g.stroke(p); }
      g.restore();
    }
    return c;
  }
  for (const c of CATS) SPR[c.id] = sprite(c.col, PATHS[c.id]);
  for (const c of CATS) SPR['cl_' + c.id] = sprite(c.col);

  function rrect(x, y, w, h, r) {
    if (w <= 0 || h <= 0) return;
    if (ctx.roundRect) { ctx.moveTo(x + r, y); ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
    else ctx.rect(x, y, w, h);
  }

  function clusters(s, gx) {
    const R = state.k * 100, gR = gx ? gx.k * 100 : 0, cats = needCats(), cell = 44, grid = new Map(), out = [];
    for (const p of POIS) {
      const sx = cam.ox + (p.x - org.x) * s, sy = cam.oy + (p.y - org.y) * s;
      if (sx < -30 || sx > W + 30 || sy < -30 || sy > L.H + 30) continue;
      const match = !cats || cats.has(p.cat);
      const lit = match && (p.d <= R || (gx && p.d <= gR && (!gx.cats || gx.cats.has(p.cat))));
      const inside = lit ? 'in' : p.d <= R ? 'dim' : 'out';
      const cx = Math.floor(sx / cell), gy = Math.floor(sy / cell);
      const lim = inside === 'out' ? 44 : 30;
      let hit = null;
      for (let dx = -1; dx <= 1 && !hit; dx++) for (let dy = -1; dy <= 1 && !hit; dy++) {
        for (const c of grid.get((cx + dx) + ',' + (gy + dy)) || []) {
          if (c.inside === inside && (inside !== 'in' || !cats || c.p.cat === p.cat) && Math.hypot(c.sx - sx, c.sy - sy) < lim) { hit = c; break; }
        }
      }
      if (hit) { hit.n++; hit.cats[p.cat] = (hit.cats[p.cat] || 0) + 1; continue; }
      const c = {sx, sy, inside, n: 1, p, cats: {[p.cat]: 1}};
      const key = cx + ',' + gy;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(c);
      out.push(c);
    }
    return out;
  }
  function lead(c) {
    let best = c.p.cat;
    for (const id in c.cats) if (c.cats[id] > c.cats[best]) best = id;
    return best;
  }

  function draw(now) {
    const s = Math.exp(cam.ls), cx = cam.ox, cy = cam.oy, ox = cx - org.x * s, oy = cy - org.y * s, K = L.k * L.dpr;
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, L.H);

    ctx.strokeStyle = '#BFE6E0'; ctx.lineWidth = RW * s; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    RIVER.forEach(([x, y], i) => { const X = ox + x * s, Y = oy + y * s; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
    ctx.stroke();

    const wx0 = -ox / s, wx1 = (W - ox) / s, wy0 = -oy / s, wy1 = (L.H - oy) / s;
    const vis = BLOCKS.filter(b => b.x1 > wx0 && b.x0 < wx1 && b.y1 > wy0 && b.y0 < wy1);
    const r1 = Math.max(1.5, 12 * s), r2 = Math.max(1, 6 * s);
    ctx.fillStyle = '#F0F0F0'; ctx.beginPath();
    for (const b of vis) if (!b.park) rrect(ox + b.x0 * s, oy + b.y0 * s, (b.x1 - b.x0) * s, (b.y1 - b.y0) * s, r1);
    ctx.fill();
    ctx.fillStyle = '#E5E5E5'; ctx.beginPath();
    for (const b of vis) for (const q of b.bld) rrect(ox + q[0] * s, oy + q[1] * s, (q[2] - q[0]) * s, (q[3] - q[1]) * s, r2);
    ctx.fill();
    ctx.fillStyle = '#D3EBC4'; ctx.beginPath();
    for (const b of vis) if (b.park) rrect(ox + b.x0 * s, oy + b.y0 * s, (b.x1 - b.x0) * s, (b.y1 - b.y0) * s, r1);
    ctx.fill();
    ctx.fillStyle = '#BCDDA5'; ctx.beginPath();
    for (const b of vis) for (const t of b.trees) { const X = ox + t[0] * s, Y = oy + t[1] * s, r = Math.max(1.5, t[2] * s); ctx.moveTo(X + r, Y); ctx.arc(X, Y, r, 0, Math.PI * 2); }
    ctx.fill();

    ctx.font = '500 10px "Radio Canada Big"';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1px';
    ctx.fillStyle = '#A0A4A8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const st of H_ANCH) {
      const X = ox + st.at * s, Y = oy + st.c * s;
      if (X > -60 && X < W + 60 && Y > 0 && Y < L.H) ctx.fillText(st.lab, X, Y);
    }
    for (const st of V_ANCH) {
      const X = ox + st.c * s, Y = oy + st.at * s;
      if (X > 0 && X < W && Y > -80 && Y < L.H + 80) { ctx.save(); ctx.translate(X, Y); ctx.rotate(-Math.PI / 2); ctx.fillText(st.lab, 0, 0); ctx.restore(); }
    }
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

    const rc = cam.rc, gx = grow(state.k), gR = gx ? gx.k * 100 * s : 0;
    ctx.beginPath(); ctx.arc(cx, cy, gx ? gR : rc, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,106,43,0.2)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(163,168,173,0.2)'; ctx.stroke();
    if (gx) {
      ctx.beginPath(); ctx.arc(cx, cy, rc, 0, Math.PI * 2);
      ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.strokeStyle = '#14202B'; ctx.stroke(); ctx.setLineDash([]);
    }
    const pp = (now - pulseT) / 320;
    if (pp < 1) { ctx.lineWidth = 2; ctx.strokeStyle = `rgba(255,106,43,${0.6 * (1 - pp)})`; ctx.stroke(); }

    const cl = clusters(s, gx);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '500 11px "Radio Canada Big"';
    for (const c of cl) {
      if (c.inside !== 'out') continue;
      if (c.n > 1) {
        ctx.beginPath(); ctx.arc(c.sx, c.sy, 10, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = '#E1E3E6'; ctx.stroke();
        ctx.fillStyle = '#A3A8AD'; ctx.fillText(String(c.n), c.sx, c.sy + 0.5);
      } else {
        ctx.globalAlpha = 0.45;
        ctx.drawImage(SPR[c.p.cat], c.sx - SD / 2, c.sy - SD / 2, SD, SD);
        ctx.globalAlpha = 1;
      }
    }
    const drawPass = pass => {
      ctx.font = '500 12px "Radio Canada Big"';
      ctx.globalAlpha = pass === 'dim' ? 0.45 : 1;
      for (const c of cl) {
        if (c.inside !== pass) continue;
        ctx.drawImage(c.n > 1 ? SPR['cl_' + lead(c)] : SPR[c.p.cat], c.sx - SD / 2, c.sy - SD / 2, SD, SD);
        if (c.n > 1) { ctx.fillStyle = '#FFFFFF'; ctx.fillText(String(c.n), c.sx, c.sy + 0.5); }
      }
      ctx.globalAlpha = 1;
    };
    const lift = !!needCats();
    drawPass('dim');
    if (!lift) drawPass('in');

    if (org.label) {
      ctx.save();
      ctx.shadowColor = 'rgba(20,31,43,0.2)'; ctx.shadowBlur = 8 * K; ctx.shadowOffsetY = 3 * K;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.bezierCurveTo(cx - 3, cy - 7, cx - 12, cy - 12, cx - 12, cy - 21);
      ctx.arc(cx, cy - 21, 12, Math.PI, 0);
      ctx.bezierCurveTo(cx + 12, cy - 12, cx + 3, cy - 7, cx, cy);
      ctx.closePath(); ctx.fillStyle = '#FF6A2B'; ctx.fill();
      ctx.restore();
      ctx.lineWidth = 2; ctx.strokeStyle = '#FFFFFF'; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy - 21, 4.5, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fillStyle = '#FF6A2B'; ctx.fill();
    }

    const drawHandle = u => {
      const hx = cx + u.x * rc, hy = cy + u.y * rc, act = activeU === u;
      if (act) {
        ctx.beginPath(); ctx.arc(hx, hy, 22, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,106,43,0.14)'; ctx.fill();
      }
      ctx.save();
      ctx.shadowColor = 'rgba(20,31,43,0.14)'; ctx.shadowBlur = 12 * K; ctx.shadowOffsetY = 4 * K;
      ctx.beginPath(); ctx.arc(hx, hy, act ? 11 : 7, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.arc(hx, hy, act ? 9.5 : 6, 0, Math.PI * 2);
      ctx.lineWidth = act ? 3 : 2; ctx.strokeStyle = '#FF6A2B'; ctx.stroke();
    };
    for (const u of DIRS) if (activeU !== u) drawHandle(u);
    if (lift) drawPass('in');
    if (activeU) drawHandle(activeU);

    if (chipVisible) {
      const u = activeU || chipU;
      const hx = cx + u.x * rc, hy = cy + u.y * rc;
      const w = chip.offsetWidth || 170, h = 41;
      const x = clamp(hx - w / 2, 12, W - 12 - w);
      const y = Math.max(L.ti + 4, hy - 30 - h);
      chip.style.transform = `translate(${x}px, ${y}px)`;
    }

    if (gx) {
      const w = growPill.offsetWidth || 156, h = 29;
      const x = clamp(cx - w / 2, 12, W - 12 - w);
      const hit = y => cl.some(c => c.inside === 'in' && c.sx > x - 15 && c.sx < x + w + 15 && c.sy > y - 15 && c.sy < y + h + 15);
      let y = Math.max(L.FREE, Math.min(cy + gR - h / 2, ui.sheetY - h - 20));
      if (hit(y)) { const y2 = Math.max(L.FREE, cy - gR - h / 2); if (!hit(y2)) y = y2; }
      growPill.style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  const DIRS = [{x: 0, y: -1}, {x: 1, y: 0}, {x: 0, y: 1}, {x: -1, y: 0}];

  function frame(now) {
    runAnims(now);
    applySheet();
    if (now - pulseT < 340) dirty = true;
    if (dirty) { dirty = false; draw(now); }
    requestAnimationFrame(frame);
  }

  function chipText() {
    const R = state.k * 100;
    chipIn.textContent = `do ${trip(R)} min / ${R} m`;
  }
  function showChip(u) {
    clearTimeout(chipTimer);
    if (settings.label !== 'tak') { chipVisible = false; chip.classList.remove('show'); return; }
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

  function capture(el, id) {
    try { el.setPointerCapture(id); } catch (err) {}
  }

  function pt(e) {
    const r = app.getBoundingClientRect();
    return {x: (e.clientX - r.left) / L.k, y: (e.clientY - r.top) / L.k};
  }

  canvas.addEventListener('pointerdown', e => {
    if (mode !== 'idle') return;
    closePanel();
    const p = pt(e);
    let best = null, bd = 26;
    for (const u of DIRS) {
      const d = Math.hypot(p.x - (cam.ox + u.x * cam.rc), p.y - (cam.oy + u.y * cam.rc));
      if (d < bd) { bd = d; best = u; }
    }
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
      pan = {id: e.pointerId, last: p, p0: p};
      canvas.classList.add('grabbing');
    }
    dirty = true;
  });
  canvas.addEventListener('pointermove', e => {
    const p = pt(e);
    if (mode === 'handle' && drag && e.pointerId === drag.id) {
      const proj = (p.x - drag.p0.x) * drag.u.x + (p.y - drag.p0.y) * drag.u.y;
      const want = rLin(drag.k0) + proj;
      let best = 1, be = 1e9;
      for (let k = 1; k <= 10; k++) { const er = Math.abs(rLin(k) - want); if (er < be) { be = er; best = k; } }
      if (best !== state.k && be < Math.abs(rLin(state.k) - want) - 2) setStep(best, {center: drag.c});
    } else if (mode === 'pan' && pan && e.pointerId === pan.id) {
      cam.ox += p.x - pan.last.x;
      cam.oy += p.y - pan.last.y;
      pan.last = p;
      if (Math.abs(p.x - pan.p0.x) + Math.abs(p.y - pan.p0.y) > 4) setAway(true);
      dirty = true;
    }
  });
  function endCanvas(e) {
    if (mode === 'handle' && drag && e.pointerId === drag.id) {
      mode = 'idle';
      activeU = null;
      hideChipSoon(1000);
      setSheet(drag.prev, 320);
      recenter(rule(snapY(drag.prev), state.k), 320);
      drag = null;
      dirty = true;
    } else if (mode === 'pan' && pan && e.pointerId === pan.id) {
      mode = 'idle';
      pan = null;
      canvas.classList.remove('grabbing');
    }
  }
  canvas.addEventListener('pointerup', endCanvas);
  canvas.addEventListener('pointercancel', endCanvas);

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

  gps.addEventListener('click', () => recenter(rule(snapY(ui.st), state.k), 320));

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
  function renderTags(el, counts, line, withConfirm) {
    const order = tagOrder();
    const key = order.join(',') + (line ? 'l' : 'w') + (withConfirm ? 'c' : '');
    el.classList.toggle('line', line);
    if (el.dataset.key !== key) {
      el.dataset.key = key;
      el.innerHTML = order.map(i => `<button class="chip" data-tag="${i}">${TAGS[i].name}<em></em></button>`).join('') + (withConfirm ? '<button class="confirm" data-confirm="1">Zatwierdź wybór</button>' : '');
      if (line) el.scrollLeft = 0;
    }
    const cb = el.querySelector('.confirm');
    if (cb) { cb.classList.toggle('off', !sel.size); cb.setAttribute('aria-disabled', String(!sel.size)); }
    for (const b of el.querySelectorAll('.chip')) {
      const i = +b.dataset.tag, n = counts[i], on = sel.has(i);
      b.querySelector('em').textContent = n;
      b.classList.toggle('on', on);
      b.classList.toggle('zero', !on && n === 0);
      b.setAttribute('aria-pressed', on);
    }
  }

  const chev = open => `<svg class="chev${open ? ' up' : ''}" viewBox="0 0 24 24" width="24" height="24" fill="none"><path d="M6 9.5l6 6 6-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const LAT0 = 50.05327, LNG0 = 19.94376;
  const TW = '<svg class="tw" viewBox="0 0 16 14" role="img" aria-label="tam i z powrotem"><use href="#tw"/></svg>';
  const WALK_ICON = '<svg class="walk" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="4" r="1"/><path d="M7 21l3-4M16 21l-2-4-3-3 1-6M6 12l2-3 4-1 3 3 3 1"/></svg>';
  function navUrl(p) {
    const lat = (LAT0 - p.y / 111320).toFixed(6);
    const lng = (LNG0 + p.x / (111320 * Math.cos(LAT0 * Math.PI / 180))).toFixed(6);
    return IOS ? `https://maps.apple.com/?daddr=${lat},${lng}&dirflg=w` : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`;
  }
  const INK = {};
  function ink(hex) {
    if (INK[hex]) return INK[hex];
    const ch = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const lum = rgb => { const l = rgb.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; };
    const a = ch(hex), d = ch('#14202B');
    let out = a;
    for (let t = 0; t <= 1; t += .02) {
      out = a.map((v, i) => Math.round(v + (d[i] - v) * t));
      if (1.05 / (lum(out) + .05) >= 4.5) break;
    }
    return INK[hex] = '#' + out.map(v => v.toString(16).padStart(2, '0')).join('');
  }
  const FG = {};
  function fg(hex) {
    if (FG[hex]) return FG[hex];
    const l = [1, 3, 5].map(i => { let v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    const L = .2126 * l[0] + .7152 * l[1] + .0722 * l[2];
    return FG[hex] = 1.05 / (L + .05) >= (L + .05) / .0636 ? '#FFFFFF' : '#14202B';
  }
  function rowHTML(p, R, col) {
    const c = CAT[p.cat];
    const over = p.d > R ? `<span class="over">+${Math.max(1, trip(p.d) - trip(R))} min ponad Twój zasięg</span>` : '';
    return `<div class="row"><div class="tile" style="background:${c.col}">${iconSvg(p.cat, 22)}</div><div class="desc"><div class="nm">${p.name}</div><div class="ad">${p.addr}, ${Math.round(p.d / 5) * 5} m</div>${statusHTML(c)}${over}</div><div class="tm"><div class="mm"><b>${trip(p.d)}</b><span>min</span>${TW}</div><a class="nav" style="--nc:${col};--nt:${ink(col)}" href="${navUrl(p)}" target="_blank" rel="noopener" aria-label="Nawiguj do: ${p.name}">${WALK_ICON}Nawiguj</a></div></div>`;
  }
  function groupHTML(g, R, gx0) {
    const gx = gx0 && (!gx0.cats || g.all.some(p => gx0.cats.has(p.cat))) ? gx0 : null;
    const open = openState.has(g.key) ? openState.get(g.key) : g.defOpen;
    const info = g.inn.length ? `najbliżej ${trip(g.inn[0].d)} min` : gx && g.all.length ? `najbliżej ${trip(g.all[0].d)} min` : 'brak w zasięgu';
    let rows = '';
    if (open) {
      if (g.inn.length) {
        rows = g.inn.slice(0, 5).map(p => rowHTML(p, R, g.col)).join('');
        const more = g.inn.length - 5;
        if (more > 0) rows += `<div class="more">i jeszcze ${more} ${plural(more)} w zasięgu</div>`;
      } else if (g.all.length) {
        const near = gx ? g.all.filter(p => p.d <= gx.k * 100).slice(0, 5) : [];
        rows = (near.length ? near : [g.all[0]]).map(p => rowHTML(p, R, g.col)).join('');
      }
    }
    return `<div class="group${open ? ' open' : ''}"><button class="gh" style="background:${g.col};color:${g.col === CAT.kwi.col ? '#FFFFFF' : fg(g.col)}" data-key="${g.key}" aria-expanded="${open}"><span class="nm">${g.label}</span><span class="ct">${g.inn.length}</span><span class="sp"></span><span class="nb">${info}</span>${chev(open)}</button>${rows}</div>`;
  }
  function renderGroups(R) {
    let gs;
    if (confirmed && sel.size) {
      gs = [...sel].sort((a, b) => a - b).map(i => {
        const t = TAGS[i], all = POIS.filter(p => t.cats.includes(p.cat));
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
    hNum.textContent = T;
    hM.textContent = R;
    hCount.textContent = `${inR.length} ${plural(inR.length)} w zasięgu`;
    bTam.style.flexGrow = tam; bPob.style.flexGrow = pref.stay; bPow.style.flexGrow = tam; bBuf.style.flexGrow = pref.buf;
    lTam.textContent = `tam ${fmt(tam)} min`;
    lPow.textContent = `powrót ${fmt(tam)} min`;
    lPob.textContent = `pobyt ${pref.stay} min`;
    lBuf.textContent = `+/- ${pref.buf} min`;
    const counts = TAGS.map(t => inR.filter(p => t.cats.includes(p.cat)).length);
    if (confirmed && !sel.size) confirmed = false;
    renderTags(tagsEl, counts, confirmed, !confirmed);
    renderTags(miniTags, counts, true, false);
    needsTitle.textContent = confirmed ? `Wybrane potrzeby: ${sel.size}` : 'Zaznacz, czego potrzebujesz';
    needsTitle.parentNode.classList.toggle('done', confirmed);
    clearBtn.hidden = !confirmed;
    resTitle.hidden = !confirmed;
    const gs = renderGroups(R);
    if (confirmed) {
      const ids = new Set();
      for (const g of gs) for (const q of g.inn) ids.add(q);
      const extra = gs.filter(g => !g.inn.length && g.all.length).length;
      resTitle.textContent = `Miejsca wybrane wg Twoich kryteriów (${ids.size}${extra ? '+' + extra : ''})`;
    }
    const gx = grow(state.k);
    if (gx) growPill.textContent = pillText(gx);
    growPill.classList.toggle('show', !!gx);
    const gk = gx ? gx.k + '/' + state.k : '';
    if (gk !== growKey) {
      growKey = gk;
      if (mode === 'idle' && !panel) recenter(rule(snapY(ui.st), state.k), 320);
    }
    dirty = true;
    rangeCtl.setAttribute('aria-valuenow', R);
    rangeCtl.setAttribute('aria-valuetext', `do ${T} ${minWord(T)}, ${R} metrów, ${inR.length} ${plural(inR.length)}`);

    renderPrefs();
  }

  function onTag(e) {
    if (e.target.closest('.confirm')) {
      if (sel.size) { confirmed = true; updatePanel(); }
      return;
    }
    const b = e.target.closest('.chip');
    if (!b) return;
    const i = +b.dataset.tag;
    if (sel.has(i)) sel.delete(i); else sel.add(i);
    updatePanel();
  }
  tagsEl.addEventListener('click', onTag);
  miniTags.addEventListener('click', onTag);
  clearBtn.addEventListener('click', () => {
    sel.clear();
    confirmed = false;
    for (const key of [...openState.keys()]) if (key.startsWith('t')) openState.delete(key);
    updatePanel();
  });
  groupsEl.addEventListener('click', e => {
    const h = e.target.closest('.gh');
    if (!h) return;
    const key = h.dataset.key;
    const cur = openState.has(key) ? openState.get(key) : key.startsWith('t');
    openState.set(key, !cur);
    updatePanel();
  });

  const OPTS = [
    {key: 'center', title: 'Wyśrodkowanie okręgu w czasie przeciągania', opts: [['stoi', 'Środek stoi pod palcem'], ['jedzie', 'Środek jedzie z panelem']]},
    {key: 'label', title: 'Etykieta przy uchwycie', opts: [['tak', 'Pokazuj'], ['nie', 'Nie pokazuj']]}
  ];
  function renderSettings(el) {
    el.innerHTML = OPTS.map(o => `<div class="set-block"><div class="set-title">${o.title}</div><div class="seg">${o.opts.map(([v, t]) => `<button data-k="${o.key}" data-v="${v}" class="${settings[o.key] === v ? 'on' : ''}" aria-pressed="${settings[o.key] === v}">${t}</button>`).join('')}</div></div>`).join('') + '<button class="set-reset" data-reset="1">Od nowa</button>';
  }
  function renderAllSettings() {
    renderSettings($('#protoOpts'));
    renderSettings($('#settingsSide'));
  }
  function onSettings(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.reset) { reset(); return; }
    settings[b.dataset.k] = b.dataset.v;
    const q = new URLSearchParams();
    if (settings.center === 'jedzie') q.set('srodek', 'jedzie');
    if (settings.label === 'nie') q.set('etykieta', 'nie');
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));
    renderAllSettings();
  }

  const KINDS = [['pow', 'Powszedni', 'dzień powszedni', 'W dni powszednie zamknięte'], ['sob', 'Sobota', 'sobota', 'W soboty zamknięte'], ['nd', 'Niedziela lub święto', 'niedziela lub święto', 'W niedziele i święta zamknięte']];
  const HOURS = {
    kaw: [[7, 22], [8, 22], [9, 20]],
    spo: [[6, 23], [6, 23], null],
    pie: [[6, 19], [6, 15], [7, 12]],
    apt: [[8, 20], [9, 15], null],
    kwi: [[9, 18], [9, 15], [10, 14]],
    mon: [[6, 23], [6, 23], null],
    kio: [[6, 21], [7, 15], null],
    ban: 'all', pac: 'all', sta: 'all'
  };
  const hm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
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
  function statusHTML(c) {
    const h = HOURS[c.id];
    if ((!when.k && !when.t) || !h || h === 'all') return `<div class="st">${c.open}</div>`;
    const i = kindIx(when.k || todayKind()), slot = h[i], at = when.t || nowHM();
    if (!slot) return `<div class="st shut${i === 2 ? ' sun' : ''}">${KINDS[i][3]}</div>`;
    const [th, tm] = at.split(':').map(Number), t = th * 60 + tm, o = slot[0] * 60, cl = slot[1] * 60;
    if (t >= o && t < cl) return `<div class="st">Otwarte do ${hm(cl)}</div>`;
    return `<div class="st shut">${when.t ? 'Zamknięte o ' + when.t : 'Teraz zamknięte'}, czynne ${hm(o)}–${hm(cl)}</div>`;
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
      <div class="bar"><i id="pvTam" style="background:#8FD3C9"></i><i id="pvPob" style="background:#FF6A2B"></i><i id="pvPow" style="background:#8FD3C9"></i><i id="pvBuf" style="background:#A3A8AD"></i></div>
      <div class="legend"><span><i style="background:#8FD3C9"></i><b id="pvLTam"></b></span><span><i style="background:#FF6A2B"></i><b id="pvLPob"></b></span><span><i style="background:#8FD3C9"></i><b id="pvLPow"></b></span><span><i style="background:#A3A8AD"></i><b id="pvLBuf"></b></span></div></div>
    ${PREFS.map(p => `<div class="pgroup"><div class="pg-top"><span>${p.title}</span>${p.key === 'walk' ? '<b id="pvKmh"></b>' : ''}</div><div class="tags">${chipsHTML(p.key, p.opts)}</div></div>`).join('')}
    <div class="prow"><span class="pr-t">Startuj z mojej lokalizacji</span><button class="switch" id="locSwitch" role="switch" aria-label="Startuj z mojej lokalizacji"><i></i></button></div>
    <div class="pgroup"><div class="pg-top"><span>W Ustawieniach iOS</span></div>
      <div class="ios-card"><div class="ios-row"><span>Język</span><b>Polski</b></div><div class="ios-row"><span>Dostęp do lokalizacji</span><b>Podczas używania</b></div><button class="ios-row ios-open" type="button">Otwórz Ustawienia iOS${CHEV_R}</button></div></div>
    <div class="proto"><div class="pg-top"><span>Opcje prototypu</span></div><div id="protoOpts"></div></div>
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
  }
  setPanel.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) { closePanel(); return; }
    if (e.target.closest('#locSwitch')) { pref.loc = !pref.loc; renderPrefs(); return; }
    const b = e.target.closest('[data-p]');
    if (!b) return;
    const k = b.dataset.p;
    pref[k] = typeof DEF[k] === 'number' ? +b.dataset.v : b.dataset.v;
    chipText();
    updatePanel();
  });
  $('#protoOpts').addEventListener('click', onSettings);
  $('#settingsSide').addEventListener('click', onSettings);

  const norm = s => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const STREETS = [];
  for (const [list, h] of [[HS, true], [VS, false]]) {
    for (const s of list) {
      const o = STREETS.find(t => t.n === s.n);
      if (!o) STREETS.push({pre: 'ul.', n: s.n, h, c: s.c});
      else if (Math.abs(s.c) < Math.abs(o.c)) Object.assign(o, {h, c: s.c});
    }
  }
  STREETS.push({pre: 'pl.', n: 'Nowy', sq: true});
  function mkAddr(st, num) {
    let x, y;
    if (st.sq) { x = -40; y = 130; }
    else if (st.h) { x = num ? clamp(-300 + num * 12, -2400, 2400) : 0; y = st.c; }
    else { x = st.c; y = num ? clamp(-500 + num * 12, -2000, 3000) : 0; }
    const label = `${st.pre} ${st.n}${num ? ' ' + num : ''}`;
    return {label, area: Math.hypot(x, y) > 900 ? 'Kraków' : 'Kazimierz, Kraków', x, y};
  }
  const byName = n => STREETS.find(s => s.n === n);
  let recents = [['Szeroka', 2], ['Nowy', 7], ['Starowiślna', 41], ['Dietla', 50]].map(([n, k]) => mkAddr(byName(n), k));
  function suggest(q) {
    const m = q.match(/\d+/), num = m ? Math.min(+m[0], 199) : 0;
    const name = norm(q.replace(/\d.*$/, '').replace(/^\s*(ul\.?|ulica|pl\.?|plac)\s+/i, '').trim());
    if (!name) return [];
    const starts = STREETS.filter(s => norm(s.n).startsWith(name));
    const inner = STREETS.filter(s => !norm(s.n).startsWith(name) && norm(s.n).includes(name));
    return [...starts, ...inner].slice(0, 5).map(s => mkAddr(s, num));
  }

  addrPanel.innerHTML = headHTML('Punkt startu') + `<div class="ps-body">
    <label class="afield"><span class="apin">${PIN_ICON(20)}</span><input id="addrIn" type="text" placeholder="Skąd startujesz? Ulica, nr budynku" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Adres startu"><button class="aclear" id="addrClear" type="button" hidden aria-label="Wyczyść">${X_ICON}</button></label>
    <div class="pgroup"><div class="pg-top"><span>Dzień</span></div><div class="tags">${KINDS.map(k => `<button class="chip" data-w="${k[0]}">${k[1]}</button>`).join('')}</div>
      <div class="when-box">
        <div class="prow"><span class="pr-t">Godzina</span><span class="tpick"><button class="tnow" id="timeBtn" type="button" aria-haspopup="dialog" aria-expanded="false"><span id="timeTxt">Teraz</span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M6 9.5l6 6 6-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="treset" id="timeReset" type="button" hidden aria-label="Wróć do teraz">${X_ICON}</button><div class="tpop" id="timePop" role="dialog" aria-label="Wybór godziny" hidden><div class="tband"></div><div class="wheel" id="wheelH" tabindex="0" role="spinbutton" aria-label="Godzina"></div><div class="wheel" id="wheelM" tabindex="0" role="spinbutton" aria-label="Minuty"></div></div></span></div>
      </div></div>
    <div class="alist" id="addrList"></div>
    <div class="attr">Adresy: © OpenStreetMap</div>
  </div>`;
  const ap = id => addrPanel.querySelector('#' + id);
  const addrIn = ap('addrIn'), addrClear = ap('addrClear'), addrList = ap('addrList'), timeBtn = ap('timeBtn'), timeTxt = ap('timeTxt'), timeReset = ap('timeReset'), timePop = ap('timePop');
  const draft = {k: 'pow', t: ''};
  let shown = [];
  const rowA = (a, i, icon, cls) => `<button class="arow" data-i="${i}"><span class="adisc${cls || ''}">${icon || PIN_ICON(20)}</span><span class="atx"><b>${a.label}</b><span>${a.area}</span></span></button>`;
  function renderWhen() {
    for (const b of addrPanel.querySelectorAll('[data-w]')) {
      const on = b.dataset.w === draft.k;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    }
    timeTxt.textContent = draft.t || 'Teraz';
    timeReset.hidden = !draft.t;
    if (!draft.t) closePop();
  }
  function renderAddr() {
    const q = addrIn.value.trim();
    addrClear.hidden = !q;
    if (q.length < 2) {
      shown = [{label: 'Moja lokalizacja', area: 'ul. Józefa 12, Kazimierz, Kraków', gps: true}, ...recents];
      addrList.innerHTML = rowA(shown[0], 0, ARROW_ICON, ' me') + '<div class="alabel">Ostatnie</div>' + recents.map((a, i) => rowA(a, i + 1)).join('');
    } else {
      shown = suggest(q);
      addrList.innerHTML = shown.length ? '<div class="alabel">Podpowiedzi</div>' + shown.map((a, i) => rowA(a, i)).join('') : '<div class="aempty">Nie znamy takiego adresu w Krakowie. W tej wersji dane obejmują tylko Kraków.</div>';
    }
  }
  function choose(a) {
    if (!a) return;
    when.k = draft.k === todayKind() ? '' : draft.k;
    when.t = draft.t;
    if (a.gps) setOrigin(0, 0, '');
    else {
      setOrigin(a.x, a.y, a.label);
      recents = [a, ...recents.filter(r => r.label !== a.label)].slice(0, 4);
    }
    closePanel();
  }
  addrIn.addEventListener('input', renderAddr);
  addrIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (addrIn.value.trim().length >= 2) choose(shown[0]); } });
  addrClear.addEventListener('click', e => { e.preventDefault(); addrIn.value = ''; renderAddr(); addrIn.focus(); });
  addrPanel.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) { closePanel(); return; }
    if (!timePop.hidden && !e.target.closest('.tpick')) { closePop(); return; }
    const w = e.target.closest('[data-w]');
    if (w) { draft.k = w.dataset.w; renderWhen(); commitWhen(); return; }
    const r = e.target.closest('.arow');
    if (r) choose(shown[+r.dataset.i]);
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
  const syncTime = () => { draft.t = `${HRS[wH.get()]}:${MINS[wM.get()]}`; timeTxt.textContent = draft.t; timeReset.hidden = false; commitWhen(); };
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
    const on = !!(org.label || when.k || when.t);
    pill.hidden = !on;
    pillTxt.textContent = (org.label || 'Moja lokalizacja') + (when.k || when.t ? `, ${when.k ? KINDS[kindIx(when.k)][2] : 'dziś'}${when.t ? ' ' + when.t : ''}` : '');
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
  function setOrigin(x, y, label) {
    org.x = x; org.y = y; org.label = label;
    for (const p of POIS) p.d = Math.hypot(p.x - x, p.y - y);
    POIS.sort((a, b) => a.d - b.d);
    renderPill();
    chipText();
    updatePanel();
    dirty = true;
  }
  $('#spOpen').addEventListener('click', () => openPanel('addr'));
  $('#spX').addEventListener('click', () => {
    when.t = ''; when.k = '';
    setOrigin(0, 0, '');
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
    el.classList.remove('open');
    closePop();
    scrim.hidden = true;
    btnSet.setAttribute('aria-expanded', 'false');
    btnAddr.setAttribute('aria-expanded', 'false');
    if (document.activeElement && el.contains(document.activeElement)) document.activeElement.blur();
    setTimeout(() => { if (panel !== el) el.hidden = true; }, quick ? 0 : 320);
    if (!quick) recenter(rule(snapY(ui.st), state.k), 320);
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

  function reset() {
    closePanel(true);
    Object.assign(pref, DEF);
    when.t = ''; when.k = '';
    state.k = K0;
    sel.clear();
    confirmed = false;
    openState.clear();
    setOrigin(0, 0, '');
    setSheet('half', 320);
    recenter(rule(L.HALF, K0), 320);
    updatePanel();
  }

  function place() {
    ui.sheetY = snapY(ui.st);
    lastSheetY = null;
    Object.assign(cam, rule(ui.sheetY, state.k));
    setAway(false);
  }
  window.addEventListener('resize', () => { layout(); place(); dirty = true; });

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
  place();
  renderAllSettings();
  updatePanel();
  requestAnimationFrame(frame);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { dirty = true; });
})();
