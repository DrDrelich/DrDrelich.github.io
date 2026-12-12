(function () {
  'use strict';

  var SELECTOR = '.cta, [data-confetti]';
  var DURATION = 1000;
  var NEW_TAB_DELAY = 800;
  var COUNT = 13;
  var COLORS = ['#007AFF', '#5AA9FF', '#A838E8', '#D846FF', '#00C2E0', '#00C853', '#1A1A1A'];

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var layer = null;
  var pending = false;

  function getLayer() {
    if (!layer || !layer.isConnected) {
      layer = document.createElement('div');
      layer.className = 'confetti-layer';
      layer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(layer);
    }
    return layer;
  }

  function rand(min, max) { return min + Math.random() * (max - min); }

  function burst(el, duration) {
    if (reducedMotion.matches) return;
    var r = el.getBoundingClientRect();
    var cx = r.left + r.width / 2;
    var cy = r.top + r.height / 2;
    var host = getLayer();
    var frag = document.createDocumentFragment();

    for (var i = 0; i < COUNT; i++) {
      var p = document.createElement('span');
      var angle = (i / COUNT) * Math.PI * 2 + rand(-0.18, 0.18);
      var cos = Math.cos(angle), sin = Math.sin(angle);
      var sx = cx + cos * r.width * 0.36;
      var sy = cy + sin * r.height * 0.36;
      var dist = rand(18, 38);
      var dot = Math.random() < 0.3;
      var size = rand(3, 5);

      p.className = dot ? 'confetti confetti--dot' : 'confetti';
      p.style.cssText =
        '--x:' + sx.toFixed(1) + 'px;' +
        '--y:' + sy.toFixed(1) + 'px;' +
        '--dx:' + (cos * dist * 1.35).toFixed(1) + 'px;' +
        '--dy:' + (sin * dist).toFixed(1) + 'px;' +
        '--fall:' + rand(4, 10).toFixed(1) + 'px;' +
        '--rot:' + rand(-540, 540).toFixed(0) + 'deg;' +
        '--w:' + size.toFixed(1) + 'px;' +
        '--h:' + (dot ? size : size * rand(1.6, 2.2)).toFixed(1) + 'px;' +
        '--c:' + COLORS[(Math.random() * COLORS.length) | 0] + ';' +
        '--delay:' + rand(0, 40).toFixed(0) + 'ms;' +
        '--dur:' + (duration - 40) + 'ms;';
      frag.appendChild(p);
    }

    var batch = Array.prototype.slice.call(frag.childNodes);
    host.appendChild(frag);
    setTimeout(function () {
      batch.forEach(function (n) { n.remove(); });
    }, duration + 60);
  }

  function openNewTab(el) {
    var ua = navigator.userActivation;
    if (ua && !ua.isActive) { window.location.assign(el.href); return; }
    var a = document.createElement('a');
    a.href = el.href;
    a.target = el.target;
    a.rel = el.rel || 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function runDefault(el, opensNewTab) {
    if (opensNewTab) { openNewTab(el); return; }
    if (el.tagName === 'A' && el.href) {
      window.location.assign(el.href);
      return;
    }
    var form = el.form || (el.closest && el.closest('form'));
    if (form && (el.type === 'submit' || el.tagName === 'BUTTON' && !el.type)) {
      if (form.requestSubmit) form.requestSubmit(el); else form.submit();
      return;
    }
    if (el.dataset.confettiAction === 'reload') window.location.reload();
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest(window.CONFETTI_SELECTOR || SELECTOR);
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    if (el.hasAttribute('download') || e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    if (reducedMotion.matches) return;

    var opensNewTab = el.tagName === 'A' && !!el.href && !!el.target && el.target !== '_self';
    var delay = opensNewTab ? NEW_TAB_DELAY : DURATION;

    e.preventDefault();
    if (pending) return;
    pending = true;
    burst(el, delay);
    setTimeout(function () {
      pending = false;
      runDefault(el, opensNewTab);
    }, delay);
  });

  window.addEventListener('pageshow', function (e) {
    if (e.persisted) {
      pending = false;
      if (layer) layer.textContent = '';
    }
  });
})();
