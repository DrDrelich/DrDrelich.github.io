/* =========================================================
   YOUR DESTINY — notification banner + floating crystal ball + modal.
   Homepage only (needs .canvas .grid). Loaded with one <script defer>
   tag; it adds its own stylesheet and elements and changes nothing
   else on the page. See destiny-toast.css.

   Flow
   - The banner drops in at the top of the layout.
   - TRY IT opens a modal (a module-style card) with the Crystal Ball
     page (crystalball/) in an iframe, centred on the layout and never
     larger than it.
   - × on the banner, or closing the modal, slides the bar, words and
     buttons up and away; the crystal ball itself never leaves: it stays
     where it is and floats (phones: it glides to the window's top-right
     corner). A click on it brings the banner back.
   - Hovering the banner (or the floating ball) plays the ball's
     micro-animation (CSS: rise and tip, wobble, glow, glint).
   Design: Figma 46lctKh6wasTjWgJhZNssQ, page BANNER, Group 2 363:5
   with the clear-shape ball 363:27.
   - The dismissed state lasts for the visit (sessionStorage).
   ?shot (clean og:image render) turns the whole layer off.
   ========================================================= */
(function () {
  'use strict';

  if (/[?&]shot\b/.test(location.search)) return;
  var canvas = document.querySelector('.canvas');
  if (!canvas || !canvas.querySelector('.grid')) return;           // homepage only
  if (!window.HTMLDialogElement) return;

  var script = document.currentScript;
  var DIR = script ? script.src.replace(/[^/]*$/, '') : 'assets/destiny-toast/';
  var V = '?v=11';
  var TARGET = new URL('crystalball/', location.href).href;
  var KEY = 'dz-toast';                                              // 'cube' once dismissed (this visit)
  var DESIGN_W = 1440, DESIGN_H = 837;
  var mobile = window.matchMedia('(max-width: 759px)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function store(v) {
    try { if (v === undefined) return sessionStorage.getItem(KEY); if (v === null) sessionStorage.removeItem(KEY); else sessionStorage.setItem(KEY, v); } catch (e) { return null; }
  }
  function el(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
  function after(ms, fn) { return setTimeout(fn, reduce.matches ? Math.min(ms, 200) : ms); }

  /* ---------- elements ---------- */
  // the crystal ball (Figma 363:27, the clear-shape render) + the glint for its hover
  function ball() {
    return '<span class="dz-ball" aria-hidden="true">' +
      '<img src="' + DIR + 'crystal-ball.png' + V + '" alt="" width="86" height="83">' +
      '<span class="dz-ball__shine"></span>' +
    '</span>';
  }
  var toast = el(
    '<aside class="dz-toast" aria-label="Crystal Ball prototype" hidden>' +
      '<div class="dz-toast__bg"></div>' +
      '<div class="dz-toast__text">' +
        '<p class="dz-toast__title">Wanna know your destiny?</p>' +
        // two unbreakable phrases: one line when there is room, else "Discover the truth." starts line 2
        '<p class="dz-toast__sub"><span class="dz-nw">Ask the crystal ball.</span> <span class="dz-nw">Discover the truth.</span></p>' +
      '</div>' +
      '<button type="button" class="dz-try" aria-haspopup="dialog">TRY IT</button>' +
      '<button type="button" class="dz-x" aria-label="Dismiss">×</button>' +
    '</aside>');

  // The ball is ONE element that stays on screen: with the banner it sits on the bar's
  // corner (data-mode="banner": not clickable, the banner's hover animates it); without
  // the banner it floats there as a button (data-mode="float") that brings it back.
  var cube = el(
    '<button type="button" class="dz-cube" aria-label="Wanna know your destiny? Show the notification" tabindex="-1" aria-hidden="true" hidden>' +
      '<span class="dz-cube__float" aria-hidden="true">' + ball() + '</span>' +
      '<span class="dz-cube__tip" aria-hidden="true">Wanna know your destiny?</span>' +
    '</button>');

  var modal = el(
    '<dialog class="dz-modal" aria-labelledby="dz-modal-title">' +
      '<div class="dz-card">' +
        '<h2 class="dz-card__title" id="dz-modal-title">Your Destiny</h2>' +
        '<p class="dz-card__sub">Crystal ball</p>' +
        '<button type="button" class="dz-card__close" aria-label="Close">' +
          '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/></svg>' +
        '</button>' +
        '<div class="dz-card__panel">' +
          '<span class="dz-card__spin" aria-hidden="true"></span>' +
          '<iframe title="Crystal Ball — interactive prototype" src="about:blank"></iframe>' +
        '</div>' +
      '</div>' +
    '</dialog>');

  var tryBtn = toast.querySelector('.dz-try');
  var xBtn = toast.querySelector('.dz-x');
  var card = modal.querySelector('.dz-card');
  var closeBtn = modal.querySelector('.dz-card__close');
  var panel = modal.querySelector('.dz-card__panel');
  var frame = modal.querySelector('iframe');

  /* ---------- the ball's hover micro-animation ----------
     .is-hot on the ball's element plays it (CSS). Taking it off never snaps: the ball's
     current pose (mid-wobble, scaled up, glowing) is read first and eased back to its
     resting size (WAAPI) — on hover-out, on ×, when the modal closes. */
  var ballEl = cube.querySelector('.dz-ball');
  var canHover = window.matchMedia('(hover: hover)');
  var settle = null;
  function heat(on) {
    if (on && (reduce.matches || !canHover.matches)) return;
    if (on === cube.classList.contains('is-hot')) return;
    if (on) {
      if (settle) { settle.cancel(); settle = null; }
      ballEl.style.transition = '';
      cube.classList.add('is-hot');
      return;
    }
    var cs = getComputedStyle(ballEl), from = cs.transform, fromF = cs.filter;
    cube.classList.remove('is-hot');
    if (!ballEl.animate || reduce.matches || from === 'none') return;
    ballEl.style.transition = 'none';                     // the eased return below replaces the CSS transition
    settle = ballEl.animate(
      [{ transform: from, filter: fromF }, { transform: 'none', filter: 'none' }],
      { duration: 600, easing: 'cubic-bezier(.22,.61,.36,1)' });
    settle.onfinish = function () { ballEl.style.transition = ''; settle = null; };
  }
  toast.addEventListener('pointerenter', function () {
    if (toast.dataset.state === 'in' && !toast.classList.contains('is-entering')) heat(true);
  });
  toast.addEventListener('pointerleave', function () { if (cube.dataset.mode === 'banner') heat(false); });
  cube.addEventListener('pointerenter', function () { if (cube.dataset.mode === 'float') heat(true); });
  cube.addEventListener('pointerleave', function () { if (cube.dataset.mode === 'float') heat(false); });

  /* ---------- banner + floating ball ---------- */
  var timers = {};
  function clear(name) { clearTimeout(timers[name]); }

  // Phone layout: the banner sits at the top of the page and this spacer (before the
  // header) reserves its height, so it pushes the layout down instead of covering it.
  // The spacer grows and shrinks with the banner; on desktop it is not displayed.
  var spacer = el('<div class="dz-spacer" aria-hidden="true"></div>');
  var BANNER_TOP = 40, GAP = 16, STAGE_PAD = 16;           // banner top (the ball rises 24 px above it), gap to the header card, page padding
  function syncSpacer(instant) {
    var on = mobile.matches && !toast.hidden && toast.dataset.state === 'in';
    spacer.classList.toggle('is-instant', !!instant);
    spacer.style.height = on ? (BANNER_TOP + toast.offsetHeight + GAP - STAGE_PAD) + 'px' : '0px';
  }
  if (window.ResizeObserver) new ResizeObserver(function () { syncSpacer(false); }).observe(toast);  // text reflow, rotation
  if (mobile.addEventListener) mobile.addEventListener('change', function () { syncSpacer(true); });

  // The ball changes mode in place. Where the two modes put it in different spots (phones:
  // the bar's corner vs the window's top-right corner) it glides between them (FLIP).
  function setBallMode(mode) {
    if (!cube.hidden && cube.dataset.mode === mode) return;
    var first = cube.hidden ? null : cube.getBoundingClientRect();
    var floating = mode === 'float';
    cube.hidden = false;
    cube.dataset.mode = mode;
    cube.tabIndex = floating ? 0 : -1;
    cube.setAttribute('aria-hidden', floating ? 'false' : 'true');
    cube.classList.remove('is-arriving', 'is-popping');
    if (!first) {                                          // first appearance on this visit
      void cube.offsetWidth;
      cube.classList.add(floating ? 'is-popping' : 'is-arriving');
      clear('arrive');                                     // drop the class once played, or hover-out would replay it
      timers.arrive = after(1100, function () { cube.classList.remove('is-arriving', 'is-popping'); });
      return;
    }
    var last = cube.getBoundingClientRect();
    var dx = first.left - last.left, dy = first.top - last.top, sc = first.width / (last.width || 1);
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sc - 1) < 0.01) return;   // desktop: same spot
    if (reduce.matches || !cube.animate) return;
    var k = cube.offsetWidth / (last.width || 1);          // viewport px -> the element's own px (scaled canvas)
    cube.animate([
      { transform: 'translate(' + (dx * k) + 'px,' + (dy * k) + 'px) scale(' + sc + ')' },
      { transform: 'none' }
    ], { duration: 560, easing: 'cubic-bezier(.34,1.25,.64,1)' });
  }

  function showToast(delay, instant) {
    clear('toast');
    store(null);
    heat(false);
    timers.toast = after(delay || 0, function () {
      toast.hidden = false;
      toast.classList.add('is-entering');
      toast.dataset.state = 'in';
      syncSpacer(instant);
      setBallMode('banner');                               // the bar drops in under the ball
      timers.enter = after(1100, function () {
        toast.classList.remove('is-entering');
        if (toast.matches(':hover')) heat(true);           // the pointer was already waiting on it
      });
    });
  }

  function hideToast(focusCube) {
    heat(false);                                           // read the hover pose before anything moves, then ease it back
    clear('toast'); clear('enter');
    store('cube');
    if (!toast.hidden) {
      toast.classList.remove('is-entering');
      toast.dataset.state = 'out';
      syncSpacer(false);                                   // the page slides back up as the bar leaves
      timers.toast = after(560, function () { toast.hidden = true; });
    }
    setBallMode('float');                                  // the ball stays (no gap): it just starts floating
    if (focusCube) cube.focus({ preventScroll: true });
  }

  // Phone layout: the banner lives at the top of the page, so scroll there first.
  function toTop(cb) {
    if (!mobile.matches || window.scrollY < 2) { cb(); return; }
    var done = false;
    function go() {
      if (done) return; done = true; window.removeEventListener('scrollend', go);
      if (window.scrollY) window.scrollTo(0, 0);           // land exactly at the top (smooth scroll may still be running)
      cb();
    }
    window.addEventListener('scrollend', go);
    setTimeout(go, 700);
    window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
  }

  xBtn.addEventListener('click', function () { hideToast(true); });
  cube.addEventListener('click', function () {
    if (cube.dataset.mode !== 'float') return;
    var hadFocus = document.activeElement === cube;
    toTop(function () {
      showToast(120);
      if (hadFocus) after(160, function () { tryBtn.focus({ preventScroll: true }); });
    });
  });
  tryBtn.addEventListener('click', openModal);

  /* ---------- modal ---------- */
  // The modal is centred on the layout ("content area") and never larger than it:
  // desktop = the scaled 1440×837 canvas; phone layout = the window minus the 16 px gutters.
  function contentBox() {
    if (mobile.matches) {
      var vw = document.documentElement.clientWidth, vh = window.innerHeight;
      return { left: 16, top: 16, width: vw - 32, height: vh - 32, s: 1, phone: true };
    }
    var r = canvas.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height, s: r.width / DESIGN_W };
  }

  function layout() {
    var b = contentBox(), s = b.s, w, h;
    // The Crystal Ball page fills the card below its title strip, so the card takes the
    // whole layout less the layout's own margin (28 design px) on every side.
    if (b.phone) {
      w = b.width; h = b.height;
    } else {
      var gap = 28 * s;
      h = Math.min(b.height - gap * 2, DESIGN_H * s);
      w = b.width - gap * 2;
    }
    modal.style.setProperty('--dz-s', s.toFixed(4));
    modal.style.width = w + 'px';
    modal.style.height = h + 'px';
    modal.style.left = Math.round(b.left + (b.width - w) / 2) + 'px';
    modal.style.top = Math.round(b.top + (b.height - h) / 2) + 'px';
  }

  var closing = false;
  function openModal() {
    if (modal.open) return;
    layout();
    var t = tryBtn.getBoundingClientRect();                 // the card grows out of TRY IT
    modal.style.setProperty('--dz-ox', Math.round(t.left + t.width / 2 - parseFloat(modal.style.left)) + 'px');
    modal.style.setProperty('--dz-oy', Math.round(t.top + t.height / 2 - parseFloat(modal.style.top)) + 'px');
    if (frame.getAttribute('src') !== TARGET) {
      panel.classList.remove('is-loaded');
      frame.setAttribute('src', TARGET);
    }
    document.documentElement.classList.add('dz-lock');
    modal.classList.remove('is-closing');
    modal.classList.add('is-opening');
    modal.showModal();
    closeBtn.focus({ preventScroll: true });
    clear('open');
    timers.open = after(360, function () { modal.classList.remove('is-opening'); });
  }

  function closeModal() {
    if (!modal.open || closing) return;
    closing = true;
    modal.classList.remove('is-opening');
    modal.classList.add('is-closing');
    timers.close = after(220, function () { modal.close(); });
  }

  modal.addEventListener('close', function () {        // × button, Esc, backdrop click
    clear('close');
    closing = false;
    modal.classList.remove('is-closing', 'is-opening');
    document.documentElement.classList.remove('dz-lock');
    frame.setAttribute('src', 'about:blank');            // stops the page's sound and its WebGL
    panel.classList.remove('is-loaded');
    hideToast(true);
  });
  modal.addEventListener('cancel', function (e) { e.preventDefault(); closeModal(); });
  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) {          // click on the dimmed backdrop
    if (e.target !== modal) return;
    var r = card.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeModal();
  });
  frame.addEventListener('load', function () {
    if (frame.getAttribute('src') !== TARGET) return;
    panel.classList.add('is-loaded');
    try {                                                 // same origin: Esc inside the page closes the modal too
      frame.contentWindow.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
    } catch (err) {}
  });

  function relayout() { if (modal.open) layout(); }
  window.addEventListener('resize', relayout);
  if (mobile.addEventListener) mobile.addEventListener('change', relayout);

  /* ---------- start ---------- */
  function start() {
    var header = canvas.querySelector('.header');
    canvas.insertBefore(spacer, header || canvas.firstChild);
    canvas.insertBefore(toast, header ? header.nextSibling : canvas.firstChild);
    canvas.insertBefore(cube, toast.nextSibling);
    document.body.appendChild(modal);
    if (store() === 'cube') timers.cube = after(300, function () { setBallMode('float'); });
    else if (mobile.matches) showToast(0, true);          // phones: room is made at once, so nothing jumps later
    else {
      var seen = false;
      try { seen = !!sessionStorage.getItem('dz-seen'); sessionStorage.setItem('dz-seen', '1'); } catch (e) {}
      showToast(seen ? 350 : 1100);                       // first visit: after the opening card sequence starts
    }
  }

  var css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = DIR + 'destiny-toast.css' + V;
  var started = false;
  function go() { if (started) return; started = true; start(); }
  css.addEventListener('load', go);
  css.addEventListener('error', go);
  document.head.appendChild(css);
})();
