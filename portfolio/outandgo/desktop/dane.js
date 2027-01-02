import {KAT, POG, TRASY, MIESIACE, TAGI, CZAS, SLOWA, KATEN, FLAGI} from './tresc.js';

const [baza, krakow, odcinki] = await Promise.all(['dane/outgo.json', 'dane/dojazd.json', 'dane/trasy.json'].map(u => fetch(u).then(r => r.json())));
export const PROGI = [30, 60, 90, 120];
export const $ = (q, e = document) => e.querySelector(q);
export const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
export const svg = (d, k = '') => `<svg class="ik ${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const bez = t => t.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const pamiec = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
export const STRZALKI = '<path d="m9 7-5 5 5 5M15 7l5 5-5 5"/>';
export const IK = {
  x: '<path d="M6 6l12 12M18 6 6 18"/>', wstecz: '<path d="m14.500 6-6 6 6 6"/>', lupa: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', los: '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3.500V8h-4.500"/>',
  zasieg: '<circle cx="11" cy="12" r="8.500" stroke-dasharray="2.600 2.740"/><circle cx="11" cy="12" r="2.200" fill="currentColor" stroke="none"/><circle cx="19.500" cy="12" r="3" fill="currentColor" stroke="none"/>', ustaw: '<path d="M4 7h9.200M17.800 7H20M4 17h2.700M11.300 17H20"/><circle cx="15.500" cy="7" r="2.300"/><circle cx="9" cy="17" r="2.300"/>',
  gps: '<path class="st" d="M20 4 4 11l7 2 2 7Z"/><path class="cut" d="m4 4 16 16"/>', trasa: '<circle cx="6" cy="18.500" r="2.300"/><circle cx="18" cy="5.500" r="2.300"/><path d="M8.300 18.500H15a3.250 3.250 0 0 0 0-6.500H9a3.250 3.250 0 0 1 0-6.500h6.700"/>'
};
const CHMURA = '<path d="M7 15a4 4 0 0 1-.3-8 5.500 5.500 0 0 1 10.500 1.200A3.500 3.500 0 0 1 17 15Z"/>';
const NIEBO = {
  slonce: POG.s[1], chmury: '<path d="M7 18a4 4 0 0 1-.3-8 5.500 5.500 0 0 1 10.500 1.200A3.500 3.500 0 0 1 17 18Z"/>', deszcz: CHMURA + '<path d="m9.500 18-1 2.500M15 18l-1 2.500"/>',
  snieg: CHMURA + '<path d="M9 18v3M7.700 18.800l2.600 1.400M10.300 18.800l-2.600 1.400M15 18v3M13.700 18.800l2.600 1.400M16.300 18.800l-2.600 1.400"/>', burza: CHMURA + '<path d="m12.500 15-2 3.500h3L11.500 22"/>'
};
export const niebo = f => svg(NIEBO[f.ik]);

export const stan = {prog: 120, pog: 'w', zak: 'pomysly', kat: null, grupa: null, karty: [], akt: -1, czeka: null, dzien: 0, gps: '', prognoza: null, jez: pamiec('outgo-jezyk') === 'en' ? 'en' : 'pl'};
const WLASNE = {
  pl: {
    pomysly: 'Pomysły', zakKat: 'Kategorie', wszKat: 'Wszystkie kategorie', od: 'od najbliższego', caly: 'Pokaż cały zasięg', cala: 'Pokaż całą trasę', jazdy: m => `${m} min jazdy`, przejazd: (a, b, m) => `${a}, ${b}: ${m} min autem`, start: 'Start', ciagnij: 'Przeciągnij, aby zmienić zasięg', 
    wiecej: (m, n) => `Rozciągnij okrąg na mapie do ${m} min, a lista urośnie o ${miejsc(n)}.`, pusto: 'W tym zasięgu nie ma miejsc. Rozciągnij okrąg na mapie albo zmień pogodę.', poza: m => `Poza wybranym zasięgiem ${m} min`, pozaSez: 'poza sezonem',
    otwarte: (n, m) => `Otwarte karty: ${n} z ${m}`, zamWsz: 'Zamknij wszystkie', zamK: n => `Zamknij kartę: ${n}`, limitT: m => `Masz otwarte ${m} kart`, limitO: n => `To maksimum. Zamknij jedną z kart poniżej, a w jej miejsce otworzymy: <b>${n}</b>.`, limitA: 'Zostaw te karty', limitW: 'Zamknij wszystkie',
    telefon: 'Zabierz na telefon.', telefonO: 'Zeskanuj aparatem, nawigacja otworzy obiekt jako cel lub podzielisz się celem z innymi.', strona: 'Strona WWW miejsca', opady: 'opady', opadyK: 'Opady', koniecL: 'Następne losowanie za 24h.<br>Wybierz z propozycji lub z kategorii<br>albo użyj wyszukiwarki.', prognoza: 'Prognoza dla Krakowa', taka: 'Pokaż miejsca na taką pogodę', dzien: 'Prognoza na mapie', odd: 'od', doo: 'do',
    dni: ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'], opis: {slonce: 'słońce', chmury: 'chmury', deszcz: 'deszcz', snieg: 'śnieg', burza: 'burze'}, pl: 'Polski', en: 'English', gpsNie: 'Nie użyto', znalazl: 'Liczę z Twojej lokalizacji', miesD: MIESIACE.od
  },
  en: {
    pomysly: 'Ideas', zakKat: 'Categories', wszKat: 'All categories', od: 'nearest first', caly: 'Show the whole range', cala: 'Show the whole route', jazdy: m => `${m} min drive`, przejazd: (a, b, m) => `${a} to ${b}: ${m} min by car`, start: 'Start', ciagnij: 'Drag to change the range',
    wiecej: (m, n) => `Stretch the circle on the map to ${m} min to add ${miejsc(n)} to the list.`, pusto: 'No places in this range. Stretch the circle on the map or change the weather.', poza: m => `Outside the selected ${m} min range`, pozaSez: 'out of season',
    otwarte: (n, m) => `Open cards: ${n} of ${m}`, zamWsz: 'Close all', zamK: n => `Close card: ${n}`, limitT: m => `You have ${m} cards open`, limitO: n => `That is the maximum. Close one of the cards below and we will open <b>${n}</b> in its place.`, limitA: 'Keep these cards', limitW: 'Close all',
    telefon: 'Take it with you.', telefonO: 'Scan with your camera to open navigation to this place or share it with others.', strona: 'Place website', opady: 'rain', opadyK: 'Rain', koniecL: 'Next draw in 24h.<br>Pick one of these or a category<br>or use the search.', prognoza: 'Forecast for Kraków', taka: 'Show places for this weather', dzien: 'Forecast on the map', odd: 'from', doo: 'to',
    dni: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opis: {slonce: 'sunny', chmury: 'cloudy', deszcz: 'rain', snieg: 'snow', burza: 'storms'}, pl: 'Polski', en: 'English', gpsNie: 'Not used', znalazl: 'Measuring from your location', miesD: MIESIACE.en
  }
};
export const s = k => WLASNE[stan.jez][k] ?? SLOWA[stan.jez][k];
export const kat = id => stan.jez === 'en' ? KATEN[id] : KAT[id][0];
const odm = (n, a, b, c) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;
export const miejsc = n => stan.jez === 'en' ? `${n} ${n === 1 ? 'place' : 'places'}` : `${n} ${odm(n, 'miejsce', 'miejsca', 'miejsc')}`;

export let doj = krakow;
export const wKrakowie = () => Math.hypot((doj.start[1] - krakow.start[1]) * 111.2, (doj.start[0] - krakow.start[0]) * 71.5) <= 12;
export const P = baza.poi.map((p, i) => ({...p, i, m: krakow.min[i], rodz: bez(p.t), pl: bez(p.n)}));
export const napisy = () => P.forEach((p, i) => {
  const z = baza.poi[i], en = stan.jez === 'en';
  Object.assign(p, {n: en ? z.e[0] : z.n, o: en ? z.e[2] : z.o, t: en ? TAGI[z.t] : z.t, d: (en ? CZAS[z.d] : z.d).replace(' ', '\u00a0')});
  Object.assign(p, {tk: p.t + (p.kr ? `, ${s('kraje')[p.kr]}` : ''), tag: bez(p.t), kraj: p.kr ? bez(s('kraje')[p.kr]) : '', naz: bez(p.n)});
});
napisy();
TRASY.forEach(t => { t.dni = t.dni.map(d => d.map(([g, n, m]) => [g, P[baza.poi.findIndex(p => p.n === n)], m]).filter(x => x[1])); });

const TERAZ = new Date(), MIES = TERAZ.getMonth() + 1, ZIMA = [12, 1, 2].includes(MIES);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const DNI = (() => {
  const dz = TERAZ.getDay(), od = dz === 0 || dz === 6 ? 0 : 5 - dz, ile = dz === 0 ? 1 : dz === 6 ? 2 : 3;
  return Array.from({length: ile}, (_, i) => { const d = new Date(TERAZ); d.setDate(TERAZ.getDate() + od + i); return {iso: iso(d), nr: d.getDay()}; });
})();
stan.dzien = Math.max(0, DNI.findIndex(d => d.nr === 6));
export const okresy = p => p.s ? p.s.flatMap((a, i) => i % 2 ? [] : [[a, p.s[i + 1]]]) : [];
export const sezon = p => !p.s || okresy(p).some(([a, b]) => a <= b ? MIES >= a && MIES <= b : MIES >= a || MIES <= b);
export const termin = p => /^(festiwale|imprezy lokalne|wydarzenia sezonowe)$/.test(p.rodz);
export const kiedy = p => { const o = okresy(p), m = o.map(x => x[0]).sort((a, b) => (a - MIES + 12) % 12 - (b - MIES + 12) % 12)[0]; return termin(p) ? s('impreza')(...o[0]) : s('sezonOd')(m); };
export const wZasiegu = (p, m) => p.m <= (m === 120 ? 130 : m);
export const widac = (p, m = stan.prog) => wZasiegu(p, m) && (stan.pog === 'w' || p.w.includes(stan.pog));

export const STACJE = [['Kraków', 50.06, 19.94], ['Zakopane', 49.29, 19.95], ['Rabka', 49.61, 19.96], ['Zawoja', 49.62, 19.55], ['Katowice', 50.26, 19.02], ['Ogrodzieniec', 50.45, 19.55], ['Tarnów', 50.01, 20.99], ['Bielsko-Biała', 49.82, 19.04], ['Szczawnica', 49.43, 20.31], ['Ostrawa', 49.83, 18.29]];
export const blisko = p => STACJE.reduce((n, x, i) => Math.hypot(x[1] - p.la, (x[2] - p.lo) * .64) < Math.hypot(STACJE[n][1] - p.la, (STACJE[n][2] - p.lo) * .64) ? i : n, 0);
stan.prognoza = await (async () => {
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${STACJE.map(x => x[1])}&longitude=${STACJE.map(x => x[2])}&daily=weather_code,temperature_2m_max,precipitation_probability_max,snowfall_sum&timezone=Europe%2FWarsaw&forecast_days=7`;
    const j = await fetch(u, {signal: AbortSignal.timeout(6000)}).then(r => { if (!r.ok) throw 0; return r.json(); });
    return j.map(({daily: d}) => DNI.map(({iso: dzien}) => {
      const i = d.time.indexOf(dzien), kod = d.weather_code[i], sn = d.snowfall_sum[i], op = d.precipitation_probability_max[i];
      return {t: Math.round(d.temperature_2m_max[i]), op, sn, ik: kod >= 95 ? 'burza' : sn > .5 ? 'snieg' : kod >= 51 && op >= 40 ? 'deszcz' : kod > 1 ? 'chmury' : 'slonce'};
    }));
  } catch (e) { return null; }
})();
export const warunek = f => f.sn > .5 ? 'z' : f.op >= 50 ? 'd' : f.t >= 28 ? 'u' : 's';

export class Losowanie {
  constructor() { this.odNowa(); }
  odNowa() { this.byly = new Set(); this.zostaly = 2; this.trzy = []; this.dobierz(); }
  dobierz(zostaja = []) {
    const wyn = [...zostaja], ok = p => widac(p) && !termin(p) && sezon(p), dal = stan.prog === 30 ? 8 : 20;
    while (wyn.length < 3) {
      const pula = [p => p.m >= dal && !this.byly.has(p) && !wyn.some(q => q.c === p.c), p => !this.byly.has(p), () => true].map(f => P.filter(p => ok(p) && !wyn.includes(p) && f(p))).find(x => x.length);
      if (!pula) break;
      const ks = [...new Set(pula.map(p => p.c))], k = ks[Math.floor(Math.random() * ks.length)], z = pula.filter(p => p.c === k), p = z[Math.floor(Math.random() * z.length)];
      this.byly.add(p);
      wyn.push(p);
    }
    this.trzy = wyn;
  }
  losuj() { if (this.zostaly) { this.zostaly--; this.dobierz(); } }
  dopasuj() { this.dobierz(this.trzy.filter(p => widac(p))); }
}
export const losujTrasy = () => {
  const nr = TRASY.map((_, i) => i).sort(() => Math.random() - .5);
  let dwa = 0;
  return nr.filter(n => TRASY[n].dni.length < 2 || ++dwa <= 3).slice(0, 6).sort((a, b) => TRASY[a].km - TRASY[b].km);
};

export async function policzOd(la, lo) {
  const KIER = 36, ODL = [6, 14, 26, 42, 62, 88, 120, 160], KX = 111.32 * Math.cos(la * Math.PI / 180), pkt = P.map(p => [p.la, p.lo]), c = [];
  for (let a = 0; a < KIER; a++) for (const d of ODL) { const k = a * 2 * Math.PI / KIER; pkt.push([la + d * Math.cos(k) / 111.2, lo + d * Math.sin(k) / KX]); }
  for (let i = 0; i < pkt.length; i += 95) {
    const r = await fetch(`https://router.project-osrm.org/table/v1/driving/${[[la, lo], ...pkt.slice(i, i + 95)].map(p => p[1].toFixed(3) + ',' + p[0].toFixed(3)).join(';')}?sources=0&annotations=duration`, {signal: AbortSignal.timeout(15000)});
    if (!r.ok) throw 0;
    c.push(...(await r.json()).durations[0].slice(1).map(t => t === null ? 999 : t / 60));
  }
  const sur = (a, k) => Math.min(240, c[P.length + (a + KIER) % KIER * ODL.length + k]), pole = (a, k) => (sur(a - 1, k) + 2 * sur(a, k) + sur(a + 1, k)) / 4, obszar = {}, sred = {};
  PROGI.forEach(pr => {
    const R = Array.from({length: KIER}, (_, a) => { let d0 = 0, t0 = 0; for (let k = 0; k < ODL.length; k++) { const t1 = pole(a, k); if (t1 >= pr) return d0 + (ODL[k] - d0) * (pr - t0) / (t1 - t0); d0 = ODL[k]; t0 = t1; } return d0; });
    sred[pr] = R.reduce((x, y) => x + y) / KIER;
    const q = R.map((d, a) => { const k = a * 2 * Math.PI / KIER; return [lo + d * Math.sin(k) / KX, la + d * Math.cos(k) / 111.2]; }), w = i => q[(i + KIER) % KIER], o = [];
    for (let i = 0; i < KIER; i++) for (let j = 0; j < 5; j++) { const t = j / 5, [A, B, C, D] = [w(i - 1), w(i), w(i + 1), w(i + 2)]; o.push([0, 1].map(n => .5 * (2 * B[n] + (C[n] - A[n]) * t + (2 * A[n] - 5 * B[n] + 4 * C[n] - D[n]) * t * t + (3 * B[n] - A[n] - 3 * C[n] + D[n]) * t ** 3))); }
    obszar[pr] = [...o, o[0]];
  });
  doj = {start: [lo, la], sred, obszar};
  P.forEach((p, i) => { p.m = Math.max(1, Math.round(c[i])); });
}

const dojazdTrasy = new Map();
export const odcinkiTrasy = n => doj === krakow ? odcinki[n] : odcinki[n].map(o => o.z < 0 ? dojazdTrasy.get(`${doj.start}|${o.d}|${n}`) || {...o, m: null, g: [doj.start, o.g[o.g.length - 1]]} : o);
export async function dojazdDoTrasy(n) {
  const start = doj.start, brak = doj === krakow ? [] : odcinki[n].filter(o => o.z < 0 && !dojazdTrasy.has(`${start}|${o.d}|${n}`));
  if (!brak.length) return false;
  const w = await Promise.allSettled(brak.map(async o => {
    const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${start.map(x => x.toFixed(3))};${o.g[o.g.length - 1]}?overview=simplified&geometries=geojson`, {signal: AbortSignal.timeout(15000)});
    if (!r.ok) throw 0;
    const t = (await r.json()).routes[0];
    dojazdTrasy.set(`${start}|${o.d}|${n}`, {...o, m: Math.round(t.duration / 60), g: t.geometry.coordinates});
  }));
  return w.some(x => x.status === 'fulfilled');
}

const naTeraz = p => sezon(p) && (!ZIMA || p.w.includes('z'));
export function trafienia(q, pula) {
  const slowa = q.split(/[\s-]+/).filter(Boolean), traf = t => { const a = t.split(/[\s-]+/); return slowa.every(x => a.some(y => y.startsWith(x))); };
  const kats = q.length < 3 ? [] : Object.keys(KAT).filter(id => traf(bez(kat(id))));
  return {kats, traf, l: pula.filter(p => kats.includes(p.c) || traf(p.tag) || traf(p.naz) || traf(p.pl) || p.kr && traf(p.kraj) || p.rodz === 'termy' && traf(stan.jez === 'en' ? 'hot springs' : 'gorace zrodla'))};
}
export const tagHtml = (t, n, k = '') => `<button data-tag="${esc(t)}">${k && `<svg class="flaga" viewBox="0 0 21 14" aria-hidden="true">${FLAGI[k]}</svg>`}${esc(t)} <small>${n}</small></button>`;
export function tagiNaStart(pula, limit) {
  const ile = new Map(), teraz = new Map(), kolej = [], reszta = [], en = stan.jez === 'en', por = (x, y) => x.localeCompare(y, stan.jez);
  pula.forEach(p => { if (!ile.has(p.t)) { const l = pula.filter(x => x.t === p.t), n = l.filter(naTeraz).length; ile.set(p.t, trafienia(bez(p.t), pula).l.length); teraz.set(p.t, n * 2 >= l.length ? n : 0); } });
  const ids = Object.keys(KAT), wg = ids.map(id => [...new Set(pula.filter(p => p.c === id).map(p => p.t))].sort((x, y) => teraz.get(y) - teraz.get(x) || ile.get(y) - ile.get(x) || por(x, y)));
  const miej = t => { for (const l of wg) { const i = l.indexOf(en ? TAGI[t] : t); if (i >= 0) return [l, i]; } };
  for (const [id, t] of [['zak', 'Galerie handlowe'], ['rod'], ['akt', 'Browary'], ['nat', 'Escape roomy']]) {
    const z = kat(id), l = pula.filter(p => p.c === id), m = t && miej(t);
    if (m) m[0].splice(m[1], 1);
    if (!l.length) continue;
    if (m && id !== 'zak') m[0].splice(m[1], 0, z); else wg[ids.indexOf(id)].unshift(z);
    ile.set(z, trafienia(bez(z), pula).l.length);
    teraz.set(z, l.filter(naTeraz).length);
  }
  for (let i = 0; wg.some(l => l[i]); i++) wg.forEach(l => { const t = l[i], k = teraz.get(t) ? kolej : reszta; if (t && !k.includes(t)) k.push(t); });
  kolej.push(...reszta);
  const pewne = [...['akt', 'nat', 'rod', 'zak'].map(kat), ...(en ? [] : ['Zoo'])];
  kolej.sort((x, y) => pewne.includes(y) - pewne.includes(x));
  const kraje = Object.keys(FLAGI).map(k => [k, pula.filter(p => p.kr === k).length]).filter(x => x[1]).map(([k, n]) => tagHtml(s('kraje')[k], n, k)).join('');
  return `<p>${s('wybierz')}</p>${kraje && `<div class="tagi">${kraje}</div>`}<div class="tagi">${kolej.slice(0, limit).filter(t => ile.get(t)).sort(por).map(t => tagHtml(t, ile.get(t))).join('')}</div>`;
}
