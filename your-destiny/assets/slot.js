(function () {
  var C = window.Common, S = window.Sound;

  var WL = ['FEAR', 'ABSURDITY', 'PRESTIGE', 'ISOLATION', 'SPEED'];
  var WR = ['AIR', 'WATER', 'EARTH', 'EMPTINESS', 'SPACE'];
  var DESTINIES = window.DESTINIES;
  function destinyFor(i) {
    var d = pair && DESTINIES[pair[0]] && DESTINIES[pair[0]][pair[1]];
    return d ? d[i] : '';
  }
  var ENV_CX = [101, 201, 301];
  var ROW = 28.45;
  var STRIP_ROWS = 20;
  var LIVE_ROW = 48;

  var app = document.getElementById('app');
  var slot = document.getElementById('s-slot');
  var box = document.getElementById('s-box');
  var u = 1;
  function measure() { u = app.getBoundingClientRect().width / 402; }
  measure();

  function Reel(el, words, key) {
    this.el = el; this.words = words; this.key = key;
    this.strip = el.querySelector('.strip');
    this.p = 7;
    this.rows = [];
    for (var k = 0; k < STRIP_ROWS; k++) {
      var r = document.createElement('div');
      r.className = 'row' + (k % 2 ? ' pk' : '');
      var s = document.createElement('span');
      s.textContent = words[k % 5];
      r.appendChild(s);
      this.strip.appendChild(r);
      this.rows.push(r);
    }
    this.render(0);
  }
  Reel.prototype.render = function (blurPx) {
    var q = (((this.p - 2) % 10) + 10) % 10;
    this.strip.style.transform = 'translate3d(0,' + (-q * ROW * u).toFixed(2) + 'px,0)';
    this.strip.style.filter = blurPx > 0.4 && !C.reduceMotion ? 'blur(' + blurPx.toFixed(2) + 'px)' : 'none';
  };
  Reel.prototype.centerIndex = function () { return ((Math.round(this.p) % 5) + 5) % 5; };
  Reel.prototype.markWin = function (on) {
    var q = (((Math.round(this.p) - 2) % 10) + 10) % 10;
    this.rows.forEach(function (r) { r.classList.remove('win'); });
    if (on) this.rows[q + 2].classList.add('win');
    this.el.classList.toggle('dim', !!on);
  };
  Reel.prototype.spin = function (target, dur, done, opts) {
    var self = this;
    opts = opts || {};
    var cur = this.centerIndex();
    var turns = opts.cycles || (this.key === 'L' ? 40 : 56);
    var D = this.key === 'L'
      ? -(5 * turns + ((((cur - target) % 5) + 5) % 5))
      : (5 * turns + ((((target - cur) % 5) + 5) % 5));
    var from = Math.round(this.p);
    var Tc = dur * 0.62, Tb = dur - Tc;
    var vC = D / (Tc + Tb / 2);
    var start = performance.now(), lastRow = 0, lastTickAt = 0;
    var gap = this.key === 'L' ? 26 : 30;
    function step(now) {
      var e = Math.min(Math.max(now - start, 0), dur), pos, vel;
      if (e <= Tc) { pos = vC * e; vel = vC; }
      else { var z = e - Tc; pos = vC * Tc + vC * z - 0.5 * (vC / Tb) * z * z; vel = vC * (1 - z / Tb); }
      self.p = from + pos;
      var bLive = Math.min(16, Math.abs(vel) * LIVE_ROW * 6.5);
      self.render(bLive * (ROW * u / LIVE_ROW));
      var rows = Math.floor(Math.abs(pos));
      if (rows > lastRow) { lastRow = rows; if (!opts.silent && now - lastTickAt >= gap) { lastTickAt = now; S.tick(self.key); } }
      if (e >= dur) {
        self.p = (((from + D) % 10) + 10) % 10 + 10;
        self.render(0);
        done();
        return;
      }
      self.raf = requestAnimationFrame(step);
    }
    this.raf = requestAnimationFrame(step);
  };
  Reel.prototype.stop = function () {
    cancelAnimationFrame(this.raf);
    this.p = Math.round(this.p);
    this.render(0);
  };
  Reel.prototype.setCenter = function (wordIdx) {
    this.p = 10 + wordIdx; this.render(0);
  };

  var reelL = new Reel(document.getElementById('reel-l'), WL, 'L');
  var reelR = new Reel(document.getElementById('reel-r'), WR, 'R');

  var sloganSlot = new window.Slogan(document.getElementById('title-slot'), 'A');
  var sloganBox = new window.Slogan(document.getElementById('title-box'), 'B');
  C.initInfo(document.getElementById('info-btn'));

  var lever = document.getElementById('lever');
  var btnPull = document.getElementById('btn-pull');
  var btnAccept = document.getElementById('btn-accept');
  var copyIdle = document.getElementById('copy-idle');
  var copyResult = document.getElementById('copy-result');
  var wLeft = document.getElementById('w-left');
  var wX = document.getElementById('w-x');
  var wRight = document.getElementById('w-right');

  var busy = false, transitioning = false, pending = 0;
  var pressing = false;
  var teaser = null;
  var pair = null;
  var drawNo = 0;
  var pickDraw = -1;

  function setPullButton(mode) {
    var again = mode === 'again';
    btnPull.textContent = again ? 'Spin Again' : 'Pull the Lever';
    btnPull.classList.toggle('btn-primary', !again);
    btnPull.classList.toggle('btn-secondary', again);
  }

  function emphasize(on) {
    reelL.markWin(on); reelR.markWin(on);
    if (on) {
      btnAccept.hidden = false;
      btnAccept.classList.remove('appear'); void btnAccept.offsetWidth; btnAccept.classList.add('appear');
      setPullButton('again');
    } else {
      btnAccept.hidden = true;
    }
  }

  function pop(el) {
    el.classList.remove('later', 'pop'); void el.offsetWidth; el.classList.add('pop');
  }

  function pullLever() {
    if (!lever.animate || C.reduceMotion) return null;
    return lever.animate([
      { transform: 'none', offset: 0, easing: 'cubic-bezier(.42,0,.3,1)' },
      { transform: 'rotate(12deg) scaleY(.42)', offset: 0.20 },
      { transform: 'rotate(12deg) scaleY(.42)', offset: 0.33, easing: 'cubic-bezier(.25,0,.25,1)' },
      { transform: 'rotate(-4deg) scaleY(1.05)', offset: 0.72 },
      { transform: 'rotate(1.5deg) scaleY(.98)', offset: 0.87 },
      { transform: 'none', offset: 1 }
    ], { duration: 1150, easing: 'linear' });
  }

  function playTeaser() {
    if (busy || transitioning || pressing || pair || slot.hidden || C.reduceMotion) return;
    var left = 2;
    function end() { if (--left === 0) teaser = null; }
    teaser = { lever: pullLever() };
    reelL.spin(reelL.centerIndex(), 1700, end, { cycles: 8, silent: true });
    reelR.spin(reelR.centerIndex(), 2300, end, { cycles: 12, silent: true });
  }
  function stopTeaser() {
    if (!teaser) return;
    if (teaser.lever) teaser.lever.cancel();
    reelL.stop(); reelR.stop();
    teaser = null;
  }

  function pull() {
    if (busy || transitioning || pressing) return;
    stopTeaser();
    busy = true;
    S.init();
    emphasize(false);
    btnPull.setAttribute('aria-disabled', 'true');

    copyResult.classList.add('fade-out');
    copyIdle.classList.remove('fade-out');

    pullLever();

    var tL = C.randInt(5), tR = C.randInt(5);
    wLeft.textContent = WL[tL];
    wRight.textContent = WR[tR];
    wLeft.className = 'w later';
    wX.className = 'w later';
    wRight.className = 'w later';

    pending = 2;
    reelL.spin(tL, 5000, function () { S.thunk(); landed('L'); });
    reelR.spin(tR, 7000, function () { S.thunk(); landed('R'); });

    function landed(key) {
      if (key === 'L') {
        copyIdle.classList.add('fade-out');
        copyResult.classList.remove('fade-out');
        pop(wLeft);
      } else {
        pop(wX); pop(wRight);
      }
      if (--pending === 0) {
        busy = false;
        pair = [tL, tR];
        drawNo++;
        btnPull.removeAttribute('aria-disabled');
        emphasize(true);
        C.revealAbove(copyResult);
      }
    }
  }

  lever.addEventListener('click', pull);
  btnPull.addEventListener('click', function () {
    if (busy || transitioning || pressing) return;
    C.press(btnPull);
    pull();
  });
  btnAccept.addEventListener('click', function () {
    if (transitioning || busy || pressing) return;
    pressing = true;
    C.pressThen(btnAccept, function () { pressing = false; toBox(); });
  });

  function swap(from, to, withEntry) {
    window.scrollTo(0, 0);
    if (withEntry && !C.reduceMotion) {
      from.classList.add('leaving');
      to.hidden = false;
      to.classList.remove('entering'); void to.offsetWidth; to.classList.add('entering');
      setTimeout(function () {
        from.hidden = true; from.classList.remove('leaving'); to.classList.remove('entering');
      }, 780);
    } else {
      from.hidden = true; to.hidden = false;
    }
  }

  function toBox(opts) {
    opts = opts || {};
    if (transitioning) return;
    transitioning = true;
    if (!opts.silent) { S.init(); S.whoosh(); C.bloom(); }
    resetBox();
    var go = function () {
      swap(slot, box, !opts.silent);
      fitDice();
      if (!opts.noHistory && location.hash !== '#box') history.pushState({ s: 'box' }, '', '#box');
      C.afterShown(box, boxIntro);
    };
    if (opts.silent) { go(); transitioning = false; return; }
    setTimeout(go, 430);
    setTimeout(function () { transitioning = false; }, 1240);
  }

  function toSlot() {
    if (box.hidden) return;
    transitioning = false;
    swap(box, slot, false);
    slot.classList.remove('entering'); void slot.offsetWidth; slot.classList.add('entering');
    setTimeout(function () { slot.classList.remove('entering'); }, 780);
  }

  var chest = document.getElementById('chest');
  var btnUnlock = document.getElementById('btn-unlock');
  var btnAccept2 = document.getElementById('btn-accept2');
  var envs = document.getElementById('envs');
  var envBtns = Array.prototype.slice.call(envs.querySelectorAll('.env'));
  var envBar = document.getElementById('env-bar');
  var envInfo = document.getElementById('env-info');
  var envOffer = document.getElementById('env-offer');
  var boxTop = document.getElementById('box-top');
  var phase = 'closed', envReady = false, selected = null;

  var dice = box.querySelector('.dice-unlock');
  var copyClosed = box.querySelector('.copy-closed');
  var boxGap = box.querySelector('.flow-gap');
  var boxBar = box.querySelector('.actions');
  function fitDice() {
    if (!dice || box.hidden) return;
    var textBottom = copyClosed.offsetTop + copyClosed.offsetHeight;
    var barTop = Math.min(boxGap.offsetTop + boxGap.offsetHeight,
      window.innerHeight - (parseFloat(getComputedStyle(boxBar).bottom) || 0) - boxBar.offsetHeight);
    box.classList.toggle('no-dice', barTop - 62 * u < textBottom + 4 * u);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitDice);

  function resetBox() {
    phase = 'closed'; envReady = false;
    if (pickDraw !== drawNo) selected = null;
    box.classList.remove('open', 'ready', 'unlocking', 'live');
    introRun++;
    if (!C.reduceMotion && canCompose) box.classList.add('intro-pre');
    boxTop.style.setProperty('--zh', 706);
    btnUnlock.hidden = false;
    renderSelection();
  }

  var introRun = 0;
  var SPRING = 'cubic-bezier(.34, 1.56, .64, 1)';
  var DRIFT = 'cubic-bezier(.34, 1.32, .38, 1)';
  var canCompose = window.CSS && CSS.supports && CSS.supports('translate', '1px 1px');
  function boxIntro() {
    if (box.hidden) return;
    var run = introRun;
    function live() { if (run === introRun) box.classList.add('live'); }
    if (C.reduceMotion || !canCompose || !box.animate) { live(); return; }
    var k = u;
    if (box.classList.contains('open')) {
      envBtns.forEach(function (b, i) {
        b.querySelector('img').animate([
          { translate: '0 0', rotate: '0deg' },
          { translate: '0 ' + (-9 * k) + 'px', rotate: (i % 2 ? 4 : -4) + 'deg', offset: 0.38 },
          { translate: '0 0', rotate: '0deg' }
        ], { duration: 640, delay: 120 + i * 110, easing: SPRING });
      });
      setTimeout(live, 900);
      return;
    }
    [['.d-cards', 0], ['.d-die1', 80], ['.d-die2', 150]].forEach(function (d) {
      var el = box.querySelector(d[0]);
      if (!el) return;
      var cs = getComputedStyle(el);
      el.animate([
        { translate: cs.translate, rotate: cs.rotate, scale: cs.scale },
        { translate: '0px 0px', rotate: '0deg', scale: '1' }
      ], { duration: 950, delay: d[1], easing: DRIFT, fill: 'backwards' });
    });
    box.classList.remove('intro-pre');
    setTimeout(live, 1100);
  }

  function unlock() {
    if (phase !== 'closed' || transitioning || pressing) return;
    transitioning = true;
    box.classList.remove('intro-pre');
    box.classList.add('unlocking');
    S.init(); S.crack(); S.whoosh();
    C.bloom();
    setTimeout(function () {
      phase = 'open'; envReady = true;
      box.classList.add('open', 'ready');
      boxTop.style.setProperty('--zh', 762);
      btnUnlock.hidden = true;
      renderSelection();
      S.chime();
    }, 430);
    setTimeout(function () { transitioning = false; }, 1240);
  }

  function renderSelection() {
    var has = selected !== null;
    envs.classList.toggle('has-sel', has);
    envBtns.forEach(function (b, i) {
      var sel = i === selected;
      b.classList.toggle('sel', sel);
      b.setAttribute('aria-checked', sel ? 'true' : 'false');
      b.disabled = has && !sel;
    });
    if (has) {
      envBar.style.setProperty('--bx', ENV_CX[selected]);
      envOffer.textContent = destinyFor(selected);
      btnAccept2.textContent = 'Envelope ' + (selected + 1) + ' - Accept Your Destiny';
    }
    if (has && phase === 'open') {
      if (btnAccept2.hidden) {
        btnAccept2.hidden = false;
        btnAccept2.classList.remove('appear'); void btnAccept2.offsetWidth; btnAccept2.classList.add('appear');
      }
    } else {
      btnAccept2.hidden = true;
    }
    envInfo.classList.toggle('on', has);
  }

  function selectEnv(i) {
    if (!envReady || transitioning || selected !== null) return;
    S.init();
    S.chime();
    selected = i;
    pickDraw = drawNo;
    renderSelection();
    C.revealAbove(envInfo);
  }

  envBtns.forEach(function (b, i) {
    b.addEventListener('click', function (e) { e.stopPropagation(); selectEnv(i); });
  });

  chest.addEventListener('click', unlock);
  btnUnlock.addEventListener('click', function () {
    if (phase !== 'closed' || transitioning || pressing) return;
    pressing = true;
    C.pressThen(btnUnlock, function () { pressing = false; unlock(); });
  });

  btnAccept2.addEventListener('click', function (e) {
    e.stopPropagation();
    if (transitioning || selected === null) return;
    transitioning = true;
    C.saveState({ pair: pair, selected: selected });
    C.pressThen(btnAccept2, function () { C.leaveTo('confirmation.html'); });
  });

  document.getElementById('box-back').addEventListener('click', function () {
    if (transitioning || pressing) return;
    if (history.state && history.state.s === 'box') history.back();
    else { history.replaceState(null, '', location.pathname); toSlot(); }
  });
  window.addEventListener('popstate', function () {
    if (location.hash === '#box') { if (box.hidden && pair) toBox({ silent: true, noHistory: true }); }
    else toSlot();
  });

  function restoreDraw(p) {
    reelL.setCenter(p[0]); reelR.setCenter(p[1]);
    wLeft.textContent = WL[p[0]]; wRight.textContent = WR[p[1]];
    wLeft.className = wX.className = wRight.className = 'w';
    copyIdle.classList.add('fade-out');
    copyResult.classList.remove('fade-out');
    reelL.markWin(true); reelR.markWin(true);
    btnAccept.hidden = false;
    setPullButton('again');
  }
  (function restore() {
    var st = C.loadState();
    if (location.hash === '#box' && st && st.pair) {
      pair = st.pair;
      restoreDraw(pair);
      slot.hidden = true; box.hidden = false;
      fitDice();
      phase = 'open'; envReady = true;
      box.classList.add('open', 'ready');
      boxTop.style.setProperty('--zh', 762);
      btnUnlock.hidden = true;
      selected = typeof st.selected === 'number' && st.selected < envBtns.length ? st.selected : null;
      pickDraw = drawNo;
      renderSelection();
      C.afterShown(box, boxIntro);
      history.replaceState(null, '', location.pathname);
      history.pushState({ s: 'box' }, '', '#box');
    } else if (location.hash === '#box') {
      history.replaceState(null, '', location.pathname);
    }
  })();

  document.addEventListener('sy:restored', function () { transitioning = false; pressing = false; });

  C.afterShown(slot, playTeaser);

  window.addEventListener('resize', function () {
    measure(); reelL.render(0); reelR.render(0); fitDice();
  });

  window.__sy = { reelL: reelL, reelR: reelR, pull: pull, get pair() { return pair; }, slogans: [sloganSlot, sloganBox],
    get teaser() { return !!teaser; }, boxIntro: boxIntro };
})();
