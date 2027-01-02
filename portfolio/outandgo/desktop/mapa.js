import {KAT} from './tresc.js';
import {svg, esc, PROGI, STACJE, blisko, STRZALKI, niebo, stan, doj, s, miejsc} from './dane.js';

const spokoj = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BARWY = {
  light: {tlo: '#EEF4F1', las: '#A9DDB2', woda: '#7FAEF2', droga: '#FFFFFF', tekst: '#4B4F5E', obszar: '#FFFFFF', krycie: .62, kolo: '#15161B', otok: '#FFFFFF', dni: ['match', ['get', 'dz'], 0, '#3567EC', '#15161B']},
  dark: {tlo: '#18201C', las: '#28472F', woda: '#3A5F9C', droga: '#3F4843', tekst: '#AEAEB2', obszar: '#FFFFFF', krycie: .13, kolo: '#FFFFFF', otok: '#18201C', dni: ['match', ['get', 'dz'], 0, '#5685F3', '#F2F2F2']}
};
const MIASTA = [['Katowice', 50.259, 19.022], ['Tarnów', 50.013, 20.988], ['Zakopane', 49.299, 19.949], ['Bielsko-Biała', 49.822, 19.045], ['Kielce', 50.866, 20.628], ['Nowy Sącz', 49.622, 20.697], ['Częstochowa', 50.811, 19.12]];
const UDZIAL = {30: .56, 60: .72, 90: .87, 120: 1};
const PUSTE = {type: 'FeatureCollection', features: []};
const wiel = c => ({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [c]}});
const kx = () => 111.32 * Math.cos(doj.start[1] * Math.PI / 180);
const kolo = r => wiel(Array.from({length: 97}, (_, i) => [doj.start[0] + r * Math.sin(i * Math.PI / 48) / kx(), doj.start[1] + r * Math.cos(i * Math.PI / 48) / 111.2]));
const pxKm = z => 512 * 2 ** z / (360 * kx());
const zoomDla = p => Math.log2(p * 360 * kx() / 512);

export class Mapa {
  constructor(el, {margines, zmianaProgu, miejsce, grupa, ile}) {
    Object.assign(this, {el, margines, zmianaProgu, miejsce, grupa, ile, dane: {miejsca: [], trzy: []}, zn: []});
    const b = BARWY[document.documentElement.dataset.theme];
    const warstwa = (id, type, zr, filter, paint) => ({id, type, source: 'omt', 'source-layer': zr, ...(filter && {filter}), paint});
    this.m = new maplibregl.Map({container: el, center: doj.start, zoom: 7.5, minZoom: 5, maxZoom: 15, attributionControl: false, dragRotate: false, pitchWithRotate: false, style: {
      version: 8,
      sources: {omt: {type: 'vector', url: 'https://tiles.openfreemap.org/planet'}, obszar: {type: 'geojson', data: wiel(doj.obszar[stan.prog])}, kolo: {type: 'geojson', data: kolo(doj.sred[stan.prog])}, trasa: {type: 'geojson', data: PUSTE}},
      layers: [
        {id: 'tlo', type: 'background', paint: {'background-color': b.tlo}},
        warstwa('las', 'fill', 'landcover', ['==', ['get', 'class'], 'wood'], {'fill-color': b.las, 'fill-opacity': .6}),
        warstwa('park', 'fill', 'park', null, {'fill-color': b.las, 'fill-opacity': .45}),
        warstwa('woda', 'fill', 'water', null, {'fill-color': b.woda}),
        warstwa('rzeka', 'line', 'waterway', ['==', ['get', 'class'], 'river'], {'line-color': b.woda, 'line-width': 1.4}),
        warstwa('droga', 'line', 'transportation', ['match', ['get', 'class'], ['motorway', 'trunk'], true, false], {'line-color': b.droga, 'line-width': 1.6}),
        warstwa('granica', 'line', 'boundary', ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], {'line-color': b.tekst, 'line-width': 1, 'line-dasharray': [4, 3], 'line-opacity': .55}),
        {id: 'obszar', type: 'fill', source: 'obszar', paint: {'fill-color': b.obszar, 'fill-opacity': b.krycie}},
        {id: 'obrys', type: 'line', source: 'obszar', paint: {'line-color': '#8FCCF3', 'line-width': 1.5}},
        {id: 'kolo', type: 'line', source: 'kolo', paint: {'line-color': b.kolo, 'line-width': 1.5, 'line-dasharray': [2, 3]}},
        {id: 'trasa-tlo', type: 'line', source: 'trasa', layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': b.otok, 'line-width': 8}},
        {id: 'trasa', type: 'line', source: 'trasa', filter: ['!', ['get', 'lub']], layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': b.dni, 'line-width': 4}},
        {id: 'trasa-lub', type: 'line', source: 'trasa', filter: ['get', 'lub'], paint: {'line-color': b.dni, 'line-width': 4, 'line-dasharray': [2, 1.4]}}
      ]
    }});
    this.m.touchZoomRotate.disableRotation();
    const znak = (html, k) => { const e = document.createElement('div'); e.className = k; e.innerHTML = html; return new maplibregl.Marker({element: e}).setLngLat(doj.start).addTo(this.m); };
    this.dom = znak('<i></i>', 'dom');
    this.tag = znak('', 'minuty');
    this.uch = znak(svg(STRZALKI), 'uchwyt');
    this.uchwyt();
    this.teksty();
    this.dopasuj(true);
    this.m.on('moveend', () => { const z = this.m.getZoom(); if (!this.rusza && z !== this.bylZoom) { this.bylZoom = z; this.rysuj(); } });
    this.m.on('load', () => { this.gotowa = true; this.linie(); this.zasieg(doj.sred[stan.prog]); this.rysuj(); });
    this.m.on('resize', () => { clearTimeout(this.czek); this.czek = setTimeout(() => this.dopasuj(true), 120); });
  }
  teksty() {
    const u = this.uch.getElement();
    u.setAttribute('aria-label', s('zasieg'));
    u.title = s('ciagnij');
  }
  motyw() {
    const b = BARWY[document.documentElement.dataset.theme];
    const ust = () => Object.entries({tlo: ['background-color', b.tlo], las: ['fill-color', b.las], park: ['fill-color', b.las], woda: ['fill-color', b.woda], rzeka: ['line-color', b.woda], droga: ['line-color', b.droga], granica: ['line-color', b.tekst], obszar: ['fill-opacity', b.krycie], kolo: ['line-color', b.kolo], 'trasa-tlo': ['line-color', b.otok], trasa: ['line-color', b.dni], 'trasa-lub': ['line-color', b.dni]}).forEach(([w, [k, v]]) => this.m.setPaintProperty(w, k, v));
    if (this.gotowa) ust(); else this.m.once('load', ust);
  }
  uchwyt() {
    const u = this.uch.getElement();
    Object.entries({role: 'slider', tabindex: 0, 'aria-valuemin': 30, 'aria-valuemax': 120}).forEach(([a, b]) => u.setAttribute(a, b));
    ['mousedown', 'touchstart'].forEach(z => u.addEventListener(z, e => e.stopPropagation()));
    let c = null;
    const odl = e => { const r = this.el.getBoundingClientRect(); return Math.hypot(e.clientX - r.left - c.x, e.clientY - r.top - c.y); };
    u.addEventListener('pointerdown', e => {
      if (e.button) return;
      cancelAnimationFrame(this.klatka);
      this.rusza = true;
      this.m.stop();
      u.setPointerCapture(e.pointerId);
      c = this.m.project(doj.start);
      this.r = (this.km || doj.sred[stan.prog]) * pxKm(this.m.getZoom());
      this.q = this.r / this.promien(this.km || doj.sred[stan.prog]);
      this.pkt = c;
      c.od = this.r - odl(e);
      this.el.classList.add('ciagnie');
    });
    u.addEventListener('pointermove', e => { if (c) this.naPromien(odl(e) + c.od); });
    const koniec = () => { if (!c) return; c = null; this.q = 1; this.doProgu(); };
    u.addEventListener('pointerup', koniec);
    u.addEventListener('pointercancel', koniec);
    u.addEventListener('keydown', e => {
      const k = {ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1}[e.key];
      if (!k) return;
      e.preventDefault();
      const p = PROGI[Math.min(3, Math.max(0, PROGI.indexOf(stan.prog) + k))];
      if (p === stan.prog) return;
      this.zmianaProgu(p);
      this.doProgu();
    });
  }
  uklad() {
    const {clientWidth: w, clientHeight: h} = this.el, m = this.margines(), zas = {};
    PROGI.forEach(p => {
      const r = doj.sred[p], z = {l: r, p: r, g: r, d: r};
      doj.obszar[p].forEach(([lo, la]) => { const x = (lo - doj.start[0]) * kx(), y = (la - doj.start[1]) * 111.2; z.p = Math.max(z.p, x); z.l = Math.max(z.l, -x); z.g = Math.max(z.g, y); z.d = Math.max(z.d, -y); });
      zas[p] = Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v / r]));
    });
    const W = Math.max(200, w - m.left - m.right), H = Math.max(200, h - m.top - m.bottom), a = zas[120], R0 = Math.min(W / (a.l + a.p), H / (a.g + a.d));
    const x = m.left + (W - (a.l + a.p) * R0) / 2 + a.l * R0, y = m.top + (H - (a.g + a.d) * R0) / 2 + a.g * R0;
    this.R = Math.max(60, Math.min(R0, ...PROGI.map(p => Math.min((x - m.left) / zas[p].l, (w - m.right - x) / zas[p].p, (y - m.top) / zas[p].g, (h - m.bottom - y) / zas[p].d) / UDZIAL[p])));
    this.pktU = {x, y};
  }
  odcinek(v, we, wy) {
    let i = 0;
    while (i < 2 && v > we[i + 1]) i++;
    return wy[i] + (v - we[i]) * (wy[i + 1] - wy[i]) / (we[i + 1] - we[i]);
  }
  promien(km) { return this.odcinek(km, PROGI.map(p => doj.sred[p]), PROGI.map(p => UDZIAL[p] * this.R)); }
  widok(zoom, {x, y}) {
    const {clientWidth: w, clientHeight: h} = this.el;
    this.m.easeTo({center: doj.start, zoom, offset: [x - w / 2, y - h / 2], duration: 0});
  }
  naPromien(r) {
    const q = this.q || 1, prom = PROGI.map(p => UDZIAL[p] * this.R * q);
    r = Math.min(prom[3] * 1.03, Math.max(prom[0] * .94, r));
    const km = this.odcinek(r, prom, PROGI.map(p => doj.sred[p]));
    this.km = km;
    this.r = r;
    this.widok(zoomDla(r / km), this.pkt);
    const p = PROGI.reduce((a, b, i) => Math.abs(prom[i] - r) < Math.abs(prom[PROGI.indexOf(a)] - r) ? b : a);
    if (p !== stan.prog) this.zmianaProgu(p);
    this.zasieg(km);
  }
  doProgu() {
    this.uklad();
    cancelAnimationFrame(this.klatka);
    this.rusza = true;
    this.el.classList.add('ciagnie');
    const od = {km: this.km || doj.sred[stan.prog], z: this.m.getZoom(), ...(({x, y}) => ({x, y}))(this.m.project(doj.start))};
    const km = doj.sred[stan.prog], z = zoomDla(UDZIAL[stan.prog] * this.R / km), t0 = performance.now();
    const krok = t => {
      const k = spokoj || document.hidden ? 1 : Math.min(1, (t - t0) / 320), e = 1 - (1 - k) ** 3, mi = (a, b) => a + (b - a) * e;
      this.km = mi(od.km, km);
      this.widok(mi(od.z, z), {x: mi(od.x, this.pktU.x), y: mi(od.y, this.pktU.y)});
      this.zasieg(this.km);
      if (k < 1) { this.klatka = requestAnimationFrame(krok); return; }
      this.rusza = false;
      this.el.classList.remove('ciagnie');
      this.zasieg(km);
      this.rysuj();
    };
    if (spokoj || document.hidden) krok(t0); else this.klatka = requestAnimationFrame(krok);
  }
  zasieg(km) {
    if (this.gotowa) { this.m.getSource('kolo').setData(kolo(km)); if (this.bylProg !== stan.prog || this.bylStart !== doj.start) { this.m.getSource('obszar').setData(wiel(doj.obszar[stan.prog])); this.bylProg = stan.prog; this.bylStart = doj.start; } }
    const [lo, la] = doj.start, u = this.uch.getElement(), n = this.ile();
    this.dom.setLngLat(doj.start);
    this.uch.setLngLat([lo + km / kx(), la]);
    this.tag.setLngLat([lo, la + km / 111.2]).getElement().textContent = this.rusza ? `${stan.prog} min, ${miejsc(n)}` : `${stan.prog} min`;
    u.setAttribute('aria-valuenow', stan.prog);
    u.setAttribute('aria-valuetext', s('do')(stan.prog, miejsc(n)));
  }
  linie() {
    const t = this.dane.trasa;
    this.el.classList.toggle('z-trasa', !!t);
    if (!this.gotowa) return;
    this.m.getSource('trasa').setData(t ? {type: 'FeatureCollection', features: [...t.od].reverse().map(o => ({type: 'Feature', properties: {dz: o.dz, lub: o.lub}, geometry: {type: 'LineString', coordinates: o.g}}))} : PUSTE);
    ['obszar', 'obrys', 'kolo'].forEach(w => this.m.setLayoutProperty(w, 'visibility', t ? 'none' : 'visible'));
  }
  doTrasy(od_razu) {
    const b = new maplibregl.LngLatBounds(doj.start, doj.start), m = this.margines();
    this.dane.trasa.od.forEach(o => o.g.forEach(p => b.extend(p)));
    cancelAnimationFrame(this.klatka);
    this.rusza = false;
    this.el.classList.remove('ciagnie');
    this.m.fitBounds(b, {padding: {left: m.left + 36, right: m.right, top: m.top + 20, bottom: m.bottom + 20}, maxZoom: 12.5, duration: od_razu || spokoj || document.hidden ? 0 : 700});
  }
  dopasuj(od_razu) {
    if (this.dane.trasa) { this.doTrasy(od_razu); return; }
    if (!od_razu) { this.doProgu(); return; }
    this.uklad();
    this.km = doj.sred[stan.prog];
    this.widok(zoomDla(UDZIAL[stan.prog] * this.R / this.km), this.pktU);
    this.zasieg(this.km);
    this.rysuj();
  }
  ustaw(d) {
    const byla = this.dane.trasa?.nr;
    this.dane = {...this.dane, ...d};
    const jest = this.dane.trasa?.nr;
    if (byla !== undefined || jest !== undefined) this.linie();
    if (byla !== jest) this.dopasuj();
    if (!this.rusza) this.rysuj();
  }
  wyroznij(i) { this.zn.forEach(z => z.getElement().classList.toggle('wyr', z.stale || i !== null && z.ids.includes(i))); }
  rysujTrase(trasa, dodaj, rzut, kola, pr) {
    const piny = trasa.dni.flatMap((d, dz) => d.map(x => ({p: x[1], dz}))).map(o => { const q = rzut(o.p); return {...o, ...q, x0: q.x, y0: q.y}; });
    const dom = kola[0];
    for (let n = 0; n < 40; n++) piny.forEach((a, i) => {
      piny.forEach((b, j) => {
        if (i >= j) return;
        let dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d >= 35) return;
        if (d < 1) { dx = Math.cos(j * 2.1); dy = Math.sin(j * 2.1); }
        const k = Math.hypot(dx, dy), r = (35 - d) / 2;
        a.x -= dx / k * r; a.y -= dy / k * r; b.x += dx / k * r; b.y += dy / k * r;
      });
      const dx = a.x - dom.x, dy = a.y - dom.y, d = Math.hypot(dx, dy) || 1;
      if (d < 32) { a.x += dx / d * (32 - d); a.y += dy / d * (32 - d); }
    });
    piny.forEach((a, i) => {
      kola.push({x: a.x, y: a.y, r: 17});
      const dx = a.x - a.x0, dy = a.y - a.y0, d = Math.hypot(dx, dy);
      if (d > 8) dodaj([a.p.lo, a.p.la], `<i style="width:${d}px;rotate:${Math.atan2(dy, dx)}rad"></i>`, `odnoga dz${a.dz}`);
      dodaj([a.p.lo, a.p.la], String(i + 1), `punkt dz${a.dz}${a.p.i === trasa.wyb ? ' wyr' : ''}`, {opis: `${i + 1}. ${a.p.n}`, klik: () => this.miejsce(a.p), ids: [a.p.i], stale: a.p.i === trasa.wyb, offset: [dx, dy]});
    });
    const zajete = [], {clientWidth: sz, clientHeight: wy} = this.el, m = this.margines();
    const pozaKadrem = k => k.x - k.w / 2 < m.left || k.x + k.w / 2 > sz - m.right + 20 || k.y < m.top || k.y > wy - m.bottom;
    trasa.od.filter(o => o.m).forEach(o => {
      const l = o.g.map(([lo, la]) => rzut({lo, la})), dl = [0];
      l.forEach((q, i) => { if (i) dl.push(dl[i - 1] + Math.hypot(q.x - l[i - 1].x, q.y - l[i - 1].y)); });
      const cel = dl[dl.length - 1], h = 24, tekst = `${o.m} min`, w = tekst.length * 8 + 18;
      const na = f => { let i = 1; while (i < l.length - 1 && dl[i] < cel * f) i++; const k = (cel * f - dl[i - 1]) / (dl[i] - dl[i - 1] || 1); return {x: l[i - 1].x + (l[i].x - l[i - 1].x) * k, y: l[i - 1].y + (l[i].y - l[i - 1].y) * k}; };
      const kand = [.5, .4, .6, .3, .7, .2, .8].flatMap(f => { const q = na(f); return [[0, 0], [0, -22], [0, 22], [w / 2 + 10, 0], [-w / 2 - 10, 0], [w / 2 + 14, -30], [-w / 2 - 14, -30], [w / 2 + 14, 30], [-w / 2 - 14, 30], [0, -44], [0, 44], [w / 2 + 32, 0], [-w / 2 - 32, 0], [w / 2 + 30, -46], [-w / 2 - 30, -46], [w / 2 + 30, 46], [-w / 2 - 30, 46]].map(([a, b]) => ({x: q.x + a, y: q.y + b, a, b, w, c: Math.hypot(a, b) + Math.abs(f - .5) * 30})); });
      kand.forEach(k => { k.c += 1000 * (pozaKadrem(k) + kola.filter(z => Math.abs(k.x - z.x) < w / 2 + z.r + 1 && Math.abs(k.y - z.y) < h / 2 + z.r + 1).length + zajete.filter(z => Math.abs(k.x - z.x) < (w + z.w) / 2 + 3 && Math.abs(k.y - z.y) < h + 3).length); });
      const k = kand.reduce((a, b) => b.c < a.c ? b : a), [lo, la] = o.g[0], q = rzut({lo, la});
      zajete.push({x: k.x, y: k.y, w, h});
      const d = Math.hypot(k.a, k.b);
      if (d > 20) dodaj([lo, la], `<i style="width:${d}px;rotate:${Math.atan2(k.b, k.a)}rad"></i>`, `odnoga cienka dz${o.dz}`, {offset: [k.x - k.a - q.x, k.y - k.b - q.y]});
      dodaj([lo, la], tekst, `odc dz${o.dz}`, {offset: [k.x - q.x, k.y - q.y], opis: s('przejazd')(o.z < 0 ? s('start') : piny[o.z].p.n, piny[o.d].p.n, o.m)});
    });
    pr.push(...zajete);
  }
  rysuj() {
    this.zn.forEach(z => z.remove());
    this.zn = [];
    const {miejsca, trzy, trasa, wybrane, dzien} = this.dane, naMapie = dzien !== undefined && stan.prognoza;
    const rzut = p => { const q = this.m.project([p.lo, p.la]); return {x: q.x, y: q.y}; };
    const piny = trasa ? [] : [...trzy, ...(wybrane && !trzy.includes(wybrane) ? [wybrane] : [])];
    const dodaj = (poz, html, k, {opis, klik, ids = [], offset = [0, 0], stale} = {}) => {
      const e = document.createElement(klik ? 'button' : 'div');
      e.className = k;
      e.innerHTML = html;
      if (opis) { e.setAttribute('aria-label', opis); e.title = opis; }
      if (klik) e.addEventListener('click', z => { z.stopPropagation(); klik(); });
      const mk = new maplibregl.Marker({element: e, offset}).setLngLat(poz).addTo(this.m);
      Object.assign(mk, {ids, stale});
      this.zn.push(mk);
    };
    const ust = piny.map(p => { const q = rzut(p); return {...q, x0: q.x, y0: q.y}; });
    for (let n = 0; n < 12; n++) ust.forEach((a, i) => ust.slice(i + 1).forEach(b => {
      const dx = b.x - a.x || .1, dy = b.y - a.y, d = Math.hypot(dx, dy), r = (50 - d) / 2;
      if (r > 0) { a.x -= dx / d * r; a.y -= dy / d * r; b.x += dx / d * r; b.y += dy / d * r; }
    }));
    const kola = [{...rzut({lo: doj.start[0], la: doj.start[1]}), r: 13}, ...ust.map(o => ({x: o.x, y: o.y, r: 25}))], pr = [], gr = [];
    if (!trasa) {
      const prog = naMapie ? 48 : 40;
      miejsca.filter(p => !piny.includes(p)).forEach(p => { const q = rzut(p), g = gr.find(g => Math.hypot(g.px - q.x, g.py - q.y) < prog); if (g) g.p.push(p); else gr.push({px: q.x, py: q.y, p: [p]}); });
      gr.forEach(g => { g.sr = {lo: g.p.reduce((a, p) => a + p.lo, 0) / g.p.length, la: g.p.reduce((a, p) => a + p.la, 0) / g.p.length}; Object.assign(g, rzut(g.sr)); Object.assign(g, {x0: g.x, y0: g.y}); });
    }
    const pole = (la, lo, w, h, grupy) => {
      const q = rzut({la, lo}), kand = [];
      [1, 1.7].forEach(n => [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => kand.push([a * (w / 2 + 10) * n, b * (h / 2 + 10) * n])));
      const koszt = ([x, y]) => {
        const X = q.x + x, Y = q.y + y, k = o => Math.abs(X - o.x) < w / 2 + (o.r || o.w / 2) + 3 && Math.abs(Y - o.y) < h / 2 + (o.r || o.h / 2) + 3;
        return 1000 * [...kola, ...pr].filter(k).length + grupy * gr.filter(g => k({x: g.x, y: g.y, r: 17})).length + Math.hypot(x, y) * .03;
      };
      const o = kand.map(c => [koszt(c), c]).sort((a, b) => a[0] - b[0])[0];
      return {koszt: o[0], x: q.x + o[1][0], y: q.y + o[1][1], w, h, off: o[1]};
    };
    if (!trasa) { const d = kola[0], r = doj.sred[stan.prog] * pxKm(this.m.getZoom()); kola.push({x: d.x + r, y: d.y, r: 22}, {x: d.x, y: d.y - r, r: 24}); }
    if (trasa) this.rysujTrase(trasa, dodaj, rzut, kola, pr);
    const przy = trasa && new Set(trasa.dni.flat().map(x => blisko(x[1])));
    const mg = this.margines(), lewy = mg.left - 14, dol = this.el.clientHeight - mg.bottom + (innerWidth > 900 ? 40 : 18), gora = mg.top - 40;
    if (naMapie) STACJE.forEach(([n, la, lo], i) => {
      if (trasa && !przy.has(i)) return;
      const f = stan.prognoza[i][dzien], o = pole(la, lo, Math.max(84, n.length * 7.2 + 20), 68, 1);
      if (o.koszt >= 1000 || o.x - o.w / 2 < lewy && o.x + o.w / 2 > 0 || o.y + 34 > dol || o.y - 34 < gora) return;
      pr.push(o);
      dodaj([lo, la], `${niebo(f)}<b>${f.t}°</b><span>${esc(n)}</span><small>${s('opadyK')} ${f.op}%</small>`, 'stacja szklo', {offset: o.off});
    });
    for (let n = 0; n < 16; n++) {
      const od = (a, b, r, ile) => { const dx = a.x - b.x || .1, dy = a.y - b.y || .1, d = Math.hypot(dx, dy); if (d < r) { a.x += dx / d * (r - d) * ile; a.y += dy / d * (r - d) * ile; } };
      gr.forEach((a, i) => {
        gr.forEach((b, j) => { if (i !== j) od(a, b, 37, .5); });
        kola.forEach(o => od(a, o, o.r + 18, 1));
        pr.forEach(o => { const dx = a.x - o.x, dy = a.y - o.y, X = o.w / 2 + 19 - Math.abs(dx), Y = o.h / 2 + 19 - Math.abs(dy); if (X > 0 && Y > 0) { if (X < Y) a.x += dx < 0 ? -X : X; else a.y += dy < 0 ? -Y : Y; } });
      });
    }
    const zaslania = (x, y) => pr.some(o => Math.abs(x - o.x) < o.w / 2 + 17 && Math.abs(y - o.y) < o.h / 2 + 17) || kola.some(o => Math.hypot(x - o.x, y - o.y) < o.r + 15);
    gr.filter(a => zaslania(a.x, a.y)).forEach(a => {
      for (let r = 4; r < 120; r += 4) for (let k = 0; k < 24; k++) {
        const x = a.x + r * Math.cos(k * Math.PI / 12), y = a.y + r * Math.sin(k * Math.PI / 12);
        if (!zaslania(x, y) && !gr.some(b => b !== a && Math.hypot(b.x - x, b.y - y) < 33)) { a.x = x; a.y = y; return; }
      }
    });
    gr.forEach(({p: z, sr: {lo, la}, x, y, x0, y0}) => {
      const o = {ids: z.map(p => p.i), offset: [x - x0, y - y0]};
      if (z.length === 1) dodaj([lo, la], svg(KAT[z[0].c][1]), 'znak', {...o, opis: z[0].n, klik: () => this.miejsce(z[0])});
      else dodaj([lo, la], String(z.length), 'znak', {...o, opis: miejsc(z.length), klik: () => this.grupa(z)});
    });
    if (!naMapie) MIASTA.forEach(([n, la, lo]) => { const o = pole(la, lo, n.length * 7.5 + 6, 18, 1000); if (o.koszt < 1000) { pr.push(o); dodaj([lo, la], n, 'miasto', {offset: o.off}); } });
    piny.forEach((p, i) => dodaj([p.lo, p.la], svg(KAT[p.c][1]), `wybor w${trzy.includes(p) ? i : 'x'} ${p === wybrane ? 'wyr' : ''}`, {opis: p.n, klik: () => this.miejsce(p), ids: [p.i], stale: p === wybrane, offset: [ust[i].x - ust[i].x0, ust[i].y - ust[i].y0]}));
  }
}
