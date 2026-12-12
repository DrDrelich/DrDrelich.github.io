(function () {
  'use strict';
  var root = document.documentElement;
  var q = location.search;

  var off = /[?&]shot\b/.test(q);

  try {
    var from = sessionStorage.getItem('md-arrive');
    if (from) { sessionStorage.removeItem('md-arrive'); if (/^[\w-]+$/.test(from)) root.dataset.mdFrom = from; }
  } catch (e) {}

  if (!off) {
    var saved = null;
    try { saved = localStorage.getItem('md-theme'); } catch (e) {}
    var sys = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (saved && (saved === 'dark') === sys) { try { localStorage.removeItem('md-theme'); } catch (e) {} saved = null; }
    var dark = saved ? saved === 'dark' : sys;
    if (dark) {
      root.dataset.theme = 'dark';
      var LIGHT = /(^|\/)assets\/new-layout\/([\w-]+\.svg)$/;
      var GALLERY = /^(.*NATIVE(?: |%20)MOBILE(?: |%20)APPS\/)([145]\.webp)$/;
      var swap = function (img) {
        var src = img.getAttribute('src');
        var m = src && LIGHT.exec(src), g = !m && src && GALLERY.exec(src);
        if (!m && !g) return;
        img.dataset.mdSrc = src;
        img.setAttribute('src', m ? 'assets/motion-demo/dark/' + m[2] : g[1] + 'dark/' + g[2]);
      };
      var mo = new MutationObserver(function (list) {
        for (var i = 0; i < list.length; i++) {
          var nodes = list[i].addedNodes;
          for (var j = 0; j < nodes.length; j++) {
            var n = nodes[j];
            if (n.nodeType !== 1) continue;
            if (n.tagName === 'IMG') swap(n);
            else if (n.querySelectorAll) [].forEach.call(n.querySelectorAll('img'), swap);
          }
        }
      });
      mo.observe(root, { childList: true, subtree: true });
      document.addEventListener('DOMContentLoaded', function () {
        [].forEach.call(document.querySelectorAll('img'), function (img) { if (!img.dataset.mdSrc) swap(img); });
        mo.disconnect();
      });
    }
  }
})();
