(function () {
  var lists = {
    proto: [
      { name: 'Nearby', kind: 'Time-based city<br />discovery app', href: '../nearby/en/', thumb: 'nearby.jpg', thumbDark: 'nearby-dark.jpg', note: 'This demo prototype covers only Kraków, Poland', stage: true, theme: true },
      { name: '90 Days', kind: 'Gamified 90&#8209;day<br />onboarding process', href: '90days-rooms/', thumb: 'days.jpg', thumbDark: 'days-dark.jpg', desk: 1280 },
      { name: 'Urban', kind: 'SaaS Traffic dashboard', href: 'urban/', thumb: 'urban.jpg', thumbDark: 'urban-dark.jpg', theme: true },
      { name: 'Crystal Ball', kind: 'WebGL Q&amp;A tool', href: 'crystalball/', thumb: 'crystal.jpg' },
      { name: 'Out&Go', kind: 'Weekend getaway<br />ideas app', href: 'outandgo/en/', thumb: 'outandgo.jpg', thumbDark: 'outandgo-dark.jpg', theme: true },
      { name: 'Starboard', kind: 'Space project<br />management deck', href: 'https://drdrelich.github.io/command-deck-space-project-management/starboard-index.html', thumb: 'starboard.jpg?v=4', desk: 1280 },
      { name: 'Your Destiny', kind: 'Slot-machine story', href: '../your-destiny/', thumb: 'destiny.jpg', backdrop: 'destiny-bg.jpg', ratio: 402 / 874, info: true }
    ],
    cases: [
      { name: 'Fintech', title: 'Configurable Operator Dashboards', kind: 'Configurable operator<br />dashboards', href: 'fintech-dashboards-case-study.html', thumb: 'cs-fintech.jpg' },
      { name: 'Nearby', title: 'Nearby. City Discovery', kind: 'Time-based city<br />discovery app', href: 'nearby-case-study.html', thumb: 'nearby.jpg', thumbDark: 'nearby-dark.jpg' },
      { name: 'Forex', title: 'Forex. Withdrawal Process', kind: 'Withdrawal process<br />redesign', href: 'forex-withdrawal.html', thumb: 'cs-forex.jpg' },
      { name: 'Urban', title: 'SaaS Urban. Corridor Traffic Analytics', kind: 'SaaS Traffic dashboard', href: 'case-studies/SaaS-Urban-Case-Study-EN.pdf', pdf: true, thumb: 'cs-urban.jpg', thumbDark: 'urban-dark.jpg' },
      { name: 'Interaction', title: 'Interaction Design', kind: 'Patterns, states<br />&amp; handoff spec', href: 'interaction-design-case-study.html', thumb: 'cs-interaction.jpg' }
    ]
  };
  var base = 'assets/prototypes-strip/';
  var arrow = '<svg class="ps__ext" viewBox="0 0 8 8" aria-hidden="true"><path d="M1 7L7 1M7 6V1H2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var stage = document.querySelector('.stage');
  var canvasWrap = document.querySelector('.canvas-wrap');
  if (!stage || !canvasWrap) return;

  var chev = function (d) {
    return '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  };
  var blank = ' target="_blank" rel="noopener noreferrer"';
  var tab = function (side, label, title, peek) {
    return '<button type="button" class="ct-tab" role="tab" data-side="' + side + '" id="ct-' + side + '" aria-controls="ct-panel">' +
      '<span class="ct-tab__label">' + label + '</span>' +
      '<span class="ct-tab__title">' + title + '</span>' +
      '<span class="ct-tab__peek">' + peek + chev('M4.5 2.5 8 6l-3.5 3.5') + '</span>' +
    '</button>';
  };
  var itemsHtml = function (side) {
    var isCase = side === 'cases';
    return lists[side].map(function (it, i) {
      var url = it.href + (it.pdf ? '#navpanes=0' : '');
      var data = ' data-side="' + side + '" data-i="' + i + '"';
      return '<li class="ps__item">' +
        '<a class="ps__shot" href="' + url + '"' + blank + data + ' tabindex="-1" aria-hidden="true"><img class="ps__thumb' + (it.thumbDark ? ' ps__thumb--light' : '') + '" src="' + base + it.thumb + '" width="480" height="300" alt="" loading="eager" />' +
          (it.thumbDark ? '<img class="ps__thumb ps__thumb--dark" src="' + base + it.thumbDark + '" width="480" height="300" alt="" loading="eager" />' : '') + '</a>' +
        '<div class="ps__meta"><p class="ps__name">' + it.name + '</p><p class="ps__kind">' + it.kind + '</p>' +
          '<div class="ps__btns">' +
            '<a class="ps__btn" href="' + url + '"' + blank + data + ' aria-haspopup="dialog" aria-label="' + it.name + (isCase ? ' case study' : ' prototype') + '">' + (isCase ? 'READ IT' : 'PROTOTYPE') + arrow + '</a>' +
          '</div></div></li>';
    }).join('');
  };

  var wrap = document.createElement('div');
  wrap.className = 'ps-wrap';
  wrap.innerHTML =
    '<nav class="ps" aria-label="Live prototypes and case studies">' +
      '<div class="ps__intro ct-tabs" role="tablist" aria-orientation="vertical">' +
        tab('proto', 'TRY THEM IN ACTION', 'Live<br />prototypes', 'Live prototypes') +
        tab('cases', 'READ THE STORIES', 'Case<br />studies', 'Case studies') +
      '</div>' +
      '<div class="ps__rail" id="ct-panel" role="tabpanel">' +
        '<button class="ps__nav ps__nav--prev" type="button" aria-label="Previous">' + chev('M7.5 2.5 4 6l3.5 3.5') + '</button>' +
        '<div class="ps__view"><ul class="ps__list"></ul></div>' +
        '<button class="ps__nav ps__nav--next" type="button" aria-label="Next">' + chev('M4.5 2.5 8 6l-3.5 3.5') + '</button>' +
      '</div>' +
    '</nav>';

  document.documentElement.classList.add('has-ps');
  stage.insertBefore(wrap, stage.firstElementChild);

  var rail = wrap.querySelector('.ps__rail');
  var view = wrap.querySelector('.ps__view');
  var list = wrap.querySelector('.ps__list');
  var prev = wrap.querySelector('.ps__nav--prev');
  var next = wrap.querySelector('.ps__nav--next');
  var tabs = [].slice.call(wrap.querySelectorAll('.ct-tab'));
  var phone = window.PORTFOLIO_MOBILE || window.matchMedia('(max-width: 759px)');

  var updateNav = function () {
    var max = view.scrollWidth - view.clientWidth;
    rail.classList.toggle('has-more', max > 2);
    prev.disabled = view.scrollLeft <= 2;
    next.disabled = view.scrollLeft >= max - 2;
  };
  prev.addEventListener('click', function () { view.scrollTo({ left: 0, behavior: 'smooth' }); });
  next.addEventListener('click', function () { view.scrollTo({ left: view.scrollWidth, behavior: 'smooth' }); });
  view.addEventListener('scroll', updateNav, { passive: true });

  var side = null;
  var setSide = function (s, animate) {
    if (s === side) return;
    side = s;
    wrap.setAttribute('data-side', s);
    tabs.forEach(function (b) {
      var on = b.getAttribute('data-side') === s;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    rail.setAttribute('aria-labelledby', 'ct-' + s);
    var swap = function () {
      list.innerHTML = itemsHtml(s);
      view.scrollLeft = 0;
      list.classList.remove('is-out');
      updateNav();
      setTimeout(updateNav, 220);
    };
    if (!animate) return swap();
    wrap.classList.add('is-anim');
    list.classList.add('is-out');
    setTimeout(swap, 180);
  };
  tabs.forEach(function (b) {
    b.addEventListener('click', function () { setSide(b.getAttribute('data-side'), true); });
    b.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      var other = tabs[b === tabs[0] ? 1 : 0];
      other.focus();
      setSide(other.getAttribute('data-side'), true);
    });
  });
  setSide('proto', false);

  var fit = function () {
    if (phone.matches) {
      wrap.classList.remove('is-compact');
      updateNav();
      return;
    }
    var compact = window.innerHeight < 900;
    var ph = compact ? 120 : 150;
    var pg = compact ? 6 : 18;
    var availW = window.innerWidth - 48;
    var availH = window.innerHeight - 48 - 1;
    var s = Math.min(availW / 1440, availH / (837 + ph + pg), 1);
    canvasWrap.style.setProperty('--s', s);
    wrap.style.setProperty('--ps', s);
    wrap.style.setProperty('--ph', ph);
    wrap.style.setProperty('--pg', pg);
    wrap.classList.toggle('is-compact', compact);
    updateNav();
  };
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('load', fit);
  window.addEventListener('pageshow', fit);
  if (phone.addEventListener) phone.addEventListener('change', fit);
  if (!window.HTMLDialogElement) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var after = function (ms, fn) { return setTimeout(fn, reduce.matches ? Math.min(ms, 200) : ms); };
  var canvas = document.querySelector('.canvas');
  var holder = document.createElement('template');
  holder.innerHTML =
    '<dialog class="dz-modal" aria-labelledby="ps-modal-title">' +
      '<div class="dz-card">' +
        '<h2 class="dz-card__title" id="ps-modal-title"></h2>' +
        '<p class="dz-card__sub"></p>' +
        '<button type="button" class="dz-card__close" aria-label="Close">' +
          '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/></svg>' +
        '</button>' +
        '<div class="dz-card__panel">' +
          '<span class="dz-card__spin" aria-hidden="true"></span>' +
          '<iframe src="about:blank"></iframe>' +
        '</div>' +
      '</div>' +
    '</dialog>';
  var modal = holder.content.firstChild;
  document.body.appendChild(modal);
  var card = modal.querySelector('.dz-card');
  var mTitle = modal.querySelector('.dz-card__title');
  var mSub = modal.querySelector('.dz-card__sub');
  var closeBtn = modal.querySelector('.dz-card__close');
  var panel = modal.querySelector('.dz-card__panel');
  var frame = modal.querySelector('iframe');
  var target = '';
  var home = '';
  var opener = null;
  var closing = false;
  var timers = {};

  var layout = function () {
    var b, s, w, h;
    if (phone.matches) {
      var vw = document.documentElement.clientWidth, vh = window.innerHeight;
      b = { left: 16, top: 16, width: vw - 32, height: vh - 32 };
      s = 1; w = b.width; h = b.height;
    } else {
      var c = canvas.getBoundingClientRect(), t = wrap.getBoundingClientRect();
      b = { left: c.left, top: t.top, width: c.width, height: c.bottom - t.top };
      s = c.width / 1440;
      var gap = 28 * s;
      w = b.width - gap * 2;
      h = b.height - gap * 2;
    }
    modal.style.setProperty('--dz-s', s.toFixed(4));
    modal.style.width = w + 'px';
    modal.style.height = h + 'px';
    modal.style.left = Math.round(b.left + (b.width - w) / 2) + 'px';
    modal.style.top = Math.round(b.top + (b.height - h) / 2) + 'px';
  };

  var byPointer = function (on) { modal.classList.toggle('dz-pointer', on); };
  document.addEventListener('keydown', function () { if (modal.classList.contains('dz-pointer')) byPointer(false); }, true);

  var fullLink = function (href) {
    return '<a class="ps-stage__full" href="' + href + '"' + blank + ' aria-label="View full size, opens in a new tab">View full size' +
      '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 3H3.8A1.3 1.3 0 0 0 2.5 4.3v7.9a1.3 1.3 0 0 0 1.3 1.3h7.9a1.3 1.3 0 0 0 1.3-1.3V9.5M9.5 2.5h4v4M13.5 2.5 7.5 8.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></a>';
  };
  var current = null;
  var tale = null;
  var buildTale = function (it) {
    var font = document.createElement('link');
    font.rel = 'stylesheet';
    font.href = 'https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700&family=Rubik+Mono+One&display=swap';
    document.head.appendChild(font);
    tale = document.createElement('div');
    tale.className = 'ps-tale';
    tale.innerHTML =
      '<div class="ps-stage__cards"><div class="ps-stage__side"><div class="ps-stage__card">' +
        '<h3>Discover your destiny</h3>' +
        '<p>Two reels, 25 random pairs, 75 destinies.<br /><span>You can discover only one path in life.</span><br />The others remain inaccessible.</p>' +
      '</div></div>' +
      '<div class="ps-stage__side"><div class="ps-stage__card"><ol>' +
        '<li>Pull the lever to spin the reels</li><li>Unlock the mysterious box</li><li>Pick one of three envelopes</li>' +
      '</ol>' + fullLink(it.href) + '</div></div></div>';
    panel.insertBefore(tale, panel.firstChild);
  };
  var fitFrame = function () {
    if (tale) tale.hidden = true;
    if (!current) return;
    var h = panel.clientHeight, pw = panel.clientWidth;
    var w = Math.min(Math.floor(h * current.ratio), 480, pw);
    panel.style.setProperty('--ps-fw', w + 'px');
    var side = (pw - w) / 2;
    if (!current.info || side < 220) return;
    if (!tale) buildTale(current);
    tale.hidden = false;
    tale.style.setProperty('--st-k', Math.min(1, (h - 48) / 852).toFixed(5));
    tale.style.setProperty('--st-w', w + 'px');
    tale.classList.toggle('ps-stage--slim', side < 300);
  };
  var desk = null;
  var fitDesk = function () {
    var on = !!desk && !phone.matches && panel.clientWidth < 1100;
    panel.classList.toggle('ps-desk', on);
    if (!on) { frame.style.removeProperty('width'); frame.style.removeProperty('height'); frame.style.removeProperty('transform'); return; }
    var k = panel.clientWidth / desk.desk;
    frame.style.width = desk.desk + 'px';
    frame.style.height = Math.round(panel.clientHeight / k) + 'px';
    frame.style.transform = 'scale(' + k.toFixed(5) + ')';
  };
  var setBackdrop = function (it) {
    current = it && it.backdrop && !phone.matches ? it : null;
    panel.classList.toggle('ps-backdrop', !!current);
    if (current) panel.style.setProperty('--ps-bg', 'url("' + new URL(base + current.backdrop, location.href).href + '")');
    else { panel.style.removeProperty('--ps-bg'); panel.style.removeProperty('--ps-fw'); if (tale) tale.hidden = true; }
  };

  var stageOn = false;
  var stageBg = null;
  var stageDev = null;
  var stageEye = null;
  var buildStage = function () {
    var font = document.createElement('link');
    font.rel = 'stylesheet';
    font.href = 'https://fonts.googleapis.com/css2?family=Radio+Canada+Big:wght@500;600&family=Rubik+Dirt&display=swap';
    document.head.appendChild(font);
    stageBg = document.createElement('div');
    stageBg.className = 'ps-stage__bg';
    stageBg.innerHTML =
      '<div class="ps-stage__map"></div>' +
      '<p class="ps-stage__attr">© OpenStreetMap, OpenFreeMap</p>' +
      '<div class="ps-stage__cards"><div class="ps-stage__side"><div class="ps-stage__card">' +
        '<h3>How far can you go and still be back on time?</h3>' +
        '<p>Ordinary maps show distance.<br /><span>NEARBY counts the whole trip:</span> the walk there, your stay and the walk back.</p>' +
      '</div></div>' +
      '<div class="ps-stage__side"><div class="ps-stage__card"><ol>' +
        '<li>Drag the circle to set your time</li><li>Select what you need. Pick a place</li><li>Walk there, stay there, and&nbsp;walk&nbsp;back</li>' +
      '</ol>' + fullLink(stageItem.href) + '</div></div></div>';
    stageDev = document.createElement('div');
    stageDev.className = 'ps-stage__device';
    panel.insertBefore(stageDev, panel.firstChild);
    panel.insertBefore(stageBg, stageDev);
  };
  var stageItem = null;
  var stageUrl = '';
  var fitStage = function () {
    var w = panel.clientWidth, h = panel.clientHeight;
    stageOn = !!stageItem && w >= 600 && (!phone.matches || h >= 560);
    if (stageOn && !stageBg) buildStage();
    panel.classList.toggle('ps-stage', stageOn);
    if (stageOn && stageUrl) stageBg.querySelector('.ps-stage__full').href = stageUrl;
    if (!stageOn) { panel.classList.remove('ps-stage--slim', 'ps-stage--dark', 'ps-stage--live'); return; }
    var k = Math.min(1, (h - 48) / 852, (w - 380) / 393);
    var y = (h - 852 * k) / 2, pin = y + 277 * k;
    var m = Math.max(k, pin / 327, (h - pin) / 673, w / 1800);
    var set = function (n, v) { panel.style.setProperty(n, v + 'px'); };
    panel.style.setProperty('--st-k', k.toFixed(5));
    set('--st-w', 393 * k);
    set('--st-h', 852 * k);
    set('--st-y', y);
    set('--st-mw', 1800 * m);
    set('--st-mh', 1000 * m);
    set('--st-my', pin - 327 * m);
    panel.classList.toggle('ps-stage--slim', (w - 393 * k) / 2 < 300);
    stageTheme();
  };
  var setStage = function (it) {
    stageItem = it;
    fitStage();
  };
  var stageTheme = function () {
    if (stageEye) stageEye.disconnect();
    stageEye = null;
    clearTimeout(timers.live);
    if (!stageOn) return;
    try {
      var root = frame.contentDocument.documentElement, body = frame.contentDocument.body;
      var live = function () {
        clearTimeout(timers.live);
        if (!body.classList.contains('mapped')) { panel.classList.remove('ps-stage--live'); return; }
        timers.live = setTimeout(function () { panel.classList.add('ps-stage--live'); }, 450);
      };
      var paint = function () { panel.classList.toggle('ps-stage--dark', (root.getAttribute('data-theme') || document.documentElement.getAttribute('data-theme')) === 'dark'); };
      stageEye = new MutationObserver(function () { paint(); live(); });
      stageEye.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
      stageEye.observe(body, { attributes: true, attributeFilter: ['class'] });
      paint();
      if (!panel.classList.contains('ps-stage--live')) live();
    } catch (err) {}
  };

  var openModal = function (s, i, from, pointer) {
    if (modal.open) return;
    var it = lists[s][i];
    var isCase = s === 'cases';
    opener = from;
    byPointer(pointer);
    mTitle.textContent = isCase ? it.title : it.name;
    if (it.note) {
      var note = document.createElement('span');
      note.className = 'ps-note';
      note.textContent = it.note;
      mTitle.append(' ', note);
    }
    mSub.innerHTML = isCase ? 'Case study' : it.kind.replace(/<br\s*\/?>/g, ' ');
    frame.title = (isCase ? it.title : it.name) + (isCase ? ', case study' : ', interactive prototype');
    layout();
    var r = from.getBoundingClientRect();
    modal.style.setProperty('--dz-ox', Math.round(r.left + r.width / 2 - parseFloat(modal.style.left)) + 'px');
    modal.style.setProperty('--dz-oy', Math.round(r.top + r.height / 2 - parseFloat(modal.style.top)) + 'px');
    var u = new URL(it.href + (it.pdf ? '#navpanes=0' : ''), location.href);
    if (it.theme) u.searchParams.set('theme', document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
    target = u.href;
    if (it.stage) { stageUrl = target; u.searchParams.set('stage', 'map'); target = u.href; }
    home = new URL('./', location.href).href;
    panel.classList.remove('is-loaded');
    setBackdrop(isCase ? null : it);
    setStage(!isCase && it.stage ? it : null);
    desk = !isCase && it.desk ? it : null;
    fitDesk();
    frame.setAttribute('src', target);
    document.documentElement.classList.add('dz-lock');
    modal.classList.remove('is-closing');
    modal.classList.add('is-opening');
    modal.showModal();
    fitFrame();
    fitStage();
    fitDesk();
    closeBtn.focus({ preventScroll: true });
    clearTimeout(timers.open);
    timers.open = after(360, function () { modal.classList.remove('is-opening'); });
  };

  var closeModal = function () {
    if (!modal.open || closing) return;
    closing = true;
    modal.classList.remove('is-opening');
    modal.classList.add('is-closing');
    timers.close = after(220, function () { modal.close(); });
  };

  modal.addEventListener('close', function () {
    clearTimeout(timers.close);
    closing = false;
    modal.classList.remove('is-closing', 'is-opening');
    document.documentElement.classList.remove('dz-lock');
    target = '';
    frame.setAttribute('src', 'about:blank');
    panel.classList.remove('is-loaded');
    setBackdrop(null);
    setStage(null);
    stageTheme();
    desk = null;
    fitDesk();
    if (opener && opener.classList.contains('ps__btn')) opener.focus({ preventScroll: true });
    opener = null;
  });
  modal.addEventListener('cancel', function (e) { e.preventDefault(); closeModal(); });
  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) {
    if (e.target !== modal) return;
    var r = card.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeModal();
  });
  frame.addEventListener('load', function () {
    if (!target || frame.getAttribute('src') !== target) return;
    try {
      var here = frame.contentWindow.location.href.split('#')[0].replace(/index\.html$/, '');
      if (here === home && target.split('#')[0] !== home) { closeModal(); return; }
    } catch (err) {}
    panel.classList.add('is-loaded');
    stageTheme();
    try {
      frame.contentWindow.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
    } catch (err) {}
  });
  window.addEventListener('resize', function () {
    if (!modal.open) return;
    layout();
    if (current && phone.matches) setBackdrop(null);
    fitFrame();
    fitStage();
    fitDesk();
  });

  view.addEventListener('click', function (e) {
    var a = e.target.closest('.ps__btn, .ps__shot');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    var s = a.getAttribute('data-side'), i = +a.getAttribute('data-i');
    if (lists[s][i].pdf && phone.matches) return;
    e.preventDefault();
    var from = a.classList.contains('ps__shot') ? a.closest('.ps__item').querySelector('.ps__btn') : a;
    openModal(s, i, from, e.detail > 0);
  });
})();
