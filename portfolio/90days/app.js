const FLOORS = { F8: [137, 191], F7: [207, 253], F6: [269, 315], F5: [331, 377], F4: [393, 439], F3: [454, 501], F2: [515, 563], F1: [576, 622] };
const BAYS = { A: [324, 438], B: [449, 576], C: [578, 740], D: [742, 929], E: [947, 1011] };
const BAY_OVERRIDE = { F1C: [577, 740] };
const OX = 293, OY = 107, HOME = 'F4', GROUND_Y = 690;

const STAGES = {
  F1: 'Welcome', F2: 'First steps', F3: 'Know the bank', F4: 'Your team',
  F5: 'Compliance', F6: 'Clients and products', F7: 'Banking basics', F8: 'Review and feedback'
};

const CHALLENGES = [
  { floor: 'F1', bay: 'A', status: 'active', title: 'Discovery Learning', due: 5, steps: 3, done: 1 },
  { floor: 'F1', bay: 'C', status: 'active', check: true, title: 'Welcome pack' },
  { floor: 'F2', bay: 'B', status: 'active', check: true, title: 'Systems access' },
  { floor: 'F3', bay: 'D', status: 'active', title: 'Introductory email', due: 2, steps: 1, done: 0 },
  { floor: 'F4', bay: 'C', status: 'mystery', title: 'Mystery Room', sub: 'Join and earn extra points', extra: true, room: 'F4' },
  { floor: 'F4', bay: 'D', status: 'locked', title: 'CFO Induction', next: true },
  { floor: 'F5', bay: 'A', status: 'locked', title: 'Mandatory training' },
  { floor: 'F5', bay: 'C', status: 'locked', title: 'Meet the team' },
  { floor: 'F6', bay: 'B', status: 'mystery', title: 'Mystery Room', sub: 'Bold enough to enter a dark room?', extra: true, extraAt: [-12, -3], textShift: -11 },
  { floor: 'F7', bay: 'A', status: 'locked', title: 'Banking 1-01' },
  { floor: 'F7', bay: 'D', status: 'mystery', title: 'Mystery Room', sub: 'Bold enough to enter a dark room?', extra: true },
  { floor: 'F8', bay: 'C', status: 'locked', title: 'Feedback Session with your buddy' },
  { floor: 'F8', bay: 'D', status: 'locked', title: 'Sign up on Spark' }
];

const USER = { first: 'Alex M.', last: 'Kowalsky', initials: 'AK', level: 'Level 1', points: 650, daysLeft: 23, activeTasks: 3, rank: 25 };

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
  { floor: 'F4', rank: 25, name: 'Alex M. Kowalsky', team: 'Finance', pts: 650, me: true },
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

const center = f => (FLOORS[f][0] + FLOORS[f][1]) / 2;
const ord = n => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return s[(v - 20) % 10] || s[v] || s[0]; };
const fmt = n => n.toLocaleString('en-US');
const statusText = ch => ch.check ? 'Completed' : ch.status === 'active' ? 'In progress' : ch.status === 'mystery' ? 'Extra 100 pts' : ch.next ? 'Next in line' : 'Locked';
const dueText = d => d < 0 ? `Overdue by ${-d} ${-d === 1 ? 'day' : 'days'}` : d === 0 ? 'Due today' : `Due in ${d} ${d === 1 ? 'day' : 'days'}`;
const initials = n => n.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).map(w => w[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join('');

const ICON = {
  check: '<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle r="9" fill="none" stroke="#fff" stroke-width="1.4"/><path d="M-4.2 0.2 L-1.2 3.2 L4.4 -3.2" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  group: '<svg viewBox="-8.5 -6.4 17 11" aria-hidden="true"><g fill="#767676"><circle cx="-5.2" cy="-2.8" r="1.9"/><circle cx="5.2" cy="-2.8" r="1.9"/><path d="M-8.3 4.1A3.1 3.1 0 0 1 -2.1 4.1Z"/><path d="M2.1 4.1A3.1 3.1 0 0 1 8.3 4.1Z"/></g><path d="M-4.6 4.9A4.6 4.6 0 0 1 4.6 4.9Z" fill="#fff"/><g fill="#333"><circle cy="-3.1" r="2.5"/><path d="M-4.1 4.9A4.1 4.1 0 0 1 4.1 4.9Z"/></g></svg>',
  bell: '<svg viewBox="-14 -14 28 28" aria-hidden="true"><g fill="none" stroke="#333" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"><path d="M-5.6 3.6 L-4.4 2.2 L-4.4 -1.4 C-4.4 -4.5 -2.4 -6 0 -6 C2.4 -6 4.4 -4.5 4.4 -1.4 L4.4 2.2 L5.6 3.6 Z"/><path d="M-1.59 5.06 A1.6 1.6 0 0 0 1.59 5.06"/><path d="M0 -6 L0 -7.3"/></g></svg>',
  logout: '<svg viewBox="0 0 14 14" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 2.2H11a.8.8 0 0 1 .8.8v8a.8.8 0 0 1-.8.8H8.5"/><path d="M5.6 4.2 2.8 7l2.8 2.8M2.9 7h6.4"/></g></svg>',
  chat: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.2 3.4c0-.9.7-1.6 1.6-1.6h6.4c.9 0 1.6.7 1.6 1.6v4.4c0 .9-.7 1.6-1.6 1.6H6.3L3.6 11.8V9.4h0c-.8-.1-1.4-.8-1.4-1.6Z" fill="none" stroke="#333" stroke-width="1.2" stroke-linejoin="round"/></svg>',
  star: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1.2 6.1 3.6 8.7 3.9 6.8 5.6 7.3 8.2 5 6.9 2.7 8.2 3.2 5.6 1.3 3.9 3.9 3.6Z" fill="#fff"/></svg>',
  mail: '<svg viewBox="0 0 10 10" aria-hidden="true"><rect x="1.4" y="2.6" width="7.2" height="5" rx="0.8" fill="none" stroke="#fff" stroke-width="1"/><path d="M1.8 3.1 5 5.4 8.2 3.1" fill="none" stroke="#fff" stroke-width="1" stroke-linejoin="round"/></svg>',
  key: '<svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="3.4" cy="5" r="1.8" fill="none" stroke="#fff" stroke-width="1.1"/><path d="M5.2 5H8.8M7.6 5V6.6M8.8 5V6.2" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/></svg>',
  close: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 3.5 10.5 10.5M10.5 3.5 3.5 10.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  tick: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7.4 5.8 10.2 11 4.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cup: '<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#333" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 13h15v6a6 6 0 0 1-6 6h-3a6 6 0 0 1-6-6Z"/><path d="M22 15h1.6a2.9 2.9 0 0 1 0 5.8H21.4"/><path d="M5.5 28h20"/><path d="M12 5.5c-1.2 1.4 1.2 2.6 0 4.2M16.5 5.5c-1.2 1.4 1.2 2.6 0 4.2"/></g></svg>',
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
    el.className = 'badge';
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
  <div class="c-ava" aria-hidden="true">${USER.initials}</div>
  <div class="c-icons">
    <button class="c-rank" type="button" data-go="leaderboard" aria-label="Leaderboard position ${USER.rank}${ord(USER.rank)}">${ICON.group}${USER.rank}<sup>${ord(USER.rank)}</sup></button>
    <button class="c-bell" type="button" aria-label="Notifications, 3 new" aria-expanded="false">${ICON.bell}<b>3</b></button>
  </div>
  <p class="c-name">${USER.first}<br>${USER.last}<span>${USER.level}</span></p>
  <div class="c-gauge" aria-label="${USER.points} points">
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <path d="M28.13 98.53 A50 50 0 1 1 91.87 98.53" fill="none" stroke="#d7d8d6" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M60 10 A50 50 0 0 1 109.78 64.71" fill="none" stroke="#db0011" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="109.78" cy="64.71" r="4" fill="#db0011"/>
    </svg>
    <span class="num">${USER.points}</span><span class="lbl">pts</span>
  </div>
  <div class="c-floor" aria-live="polite"></div>
  <div class="c-stat a"><b>${USER.daysLeft}</b><span>Days Left</span></div>
  <div class="c-div"></div>
  <div class="c-stat b"><b>${USER.activeTasks}</b><span>Active Tasks</span></div>
  <div class="c-act">
    <p class="c-h">Active now<span>${CHALLENGES.filter(c => c.status === 'active' && !c.check).length} / 2</span></p>
    ${CHALLENGES.filter(c => c.status === 'active' && !c.check).map(c => `<button type="button" class="c-task" data-floor="${c.floor}"><i aria-hidden="true"></i><span><b>${c.title}</b><em class="${c.due < 0 ? 'late' : c.due <= 2 ? 'soon' : ''}">${dueText(c.due)}</em></span><small aria-label="${c.done} of ${c.steps} steps done">${c.done}/${c.steps}</small></button>`).join('')}
  </div>
  <div class="c-team">
    <p class="c-h">Your buddies</p>
    ${PEOPLE.map(p => `<div class="c-person"><span class="pa" aria-hidden="true">${p.initials}</span><span class="pn"><b>${p.name}</b><em>${p.role}</em></span><button type="button" class="c-chat" aria-label="Chat with ${p.name}">${ICON.chat}</button></div>`).join('')}
  </div>
  <button class="c-btn" type="button" data-go="profile">My profile</button>
  <button class="c-out" type="button">${ICON.logout}Log out</button>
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
    ['Optional challenges', '<b>0 <small>/ 3</small></b>', `<div class="bar"><i style="width:${pct(0, 3)}%"></i></div>`],
    ['Earned extra points', '<b>0</b>', ''],
    ['Position on leaderboard', `<b>${USER.rank}${ord(USER.rank)}</b>`, ''],
    ['Last 5 days', '', '<div class="spark" aria-label="Points in the last 5 days"><i style="height:6px"></i><i style="height:10px"></i><i style="height:7px"></i><i style="height:14px"></i><i style="height:12px"></i></div>']
  ];
  const tiles = [[USER.points, 'Points'], [3, 'Badges'], [2, 'Challenges'], [5, 'Tasks'], [USER.activeTasks, 'Active tasks']];
  return `
  <div class="lv-head"><h2>${USER.level}</h2><span>${USER.daysLeft} days left</span></div>
  <div class="bar lv-bar"><i style="width:36%"></i></div>
  <div class="who">
    <div class="ava" aria-hidden="true">${USER.initials}<span class="pts">${USER.points}<small>pts</small></span></div>
    <div><h3>${USER.first} ${USER.last}</h3>
      <div class="chips"><span class="chip">Newjoiner</span><span class="chip">${ICON.group}${USER.rank}${ord(USER.rank)} place</span><span class="chip">Floor ${HOME.slice(1)}</span></div>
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
    return `<div class="brow${r.lead ? ' lead' : ''}${r.me ? ' me' : ''}" style="top:${y}px"><span class="rk">${rk}</span><span class="av" aria-hidden="true">${initials(r.name)}</span><span class="nm">${r.name}${tag}<small>${sub}</small></span><span class="pt">${fmt(r.pts)}<small>pts</small></span></div>`;
  });
  const gapY = (FLOORS.F8[1] + FLOORS.F7[0]) / 2 - OY - top;
  rows.splice(1, 0, `<div class="gap" style="top:${gapY}px">20 more climbers between</div>`);
  return `<div class="bh"><h2>Leaderboard</h2></div>${rows.join('')}`;
}

function floorListHTML() {
  return `<div class="floor-list">${Object.keys(FLOORS).map(f => {
    const chs = CHALLENGES.filter(c => c.floor === f).map(c => `<span class="ch" data-status="${c.status}">${c.check ? 'Done: ' + c.title : c.title}</span>`).join('');
    return `<button type="button" class="fl-row" data-floor="${f}"><span class="fn">${f.slice(1)}<small>floor</small></span><span><span class="st">${STAGES[f]}</span><span class="chs">${chs}</span></span></button>`;
  }).join('')}</div>`;
}

const card = $('#card');
card.innerHTML = cardHTML();
$('#profile').innerHTML = profileHTML();
$('#board').innerHTML = boardHTML();
buildFront();

const ROOMS = {
  F4: {
    where: 'Floor 4, Your team',
    teaser: 'Join and earn extra points. What is inside stays a surprise until you step in.',
    meta: [['+100 pts', 'Reward'], ['15 min', 'Time needed'], ['7 days', 'To finish']],
    rules: ['Optional, so it does not take one of your 2 active slots', 'Once you enter, the task stays open for 7 days', 'Points are added when the task is confirmed'],
    icon: 'cup',
    title: 'Coffee roulette',
    text: 'Two colleagues from other countries and business lines are up for a 15-minute virtual coffee. Pick one and find out how their work connects to yours.',
    people: [
      { name: 'Mei Tanaka', initials: 'MT', team: 'Treasury, Singapore', langs: 'Speaks English and Japanese', zone: '7 hours ahead of you', city: 'Singapore', slots: [['9:00', '16:00'], ['8:30', '15:30'], ['10:00', '17:00']] },
      { name: 'Rafael Costa', initials: 'RC', team: 'Trade Finance, São Paulo', langs: 'Speaks English and Portuguese', zone: '4 hours behind you', city: 'São Paulo', slots: [['13:00', '9:00'], ['14:30', '10:30'], ['16:00', '12:00']] }
    ],
    steps: ['Book a 15-minute call within 7 days', 'After the call, log one thing you learned'],
    note: '+100 pts when you both confirm the meeting'
  }
};
Object.values(ROOMS).forEach(r => r.people.sort((a, b) => a.name.localeCompare(b.name)));
const roomState = {};
const modal = document.createElement('dialog');
modal.className = 'modal';
modal.setAttribute('aria-labelledby', 'm-title');
document.body.appendChild(modal);
let roomKey = null, roomOpener = null;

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

function roomBody(r, st) {
  if (!st.entered) return `
    <p class="m-where">${r.where}</p>
    <h2 id="m-title" tabindex="-1">Mystery Room</h2>
    <p class="m-lead">${r.teaser}</p>
    <div class="m-meta">${r.meta.map(m => `<div><b>${m[0]}</b><span>${m[1]}</span></div>`).join('')}</div>
    <ul class="m-list">${r.rules.map(t => `<li><i></i>${t}</li>`).join('')}</ul>
    <div class="m-foot"><button type="button" class="m-btn sec" data-act="close">Not now</button><button type="button" class="m-btn pri" data-act="enter">Enter the room</button></div>`;
  const p = r.people[st.match];
  const first = p.name.split(' ')[0];
  const days = nextWorkdays(3);
  const slot = p.slots[st.slot];
  const head = `
    <p class="m-where">${r.where}</p>
    <h2 id="m-title" tabindex="-1">${r.title}</h2>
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
    ? `<div class="m-sent" role="status" tabindex="-1"><i aria-hidden="true">${ICON.tick}</i><span><b>Invitation sent to ${p.name}</b><span>${days[st.slot]}, ${slot[0]} your time, ${slot[1]} in ${p.city}</span><span>${first} can accept it or suggest another time</span></span></div>`
    : `<div class="m-foot"><button type="button" class="m-btn pri" data-act="book">Book 15 min</button></div>`;
  return `${head}
    <ol class="m-steps">${r.steps.map((t, i) => `<li><i>${i + 1}</i>${t}</li>`).join('')}</ol>
    <p class="m-note">${r.note}</p>
    ${foot}`;
}

function fillRoom(fade) {
  const r = ROOMS[roomKey], st = roomState[roomKey];
  const body = modal.querySelector('.m-body');
  body.innerHTML = roomBody(r, st);
  modal.querySelector('.m-chip').textContent = st.booked ? 'Invitation sent' : st.entered ? 'In progress' : 'Optional';
  if (fade) {
    body.classList.remove('m-fade');
    void body.offsetWidth;
    body.classList.add('m-fade');
  }
}

function openRoom(key, opener) {
  roomKey = key;
  roomOpener = opener || null;
  const st = roomState[key] || (roomState[key] = { entered: false, match: 0, picking: false, slot: 0, booked: false });
  const r = ROOMS[key];
  modal.innerHTML = `
    <div class="m-scene${st.entered ? ' open' : ''}" aria-hidden="true">
      <div class="m-door"><div class="m-in">${ICON[r.icon]}</div><div class="m-leaf"><i></i></div></div>
      <div class="m-glow"></div>
      <div class="extra m-plaque"><b>EXTRA</b><i>100</i><em>pts</em></div>
    </div>
    <span class="m-chip"></span>
    <button type="button" class="m-close" data-act="close" aria-label="Close">${ICON.close}</button>
    <div class="m-body"></div>`;
  fillRoom(false);
  modal.showModal();
  requestAnimationFrame(() => modal.classList.add('in'));
}

function closeRoom() {
  modal.classList.remove('in');
  setTimeout(() => { if (modal.open) modal.close(); }, reduce ? 0 : 180);
}

modal.addEventListener('click', e => {
  if (e.target === modal) { closeRoom(); return; }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const st = roomState[roomKey];
  const act = b.dataset.act;
  if (act === 'close') { closeRoom(); return; }
  if (act === 'enter') { st.entered = true; modal.querySelector('.m-scene').classList.add('open'); }
  if (act === 'book') { st.picking = true; st.slot = 0; }
  if (act === 'back') st.picking = false;
  if (act === 'send') { st.picking = false; st.booked = true; }
  fillRoom(true);
  modal.querySelector(act === 'send' ? '.m-sent' : act === 'book' ? '.m-slot input:checked' : '#m-title').focus();
});
modal.addEventListener('change', e => {
  if (e.target.name === 'slot') roomState[roomKey].slot = +e.target.value;
  if (e.target.name === 'match') roomState[roomKey].match = +e.target.value;
});
modal.addEventListener('cancel', e => { e.preventDefault(); closeRoom(); });
modal.addEventListener('close', () => {
  if (roomOpener && roomOpener.isConnected) roomOpener.focus({ preventScroll: true });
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
  document.querySelectorAll('.fl-row').forEach(r => r.classList.toggle('on', r.dataset.floor === f));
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
  if (ch && ch.room) openRoom(ch.room, t);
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

let theta = reduce ? 0 : -20, vel = 0, target = 0, view = 'onboarding', dragging = false;
let isMobile = false, scale = 1;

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

document.addEventListener('click', e => {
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
  const row = e.target.closest('.fl-row, .c-task');
  if (row) setFloor(row.dataset.floor);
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
    sheet.innerHTML = `<aside class="card" aria-label="Your progress">${cardHTML()}</aside>${floorListHTML()}`;
    setFloor(floorNow);
  }
  sheet.scrollTop = 0;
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
    s = Math.max(vw / 1344, vh / 756);
    s = Math.min(s, vw / 990, vh / 724);
    const visW = vw / s, visH = vh / s;
    let left = 672 - visW / 2;
    if (visW < 1344) left = Math.max(left, 1232 - visW);
    tx = -left * s;
    const top = visH >= 756 ? -(visH - 756) * 0.62 : (756 - visH) * 0.45;
    ty = -top * s;
  }
  scale = s;
  root.style.setProperty('--s', s);
  root.style.setProperty('--tx', tx + 'px');
  root.style.setProperty('--ty', ty + 'px');
  renderSheet();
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
  const off = Math.min(1, Math.abs(theta) / 70);
  fg.style.opacity = (1 - 0.72 * off).toFixed(3);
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
    const [g, l] = await Promise.all([loadImg('assets/gradient.webp'), loadImg('assets/land.webp')]);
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

Promise.race([
  Promise.all([sampleColors(), loadImg('assets/front.webp'), loadImg('assets/side.webp')]),
  new Promise(r => setTimeout(r, 3000))
]).then(() => {
  root.classList.add('ready');
  prev = performance.now();
  requestAnimationFrame(frame);
});
