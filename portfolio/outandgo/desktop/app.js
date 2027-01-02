import {KAT, POG, TRASY} from './tresc.js';
import {$, P, PROGI, DNI, IK, Losowanie, losujTrasy, stan as st, s, kat, esc, svg, bez, miejsc, napisy, niebo, blisko, warunek, sezon, okresy, termin, kiedy, widac, wZasiegu, wKrakowie, policzOd, pamiec, odcinkiTrasy, dojazdDoTrasy, trafienia, tagHtml, tagiNaStart} from './dane.js';
import {Mapa} from './mapa.js';

const NA_MAPIE = document.body.dataset.pogoda === 'mapa', MAKS = 5, KOD = document.documentElement;
const los = new Losowanie();
let trasy = losujTrasy(), nowe = true, wyglad = ['light', 'dark'].includes(pamiec('outgo-wyglad')) ? pamiec('outgo-wyglad') : 'auto', wKom = '';
const ciemny = matchMedia('(prefers-color-scheme: dark)');
const motyw = () => { KOD.dataset.theme = wyglad === 'auto' ? ciemny.matches ? 'dark' : 'light' : wyglad; };
motyw();

document.body.insertAdjacentHTML('afterbegin', `<div class="mapa"></div><a class="logo" href=""><span>Out<i>&amp;</i>Go</span><small></small></a>
  <main class="panel szklo"><div class="zakladki" role="tablist"></div><div class="tresc przewin" id="tresc" role="tabpanel"></div></main><aside class="karty" hidden></aside>
  <div class="gora"><div class="dni"></div><div class="szukaj"><label class="pole szklo">${svg(IK.lupa)}<input type="search" autocomplete="off"></label><div class="wyniki szklo" hidden><div class="przewin"></div></div></div><button class="okragly szklo" data-ustaw aria-expanded="false">${svg(IK.ustaw)}</button></div>
  <div class="boczne"><button class="okragly szklo gps" data-gps>${svg(IK.gps)}</button><button class="okragly szklo" data-zasieg>${svg(IK.zasieg)}</button></div>
  <section class="ustaw-o szklo" role="dialog" hidden></section><section class="komunikat szklo" role="status" hidden></section><div class="weekend szklo" role="group" hidden></div>
  <p class="zrodla"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>, <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>, <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>, OSRM</p>`);
const tresc = $('.tresc'), karty = $('.karty'), pole = $('.pole input'), wyniki = $('.wyniki'), ustaw = $('.ustaw-o'), kom = $('.komunikat');

const naLiscie = (m = st.prog) => P.filter(p => widac(p, m) && (st.zak !== 'kategorie' || (st.grupa ? st.grupa.includes(p) : !st.kat || p.c === st.kat))).sort((a, b) => a.m - b.m);
const mapa = new Mapa($('.mapa'), {
  margines: () => innerWidth <= 900 ? {left: 20, right: 72, top: NA_MAPIE ? 186 : 136, bottom: innerHeight * .5 + (NA_MAPIE ? 20 : 74)} : ({left: innerWidth > 1180 && !karty.hidden ? 866 : 474, right: 96, top: 96, bottom: NA_MAPIE ? 56 : 122}), ile: () => naLiscie().length,
  zmianaProgu: p => { st.prog = p; los.dopasuj(); panel(); pozaZasiegiem(); $('.zas')?.classList.add('puls'); },
  miejsce: p => naTrasie(p) ? rozwin(p.i) : otworz({p}), grupa: z => { st.zak = 'kategorie'; st.kat = null; st.grupa = z; tresc.scrollTop = 0; panel(); }
});

const nazwa = k => k.p ? k.p.n : TRASY[k.t][st.jez][0];
const aktywna = () => st.czeka ? null : st.karty[st.akt];
const lista = m => `<ul class="lista">${m.map(p => `<li><button data-p="${p.i}" aria-current="${aktywna()?.p === p}"><span>${esc(p.n)}<small>${esc(p.tk)}${sezon(p) ? '' : `, ${s('pozaSez')}`}</small></span><b>${p.m} min</b></button></li>`).join('')}</ul>`;
const wn = (ik, ile, jedn, n, t) => `<span class="wn">${svg(ik, 'duza')}<span class="cz"><b>${ile}</b> ${jedn}</span><strong class="nz ${/\S{11}/.test(n) ? 'dl' : ''}">${esc(n)}</strong><span class="tg">${esc(t)}</span></span>`;

const ety = (q, t) => { const e = $(q); e.setAttribute('aria-label', t); e.title = t; };
function panel() {
  const zak = (id, n) => `<button role="tab" id="t-${id}" aria-controls="tresc" aria-selected="${st.zak === id}" tabindex="${st.zak === id ? 0 : -1}" data-zak="${id}">${n}</button>`;
  $('.zakladki').innerHTML = zak('pomysly', s('pomysly')) + zak('kategorie', s('zakKat'));
  tresc.setAttribute('aria-labelledby', `t-${st.zak}`);
  const pog = `<p class="msg">${s('msg0')}</p><div class="pogoda" role="radiogroup" aria-label="${s('pogoda')}">${Object.entries({w: 'wszystkie', s: 'sucho', d: 'deszcz', u: 'upal', z: 'zima'}).map(([k, n]) => `<button role="radio" aria-checked="${st.pog === k}" data-pog="${k}">${svg(POG[k][1])}${s(n)}</button>`).join('')}</div>`;
  const wiersz = t => `<div class="skad"><span>${t}</span><span class="zas">${st.prog} min</span></div>`, z = naLiscie(), skad = s(wKrakowie() ? 'zKrakowa' : 'zMiejsca');
  const dalej = PROGI.filter(m => m > st.prog).map(m => [m, naLiscie(m).length - z.length]).find(x => x[1] > 0);
  tresc.innerHTML = st.zak === 'pomysly'
    ? `<h1 class="tytul">${s('trzy')}</h1>${pog}${wiersz(skad)}${los.trzy.length ? `<div class="trzy ${nowe ? 'nowe' : ''}">${los.trzy.map((p, i) => `<button class="karta" style="--i:${i}" data-p="${p.i}" aria-label="${esc(p.n)}, ${esc(p.tk)}, ${p.m} min">${wn(KAT[p.c][1], p.m, 'min', p.n, p.tk)}</button>`).join('')}</div>` : `<p class="pusto">${s('brakKart')}</p>`}
      <div class="losowanie">${los.zostaly ? `<small>${s(los.zostaly === 2 ? 'dwa' : 'jeden')}</small><button class="los" data-losuj>${svg(IK.los)}${s('losuj')}</button>` : `<small>${s('koniecL')}</small>`}</div>
      <h2 class="trasy-t">${s('trasy')}</h2><div class="trasy">${trasy.map((n, i) => { const t = TRASY[n]; return `<button class="karta" style="--i:${i % 3}" data-t="${n}" aria-label="${esc(t[st.jez][0])}, ${t.km} km">${wn(t.ik, t.km, 'km', t.sk[st.jez === 'en' ? 1 : 0], s('ileDni')(t.dni.length))}</button>`; }).join('')}</div>`
    : st.kat || st.grupa
      ? `<button class="cofnij" data-cofnij>${svg(IK.wstecz)}${s('wszKat')}</button><h2>${st.grupa ? s('obok') : kat(st.kat)}</h2>${wiersz(`${miejsc(z.length)}, ${s('od')}`)}${z.length ? lista(z) : `<p class="pusto">${s('pusto')}</p>`}${dalej ? `<p class="wiecej-m">${s('wiecej')(...dalej)}</p>` : ''}`
      : `<h1 class="tytul">${s('wszKat')}</h1>${pog}${wiersz(`${miejsc(z.length)}`)}<ul class="lista kat-l">${Object.keys(KAT).sort((a, b) => kat(a).localeCompare(kat(b), st.jez)).map(k => `<li><button data-kat="${k}">${svg(KAT[k][1])}<span>${kat(k)}</span><em>${z.filter(p => p.c === k).length}</em></button></li>`).join('')}</ul>`;
  nowe = false;
  const a = aktywna();
  const tr = a && a.t !== undefined ? a.t : null;
  ety('.boczne [data-zasieg]', s(tr === null ? 'caly' : 'cala'));
  if (tr !== null) dojazdDoTrasy(tr).then(nowy => { if (nowy && aktywna()?.t === tr) { rysujKarty(); mapa.dopasuj(); } });
  mapa.ustaw({miejsca: z, trzy: st.zak === 'pomysly' ? los.trzy : [], wybrane: a?.p || null, trasa: tr === null ? null : {nr: tr, wyb: a.r, dni: TRASY[tr].dni, od: odcinkiTrasy(tr)}, dzien: NA_MAPIE ? st.dzien : undefined});
}

const dojazd = p => `https://www.google.com/maps/dir/?api=1&destination=${p.la},${p.lo}&travelmode=driving`;
const kod = p => { const q = window.qrcode(0, 'M'); q.addData(dojazd(p)); q.make(); return q.createSvgTag({scalable: true, margin: 0}); };
const wiersze = r => `<dl>${r.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;
const miejsce = p => `<p class="a-t">${svg(KAT[p.c][1])}${esc(p.t)}</p><h2 tabindex="-1">${esc(p.n)}</h2>${szczegoly(p)}`;
const szczegoly = p => `<p class="a-cz">${wKrakowie() ? s('odKrakowa')(`${p.m} min`) : `<b>${p.m} min</b> ${s('autem')}`}</p><p class="poza" data-poza="${p.i}"></p><p class="a-o">${esc(p.o)}</p>
  ${st.prognoza ? `<div class="dnie">${DNI.map((d, i) => { const f = st.prognoza[blisko(p)][i]; return `<div>${niebo(f)}<b>${f.t}°</b>${s('dni')[d.nr]}<small>${s('opady')} ${f.op}%</small></div>`; }).join('')}</div>` : ''}
  ${wiersze([[s('naMiejscu'), p.d], [s('dobre'), p.w.map(w => s('w')[w]).join(', ')], ...(p.s ? [[s('sezon'), okresy(p).map(([a, b]) => `${s('odd')} ${s('miesD')[a - 1]} ${s('doo')} ${s('miesD')[b - 1]}`).join(', ')]] : []), ...(p.kr ? [[s('kraj'), s('kraje')[p.kr]], [s('zabierz'), s('bierz')[p.kr]], [s('winieta'), s('gdzieWin')]] : [])])}
  <div class="telefon"><div class="qr">${kod(p)}</div><p><b>${s('telefon')}</b>${s('telefonO')}</p></div><a class="drugi glowny" href="${esc(dojazd(p))}" target="_blank" rel="noopener">${s('nawiguj')}</a>${p.u ? `<a class="drugi" href="${esc(p.u)}" target="_blank" rel="noopener">${s('strona')}</a>` : ''}`;
const ileDni = n => `<b class="dd" role="img" aria-label="${s('ileDni')(TRASY[n].dni.length)}">${TRASY[n].dni.length}d</b>`;
const trasa = ({t: n, r}) => {
  const t = TRASY[n], x = t[st.jez], od = odcinkiTrasy(n);
  let nr = 0;
  return `<header><p class="a-t">${svg(IK.trasa)}${s('trasa')}${ileDni(n)}</p><h2 tabindex="-1">${esc(x[0])}</h2></header><p class="a-cz">${s('razem')(t.km, t.dni.length)}</p><p class="a-o">${esc(x[2])}</p>${t.dni.map((d, i) => `<h3>${t.dni.length === 1 ? s('dowolny') : s(i ? 'nd' : 'sob')}, ${x[3 + i]}</h3><ol class="lista dz${i}">${d.map(([g, p]) => `<li><button data-p="${p.i}" aria-expanded="${p.i === r}"><i>${++nr}</i><span>${esc(p.n)}<small>${esc(p.tk)}${od[nr - 1].m ? `, <strong>${s('jazdy')(od[nr - 1].m)}</strong>` : ''}</small></span><b>${g === 'potem' || g === 'lub' ? s(g) : g}</b>${svg(IK.wstecz)}</button>${p.i === r ? `<div class="rozw">${szczegoly(p)}</div>` : ''}</li>`).join('')}</ol>`).join('')}`;
};
function pozaZasiegiem() { karty.querySelectorAll('[data-poza]').forEach(e => { const b = !wZasiegu(P[e.dataset.poza], st.prog); e.hidden = !b; e.textContent = b ? s('poza')(st.prog) : ''; }); }

function rysujKarty(fok) {
  const bylo = !karty.hidden, n = st.karty.length;
  karty.hidden = !n;
  karty.classList.toggle('pelno', !!st.czeka);
  karty.innerHTML = `${st.czeka ? `<section class="limit szklo" role="alertdialog" aria-labelledby="limit-t" aria-describedby="limit-o"><h2 id="limit-t" tabindex="-1">${s('limitT')(MAKS)}</h2><p id="limit-o">${s('limitO')(esc(nazwa(st.czeka)))}</p><div><button data-anuluj>${s('limitA')}</button><button data-wszystkie>${s('limitW')}</button></div></section>` : n > 1 ? `<div class="karty-g szklo"><span>${s('otwarte')(n, MAKS)}</span><button data-wszystkie>${s('zamWsz')}</button></div>` : ''}
    ${st.karty.map((k, i) => {
      const x = `<button class="zam" data-zamknij="${i}" aria-label="${esc(s('zamK')(nazwa(k)))}" title="${s('zamknij')}">${svg(IK.x)}</button>`;
      return !st.czeka && i === st.akt ? `<article class="karta-o akt szcz szklo">${x}<div class="przewin">${k.p ? miejsce(k.p) : trasa(k)}</div></article>`
        : `<div class="karta-o zwin szklo"><button data-karta="${i}" aria-expanded="false">${svg(k.p ? KAT[k.p.c][1] : IK.trasa)}<span>${esc(nazwa(k))}</span>${k.p ? '' : ileDni(k.t)}<em>${k.p ? `${k.p.m} min` : `${TRASY[k.t].km} km`}</em></button>${x}</div>`;
    }).join('')}`;
  pozaZasiegiem();
  panel();
  if (fok) (n ? $(st.czeka ? '.limit h2' : '.akt h2', karty) : $('[aria-selected=true]', $('.zakladki')))?.focus({preventScroll: true});
  if (bylo === karty.hidden) mapa.dopasuj();
}
const naTrasie = p => { const t = aktywna()?.t; return t !== undefined && TRASY[t].dni.flat().some(x => x[1] === p); };
function rozwin(i) {
  const k = aktywna(), w = $('.akt .przewin', karty), y = w.scrollTop;
  k.r = k.r === i ? undefined : i;
  w.innerHTML = trasa(k);
  w.scrollTop = y;
  pozaZasiegiem();
  panel();
  const b = $(`[data-p="${i}"]`, w), li = b.parentNode, przed = li.previousElementSibling, g = (przed || li).getBoundingClientRect().top - $('header', w).getBoundingClientRect().height - w.getBoundingClientRect().top;
  b.focus({preventScroll: true});
  if (k.r !== undefined && (g < 0 || li.getBoundingClientRect().bottom > w.getBoundingClientRect().bottom)) w.scrollBy({top: g, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
}
function otworz(k) {
  const i = st.karty.findIndex(x => x.p === k.p && x.t === k.t);
  if (i >= 0) { st.akt = i; st.czeka = null; }
  else if (st.karty.length >= MAKS) st.czeka = k;
  else { st.karty.push(k); st.akt = st.karty.length - 1; st.czeka = null; }
  rysujKarty(true);
}
function zamknij(i) {
  st.karty.splice(i, 1);
  if (st.czeka) { st.karty.push(st.czeka); st.czeka = null; st.akt = st.karty.length - 1; }
  else if (i < st.akt || st.akt >= st.karty.length) st.akt--;
  rysujKarty(true);
}
function zamknijWszystkie() { st.karty = st.czeka ? [st.czeka] : []; st.czeka = null; st.akt = st.karty.length - 1; rysujKarty(true); }

let az = false, azGora = 0;
function alfabet(pula) {
  const ile = new Map(), g = new Map(), w = $('.przewin', wyniki);
  pula.forEach(p => { if (!ile.has(p.t)) ile.set(p.t, [trafienia(bez(p.t), pula).l.length, kat(p.c)]); });
  const wiersz = (n, pod, l) => `<li><button data-tag="${esc(n)}"><span>${esc(n)}<small>${esc(pod)}</small></span><em>${miejsc(l)}</em></button></li>`;
  const poz = p => `<li><button data-p="${p.i}"><span>${esc(p.n)}<small>${esc(p.tk)}</small>${!p.s || (sezon(p) && !termin(p)) ? '' : `<small class="kiedy">${kiedy(p)}</small>`}</span><b>${p.m} min</b></button></li>`;
  const l = [...Object.keys(KAT).map(id => [kat(id), trafienia(bez(kat(id)), pula).l.length]).filter(x => x[1]).map(([n, i]) => [n, wiersz(n, s('glowna'), i)]),
    ...[...ile].map(([t, [i, k]]) => [t, wiersz(t, k, i)]), ...pula.map(p => [p.n, poz(p)])].sort((x, y) => x[0].localeCompare(y[0], st.jez));
  l.forEach(([n, h]) => { const c = bez(n)[0].toUpperCase(), z = /[A-Z]/.test(c) ? c : '#'; g.set(z, (g.get(z) || '') + h); });
  const lit = [...g.keys()].sort((x, y) => (x === '#') - (y === '#') || (x < y ? -1 : 1));
  w.innerHTML = lit.map(z => `<section data-z="${z}"><h3 tabindex="-1"${z === '#' ? ` aria-label="${s('cyfry')}"` : ''}>${z}</h3><ul class="lista">${g.get(z)}</ul></section>`).join('');
  w.insertAdjacentHTML('beforebegin', `<button class="cofnij" data-az-wroc>${svg(IK.wstecz)}${s('wroc')}</button>`);
  w.insertAdjacentHTML('afterend', `<div class="litery" role="group" aria-label="${s('litery')}">${lit.map(z => `<button data-lit="${z}" aria-label="${s('doLit')(z)}">${z}</button>`).join('')}</div>`);
  wyniki.classList.add('az');
  w.scrollTop = azGora;
}
function szukajka() {
  const q = bez(pole.value.trim()), pula = P.filter(p => wZasiegu(p, 120)), w = $('.przewin', wyniki);
  pokazUstaw(false);
  wyniki.hidden = false;
  wyniki.classList.remove('az');
  wyniki.querySelectorAll('.cofnij, .litery').forEach(e => e.remove());
  if (q.length < 2 && az && pula.length) return alfabet(pula);
  if (q.length < 2) { w.innerHTML = pula.length ? `${tagiNaStart(pula, 24)}<button class="wsz" data-az>${s('pokazWsz')}</button>` : `<p>${s('daleko')}</p>`; w.scrollTop = 0; return; }
  const {kats, traf, l} = trafienia(q, pula), tagi = [...new Set(pula.filter(p => traf(p.tag)).map(p => p.t))].sort((a, b) => a.localeCompare(b, st.jez));
  const pod = [...kats.map(id => [kat(id), pula.filter(p => p.c === id).length]), ...tagi.map(t => [t, pula.filter(p => p.t === t).length])].filter(x => x[1]);
  l.sort((a, b) => a.m - b.m);
  w.innerHTML = (pod.length ? `<div class="tagi">${pod.map(([t, n]) => tagHtml(t, n)).join('')}</div>` : '') + (l.length ? `<p>${s('ile')(miejsc(l.length), 120)}</p>${lista(l)}` : `<p>${s('nic')(120)}</p>`);
  w.scrollTop = 0;
}

function pokazUstaw(tak) {
  ustaw.hidden = !tak;
  $('[data-ustaw]').setAttribute('aria-expanded', !!tak);
  if (!tak) return;
  wyniki.hidden = true;
  kom.hidden = true;
  const grupa = (n, d, w, akt) => `<h3 id="u-${d}">${n}</h3><div class="wyb" role="radiogroup" aria-labelledby="u-${d}">${w.map(k => `<button role="radio" aria-checked="${k === akt}" data-${d}="${k}">${s(k)}</button>`).join('')}</div>`;
  ustaw.setAttribute('aria-label', s('ustaw'));
  ustaw.innerHTML = `<button class="zam" data-ustaw-x aria-label="${s('zamknij')}">${svg(IK.x)}</button><h2>${s('ustaw')}</h2>${grupa(s('jezyk'), 'jez', ['pl', 'en'], st.jez)}${grupa(s('wyglad'), 'wyglad', ['auto', 'light', 'dark'], wyglad)}<p>${s('dostep')}<span>${s(st.gps === 'jest' ? 'podczas' : st.gps === 'brak' ? 'bezDostepu' : 'gpsNie')}</span></p>`;
}
function komunikat(k) {
  wKom = k;
  kom.hidden = !k;
  if (!k) return;
  const dalekoOd = k === 'daleko', [t, o] = dalekoOd ? [s('zMiejsca'), s('daleko')] : k === 'jest' ? [s('zMiejsca'), s('znalazl')] : s('stan')[k], blad = ['odmowa', 'brak', 'blad'].includes(k);
  kom.innerHTML = `<button class="zam" data-kom-x aria-label="${s('zamknij')}">${svg(IK.x)}</button><h2>${t}</h2><p>${o}${blad && wKrakowie() ? ` ${s('zapas')}` : ''}</p>${blad ? `<button class="ponow" data-gps>${s('ponow')}</button>` : ''}`;
}
async function lokalizuj() {
  const g = $('.gps');
  if (g.classList.contains('szuka')) return;
  pokazUstaw(false);
  g.classList.remove('brak');
  g.classList.add('szuka');
  komunikat('szuka');
  const poz = o => new Promise((ok, nie) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(x => ok(x.coords), nie, o) : nie({code: 1}));
  let wynik = 'jest';
  try {
    const c = await poz({enableHighAccuracy: true, timeout: 8000, maximumAge: 60000}).catch(e => e.code === 1 ? Promise.reject(e) : poz({enableHighAccuracy: false, timeout: 8000, maximumAge: 300000}));
    komunikat('liczy');
    try { await policzOd(+c.latitude.toFixed(3), +c.longitude.toFixed(3)); } catch (e) { wynik = 'blad'; }
    if (wynik === 'jest') { st.grupa = null; los.dopasuj(); rysujKarty(); mapa.dopasuj(); if (!P.some(p => wZasiegu(p, 120))) wynik = 'daleko'; }
  } catch (e) { wynik = e.code === 1 ? 'odmowa' : 'brak'; }
  st.gps = ['odmowa', 'brak'].includes(wynik) ? 'brak' : 'jest';
  g.classList.remove('szuka');
  g.classList.toggle('brak', st.gps === 'brak');
  komunikat(wynik);
  teksty();
}

function teksty() {
  KOD.lang = st.jez;
  $('.logo small').textContent = s('haslo');
  ety('.boczne .gps', s(st.gps === 'brak' ? 'gpsBrak' : 'gps'));
  ety('.gora [data-ustaw]', s('ustaw'));
  $('.logo').setAttribute('aria-label', s('reset'));
  pole.placeholder = s('np');
  pole.setAttribute('aria-label', s('szukaj'));
  const w = $('.weekend'), d = $('.dni');
  w.hidden = NA_MAPIE || !st.prognoza;
  if (!w.hidden) { w.setAttribute('aria-label', s('prognoza')); w.innerHTML = DNI.map((x, i) => { const f = st.prognoza[0][i]; return `<button data-dzien="${i}" title="${s('taka')}">${niebo(f)}<span><b>${s('dni')[x.nr]} ${f.t}°</b>${s('opis')[f.ik]}, ${s('opady')} ${f.op}%</span></button>`; }).join(''); }
  d.hidden = !NA_MAPIE || !st.prognoza;
  if (!d.hidden) d.innerHTML = `<div class="wyb dni-w szklo" role="group" aria-label="${s('dzien')}">${DNI.map((x, i) => `<button aria-pressed="${i === st.dzien}" data-dzien="${i}">${s('dni')[x.nr]}</button>`).join('')}</div>`;
  mapa.teksty();
}

document.addEventListener('click', e => {
  const b = e.target.closest('button, .logo');
  if (!b) return;
  const d = b.dataset, fok = q => $(q)?.focus({preventScroll: true});
  if (b.matches('.logo')) { e.preventDefault(); Object.assign(st, {prog: 120, pog: 'w', zak: 'pomysly', kat: null, grupa: null, karty: [], akt: -1, czeka: null}); los.odNowa(); trasy = losujTrasy(); nowe = true; rysujKarty(); tresc.scrollTop = 0; mapa.dopasuj(); }
  else if (d.zamknij) zamknij(+d.zamknij);
  else if (d.karta) { st.akt = +d.karta; st.czeka = null; rysujKarty(true); }
  else if ('wszystkie' in d) zamknijWszystkie();
  else if ('anuluj' in d) { st.czeka = null; rysujKarty(true); }
  else if ('az' in d) { az = true; azGora = 0; pole.value = ''; szukajka(); fok('.wyniki .cofnij'); }
  else if ('azWroc' in d) { az = false; szukajka(); fok('.wsz'); }
  else if (d.lit) { const w = $('.przewin', wyniki), z = $(`[data-z="${d.lit}"]`, w); w.scrollTop = z.offsetTop; $('h3', z).focus({preventScroll: true}); }
  else if (d.tag) { pole.value = d.tag; szukajka(); pole.focus(); }
  else if (d.p && karty.contains(b)) rozwin(+d.p);
  else if (d.p) { if (wyniki.contains(b)) { azGora = $('.przewin', wyniki).scrollTop; wyniki.hidden = true; } otworz({p: P[d.p]}); }
  else if (d.t) otworz({t: +d.t});
  else if (d.zak) { st.zak = d.zak; st.kat = st.grupa = null; tresc.scrollTop = 0; panel(); fok(`[data-zak=${d.zak}]`); }
  else if (d.kat) { st.kat = d.kat; tresc.scrollTop = 0; panel(); fok('.cofnij'); }
  else if ('cofnij' in d) { const k = st.kat; st.kat = st.grupa = null; panel(); if (k) fok(`[data-kat=${k}]`); }
  else if (d.pog) { st.pog = d.pog; los.dopasuj(); panel(); fok(`[data-pog=${d.pog}]`); }
  else if (d.dzien) { if (NA_MAPIE) { st.dzien = +d.dzien; teksty(); panel(); fok(`[data-dzien="${d.dzien}"]`); } else { st.pog = warunek(st.prognoza[0][d.dzien]); los.dopasuj(); panel(); } }
  else if ('losuj' in d) { los.losuj(); nowe = true; panel(); fok('[data-losuj]'); }
  else if ('zasieg' in d) mapa.dopasuj();
  else if ('gps' in d) lokalizuj();
  else if ('ustaw' in d) { pokazUstaw(ustaw.hidden); if (!ustaw.hidden) ustaw.querySelector('[aria-checked=true]').focus(); }
  else if ('ustawX' in d) { pokazUstaw(false); fok('.gora [data-ustaw]'); }
  else if ('komX' in d) { komunikat(''); fok('.boczne .gps'); }
  else if (d.jez) { st.jez = d.jez; pamiec('outgo-jezyk', d.jez); napisy(); teksty(); rysujKarty(); pokazUstaw(true); fok(`[data-jez=${d.jez}]`); }
  else if (d.wyglad) { wyglad = d.wyglad; pamiec('outgo-wyglad', wyglad); motyw(); mapa.motyw(); pokazUstaw(true); fok(`[data-wyglad=${d.wyglad}]`); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!wyniki.hidden) { wyniki.hidden = true; az = false; }
    else if (!ustaw.hidden) { pokazUstaw(false); $('.gora [data-ustaw]').focus(); }
    else if (st.czeka) { st.czeka = null; rysujKarty(true); }
    else if (aktywna()?.r !== undefined) rozwin(aktywna().r);
    else if (st.karty.length) zamknij(st.akt);
  }
  const k = /^Arrow(Left|Right)$/.test(e.key) && (e.key === 'ArrowLeft' ? -1 : 1);
  if (k && e.target.role === 'tab') $(`[data-zak=${st.zak === 'pomysly' ? 'kategorie' : 'pomysly'}]`).click();
  else if (k && e.target.role === 'radio') { const r = [...e.target.parentNode.children]; e.preventDefault(); r[(r.indexOf(e.target) + k + r.length) % r.length].click(); }
});
document.addEventListener('pointerdown', e => {
  if (!wyniki.hidden && !e.target.closest('.szukaj')) { wyniki.hidden = true; az = false; }
  if (!e.target.closest('.ustaw-o, [data-ustaw]')) pokazUstaw(false);
});
pole.addEventListener('input', szukajka);
pole.addEventListener('focus', () => { if (wyniki.hidden) szukajka(); });
pole.addEventListener('click', () => { if (wyniki.hidden) szukajka(); });
[tresc, karty].forEach(el => {
  el.addEventListener('pointerover', e => { const b = e.target.closest('[data-p]'), k = e.target.closest('[data-karta]'), p = b ? +b.dataset.p : k ? st.karty[k.dataset.karta].p?.i : null; mapa.wyroznij(p ?? null); });
  el.addEventListener('pointerleave', () => mapa.wyroznij(null));
});
const suwak = document.createElement('i');
suwak.className = 'suwak';
let przewin = null, chwyt = null;
const ustawSuwak = () => {
  const box = przewin?.isConnected && przewin.closest('.panel, .karta-o, .wyniki'), {clientHeight: h, scrollHeight: c, scrollTop: y} = przewin || {};
  if (!box || c <= h + 1) return suwak.remove();
  if (suwak.parentNode !== box) box.append(suwak);
  const tor = h - 8, dl = Math.max(36, tor * h / c);
  suwak.style.height = `${dl}px`;
  suwak.style.top = `${przewin.offsetTop + 4 + (tor - dl) * y / (c - h)}px`;
};
const pokazSuwak = e => {
  if (chwyt || e.pointerType === 'touch') return;
  przewin = e.target.closest?.('.panel, .karta-o, .wyniki')?.querySelector('.przewin') || null;
  ustawSuwak();
};
document.addEventListener('pointerover', pokazSuwak);
document.addEventListener('pointermove', pokazSuwak, {passive: true});
document.documentElement.addEventListener('pointerleave', () => { if (!chwyt) { przewin = null; ustawSuwak(); } });
document.addEventListener('scroll', e => { if (karty.contains(e.target)) $('header', e.target)?.classList.toggle('nad', e.target.scrollTop > 4); if (e.target === przewin) ustawSuwak(); }, {capture: true, passive: true});
suwak.addEventListener('pointerdown', e => { e.preventDefault(); suwak.setPointerCapture(e.pointerId); chwyt = {y: e.clientY, t: przewin.scrollTop}; });
suwak.addEventListener('pointermove', e => {
  if (!chwyt) return;
  const {clientHeight: h, scrollHeight: c} = przewin;
  przewin.scrollTop = chwyt.t + (e.clientY - chwyt.y) * (c - h) / (h - 8 - suwak.offsetHeight);
});
suwak.addEventListener('lostpointercapture', () => { chwyt = null; });
ciemny.addEventListener('change', () => { motyw(); mapa.motyw(); });
teksty();
panel();
