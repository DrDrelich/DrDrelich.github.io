/* =========================================================
   SX Partner EA Module — wireframe vs hi-fi split comparison
   (4th item of the saas-fintech-work.html gallery, see saas-compare.css)

   · fills the 14 matching table rows of both layers
   · scales the 1334 x 728 stage to the width it gets (--k) and keeps
     the divider handle a usable size when that is small (--hs, --lw)
   · drag: mouse/pen anywhere on the stage (a click jumps there);
     touch on the handle drags at once, elsewhere only after a
     sideways swipe, so scrolling the page past it still works
   · keyboard on the handle: ← → (Shift = 10%), Home, End
   ========================================================= */
(function () {
  'use strict';

  var DESIGN_W = 1334;
  var START = 25;

  var ROWS = [
    { ote: '980.70', pos: true,  market: 'EUR/USD DFT',    side: 'Buy',  selected: false },
    { ote: '-50.50', pos: false, market: 'Germany 40 DFT', side: 'Buy',  selected: true  },
    { ote: '980.70', pos: true,  market: 'EUR/USD DFT',    side: 'Sell', selected: false },
    { ote: '-50.50', pos: false, market: 'Germany 40 DFT', side: 'Sell', selected: false },
    { ote: '980.70', pos: true,  market: 'EUR/USD DFT',    side: 'Sell', selected: false },
    { ote: '-50.50', pos: false, market: 'Germany 40 DFT', side: 'Sell', selected: false },
    { ote: '980.70', pos: true,  market: 'EUR/USD DFT',    side: 'Sell', selected: false },
    { ote: '-50.50', pos: false, market: 'Germany 40 DFT', side: 'Sell', selected: false },
    { ote: '980.70', pos: true,  market: 'EUR/USD DFT',    side: 'Sell', selected: false },
    { ote: '-50.50', pos: false, market: 'Germany 40 DFT', side: 'Buy',  selected: false },
    { ote: '980.70', pos: true,  market: 'EUR/USD DFT',    side: 'Sell', selected: false },
    { ote: '-50.50', pos: false, market: 'Germany 40 DFT', side: 'Sell', selected: false },
    { ote: '980.70', pos: true,  market: 'EUR/USD DFT',    side: 'Sell', selected: false },
    { ote: '-50.50', pos: false, market: 'Germany 40 DFT', side: 'Sell', selected: false }
  ];

  function hifiRow(r) {
    return '<div class="sxc-table-row' + (r.selected ? ' sxc-is-selected' : '') + '">' +
      '<div style="color:#334155;">812223616</div>' +
      '<div style="color:#475569;">04/02/2024 12:23:30</div>' +
      '<div style="color:#334155;">DC364342</div>' +
      '<div class="sxc-truncate" style="color:#334155;">MrMasked 4051640...</div>' +
      '<div class="sxc-text-right ' + (r.pos ? 'sxc-ote-pos' : 'sxc-ote-neg') + '">' + r.ote +
        ' <span style="font-size:9.5px;font-weight:500;color:#64748B;">GBP</span></div>' +
      '<div class="sxc-text-right" style="color:#334155;">707.07</div>' +
      '<div style="padding-left:14px;color:#0F172A;font-weight:500;">' + r.market + '</div>' +
      '<div style="color:#64748B;">401264567</div>' +
      '<div class="sxc-text-center"><span class="sxc-bs-pill ' + (r.side === 'Buy' ? 'sxc-bs-buy' : 'sxc-bs-sell') + '">' + r.side + '</span></div>' +
      '<div class="sxc-text-center" style="color:#475569;">GBP</div>' +
      '<div class="sxc-text-center" style="color:#475569;">GBP</div>' +
    '</div>';
  }

  function wireRow(r) {
    function bar(kind, w) { return '<span class="sxc-' + kind + '" style="width:' + w + 'px;height:8px;"></span>'; }
    return '<div class="sxc-table-row' + (r.selected ? ' sxc-is-selected' : '') + '">' +
      '<div>' + bar('wire-bar-light', 56) + '</div>' +
      '<div>' + bar('wire-bar-light', 92) + '</div>' +
      '<div>' + bar('wire-bar-light', 52) + '</div>' +
      '<div>' + bar('wire-bar', 98) + '</div>' +
      '<div class="sxc-text-right">' + bar('wire-bar', 54) + '</div>' +
      '<div class="sxc-text-right">' + bar('wire-bar-light', 38) + '</div>' +
      '<div style="padding-left:14px;">' + bar('wire-bar', 74) + '</div>' +
      '<div>' + bar('wire-bar-light', 54) + '</div>' +
      '<div class="sxc-text-center"><span class="sxc-wire-bs-box">BTN</span></div>' +
      '<div class="sxc-text-center">' + bar('wire-bar-light', 24) + '</div>' +
      '<div class="sxc-text-center">' + bar('wire-bar-light', 24) + '</div>' +
    '</div>';
  }

  function init(root) {
    if (root.dataset.sxcReady) return;
    root.dataset.sxcReady = '1';

    var stage = root.querySelector('.sxc-compare-stage');
    var handle = root.querySelector('.sxc-divider-hit');
    var pill = root.querySelector('.sxc-split-percent-pill');
    var hifi = root.querySelector('[data-sxc-rows="hifi"]');
    var wire = root.querySelector('[data-sxc-rows="wire"]');
    if (!stage || !handle) return;

    if (hifi) hifi.innerHTML = ROWS.map(hifiRow).join('');
    if (wire) wire.innerHTML = ROWS.map(wireRow).join('');

    /* ---- scale to the available width ---- */
    function fitStage() {
      var layoutW = root.clientWidth;                         // CSS width (desktop: 1334, the frame scales it later)
      if (!layoutW) return;
      var k = layoutW / DESIGN_W;
      var seen = root.getBoundingClientRect().width / DESIGN_W; // what the eye gets, frame scale included
      if (!seen) seen = k;
      root.style.setProperty('--k', k);
      stage.style.setProperty('--hs', Math.max(1, 30 / (38 * seen)).toFixed(3));   // handle ≥ 30 px on screen
      stage.style.setProperty('--lw', Math.max(2, 1.5 / seen).toFixed(2) + 'px');   // line ≥ 1.5 px on screen
    }
    fitStage();
    if (window.ResizeObserver) new ResizeObserver(fitStage).observe(root);
    window.addEventListener('resize', fitStage);
    window.addEventListener('load', fitStage);

    /* ---- split ---- */
    var pct = START, raf = 0, nextPct = START;

    function apply(p) {
      pct = Math.max(0, Math.min(100, p));
      stage.style.setProperty('--split', pct.toFixed(2) + '%');
      var n = Math.round(pct);
      handle.setAttribute('aria-valuenow', String(n));
      handle.setAttribute('aria-valuetext', n + '% wireframe');
      if (pill) pill.textContent = n + '%';
    }

    function fromClientX(x) {
      var r = stage.getBoundingClientRect();                  // includes every scale, so no maths with --k / --s
      if (!r.width) return;
      nextPct = (x - r.left) / r.width * 100;
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; apply(nextPct); });
    }

    /* ---- pointer ---- */
    var drag = null;   // { id, x, y, live }

    function start(e, live) {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, live: live };
      if (live) begin(e);
    }
    function begin(e) {
      drag.live = true;
      stage.classList.add('sxc-is-dragging');
      try { stage.setPointerCapture(e.pointerId); } catch (x) {}
      fromClientX(e.clientX);
    }
    function end(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      drag = null;
      stage.classList.remove('sxc-is-dragging');
      if (e) { try { stage.releasePointerCapture(e.pointerId); } catch (x) {} }
    }

    stage.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      var onHandle = handle.contains(e.target);
      if (e.pointerType === 'touch' && !onHandle) { start(e, false); return; }   // wait: maybe it's a scroll
      start(e, true);
      if (onHandle) handle.focus({ preventScroll: true });
      e.preventDefault();
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.live) {
        var dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y);
        if (dy > 8 && dy > dx) { drag = null; return; }       // vertical: let the page scroll
        if (dx < 6) return;
        begin(e);
      }
      fromClientX(e.clientX);
    });
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.addEventListener('lostpointercapture', function (e) { if (drag && drag.live) end(e); });

    /* ---- keyboard ---- */
    handle.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 10 : 2, to = null;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') to = pct - step;
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') to = pct + step;
      else if (e.key === 'PageDown') to = pct - 10;
      else if (e.key === 'PageUp') to = pct + 10;
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = 100;
      if (to === null) return;
      e.preventDefault();
      apply(to);
    });

    apply(START);
  }

  function initAll() {
    document.querySelectorAll('.sxc').forEach(init);
  }
  window.SXCompare = { init: init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
  else initAll();
})();
