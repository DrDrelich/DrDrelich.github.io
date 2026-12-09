(function () {
  'use strict';

  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function init(root) {
    var track = root.querySelector('.ucar-track');
    var slides = [].slice.call(root.querySelectorAll('.ucar-slide'));
    var prev = root.querySelector('.ucar-btn--prev');
    var next = root.querySelector('.ucar-btn--next');
    var dotsWrap = root.querySelector('.ucar-dots');
    var kindEl = root.querySelector('.ucar-count__kind');
    var numEl = root.querySelector('.ucar-count__num');
    var n = slides.length;
    var cur = -1;
    if (!track || !n) return;

    var dots = slides.map(function (slide, i) {
      var li = document.createElement('li');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ucar-dot';
      b.setAttribute('aria-label', 'View ' + (i + 1) + ' of ' + n + ', ' + (slide.dataset.kind || 'desktop'));
      b.addEventListener('click', function () { goSettled(i); });
      li.appendChild(b);
      dotsWrap.appendChild(li);
      return b;
    });

    function maxScroll() { return Math.max(0, track.scrollWidth - track.clientWidth); }
    function step() { return n > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth; }
    function posOf(i) { return Math.min(slides[i].offsetLeft - slides[0].offsetLeft, maxScroll()); }
    function indexAt(x) {
      if (x >= maxScroll() - 2) return n - 1;
      return Math.max(0, Math.min(n - 1, Math.round(x / step())));
    }

    function go(i, instant) {
      i = Math.max(0, Math.min(n - 1, i));
      track.scrollTo({ left: posOf(i), behavior: instant || reduce.matches ? 'auto' : 'smooth' });
      setCurrent(i);
    }

    function setCurrent(i) {
      if (i === cur) return;
      cur = i;
      slides.forEach(function (s, j) {
        var on = j === i;
        s.classList.toggle('is-current', on);
        if (on) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true');
        if (j >= i - 1 && j <= i + 2) s.querySelectorAll('img').forEach(function (img) {
          if (img.loading !== 'eager') img.loading = 'eager';
        });
      });
      dots.forEach(function (d, j) {
        if (j === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = i === n - 1;
      if (kindEl) kindEl.textContent = slides[i].dataset.kind === 'mobile' ? 'Mobile' : 'Desktop';
      if (numEl) numEl.textContent = pad(i + 1) + ' / ' + pad(n);
    }

    var target = -1, settleTimer = 0, snapOff = false;
    function endSettle() {
      if (target < 0) return;
      target = -1;
      clearTimeout(settleTimer);
      if (snapOff) {
        snapOff = false;
        track.style.scrollSnapType = '';
        track.style.scrollBehavior = '';
      }
      setCurrent(indexAt(track.scrollLeft));
    }
    function goSettled(i) {
      target = Math.max(0, Math.min(n - 1, i));
      clearTimeout(settleTimer);
      settleTimer = setTimeout(endSettle, 2000);
      go(target);
      if (Math.abs(track.scrollLeft - posOf(target)) < 2) endSettle();
    }

    var ticking = false;
    track.addEventListener('scroll', function () {
      if (ticking || drag) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        if (target >= 0) { if (Math.abs(track.scrollLeft - posOf(target)) < 2) endSettle(); return; }
        setCurrent(indexAt(track.scrollLeft));
      });
    }, { passive: true });
    track.addEventListener('scrollend', endSettle);

    if (prev) prev.addEventListener('click', function () { goSettled(cur - 1); });
    if (next) next.addEventListener('click', function () { goSettled(cur + 1); });

    track.addEventListener('keydown', function (e) {
      var k = e.key, t = null;
      if (k === 'ArrowRight' || k === 'PageDown') t = cur + 1;
      else if (k === 'ArrowLeft' || k === 'PageUp') t = cur - 1;
      else if (k === 'Home') t = 0;
      else if (k === 'End') t = n - 1;
      if (t === null) return;
      e.preventDefault();
      goSettled(t);
    });

    var swallowClick = false;
    slides.forEach(function (s, i) {
      s.addEventListener('click', function () {
        if (swallowClick) { swallowClick = false; return; }
        if (i !== cur) goSettled(i);
      });
    });

    var drag = null;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      swallowClick = false;
      var r = track.getBoundingClientRect();
      drag = {
        x: e.clientX,
        left: track.scrollLeft,
        from: cur,
        k: (r.width / track.offsetWidth) || 1,
        moved: false,
        id: e.pointerId
      };
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = (e.clientX - drag.x) / drag.k;
      if (!drag.moved) {
        if (Math.abs(dx) < 5) return;
        drag.moved = true;
        target = -1;
        clearTimeout(settleTimer);
        snapOff = false;
        root.classList.add('is-dragging');
        track.style.scrollSnapType = 'none';
        track.style.scrollBehavior = 'auto';
      }
      track.scrollLeft = drag.left - dx;
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag;
      drag = null;
      if (!d.moved) return;
      swallowClick = true;
      setTimeout(function () { swallowClick = false; }, 0);
      root.classList.remove('is-dragging');
      var moved = track.scrollLeft - d.left, s = step(), t = d.from;
      if (Math.abs(moved) > s * 0.12) t = d.from + (moved > 0 ? 1 : -1) * Math.max(1, Math.round(Math.abs(moved) / s));
      t = Math.max(0, Math.min(n - 1, t));
      snapOff = true;
      goSettled(t);
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    if (window.ResizeObserver) {
      var lastW = track.clientWidth;
      new ResizeObserver(function () {
        if (track.clientWidth === lastW) return;
        lastW = track.clientWidth;
        if (cur >= 0) track.scrollLeft = posOf(cur);
      }).observe(track);
    }

    var hinted = false, touched = false, dwell = 0, io = null;
    function stopNudge() { track.classList.remove('is-nudging'); }
    function touch() {
      touched = true;
      clearTimeout(dwell);
      stopNudge();
      if (io) { io.disconnect(); io = null; }
    }
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (type) {
      root.addEventListener(type, touch, { passive: true });
    });
    function ready() {
      return [slides[cur], slides[cur + 1]].every(function (s) {
        return !s || Array.prototype.every.call(s.querySelectorAll('img'), function (img) {
          return img.complete && img.naturalWidth > 0;
        });
      });
    }
    function nudge() {
      if (hinted || touched || document.hidden) return;
      if (cur >= n - 1) return;
      if (!ready()) { dwell = setTimeout(nudge, 200); return; }
      hinted = true;
      if (io) { io.disconnect(); io = null; }
      track.classList.add('is-nudging');
      slides[0].addEventListener('animationend', stopNudge, { once: true });
      setTimeout(stopNudge, 1400);
    }
    if (window.IntersectionObserver && !reduce.matches) {
      io = new IntersectionObserver(function (entries) {
        var e = entries[entries.length - 1];
        clearTimeout(dwell);
        if (e.isIntersecting && !hinted && !touched) dwell = setTimeout(nudge, 600);
      }, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });
      io.observe(track);
    }

    setCurrent(indexAt(track.scrollLeft));
  }

  function boot() { [].forEach.call(document.querySelectorAll('.ucar'), init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
