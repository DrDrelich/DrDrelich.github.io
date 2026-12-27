const EDGE = [765,187,20,717,187,22,691,196,20,654,214,25,593,222,19,556,239,18,523,261,23,458,285,19,434,305,20,408,332,20,387,348,19,364,383,22,341,406,-14,331,421,-56,317,431,-57,290,460,-54,279,480,-56,273,497,-53,265,544,-56,261,594,-53,261,776,-56,263,789,-56,261,945,-52,257,980,-56,247,1160,-54,236,1284,-55,238,1382,-8,259,1499,-8,278,1571,-16,308,1652,-16,330,1692,-34,374,1762,-57,418,1810,-58,444,1834,-30,477,1850,27,523,1861,28,545,1869,26,577,1870,32,585,1873,25,603,1869,32,619,1869,27,670,1845,28,702,1821,28,729,1782,30,748,1745,27,761,1697,25,771,1609,31,779,1566,29,786,1490,29,794,1446,27,802,1365,28,814,1314,25,818,1281,26,828,1244,22,830,1216,19,839,1175,30,867,1110,18,871,1084,19,883,1045,17,903,1008,11,918,967,-1,923,963,-1,954,963,-14,974,954,-6,994,924,20,1002,891,22,1002,882,22,994,849,13,983,822,35,983,815,39,989,797,26,991,774,34,985,751,29,978,738,31,964,724,26,940,718,33,927,708,21,875,702,29,866,694,26,861,685,30,846,628,29,836,577,29,834,524,25,824,433,29,824,366,25,839,286,27,840,252,24,832,230,22,813,209,21,793,196,22];
const $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const portrait = matchMedia('(max-width:900px),(max-aspect-ratio:1/1)');
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const REST = { rx: -.12, ry: .16, x: .1, y: -.25, z: 1.2, s: 1.06, rise: 5 };

export function frame() {
  const w = $('stage').clientWidth, h = $('stage').clientHeight, a = w / h;
  const tall = clamp((1.45 - a) / .75), turn = mix(1.08, .5, tall);
  let heroD = Math.max(mix(24, 32, tall), (9 * Math.sin(turn) + 4 * Math.cos(turn) + 1.1) / (.4987 * a)), lift = .1 * tall, partLift = lift, near = 1 + tall * .75;
  if (portrait.matches) {
    const top = $('slogan').offsetTop + $('slogan').offsetHeight, room = e => $('foot').offsetTop + $(e).offsetTop - top, hero = room('intro'), part = room('part');
    const mid = r => .5 - (top + r / 2) / h;
    heroD = Math.max(heroD, 10.6 / (.4987 * hero / h)); lift = mid(hero);
    near = Math.max(1.3, .92 * h / part); partLift = mid(part);
  }
  return { w, h, a, tall, turn, heroD, lift, partLift, near };
}

const line = $('edge'), tip = $('tip'), svg = $('trace');
let length = 0, shown = 0, goal = 0, done = null, t0 = 0, prev = 0;
function outline() {
  const f = frame(), c = Math.cos, s = Math.sin, { rx, ry } = REST, rz = f.turn;
  const m = [c(ry) * c(rz), -c(ry) * s(rz), s(ry), c(rx) * s(rz) + s(rx) * c(rz) * s(ry), c(rx) * c(rz) - s(rx) * s(rz) * s(ry), -s(rx) * c(ry), s(rx) * s(rz) - c(rx) * c(rz) * s(ry), s(rx) * c(rz) + c(rx) * s(rz) * s(ry), c(rx) * c(ry)];
  const dist = f.heroD + (calm ? 0 : REST.rise), up = -f.heroD * .4987 * f.lift, tilt = Math.atan2(.35, dist), p = [];
  for (let i = 0; i < EDGE.length; i += 3) {
    const x = (EDGE[i] - 620) / 200, y = (1030 - EDGE[i + 1]) / 200, z = EDGE[i + 2] / 200;
    const X = REST.x + REST.s * (m[0] * x + m[1] * y + m[2] * z), Y = REST.y + REST.s * (m[3] * x + m[4] * y + m[5] * z) - .45 - up, Z = REST.z + REST.s * (m[6] * x + m[7] * y + m[8] * z) - dist;
    const yy = Y * c(tilt) - Z * s(tilt), zz = -(Y * s(tilt) + Z * c(tilt)), k = f.h / 2 / Math.tan(14 * Math.PI / 180) / zz;
    p.push([f.w / 2 + X * k, f.h / 2 - yy * k]);
  }
  const n = p.length, at = i => p[(i + n) % n], r = v => v.toFixed(1);
  let d = `M${r(p[0][0])} ${r(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [a, b, e, g] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${r(b[0] + (e[0] - a[0]) / 7)} ${r(b[1] + (e[1] - a[1]) / 7)} ${r(e[0] - (g[0] - b[0]) / 7)} ${r(e[1] - (g[1] - b[1]) / 7)} ${r(e[0])} ${r(e[1])}`;
  }
  svg.setAttribute('viewBox', `0 0 ${f.w} ${f.h}`); $('ghost').setAttribute('d', d); line.setAttribute('d', d);
  length = line.getTotalLength(); line.style.strokeDasharray = length;
  settle(p);
  paint();
}
function settle(p) {
  const box = $('load'); box.style.fontSize = '';
  const hw = box.offsetWidth / 2, hh = box.offsetHeight / 2, n = p.length, rim = [];
  p.forEach((a, i) => { const b = p[(i + 1) % n], m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let k = 0; k < m; k++) rim.push([mix(a[0], b[0], k / m), mix(a[1], b[1], k / m)]); });
  const inside = (x, y) => p.reduce((v, a, i) => { const b = p[(i + 1) % n]; return a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] ? !v : v; }, false);
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]), l = Math.min(...xs), t = Math.min(...ys), w = Math.max(...xs) - l, h = Math.max(...ys) - t;
  const cx = l + w / 2, cy = t + h / 2, spots = [];
  for (let i = 1; i < 48; i++) for (let j = 1; j < 48; j++) {
    const x = l + w * i / 48, y = t + h * j / 48;
    if (inside(x, y)) spots.push([x, y, rim.reduce((r, q) => Math.min(r, Math.max(Math.abs(q[0] - x) / hw, Math.abs(q[1] - y) / hh)), 1e9)]);
  }
  const need = Math.min(1.7, Math.max(...spots.map(q => q[2])) * .95), far = q => Math.hypot(q[0] - cx, q[1] - cy);
  const at = spots.filter(q => q[2] >= need).reduce((a, b) => far(b) < far(a) ? b : a), best = at[2];
  box.style.left = at[0] + 'px'; box.style.top = at[1] + 'px';
  if (best < 1.35) box.style.fontSize = parseFloat(getComputedStyle(box).fontSize) * best / 1.35 + 'px';
}
function paint() {
  const q = line.getPointAtLength(length * shown);
  line.style.strokeDashoffset = length * (1 - shown); tip.setAttribute('cx', q.x); tip.setAttribute('cy', q.y);
  $('percent').textContent = Math.round(shown * 100) + '%';
}
function tick(ms) {
  t0 ||= ms; const dt = Math.min(.1, (ms - (prev || ms)) / 1000), t = (ms - t0) / 1000; prev = ms;
  const to = done ? 1 : Math.min(.96, Math.max(goal * .9, .6 * (1 - Math.exp(-t / 3))));
  shown = Math.min(1, shown + Math.max(0, Math.min((to - shown) * dt * 4 + (done ? dt * .25 : 0), dt * (done ? 1.6 : .7))));
  paint();
  if (shown < 1) requestAnimationFrame(tick); else done();
}
export const progress = v => { goal = Math.max(goal, v); };
export const finished = () => calm ? Promise.resolve() : new Promise(r => { done = r; });

outline();
const again = () => { if (!document.documentElement.classList.contains('drawn')) outline(); };
addEventListener('resize', again); document.fonts.ready.then(again);
if (calm) { shown = 1; paint(); $('percent').textContent = ''; } else requestAnimationFrame(tick);
