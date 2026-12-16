const FLOORS = { F8: [137, 191], F7: [207, 253], F6: [269, 315], F5: [331, 377], F4: [393, 439], F3: [454, 501], F2: [515, 563], F1: [576, 622] };
const BAYS = { A: [324, 438], B: [449, 576], C: [578, 740], D: [742, 929], E: [947, 1011] };
const BAY_OVERRIDE = { F1C: [577, 740] };
const OX = 293, OY = 107, HOME = 'F4', GROUND_Y = 690, ENTRY_Y = 688, SKY_Y = 14;

const STAGES = {
  F1: 'Welcome', F2: 'First steps', F3: 'Know the bank', F4: 'Your team',
  F5: 'Compliance', F6: 'Clients and products', F7: 'Banking basics', F8: 'Review and feedback'
};

const CHALLENGES = [
  { floor: 'F1', bay: 'A', status: 'active', title: 'Discovery Learning', due: 5, steps: 3, done: 1, room: 'discovery' },
  { floor: 'F1', bay: 'C', status: 'active', check: true, title: 'Welcome pack', room: 'welcome' },
  { floor: 'F2', bay: 'B', status: 'active', check: true, title: 'Systems access', room: 'systems' },
  { floor: 'F3', bay: 'D', status: 'active', title: 'Introductory email', due: 2, steps: 1, done: 0, room: 'email' },
  { floor: 'F4', bay: 'C', status: 'mystery', title: 'Mystery Room', sub: 'Join and earn extra points', extra: true, room: 'F4' },
  { floor: 'F4', bay: 'D', status: 'locked', title: 'CFO Induction', next: true, room: 'cfo' },
  { floor: 'F5', bay: 'A', status: 'locked', title: 'Mandatory training', room: 'mandatory' },
  { floor: 'F5', bay: 'C', status: 'locked', title: 'Meet the team', room: 'meet' },
  { floor: 'F6', bay: 'B', status: 'mystery', title: 'Mystery Room', sub: 'Bold enough to enter a dark room?', extra: true, extraAt: [-12, -3], textShift: -11, room: 'F6' },
  { floor: 'F7', bay: 'A', status: 'locked', title: 'Banking 1-01', room: 'banking' },
  { floor: 'F7', bay: 'D', status: 'mystery', title: 'Mystery Room', sub: 'Bold enough to enter a dark room?', extra: true, room: 'F7' },
  { floor: 'F8', bay: 'B', status: 'locked', title: 'Feedback Session with your buddy', room: 'feedback' },
  { floor: 'F8', bay: 'D', status: 'locked', title: 'Sign up on Spark', room: 'spark', gold: true }
];

const USER = { first: 'Jacek', last: 'Waz', initials: 'JW', level: 'Level 1', points: 650, daysLeft: 23, activeTasks: 3, rank: 25 };

const PEOPLE = [
  { name: 'Jonas Becker', role: 'Onboarding buddy', initials: 'JB' },
  { name: 'Elena Rossi', role: 'Line manager', initials: 'ER' }
];

const BADGES = [
  { name: 'Day one', icon: 'star' },
  { name: 'Welcome aboard', icon: 'mail' },
  { name: 'Access granted', icon: 'key' },
  { name: 'Locked badge' },
  { name: 'Locked badge' }
];

const BOARD = [
  { floor: 'F8', rank: 1, name: 'Priya Nair', team: 'Retail Banking', pts: 1240, lead: true },
  { floor: 'F7', rank: 22, name: 'Daniel Okafor', team: 'Risk', pts: 720 },
  { floor: 'F6', rank: 23, name: 'Marta Lindqvist', team: 'Operations', pts: 705 },
  { floor: 'F5', rank: 24, name: 'Kenji Watanabe', team: 'Technology', pts: 680 },
  { floor: 'F4', rank: 25, name: 'Jacek Waz', team: 'Finance', pts: 650, me: true },
  { floor: 'F3', rank: 26, name: 'Sofia Benali', team: 'Wealth', pts: 610 },
  { floor: 'F2', rank: 27, name: 'Lucas Moreau', team: 'Compliance', pts: 585 },
  { floor: 'F1', rank: 28, name: 'Hannah Weiss', team: 'Payments', pts: 560 }
];

const VIEWS = { profile: 90, onboarding: 0, leaderboard: -90 };
const ORDER = ['profile', 'onboarding', 'leaderboard'];
const D = 376, P = 1700;

const root = document.documentElement;
const $ = s => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const INTRO = (() => {
  if (reduce) return false;
  if (new URLSearchParams(location.search).has('intro')) return true;
  try { return !localStorage.getItem('90days-intro'); } catch (err) { return false; }
})();

const dark = () => root.dataset.theme === 'dark';
const themeDir = () => dark() ? 'assets/night/' : 'assets/';
const themeButton = () => `<button class="c-theme" type="button" aria-label="${dark() ? 'Switch to light mode' : 'Switch to dark mode'}">${dark() ? ICON.sun : ICON.moon}</button>`;

const center = f => (FLOORS[f][0] + FLOORS[f][1]) / 2;
const ord = n => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return s[(v - 20) % 10] || s[v] || s[0]; };
const fmt = n => n.toLocaleString('en-US');
const statusText = ch => ch.check ? 'Completed' : ch.status === 'active' ? 'In progress' : ch.status === 'mystery' ? 'Extra 100 pts' : ch.next ? 'Next in line' : 'Locked';
const dueText = d => d < 0 ? `Overdue by ${-d} ${-d === 1 ? 'day' : 'days'}` : d === 0 ? 'Due today' : `Due in ${d} ${d === 1 ? 'day' : 'days'}`;
const avatar = n => `<img src="assets/avatars/${n.toLowerCase().replace(/[^a-z ]/g, '').trim().split(/\s+/).join('-')}.webp" alt="" width="80" height="80" decoding="async">`;
const initials = n => n.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).map(w => w[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join('');

const ICON = {
  exit: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 3.5H4.5v13H8M12.5 6.5 16 10l-3.5 3.5M16 10H7.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  check: '<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle r="9" fill="none" stroke="#fff" stroke-width="1.4"/><path d="M-4.2 0.2 L-1.2 3.2 L4.4 -3.2" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  group: '<svg viewBox="-8.5 -6.4 17 11" aria-hidden="true"><g fill="#767676"><circle cx="-5.2" cy="-2.8" r="1.9"/><circle cx="5.2" cy="-2.8" r="1.9"/><path d="M-8.3 4.1A3.1 3.1 0 0 1 -2.1 4.1Z"/><path d="M2.1 4.1A3.1 3.1 0 0 1 8.3 4.1Z"/></g><path d="M-4.6 4.9A4.6 4.6 0 0 1 4.6 4.9Z" fill="#fff"/><g fill="#333"><circle cy="-3.1" r="2.5"/><path d="M-4.1 4.9A4.1 4.1 0 0 1 4.1 4.9Z"/></g></svg>',
  bell: '<svg viewBox="-14 -14 28 28" aria-hidden="true"><g fill="none" stroke="#333" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"><path d="M-5.6 3.6 L-4.4 2.2 L-4.4 -1.4 C-4.4 -4.5 -2.4 -6 0 -6 C2.4 -6 4.4 -4.5 4.4 -1.4 L4.4 2.2 L5.6 3.6 Z"/><path d="M-1.59 5.06 A1.6 1.6 0 0 0 1.59 5.06"/><path d="M0 -6 L0 -7.3"/></g></svg>',
  logout: '<svg viewBox="0 0 14 14" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 2.2H11a.8.8 0 0 1 .8.8v8a.8.8 0 0 1-.8.8H8.5"/><path d="M5.6 4.2 2.8 7l2.8 2.8M2.9 7h6.4"/></g></svg>',
  chat: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.2 3.4c0-.9.7-1.6 1.6-1.6h6.4c.9 0 1.6.7 1.6 1.6v4.4c0 .9-.7 1.6-1.6 1.6H6.3L3.6 11.8V9.4h0c-.8-.1-1.4-.8-1.4-1.6Z" fill="none" stroke="#333" stroke-width="1.2" stroke-linejoin="round"/></svg>',
  star: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1.2 6.1 3.6 8.7 3.9 6.8 5.6 7.3 8.2 5 6.9 2.7 8.2 3.2 5.6 1.3 3.9 3.9 3.6Z" fill="#fff"/></svg>',
  mail: '<svg viewBox="0 0 10 10" aria-hidden="true"><rect x="1.4" y="2.6" width="7.2" height="5" rx="0.8" fill="none" stroke="#fff" stroke-width="1"/><path d="M1.8 3.1 5 5.4 8.2 3.1" fill="none" stroke="#fff" stroke-width="1" stroke-linejoin="round"/></svg>',
  key: '<svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="3.4" cy="5" r="1.8" fill="none" stroke="#fff" stroke-width="1.1"/><path d="M5.2 5H8.8M7.6 5V6.6M8.8 5V6.2" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/></svg>',
  lock: '<svg viewBox="0 0 14 14" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="3" y="6.2" width="8" height="5.6" rx="1.2"/><path d="M4.9 6.2V4.6a2.1 2.1 0 0 1 4.2 0v1.6"/></g></svg>',
  warn: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1.6 13 12.2H1Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M7 5.4v3.1M7 10.3v.1" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></svg>',
  info: '<svg viewBox="0 0 14 14" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M7 6.4v4"/><path d="M7 3.7v.1"/></g></svg>',
  close: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 3.5 10.5 10.5M10.5 3.5 3.5 10.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  moon: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.2 10.1A5.6 5.6 0 0 1 5.9 2.8a5.6 5.6 0 1 0 7.3 7.3Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>',
  sun: '<svg viewBox="0 0 16 16" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"><circle cx="8" cy="8" r="2.9"/><path d="M8 1.4v1.5M8 13.1v1.5M1.4 8h1.5M13.1 8h1.5M3.3 3.3l1.1 1.1M11.6 11.6l1.1 1.1M3.3 12.7l1.1-1.1M11.6 4.4l1.1-1.1"/></g></svg>',
  tick: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7.4 5.8 10.2 11 4.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  trophy: '<svg viewBox="0 0 16 15" aria-hidden="true"><path d="M4 1h8v4.2A4 4 0 0 1 8 9.2 4 4 0 0 1 4 5.2Z" fill="#db0011"/><path d="M4 2.2H1.6v1.4A2.6 2.6 0 0 0 4.3 6.2M12 2.2h2.4v1.4a2.6 2.6 0 0 1-2.7 2.6" fill="none" stroke="#db0011" stroke-width="1.2"/><path d="M7.1 9h1.8v2.6H7.1zM4.8 12h6.4v2H4.8z" fill="#db0011"/></svg>'
};

function badgeRect(ch) {
  const [y0, y1] = FLOORS[ch.floor], [x0, x1] = BAY_OVERRIDE[ch.floor + ch.bay] || BAYS[ch.bay];
  return [x0, x1, y0, y1];
}

function buildFront() {
  const host = $('#floors');
  const keys = Object.keys(FLOORS);
  for (const f of keys) {
    const [a, b] = FLOORS[f];
    const band = document.createElement('div');
    band.className = 'band';
    band.dataset.floor = f;
    band.style.top = (a - 8 - OY) + 'px';
    band.style.height = (b - a + 16) + 'px';
    host.appendChild(band);
  }
  for (const ch of CHALLENGES) {
    const [x0, x1, y0, y1] = badgeRect(ch);
    const el = document.createElement('button');
    el.type = 'button';
    el.className = ch.gold ? 'badge gold' : 'badge';
    el.dataset.status = ch.status;
    el.dataset.floor = ch.floor;
    el.style.left = (x0 + 0.5 - OX) + 'px';
    el.style.top = (y0 + 0.5 - OY) + 'px';
    el.style.width = (x1 - x0) + 'px';
    el.style.height = (y1 - y0) + 'px';
    el.setAttribute('aria-label', `Floor ${ch.floor.slice(1)}, ${ch.title}, ${statusText(ch)}`);
    if (ch.check) el.innerHTML = ICON.check;
    else {
      const shift = ch.textShift ? ` style="left:${ch.textShift}px"` : '';
      el.innerHTML = `<span class="t"${shift}>${ch.title}</span>` + (ch.sub ? `<span class="s"${shift}>${ch.sub}</span>` : '');
    }
    host.appendChild(el);
    ch.el = el;
    if (ch.extra) {
      const [ex, ey] = ch.extraAt || [-22.5, 1.5];
      const p = document.createElement('div');
      p.className = 'extra';
      p.setAttribute('aria-hidden', 'true');
      p.style.left = (x1 + ex - OX) + 'px';
      p.style.top = (y0 + ey - OY) + 'px';
      p.innerHTML = '<b>EXTRA</b><i>100</i><em>pts</em>';
      host.appendChild(p);
      ch.plaque = p;
    }
  }
}

function cardHTML() {
  return `
  <div class="c-ava" aria-hidden="true">${avatar(USER.first + ' ' + USER.last)}</div>
  <div class="c-icons">
    <button class="c-rank" type="button" data-go="leaderboard" aria-label="Leaderboard position ${USER.rank}${ord(USER.rank)}">${ICON.group}${USER.rank}<sup>${ord(USER.rank)}</sup></button>
    <button class="c-bell" type="button" aria-label="Notifications, 3 new" aria-expanded="false">${ICON.bell}<b>3</b></button>
  </div>
  <p class="c-name">${USER.first} ${USER.last}<span>${USER.level}</span></p>
  <div class="c-gauge" aria-label="${USER.points} points">
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <path d="M28.13 98.53 A50 50 0 1 1 91.87 98.53" fill="none" stroke="#d7d8d6" stroke-width="2.2" stroke-linecap="round"/>
      <path class="arc" pathLength="100" d="M60 10 A50 50 0 0 1 109.78 64.71" fill="none" stroke="#db0011" stroke-width="2.2" stroke-linecap="round"/>
      <g class="dot"><circle cx="109.78" cy="64.71" r="4" fill="#db0011"/></g>
    </svg>
    <span class="num">${USER.points}</span><span class="lbl">pts</span>
  </div>
  <div class="c-floor" aria-live="polite"></div>
  <div class="c-stat a"><b>${USER.daysLeft}</b><span>Days Left</span></div>
  <div class="c-div"></div>
  <div class="c-stat b"><b>${USER.activeTasks}</b><span>Active Tasks</span></div>
  <div class="c-act">
    <p class="c-h">Active now<span>${CHALLENGES.filter(c => c.status === 'active' && !c.check).length} / 2</span></p>
    ${CHALLENGES.filter(c => c.status === 'active' && !c.check).map(c => `<button type="button" class="c-task" data-floor="${c.floor}" data-room="${c.room}">${c.due <= 2 ? `<i class="warn" aria-hidden="true">${ICON.warn}</i>` : '<i aria-hidden="true"></i>'}<span><b>${c.title}</b><em class="${c.due < 0 ? 'late' : c.due <= 2 ? 'soon' : ''}">${dueText(c.due)}</em></span><small aria-label="${c.done} of ${c.steps} steps done">${c.done}/${c.steps}</small></button>`).join('')}
  </div>
  <div class="c-team">
    <p class="c-h">Your buddies</p>
    ${PEOPLE.map(p => `<div class="c-person"><span class="pa" aria-hidden="true">${p.initials}</span><span class="pn"><b>${p.name}</b><em>${p.role}</em></span><button type="button" class="c-chat" aria-label="Chat with ${p.name}">${ICON.chat}</button></div>`).join('')}
  </div>
  <button class="c-out" type="button">${ICON.logout}Log out</button>
  ${themeButton()}
  <div class="c-pop" role="dialog" aria-label="Notifications" hidden>
    <h3>Notifications</h3>
    <p><i></i><span>Introductory email is due in 2 days<small>1 hour ago</small></span></p>
    <p><i></i><span>A Mystery Room opened on floor 4<small>2 hours ago</small></span></p>
    <p><i></i><span>You climbed to ${USER.rank}${ord(USER.rank)} place<small>Yesterday</small></span></p>
  </div>`;
}

function floorHTML(f) {
  const list = CHALLENGES.filter(c => c.floor === f);
  const items = list.map(c => `<li><i data-status="${c.status}"></i><span>${c.title}<em data-status="${c.check ? 'active' : c.status}">${statusText(c)}</em></span></li>`).join('');
  return `<div class="fl"><b>Floor ${f.slice(1)}</b><span>${STAGES[f]}</span></div><ul>${items}</ul>`;
}

function profileHTML() {
  const pct = (a, b) => Math.round(a / b * 100);
  const rows = [
    ['Status', '<b>Newjoiner</b>', ''],
    ['Level', '<b>1</b>', ''],
    ['Earned badges', '<b>3</b>', `<div class="bdg" role="img" aria-label="3 of 5 badges earned: Day one, Welcome aboard, Access granted">${BADGES.map(b => b.icon ? `<i title="${b.name}">${ICON[b.icon]}</i>` : `<i class="off" title="${b.name}"></i>`).join('')}</div>`],
    ['Achieved challenges', '<b>2 <small>/ 13</small></b>', `<div class="bar"><i style="width:${pct(2, 13)}%"></i></div>`],
    ['Completed tasks', '<b>5 <small>/ 19</small></b>', `<div class="bar"><i style="width:${pct(5, 19)}%"></i></div>`],
    ['Optional challenges', '<b>0 <small>/ 3</small></b>', `<div class="bar ticks"><b></b><b></b><b></b><i style="width:${pct(0, 3)}%"></i></div>`],
    ['Earned extra points', '<b>0</b>', ''],
    ['Position on leaderboard', `<b>${USER.rank}${ord(USER.rank)}</b>`, '']
  ];
  const tiles = [[USER.points, 'Points'], [3, 'Badges'], [2, 'Challenges'], [5, 'Tasks'], [USER.activeTasks, 'Active tasks']];
  return `
  <div class="lv-head"><h2>${USER.level}</h2><span>${USER.daysLeft} days left</span></div>
  <div class="bar lv-bar"><i style="width:36%"></i></div>
  <div class="who">
    <div class="ava" aria-hidden="true">${avatar(USER.first + ' ' + USER.last)}<span class="pts">${USER.points}<small>pts</small></span></div>
    <div><h3>${USER.first} ${USER.last}</h3>
      <div class="chips"><span class="chip">Newjoiner</span><span class="chip">${ICON.group}${USER.rank}${ord(USER.rank)} place</span></div>
    </div>
  </div>
  <div class="tbl"><h4>This level</h4>${rows.map(r => `<div class="row"><span>${r[0]}</span>${r[1] || '<span></span>'}${r[2] || '<span></span>'}</div>`).join('')}</div>
  <div class="tot"><h4>Total results</h4><div class="tiles">${tiles.map(t => `<div class="tile"><b>${t[0]}</b><span>${t[1]}</span></div>`).join('')}</div></div>`;
}

function boardHTML() {
  const top = 2;
  const rows = BOARD.map(r => {
    const y = center(r.floor) - OY - top;
    const rk = r.lead ? `${ICON.trophy}${r.rank}<sup>${ord(r.rank)}</sup>` : `${r.rank}<sup>${ord(r.rank)}</sup>`;
    const tag = r.me ? '<span class="tag">You</span>' : '';
    const sub = r.team;
    return `<div class="brow${r.lead ? ' lead' : ''}${r.me ? ' me' : ''}" style="top:${y}px"><span class="rk">${rk}</span><span class="av" aria-hidden="true">${avatar(r.name)}</span><span class="nm">${r.name}${tag}<small>${sub}</small></span><span class="pt">${fmt(r.pts)}<small>pts</small></span></div>`;
  });
  const gapY = (FLOORS.F8[1] + FLOORS.F7[0]) / 2 - OY - top;
  rows.splice(1, 0, `<div class="gap" style="top:${gapY}px">20 more players between</div>`);
  return `<div class="bh"><h2>Leaderboard</h2></div>${rows.join('')}`;
}

function floorListHTML() {
  return `<div class="floor-list">${Object.keys(FLOORS).map(f => {
    const chs = CHALLENGES.filter(c => c.floor === f).map(c => `<button type="button" class="ch" data-status="${c.status}" data-room="${c.room}" aria-haspopup="dialog">${c.check ? 'Done: ' + c.title : c.title}</button>`).join('');
    return `<div class="fl-row"><span class="fn">${f.slice(1)}<small>floor</small></span><span><span class="st">${STAGES[f]}</span><span class="chs">${chs}</span></span></div>`;
  }).join('')}</div>`;
}

const card = $('#card');
card.innerHTML = cardHTML();
$('#profile').innerHTML = profileHTML();
$('#board').innerHTML = boardHTML();
buildFront();

const ROOMS = {
  F4: {
    kind: 'coffee',
    where: 'Floor 4, optional challenge',
    teaser: 'Join and earn extra points. The challenge stays a surprise until you start.',
    meta: [['+100 pts', 'Reward'], ['15 min', 'Time needed'], ['7 days', 'To finish']],
    rules: ['Optional, so it does not take one of your 2 active slots', 'Once you start, the task stays open for 7 days', 'Points are added when the task is confirmed'],
    title: 'Coffee roulette',
    text: 'Two colleagues from other countries and business lines are up for a 15-minute virtual coffee. Pick one and find out how their work connects to yours.',
    people: [
      { name: 'Mei Tanaka', initials: 'MT', team: 'Treasury, Singapore', langs: 'Speaks English and Japanese', zone: '7 hours ahead of you', city: 'Singapore', slots: [['9:00', '16:00'], ['8:30', '15:30'], ['10:00', '17:00']] },
      { name: 'Rafael Costa', initials: 'RC', team: 'Trade Finance, São Paulo', langs: 'Speaks English and Portuguese', zone: '4 hours behind you', city: 'São Paulo', slots: [['13:00', '9:00'], ['14:30', '10:30'], ['16:00', '12:00']] }
    ],
    steps: ['Book a 15-minute call within 7 days', 'After the call, log one thing you learned'],
    note: '+100 pts when you both confirm the meeting'
  },
  F6: {
    kind: 'flags',
    where: 'Floor 6, optional challenge',
    teaser: 'You made it inside. The challenge stays a surprise until you start.',
    meta: [['+100 pts', 'Reward'], ['3 min', 'Time limit'], ['No limit', 'Tries']],
    rules: ['Optional, so it does not take one of your 2 active slots', 'The clock starts when you press start, and you can try again as many times as you need', 'Find all 5 red flags to earn the points'],
    title: 'Know your client in the dark',
    text: 'A new client wants to open an account. Scan the client file and tick the 5 red flags before the time runs out.',
    time: 180,
    items: [
      ['Passport expired in March this year', true],
      ['Phone number and email verified', false],
      ['Home address differs from the one on the utility bill', true],
      ['Source of funds given as savings, with no documents', true],
      ['Tax residency form signed and dated', false],
      ['Company account owned by a holding firm with no named person', true],
      ['Occupation matches the expected turnover', false],
      ['First payment comes from a country on the sanctions list', true]
    ],
    note: '+100 pts for finding all 5 red flags'
  },
  F7: {
    kind: 'sprint',
    where: 'Floor 7, optional challenge',
    teaser: 'You made it inside. The challenge stays a surprise until you start.',
    meta: [['+100 pts', 'Reward'], ['90 s', 'Time limit'], ['No limit', 'Tries']],
    rules: ['Optional, so it does not take one of your 2 active slots', 'The clock starts when you press start, and you can try again as many times as you need', '5 of 6 correct answers earn the points'],
    title: 'Acronym sprint',
    text: 'Banks speak in acronyms. Pick the right meaning for each one before the clock runs out.',
    time: 90,
    pass: 5,
    items: [
      ['KYC', ['Key yield calculation', 'Know your customer', 'Keep your credit'], 1],
      ['AML', ['Anti-money laundering', 'Annual margin limit', 'Asset management ledger'], 0],
      ['PEP', ['Payment execution protocol', 'Personal equity plan', 'Politically exposed person'], 2],
      ['IBAN', ['Interbank authorisation notice', 'International bank account number', 'Internal balance and netting'], 1],
      ['NIM', ['Net interest margin', 'New issue market', 'Non-interest money'], 0],
      ['RWA', ['Retail withdrawal allowance', 'Regulated wealth account', 'Risk-weighted assets'], 2]
    ],
    note: '+100 pts for 5 or more correct answers'
  }
};
Object.values(ROOMS).forEach(r => r.people && r.people.sort((a, b) => a.name.localeCompare(b.name)));

const DETAILS = {
  discovery: {
    pts: 150, time: '45 min', verifier: 'the learning platform',
    lead: 'A big group is easier to navigate once you know how it is organised. These three short modules give you the map before you need it.',
    tasks: [['Our story and values', '15 min', 'approved'], ['How the group is organised: regions, global businesses and functions', '20 min', 'todo'], ['Who is who in your function: find your reporting line in the org chart', '10 min', 'todo']],
    extra: ['You will need', ['Your learning platform login', 'The org chart in the HR portal']],
    help: 'Onboarding team'
  },
  welcome: {
    pts: 100, time: '20 min', verifier: 'the HR portal',
    lead: 'Your personal details, emergency contact and signed documents have to be on file before any system access is granted.',
    tasks: [['Read the welcome letter from your manager and your first-week plan', '10 min', 'approved'], ['Confirm your personal details, payroll account and emergency contact in the HR portal', '10 min', 'approved']],
    extra: ['You will need', ['The HR portal', 'Your ID for the first-day check']],
    help: 'HR Service Centre'
  },
  systems: {
    pts: 150, time: '30 min', verifier: 'IT and your manager',
    lead: 'Access follows the least privilege rule: you get only what your role needs, and every request is approved and logged.',
    tasks: [['Activate your corporate account and set up multi-factor authentication', '15 min', 'approved'], ['Request role-based access in the access request tool', '15 min', 'approved']],
    extra: ['Good to know', ['Never share your password or approve an MFA prompt you did not start', 'Access is reviewed every six months and unused rights are removed']],
    help: 'IT Service Desk, available 24/7'
  },
  email: {
    pts: 50, time: '15 min', verifier: 'your manager',
    lead: 'In a large organisation people meet you first in their inbox. A short, well-structured introduction helps them place you.',
    tasks: [['Send an introduction to your team and the stakeholders your manager listed', '15 min', 'todo']],
    extra: ['House rules', ['Send it to the team distribution list and never reply-all on global lists', 'Label the email Internal under the data classification policy', 'Use the standard signature with your role and phone number']],
    help: 'Elena Rossi, your line manager'
  },
  cfo: {
    pts: 200, time: '95 min', days: 15, verifier: 'the Office of the CFO',
    lead: 'Finance sets the rhythm for the whole bank. Knowing the reporting calendar and key controls helps you understand deadlines and approval chains.',
    tasks: [['Register for the next monthly CFO induction session', '5 min'], ['Attend the session and pass the 5-question check, 4 of 5 to pass', '90 min']],
    extra: ['What you will learn', ['How the finance function is structured', 'The reporting calendar: month-end close and quarterly results', 'Which controls apply to spend, approvals and sign-off limits']],
    help: 'Office of the CFO'
  },
  mandatory: {
    pts: 300, time: '2 hours', days: 30, queue: 2, after: 'CFO Induction', verifier: 'the learning platform and Compliance',
    lead: 'Regulators require these modules for everyone who works at the bank. If the deadline passes, your manager and Compliance are told automatically.',
    tasks: [['Anti-money laundering and sanctions', '45 min, assessment'], ['Information security and data privacy', '40 min, assessment'], ['Code of conduct and conflicts of interest', '35 min, assessment and attestation']],
    extra: ['Rules', ['Pass mark 80%, two attempts per module', 'After two failed attempts a Compliance trainer contacts you']],
    help: 'Compliance training team'
  },
  meet: {
    pts: 150, time: '30 min each', days: 20, queue: 3, after: 'Mandatory training', verifier: 'your manager',
    lead: 'Formal processes only tell half the story. Knowing who does what, and who approves what, saves weeks of guessing.',
    tasks: [['Hold a 1:1 with each team member using the conversation guide', '30 min each'], ['Complete your team map: who owns which process, who approves, where to escalate', '30 min']],
    extra: ['Conversation guide', ['What are you working on this quarter?', 'How do you prefer to be contacted, and when?', 'What do you wish you had known in your first week?']],
    help: 'Jonas Becker, your onboarding buddy'
  },
  banking: {
    pts: 200, time: '1 hour', days: 15, queue: 4, after: 'Meet the team', verifier: 'the learning platform',
    lead: 'Whatever your role, your work connects to how the bank earns money and stays safe. This course gives you the shared vocabulary.',
    tasks: [['How a bank works: deposits and lending, interest margin, fees, capital and liquidity', '45 min'], ['Glossary check: 15 terms such as KYC, AML, RWA and NIM, 12 of 15 to pass', '15 min']],
    help: 'Learning team'
  },
  feedback: {
    pts: 150, time: '55 min', days: 10, queue: 5, after: 'Banking 1-01', verifier: 'your buddy',
    lead: 'Your fresh view is valuable. It improves onboarding for the next joiners and prepares your 90-day review with your manager.',
    tasks: [['Hold a feedback session with your buddy, then submit a 3-question reflection that is shared with your manager', '45 min plus a 10 min form']],
    help: 'Jonas Becker, your onboarding buddy'
  },
  spark: {
    pts: 100, time: '20 min', days: 10, queue: 6, after: 'Feedback Session with your buddy', verifier: 'Spark',
    lead: 'Spark is where colleagues share knowledge across countries. A complete profile makes it easy for people to find you by skill or language.',
    tasks: [['Create your profile, join 3 communities and write two sentences about yourself', '20 min']],
    extra: ['House rules', ['The social media policy applies inside Spark too', 'Never post client data or anything labelled Confidential']],
    help: 'Spark community team'
  }
};

const mState = {};
const modal = document.createElement('dialog');
modal.className = 'modal';
modal.setAttribute('aria-labelledby', 'm-title');
document.body.appendChild(modal);
let mKey = null, mOpener = null, mTimer = 0;

function nextWorkdays(n) {
  const W = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const out = [], d = new Date();
  while (out.length < n) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() % 6) out.push(`${W[d.getDay()]} ${d.getDate()} ${M[d.getMonth()]}`);
  }
  return out;
}

const PLAQUE = '<span class="extra m-pts" aria-hidden="true"><b>EXTRA</b><i>100</i><em>pts</em></span>';
const titleRow = (t, plaque) => `<div class="m-title"><h2 id="m-title" tabindex="-1">${t}</h2>${plaque ? PLAQUE : ''}</div>`;
const metaRow = m => `<div class="m-meta">${m.map(x => `<div><b${x[2] ? ` class="${x[2]}"` : ''}>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>`;
const bullets = list => `<ul class="m-list">${list.map(t => `<li><i></i>${t}</li>`).join('')}</ul>`;
const panel = (type, title, sub) => `<div class="m-sent${type === 'ok' ? '' : ' info'}" role="status" tabindex="-1"><i aria-hidden="true">${type === 'ok' ? ICON.tick : type === 'lock' ? ICON.lock : ICON.info}</i><span><b>${title}</b><span>${sub}</span></span></div>`;
const challengeOf = key => CHALLENGES.find(c => c.room === key);
const kindOf = ch => ch.check ? 'completed' : ch.status === 'active' ? 'active' : ch.next ? 'next' : 'locked';

function stateOf(key) {
  if (!mState[key]) mState[key] = ROOMS[key]
    ? { entered: false, match: 0, picking: false, slot: 0, booked: false, picks: [], done: false, won: false, end: 0 }
    : { tasks: DETAILS[key].tasks.map(t => t[2] || (kindOf(challengeOf(key)) === 'completed' ? 'approved' : 'locked')) };
  return mState[key];
}

function score(r, st) {
  if (r.kind === 'flags') {
    const found = r.items.filter((x, i) => x[1] && st.picks.includes(i)).length;
    const wrong = st.picks.filter(i => !r.items[i][1]).length;
    return { found, wrong, win: found === 5 && !wrong };
  }
  const right = r.items.filter((x, i) => st.picks[i] === x[2]).length;
  return { right, win: right >= r.pass };
}

function teaserBody(r) {
  return `
    <p class="m-where">${r.where}</p>
    ${titleRow('Mystery Room', true)}
    <p class="m-lead">${r.teaser}</p>
    ${metaRow(r.meta)}
    ${bullets(r.rules)}
    <div class="m-foot"><button type="button" class="m-btn sec" data-act="unbrief">Not yet</button><button type="button" class="m-btn pri" data-act="enter">Start the challenge</button></div>`;
}

function coffeeBody(r, st) {
  const p = r.people[st.match];
  const days = nextWorkdays(3);
  const slot = p.slots[st.slot];
  const head = `
    <p class="m-where">${r.where}</p>
    ${titleRow(r.title, true)}
    <p class="m-lead">${r.text}</p>
    ${st.picking || st.booked
      ? `<div class="m-match"><span class="av" aria-hidden="true">${p.initials}</span><span><b>${p.name}</b><span>${p.team}</span><small>${p.langs}</small></span></div>`
      : `<fieldset class="m-slots m-who"><legend>Pick who you want to meet</legend>${r.people.map((q, i) => `<label class="m-person"><input type="radio" name="match" value="${i}"${i === st.match ? ' checked' : ''}><span class="av" aria-hidden="true">${q.initials}</span><span><b>${q.name}</b><small>${q.team}</small><small>${q.langs}</small><em>${q.zone}</em></span></label>`).join('')}</fieldset>`}`;
  if (st.picking) return `${head}
    <fieldset class="m-slots">
      <legend>Free in both calendars</legend>
      ${p.slots.map((t, i) => `<label class="m-slot"><input type="radio" name="slot" value="${i}"${i === st.slot ? ' checked' : ''}><b>${days[i]}</b><span>${t[0]} your time<small>${t[1]} in ${p.city}</small></span></label>`).join('')}
    </fieldset>
    <div class="m-foot"><button type="button" class="m-btn sec" data-act="back">Back</button><button type="button" class="m-btn pri" data-act="send">Send invitation</button></div>`;
  const foot = st.booked
    ? `<div class="m-sent" role="status" tabindex="-1"><i aria-hidden="true">${ICON.tick}</i><span><b>Invitation sent to ${p.name}</b><span>${days[st.slot]}, ${slot[0]} your time, ${slot[1]} in ${p.city}</span><span>${p.name.split(' ')[0]} can accept it or suggest another time</span></span></div>`
    : '<div class="m-foot"><button type="button" class="m-btn pri" data-act="book">Book 15 min</button></div>';
  return `${head}
    <ol class="m-steps">${r.steps.map((t, i) => `<li><i>${i + 1}</i>${t}</li>`).join('')}</ol>
    <p class="m-note">${r.note}</p>
    ${foot}`;
}

function flagsBody(r, st) {
  const s = score(r, st);
  const lock = st.done ? ' disabled' : '';
  const rows = r.items.map((x, i) => {
    const on = st.picks.includes(i);
    const bad = st.done && on && !x[1];
    return `<label class="m-check${bad ? ' bad' : ''}"><input type="checkbox" name="flag" value="${i}"${on ? ' checked' : ''}${lock}><span>${x[0]}</span>${bad ? '<em>Not a red flag</em>' : ''}</label>`;
  }).join('');
  const miss = 5 - s.found;
  const sub = [s.wrong ? (s.wrong === 1 ? 'The item marked in red is not a red flag' : `The ${s.wrong} items marked in red are not red flags`) : '', miss ? `Still missing: ${miss} red flag${miss === 1 ? '' : 's'}` : ''].filter(Boolean).join('. ');
  const foot = !st.done ? '<div class="m-foot"><button type="button" class="m-btn pri" data-act="check">Check the file</button></div>'
    : st.won ? panel('ok', 'All 5 red flags found', '+100 pts are added to your score')
      : panel('info', `You found ${s.found} of 5 red flags`, sub) + '<div class="m-foot"><button type="button" class="m-btn pri" data-act="retry">Try again</button></div>';
  return `
    <p class="m-where">${r.where}</p>
    ${titleRow(r.title, true)}
    <p class="m-lead">${r.text}</p>
    <fieldset class="m-slots m-who"><legend>Client file</legend>${rows}</fieldset>
    <p class="m-note">${r.note}</p>
    ${foot}`;
}

function sprintBody(r, st) {
  const s = score(r, st);
  const lock = st.done ? ' disabled' : '';
  const rows = r.items.map((x, i) => {
    const bad = st.done && st.picks[i] !== x[2];
    const hint = !bad ? '' : st.won ? `<small>Correct: ${x[1][x[2]]}</small>` : `<small class="err">${st.picks[i] === undefined ? 'No answer' : 'Wrong answer'}</small>`;
    return `<label class="m-q${bad ? ' bad' : ''}"><b>${x[0]}</b><select data-q="${i}"${lock}${bad ? ' aria-invalid="true"' : ''}><option value="">Choose the meaning</option>${x[1].map((o, j) => `<option value="${j}"${st.picks[i] === j ? ' selected' : ''}>${o}</option>`).join('')}</select>${hint}</label>`;
  }).join('');
  const foot = !st.done ? '<div class="m-foot"><button type="button" class="m-btn pri" data-act="check">Check answers</button></div>'
    : st.won ? panel('ok', `${s.right} of ${r.items.length} correct`, '+100 pts are added to your score')
      : panel('info', `${s.right} of ${r.items.length} correct`, `You need ${r.pass} for the points. Fix the answers marked in red and try again`) + '<div class="m-foot"><button type="button" class="m-btn pri" data-act="retry">Try again</button></div>';
  return `
    <p class="m-where">${r.where}</p>
    ${titleRow(r.title, true)}
    <p class="m-lead">${r.text}</p>
    <div class="m-who">${rows}</div>
    <p class="m-note">${r.note}</p>
    ${foot}`;
}

function detailBody(key, st) {
  const d = DETAILS[key], ch = challengeOf(key), kind = kindOf(ch);
  const n = d.tasks.length;
  const ok = st.tasks.filter(s => s === 'approved').length;
  const all = n === 1 ? 'The task was' : n === 2 ? 'Both tasks were' : `All ${n} tasks were`;
  const tiles = kind === 'completed'
    ? [[`+${d.pts} pts`, 'Earned'], [d.time, 'Time needed'], [`${n} / ${n}`, 'Tasks approved']]
    : kind === 'active'
      ? [[`+${d.pts} pts`, 'Reward'], [`${ch.due} day${ch.due === 1 ? '' : 's'}`, 'Left to finish', ch.due <= 2 ? 'late' : ''], [`${ok} / ${n}`, 'Tasks approved']]
      : [[`+${d.pts} pts`, 'Reward'], [d.time, 'Time needed'], [`${d.days} days`, 'To finish once open']];
  const rows = d.tasks.map((t, i) => {
    const s = st.tasks[i];
    const right = s === 'approved' ? `<span class="m-state ok">${ICON.tick}Approved</span>`
      : s === 'waiting' ? '<span class="m-state">Waiting for<br>approval</span>'
        : s === 'todo' ? `<button type="button" class="m-mini" data-act="done" data-i="${i}">Mark as done</button>` : '';
    return `<li class="m-task${s === 'approved' ? ' ok' : ''}"><i>${s === 'approved' ? ICON.tick : i + 1}</i><span><b>${t[0]}</b><small>${t[1]}</small></span>${right}</li>`;
  }).join('');
  const foot = kind === 'completed' ? panel('ok', 'Challenge approved', `${all} approved by ${d.verifier}`)
    : kind === 'next' ? panel('lock', 'Next in line', 'Unlocks automatically when you finish one of your 2 active challenges')
      : kind === 'locked' ? panel('lock', `Number ${d.queue} in the queue`, `Unlocks after ${d.after} moves into an active slot`)
        : !st.tasks.includes('todo') ? panel('info', n === 1 ? 'Sent for approval' : 'All tasks sent for approval', `${d.verifier.charAt(0).toUpperCase() + d.verifier.slice(1)} approves each task, then the challenge is approved`)
          : panel('info', n === 1 ? 'Approved when the task is approved' : `Approved when all ${n} tasks are approved`, `Each task is approved by ${d.verifier}`);
  return `
    <p class="m-where">Floor ${ch.floor.slice(1)}, ${STAGES[ch.floor]}</p>
    ${titleRow(ch.title, false)}
    <p class="m-lead">${d.lead}</p>
    ${metaRow(tiles)}
    <p class="m-h">Tasks</p>
    <ol class="m-tasks${kind === 'active' ? ' live' : ''}">${rows}</ol>
    ${d.extra ? `<p class="m-h">${d.extra[0]}</p>${bullets(d.extra[1])}` : ''}
    <p class="m-help">Need help? <b>${d.help}</b></p>
    ${foot}`;
}

function clock(st) {
  const left = Math.max(0, Math.ceil((st.end - Date.now()) / 1000));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left`;
}

function chipText(st) {
  const r = ROOMS[mKey];
  if (!r) return { completed: 'Completed', active: 'In progress', next: 'Next in line', locked: 'Locked' }[kindOf(challengeOf(mKey))];
  if (!st.entered) return 'Optional';
  if (r.kind === 'coffee') return st.booked ? 'Invitation sent' : 'In progress';
  return st.won ? 'Completed' : st.done ? 'In progress' : clock(st);
}

function glue(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeValue = n.nodeValue.replace(/(^|\s)([aAI])\s+(?=\S)/g, '$1$2\u00a0');
}

function finish(st) {
  st.done = true;
  st.won = score(ROOMS[mKey], st).win;
  clearInterval(mTimer);
}

function fill(fade) {
  const st = mState[mKey], r = ROOMS[mKey];
  const body = modal.querySelector('.m-body');
  body.innerHTML = !r ? detailBody(mKey, st) : !st.entered ? teaserBody(r) : r.kind === 'coffee' ? coffeeBody(r, st) : r.kind === 'flags' ? flagsBody(r, st) : sprintBody(r, st);
  glue(body);
  const chip = modal.querySelector('.m-chip');
  chip.textContent = chipText(st);
  chip.dataset.status = challengeOf(mKey).status;
  if (fade) {
    body.classList.remove('m-fade');
    void body.offsetWidth;
    body.classList.add('m-fade');
  }
}

function runClock() {
  clearInterval(mTimer);
  const st = mState[mKey];
  mTimer = setInterval(() => {
    if (Date.now() >= st.end) {
      finish(st);
      fill(true);
      modal.querySelector('.m-sent').focus();
      return;
    }
    modal.querySelector('.m-chip').textContent = clock(st);
  }, 250);
}

const hero = $('#hero');
const ROOM_IMG = { green: 'assets/rooms/green.webp?v=2', red: 'assets/rooms/red.webp', dark: 'assets/rooms/dark.webp' };
const roomType = ch => ch && ch.status === 'mystery' ? 'red' : ch && (ch.status === 'active' || ch.check) ? 'green' : 'dark';
modal.classList.add('room');

function flyRect(key, opener) {
  const ch = challengeOf(key);
  const el = ch && ch.el && ch.el.getClientRects().length ? ch.el : opener;
  const r = el ? el.getBoundingClientRect() : null;
  if (r && r.width > 4 && r.height > 4) return r;
  const w = innerWidth * 0.12, h = w * 0.62;
  return { left: (innerWidth - w) / 2, top: (innerHeight - h) / 2, width: w, height: h };
}

let flyAnims = [], flyGeo = null;
const FLY_EASE = 'cubic-bezier(0.65, 0, 0.3, 1)';
function flyGeometry(r) {
  const W = innerWidth, H = innerHeight, v = viewport.getBoundingClientRect();
  const s0 = Math.max(r.width / W, r.height / H), S = 1 / s0;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const lx = cx - v.left, ly = cy - v.top;
  const ix = Math.max(0, (W - r.width / s0) / 2), iy = Math.max(0, (H - r.height / s0) / 2);
  return {
    out: 'translate(0px, 0px) scale(1)',
    near: `translate(${W / 2 - v.left - lx * S}px, ${H / 2 - v.top - ly * S}px) scale(${S})`,
    small: `translate(${cx - s0 * W / 2}px, ${cy - s0 * H / 2}px) scale(${s0})`,
    full: 'translate(0px, 0px) scale(1)',
    clip0: `inset(${iy}px ${ix}px round ${(6 / s0).toFixed(1)}px)`,
    clip1: 'inset(0px 0px round 0px)'
  };
}
function stopFly() { flyAnims.forEach(a => a.cancel()); flyAnims = []; viewport.style.willChange = ''; }
function fly(entering, done) {
  const scene = modal.querySelector('.r-scene'), g = flyGeo;
  stopFly();
  if (reduce || !scene || !g) { done && done(); return; }
  const dur = entering ? 1150 : 950;
  const opt = { duration: dur, easing: FLY_EASE, fill: 'forwards' };
  const b = entering ? [g.out, g.near] : [g.near, g.out];
  const t = entering ? [g.small, g.full] : [g.full, g.small];
  const c = entering ? [g.clip0, g.clip1] : [g.clip1, g.clip0];
  const o = entering
    ? [{ opacity: 0, offset: 0 }, { opacity: 0, offset: 0.08 }, { opacity: 1, offset: 0.5 }, { opacity: 1, offset: 1 }]
    : [{ opacity: 1, offset: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.92 }, { opacity: 0, offset: 1 }];
  viewport.style.willChange = 'transform';
  scene.style.transformOrigin = '0 0';
  viewport.style.transformOrigin = '0 0';
  flyAnims = [
    viewport.animate([{ transform: b[0] }, { transform: b[1] }], opt),
    scene.animate([{ transform: t[0], clipPath: c[0] }, { transform: t[1], clipPath: c[1] }], opt),
    scene.animate(o, { duration: dur, easing: 'linear', fill: 'forwards' })
  ];
  flyAnims[0].finished.then(() => done && done()).catch(() => {});
}

const BRIEF_RING = '<svg class="r-ring" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><path d="M18 14C80 6 200 5 284 13C293 34 292 66 283 86C196 94 92 95 16 88C8 64 9 36 18 14Z"/><path d="M26 11C110 4 220 8 290 18C296 42 290 70 278 90C190 97 80 93 12 83C6 58 10 30 30 12"/></svg>';
const BRIEF_ARROW = '<svg class="r-arrow" viewBox="0 0 40 24" aria-hidden="true"><path d="M2 13C12 11 24 12 36 12M27 4C31 7 34 10 37 12C33 14 30 17 27 21"/></svg>';

const nt = (x, y, t, r = 0, z = 15) => `<text x="${x}" y="${y}" font-size="${z}" transform="rotate(${r} ${x} ${y})">${t}</text>`;
const nbox = (x, y, w, h) => `<path d="M${x + 1} ${y}L${x + w} ${y + 1.5}L${x + w - 1} ${y + h}L${x - 0.5} ${y + h - 1}Z"/>`;
const narr = (x1, y, x2) => `<path d="M${x1} ${y}Q${(x1 + x2) / 2} ${y - 2} ${x2} ${y}M${x2 - 5} ${y - 4}L${x2} ${y}L${x2 - 5} ${y + 4}"/>`;
const ntick = (x, y) => `<path d="M${x} ${y}l3 4l7 -9"/>`;
const nr = svg => `<g class="nr">${svg}</g>`;
const NOTES = {
  green: [
    nr(nt(256, 20, 'Stuck? → Jonas (buddy)', 2)),
    nr(nt(256, 40, 'approvals → Elena', 1, 14)),
    nr(nt(256, 60, 'coffee w/ team: Fri', 2, 14)),
    nr('<path d="M254 66q30 4 92 0" opacity="0.6"/>'),
    nbox(14, 180, 9, 9), ntick(14, 186), nt(30, 189, 'read the brief', 0, 14),
    nbox(14, 200, 9, 9), ntick(14, 206), nt(30, 209, 'ask questions', 0, 14),
    nbox(14, 220, 9, 9), nt(30, 229, 'mark as done', 0, 14),
    nbox(14, 240, 9, 9), nt(30, 249, 'wait for ✓', 0, 14),
    '<path d="M160 246H240M164 246V226H178V246M186 246V214H200V246M208 246V196H222V246"/>',
    '<path d="M166 222L230 188M221 187L230 188L227 196"/>',
    nt(168, 184, 'pts', -4, 14),
    nr(nt(262, 200, 'pts land after approval!', 2, 14)),
    nr('<path d="M262 207q20 3 40 0t40 0t36 0" opacity="0.7"/>'),
    nr(nt(268, 236, '15 min a day > 2 h on Fri', -1, 13)),
    nr('<path d="M330 140c18 -6 46 -4 70 4" stroke-width="10" opacity="0.06"/>')
  ],
  red: [
    nr(nt(286, 16, 'guess what&apos;s inside:', 3, 14)),
    nr(nt(300, 36, 'a quiz?', -2, 14)), nr(nt(352, 40, 'a game?', 5, 14)),
    nr(nt(306, 60, 'a puzzle?', 1, 14)), nr(nt(368, 66, 'all 3?!', -6, 14)),
    nr('<ellipse cx="385" cy="61" rx="24" ry="11" transform="rotate(-6 385 61)" opacity="0.8"/>'),
    nt(14, 186, 'your slots:', -2, 14),
    '<path d="M16 198h22v20h-22zM18 200l18 16M36 200l-18 16"/><path d="M46 198h22v20h-22zM48 200l18 16M66 200l-18 16"/>',
    '<path d="M82 198h22v20h-22z" stroke-dasharray="3 3"/>', nt(80, 236, 'bonus', -3, 13),
    nt(116, 212, '← still free!', 0, 14),
    nt(206, 238, 'don&apos;t overthink it', -5, 15),
    nr(nt(298, 196, 'no spoilers!!', -3, 17)),
    nr('<path d="M296 204q34 -3 76 -6M298 209q30 -2 70 -5"/>'),
    nr('<circle cx="340" cy="232" r="8"/><path d="M348 232H384M372 232V241M380 232V239"/>'),
    '<path d="M240 140c22 -5 50 -3 80 5" stroke-width="10" opacity="0.06"/>'
  ]
};
function fitTitle() {
  const t = modal.querySelector('.r-title'), u = t && t.nextElementSibling;
  if (!u) return;
  const w = Math.min(t.getComputedTextLength() + 4, 400);
  u.setAttribute('d', `M12 ${u.dataset.y}q${w / 2} 3 ${w} -1`);
}
function boardTitle(t, room) {
  const z = Math.min(32, room / (t.length * 0.44)), w = Math.min(room, t.length * z * 0.44), y = 12 + z;
  return `<text class="r-title" x="12" y="${y.toFixed(1)}" font-size="${z.toFixed(1)}">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text><path data-y="${(y + 7).toFixed(1)}" d="M12 ${(y + 7).toFixed(1)}q${w / 2} 3 ${w} -1" stroke-width="2"/>`;
}
const notesOf = (type, title) => `<svg class="r-notes" viewBox="0 0 420 260" aria-hidden="true">${title ? boardTitle(title, NOTES[type] ? 228 : 390) : ''}${(NOTES[type] || []).join('')}</svg>`;

function placeRoom() {
  if (!modal.open) return;
  const W = innerWidth, H = innerHeight, k = Math.max(W / 1280, H / 800);
  const ox = Math.min(0, Math.max((W - 1280 * k) / 2, 16 - 197 * k, W - 1280 * k)), oy = (H - 800 * k) / 2;
  const img = modal.querySelector('.r-img');
  if (img) { img.style.backgroundSize = `${1280 * k}px ${800 * k}px`; img.style.backgroundPosition = `${ox}px ${oy}px`; }
  modal.style.setProperty('--k', k.toFixed(3));
  modal.style.setProperty('--ox', `${ox}px`);
  modal.style.setProperty('--oy', `${oy}px`);
  modal.style.setProperty('--wx', `${ox + 407 * k}px`);
  modal.style.setProperty('--wy', `${oy + 331 * k}px`);
  modal.style.setProperty('--px', `${ox + 1057 * k}px`);
  modal.style.setProperty('--py', `${oy + 318 * k}px`);
  modal.style.setProperty('--pk', (150 * k / 33).toFixed(3));
}
addEventListener('resize', placeRoom);

function openModal(key, opener) {
  mKey = key;
  mOpener = opener || null;
  const st = stateOf(key);
  const type = roomType(challengeOf(key));
  stopFly();
  modal.classList.remove('brief', 'out');
  modal.dataset.room = type;
  modal.innerHTML = `
    <div class="r-scene">
      <div class="r-img" style="background-image:url(${ROOM_IMG[type]})"></div>
      ${notesOf(type, (challengeOf(key) || {}).title || '')}
      ${type === 'red' ? '<span class="extra r-pts" aria-hidden="true"><b>EXTRA</b><i>100</i><em>pts</em></span>' : ''}
      <button type="button" class="r-brief" data-act="brief">${BRIEF_RING}<span>Open the brief</span>${BRIEF_ARROW}</button>
    </div>
    <div class="r-dim" data-act="unbrief"></div>
    <div class="r-board">
      <div class="m-top"><span class="m-chip"></span><button type="button" class="m-close" data-act="unbrief" aria-label="Close">${ICON.close}</button></div>
      <div class="m-body"></div>
    </div>
    <button type="button" class="r-exit" data-act="close">${ICON.exit}<span>Back to building</span></button>`;
  if (st.end && !st.done && Date.now() >= st.end) finish(st);
  fill(false);
  if (st.end && !st.done) runClock();
  flyGeo = flyGeometry(flyRect(key, opener));
  hero.classList.add('flying');
  modal.showModal();
  placeRoom();
  fitTitle();
  if (document.fonts) document.fonts.ready.then(fitTitle);
  modal.querySelector('.r-brief').focus({ preventScroll: true });
  fly(true);
  modal.classList.add('in');
}

function brief(open) {
  modal.classList.toggle('brief', open);
  const t = modal.querySelector(open ? '#m-title' : '.r-brief');
  if (t) t.focus({ preventScroll: true });
}

function closeModal() {
  if (!modal.open || modal.classList.contains('out')) return;
  modal.classList.remove('brief');
  modal.classList.add('out');
  stopFly();
  flyGeo = flyGeometry(flyRect(mKey, mOpener));
  hero.classList.remove('flying');
  fly(false, () => {
    modal.close();
    modal.classList.remove('in', 'out');
    stopFly();
  });
}

modal.addEventListener('click', e => {
  if (e.target === modal) { closeModal(); return; }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const st = mState[mKey], r = ROOMS[mKey];
  const act = b.dataset.act;
  if (act === 'close') { closeModal(); return; }
  if (act === 'brief' || act === 'unbrief') { brief(act === 'brief'); return; }
  if (act === 'enter') {
    st.entered = true;
    if (r.time) { st.end = Date.now() + r.time * 1000; runClock(); }
  }
  if (act === 'book') { st.picking = true; st.slot = 0; }
  if (act === 'back') st.picking = false;
  if (act === 'send') { st.picking = false; st.booked = true; }
  if (act === 'check') finish(st);
  if (act === 'retry') { st.done = false; st.end = Date.now() + r.time * 1000; runClock(); }
  if (act === 'done') st.tasks[+b.dataset.i] = 'waiting';
  fill(true);
  modal.querySelector(['send', 'check', 'done'].includes(act) ? '.m-sent' : act === 'book' ? '.m-slot input:checked' : '#m-title').focus();
});
modal.addEventListener('change', e => {
  const st = mState[mKey], t = e.target;
  if (t.name === 'slot') st.slot = +t.value;
  if (t.name === 'match') st.match = +t.value;
  if (t.name === 'flag') st.picks = [...modal.querySelectorAll('input[name="flag"]:checked')].map(x => +x.value);
  if (t.dataset.q) st.picks[+t.dataset.q] = t.value === '' ? undefined : +t.value;
});
modal.addEventListener('cancel', e => { e.preventDefault(); if (modal.classList.contains('brief')) brief(false); else closeModal(); });
modal.addEventListener('close', () => {
  stopFly();
  hero.classList.remove('flying');
  modal.classList.remove('in', 'out', 'brief');
  clearInterval(mTimer);
  if (mOpener && mOpener.isConnected) mOpener.focus({ preventScroll: true });
  releaseFloor();
});

let floorNow = null, floorTimer = 0;
function setFloor(f) {
  clearTimeout(floorTimer);
  floorNow = f;
  root.style.setProperty('--lift-y', ((f ? FLOORS[f][1] : GROUND_Y) - OY) + 'px');
  document.querySelectorAll('.band').forEach(b => b.classList.toggle('on', b.dataset.floor === f));
  for (const ch of CHALLENGES) if (ch.plaque) ch.plaque.classList.toggle('on', ch.floor === f);
  if (f) document.querySelectorAll('.c-floor').forEach(el => { el.innerHTML = floorHTML(f); });
  document.querySelectorAll('.card').forEach(c => c.classList.toggle('floor-on', !!f));
}
function releaseFloor() {
  clearTimeout(floorTimer);
  if (modal.open) return;
  floorTimer = setTimeout(() => setFloor(null), 250);
}

const floorsHost = $('#floors');
floorsHost.addEventListener('pointerover', e => {
  if (dragging) return;
  const t = e.target.closest('[data-floor]');
  if (t) setFloor(t.dataset.floor);
  else if (floorNow) releaseFloor();
});
floorsHost.addEventListener('pointerleave', releaseFloor);
floorsHost.addEventListener('focusin', e => { const t = e.target.closest('[data-floor]'); if (t) setFloor(t.dataset.floor); });
floorsHost.addEventListener('focusout', releaseFloor);
floorsHost.addEventListener('click', e => {
  const t = e.target.closest('.badge');
  if (!t) return;
  setFloor(t.dataset.floor);
  const ch = CHALLENGES.find(c => c.el === t);
  if (ch && ch.room) openModal(ch.room, t);
});

card.addEventListener('pointerover', e => {
  const t = e.target.closest('.c-task');
  if (t) setFloor(t.dataset.floor);
});
card.addEventListener('pointerout', e => {
  if (e.target.closest('.c-task') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.c-task'))) releaseFloor();
});

const viewport = $('#viewport'), pivot = $('#pivot'), world = $('#world'), sky = $('#sky'), fg = $('#fg'), contact = $('#contact');
const faces = { onboarding: $('#face-onboarding'), profile: $('#face-profile'), leaderboard: $('#face-leaderboard') };
const tabs = [...document.querySelectorAll('.tab')];
const sheet = $('#sheet');

let theta = reduce || INTRO ? 0 : -20, vel = 0, target = 0, view = 'onboarding', dragging = false;
let isMobile = false, scale = 1, sheetMode = null;

function setView(name, focusTab) {
  view = name;
  target = VIEWS[name];
  tabs.forEach(t => {
    const on = t.dataset.view === name;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    if (on && focusTab) t.focus();
  });
  for (const [k, el] of Object.entries(faces)) {
    el.inert = k !== name;
    el.setAttribute('aria-hidden', k !== name);
  }
  renderSheet();
  if (isMobile && scrollY > 0) scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

tabs.forEach(t => t.addEventListener('click', () => setView(t.dataset.view)));
$('#tabs').addEventListener('keydown', e => {
  const i = ORDER.indexOf(view);
  let n = null;
  if (e.key === 'ArrowRight') n = Math.min(2, i + 1);
  if (e.key === 'ArrowLeft') n = Math.max(0, i - 1);
  if (e.key === 'Home') n = 0;
  if (e.key === 'End') n = 2;
  if (n !== null) { e.preventDefault(); setView(ORDER[n], true); }
});

function applyTheme(t) {
  root.dataset.theme = t;
  document.querySelectorAll('[data-img]').forEach(i => { i.src = themeDir() + i.dataset.img; });
  document.querySelectorAll('.seam').forEach(i => { i.src = themeDir() + 'seam.webp'; });
  document.querySelectorAll('.c-theme').forEach(b => { b.outerHTML = themeButton(); });
  sampleColors();
}

async function setTheme(t, save) {
  if (save) { try { localStorage.setItem('90days-theme', t); } catch (err) {} }
  if (t === root.dataset.theme) return;
  const dir = t === 'dark' ? 'assets/night/' : 'assets/';
  await Promise.all(['front.webp', 'side.webp', 'land.webp', 'gradient.webp'].map(n => loadImg(dir + n)));
  const focus = document.activeElement && document.activeElement.classList.contains('c-theme');
  const swap = () => {
    applyTheme(t);
    if (focus) { const b = (isMobile ? sheet : card).querySelector('.c-theme'); if (b) b.focus(); }
  };
  if (!reduce && document.startViewTransition) document.startViewTransition(swap);
  else swap();
}

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
  let saved = null;
  try { saved = localStorage.getItem('90days-theme'); } catch (err) {}
  if (!saved) setTheme(e.matches ? 'dark' : 'light', false);
});

document.addEventListener('click', e => {
  if (e.target.closest('.c-theme')) { setTheme(dark() ? 'light' : 'dark', true); return; }
  const go = e.target.closest('[data-go]');
  if (go) { setView(go.dataset.go); return; }
  const bell = e.target.closest('.c-bell');
  const anyPop = [...document.querySelectorAll('.c-pop')];
  if (bell) {
    const pop = bell.closest('.card').querySelector('.c-pop');
    const open = pop.hidden;
    anyPop.forEach(p => { p.hidden = true; });
    document.querySelectorAll('.c-bell').forEach(b => b.setAttribute('aria-expanded', 'false'));
    pop.hidden = !open;
    bell.setAttribute('aria-expanded', open);
    if (open) document.querySelectorAll('.c-bell').forEach(b => { b.classList.add('read'); b.setAttribute('aria-label', 'Notifications'); });
    return;
  }
  if (!e.target.closest('.c-pop')) {
    anyPop.forEach(p => { p.hidden = true; });
    document.querySelectorAll('.c-bell').forEach(b => b.setAttribute('aria-expanded', 'false'));
  }
  const row = e.target.closest('.c-task, .fl-row .ch');
  if (row && row.dataset.floor) setFloor(row.dataset.floor);
  if (row && row.dataset.room) openModal(row.dataset.room, row);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.c-pop').forEach(p => { p.hidden = true; });
    document.querySelectorAll('.c-bell').forEach(b => b.setAttribute('aria-expanded', 'false'));
  }
});

function renderSheet() {
  if (!isMobile) { sheet.innerHTML = ''; return; }
  if (view === 'profile') sheet.innerHTML = `<div class="panel profile">${profileHTML()}</div>`;
  else if (view === 'leaderboard') sheet.innerHTML = `<div class="panel board">${boardHTML()}</div>`;
  else {
    sheet.innerHTML = `${floorListHTML()}<aside class="card" aria-label="Your progress">${cardHTML()}</aside>`;
    setFloor(floorNow);
  }
  snapTicks();
}

let drag = null, suppressClick = false;
viewport.addEventListener('pointerdown', e => {
  if (e.button !== 0 || e.target.closest('.card')) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t0: theta, last: e.clientX, lt: performance.now(), v: 0, active: false };
});
window.addEventListener('pointermove', e => {
  pointerParallax(e);
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.active) {
    if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) {
      if (Math.abs(dy) > 10) drag = null;
      return;
    }
    drag.active = true;
    dragging = true;
    viewport.classList.add('dragging');
    try { viewport.setPointerCapture(e.pointerId); } catch (err) {}
    clearTimeout(floorTimer);
    setFloor(null);
  }
  const per = 430 * (isMobile ? scale * 0.75 : scale);
  const raw = Math.max(-90, Math.min(90, drag.t0 + dx / per * 90));
  const now = performance.now(), dt = Math.max(8, now - drag.lt);
  drag.v = 0.7 * drag.v + 0.3 * ((e.clientX - drag.last) / per * 90 / dt * 1000);
  drag.last = e.clientX; drag.lt = now;
  theta = raw; vel = 0;
});
function endDrag(e) {
  if (!drag || (e && e.pointerId !== drag.id)) return;
  if (drag.active) {
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);
    const proj = theta + Math.max(-260, Math.min(260, drag.v)) * 0.22;
    const pick = ORDER.reduce((best, k) => Math.abs(VIEWS[k] - proj) < Math.abs(VIEWS[best] - proj) ? k : best, 'onboarding');
    vel = drag.v * 0.5;
    setView(pick);
  }
  dragging = false;
  viewport.classList.remove('dragging');
  drag = null;
}
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
viewport.addEventListener('click', e => { if (suppressClick) { e.stopPropagation(); e.preventDefault(); } }, true);

let pTarget = { x: 0, y: 0 }, pNow = { x: 0, y: 0 }, lastPointer = 0;
function pointerParallax(e) {
  if (e.pointerType !== 'mouse') return;
  pTarget.x = (e.clientX / innerWidth) * 2 - 1;
  pTarget.y = (e.clientY / innerHeight) * 2 - 1;
  lastPointer = performance.now();
}
document.addEventListener('pointerleave', () => { pTarget.x = 0; pTarget.y = 0; });

function layout() {
  const vw = innerWidth, vh = innerHeight;
  isMobile = vw < 760 || vw / vh < 0.9;
  root.classList.toggle('mobile', isMobile);
  let s, tx, ty;
  if (isMobile) {
    const x0 = 252, x1 = 1092, y0 = 8, y1 = 734;
    s = vw / (x1 - x0);
    const h = Math.round((y1 - y0) * s);
    root.style.setProperty('--vh-stage', h + 'px');
    tx = -x0 * s;
    ty = -y0 * s;
  } else {
    const tb = $('#tabs').getBoundingClientRect();
    const room = tb.height ? tb.top - 4 : vh;
    s = Math.max(vw / 1344, vh / 756);
    s = Math.min(s, vw / 990, vh / 724, room / (ENTRY_Y - SKY_Y));
    s = Math.max(s, Math.min(vh / 788, vw / 990));
    const visW = vw / s, visH = vh / s;
    let left = 672 - visW / 2;
    if (visW < 1344) left = Math.max(left, 1232 - visW);
    tx = -left * s;
    let top = Math.max(visH >= 756 ? -(visH - 756) * 0.62 : (756 - visH) * 0.45, ENTRY_Y - room / s);
    top = visH <= 788 ? Math.min(Math.max(top, -16), 772 - visH) : 772 - visH;
    ty = -top * s;
  }
  scale = s;
  root.style.setProperty('--s', s);
  root.style.setProperty('--tx', tx + 'px');
  root.style.setProperty('--ty', ty + 'px');
  if (sheetMode !== isMobile) {
    sheetMode = isMobile;
    renderSheet();
  }
  snapTicks();
}

function snapTicks() {
  document.querySelectorAll('.bar.ticks').forEach(bar => {
    const k = (bar.closest('.face') ? scale : 1) * (devicePixelRatio || 1);
    const w = bar.offsetWidth;
    if (!w) return;
    const px = Math.max(1, Math.round(k)) / k;
    bar.querySelectorAll('b').forEach((b, i) => {
      b.style.width = px + 'px';
      b.style.left = Math.round((i === 2 ? w - px : w * (i + 1) / 3) * k) / k + 'px';
    });
  });
}

let shadeEls = {
  onboarding: faces.onboarding.querySelector('.shade'), profile: faces.profile.querySelector('.shade'), leaderboard: faces.leaderboard.querySelector('.shade')
};
let glintEls = {
  onboarding: faces.onboarding.querySelector('.glint'), profile: faces.profile.querySelector('.glint'), leaderboard: faces.leaderboard.querySelector('.glint')
};
const NORMAL = { onboarding: 0, profile: -90, leaderboard: 90 };
const pill = $('.tab-pill');

let lastTheta = null;
function applyTheta() {
  if (lastTheta !== null && Math.abs(theta - lastTheta) < 0.005) return;
  lastTheta = theta;
  pivot.style.transform = `translateZ(${-D}px) rotateY(${theta.toFixed(3)}deg)`;
  for (const k of ORDER) {
    const a = (NORMAL[k] + theta) * Math.PI / 180;
    const facing = Math.cos(a);
    shadeEls[k].style.opacity = Math.max(0, Math.min(0.62, (1 - facing) * 0.62)).toFixed(3);
    const g = Math.abs(Math.sin(2 * a));
    glintEls[k].style.opacity = facing > 0 ? (g * 0.9).toFixed(3) : 0;
    const pos = 0.455 - Math.sin(a) * 0.4;
    glintEls[k].style.backgroundPosition = `${(pos * 100).toFixed(2)}% 0`;
  }
  contact.style.opacity = (Math.abs(Math.sin(theta * Math.PI / 90)) * 0.8).toFixed(3);
  const pv = Math.max(0, Math.min(2, 1 - theta / 90));
  pill.style.setProperty('--pill', pv.toFixed(4));
  const lit = Math.round(pv);
  tabs.forEach((t, i) => t.classList.toggle('lit', i === lit));
}

let prev = performance.now(), t0 = prev;
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  if (!dragging) {
    const k = 64, c = 2 * Math.sqrt(k) * 1.05;
    const acc = k * (target - theta) - c * vel;
    vel += acc * dt;
    theta += vel * dt;
    if (theta > 90 || theta < -90) { theta = Math.max(-90, Math.min(90, theta)); vel = 0; }
    if (Math.abs(target - theta) < 0.01 && Math.abs(vel) < 0.01) { theta = target; vel = 0; }
  }
  applyTheta();

  if (!finePointer || now - lastPointer > 6000) {
    const t = (now - t0) / 1000;
    pTarget.x = reduce ? 0 : Math.sin(t * 0.21) * 0.35;
    pTarget.y = reduce ? 0 : Math.sin(t * 0.17 + 1) * 0.18;
  }
  pNow.x += (pTarget.x - pNow.x) * Math.min(1, dt * 3);
  pNow.y += (pTarget.y - pNow.y) * Math.min(1, dt * 3);
  const px = reduce ? 0 : pNow.x, py = reduce ? 0 : pNow.y;
  sky.style.transform = `translate3d(${(-px * 6).toFixed(2)}px, ${(-py * 4).toFixed(2)}px, 0)`;
  world.style.transform = `translate3d(${(-px * 16).toFixed(2)}px, ${(-py * 7).toFixed(2)}px, 0)`;
  fg.style.transform = `translate3d(${(-px * 7).toFixed(2)}px, ${(-py * 2).toFixed(2)}px, 0)`;
  root.style.setProperty('--pox', (672 + px * 70).toFixed(1) + 'px');
  root.style.setProperty('--poy', (440 + py * 36).toFixed(1) + 'px');
  requestAnimationFrame(frame);
}

const loadImg = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });

async function sampleColors() {
  try {
    const [g, l] = await Promise.all([loadImg(themeDir() + 'gradient.webp'), loadImg(themeDir() + 'land.webp')]);
    if (!g || !l) return;
    const c = document.createElement('canvas');
    c.width = 8; c.height = 8;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(g, 0, 0, 1, 1, 0, 0, 1, 1);
    const top = x.getImageData(0, 0, 1, 1).data;
    x.clearRect(0, 0, 8, 8);
    x.drawImage(l, 0, l.naturalHeight - 4, l.naturalWidth, 4, 0, 0, 8, 1);
    const d = x.getImageData(0, 0, 8, 1).data;
    let r = 0, gg = 0, b = 0;
    for (let i = 0; i < 8; i++) { r += d[i * 4]; gg += d[i * 4 + 1]; b += d[i * 4 + 2]; }
    root.style.setProperty('--sky-top', `rgb(${top[0]},${top[1]},${top[2]})`);
    root.style.setProperty('--ground', `rgb(${Math.round(r / 8)},${Math.round(gg / 8)},${Math.round(b / 8)})`);
  } catch (err) {}
}

addEventListener('resize', layout);
layout();
const startView = new URLSearchParams(location.search).get('view');
setView(VIEWS[startView] !== undefined ? startView : 'onboarding');
setFloor(null);
applyTheta();

function prepIntro() {
  if (!INTRO) return;
  root.classList.add('intro');
  for (const ch of CHALLENGES) {
    const d = 1.75 + Math.random() * 0.9;
    ch.el.style.setProperty('--bd', d.toFixed(2) + 's');
    if (ch.plaque) ch.plaque.style.setProperty('--bd', (d + 0.22).toFixed(2) + 's');
  }
  const seam = new Image();
  seam.className = 'seam'; seam.alt = ''; seam.draggable = false; seam.src = themeDir() + 'seam.webp';
  $('.land').after(seam);
  document.querySelectorAll('.card').forEach(c => [...c.children].forEach((el, i) => el.style.setProperty('--i', i)));
  document.querySelectorAll('.sheet .fl-row').forEach((el, i) => el.style.setProperty('--i', i));
  document.querySelectorAll('.card .num, .card .c-stat b').forEach(el => { el.dataset.to = el.textContent; el.textContent = '0'; });
}

function runIntro() {
  if (!INTRO) return;
  root.classList.add('intro-run');
  try { localStorage.setItem('90days-intro', '1'); } catch (err) {}
  const cd = parseFloat(getComputedStyle(root).getPropertyValue('--cd')) || 1.6;
  setTimeout(() => {
    const start = performance.now();
    const step = now => {
      const p = Math.min(1, (now - start) / 1100), e = 1 - Math.pow(1 - p, 3);
      document.querySelectorAll('.card [data-to]').forEach(el => { el.textContent = Math.round(+el.dataset.to * e); });
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, (cd + 0.35) * 1000);
  setTimeout(() => {
    root.classList.remove('intro', 'intro-run');
    document.querySelectorAll('.seam').forEach(v => v.remove());
  }, 4300);
}

prepIntro();
Promise.race([
  Promise.all([sampleColors(), loadImg(themeDir() + 'front.webp'), loadImg(themeDir() + 'side.webp'), INTRO ? loadImg(themeDir() + 'seam.webp') : 0]),
  new Promise(r => setTimeout(r, 3000))
]).then(() => {
  root.classList.add('ready');
  runIntro();
  prev = performance.now();
  requestAnimationFrame(frame);
  const warm = () => {
    Object.values(ROOM_IMG).forEach(src => loadImg(src));
    if (document.fonts) ['400 48px "Caveat Brush"', '500 16px "Caveat"', '700 16px "Caveat"'].forEach(f => document.fonts.load(f));
  };
  setTimeout(() => 'requestIdleCallback' in window ? requestIdleCallback(warm, { timeout: 2000 }) : warm(), 1200);
  const deep = new URLSearchParams(location.search).get('room');
  if (deep && challengeOf(deep)) setTimeout(() => openModal(deep), INTRO ? 4400 : 700);
});
