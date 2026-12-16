/* kit.js: the kitchenette project page.
   - the hero: play, pause, restart and seek for the Figma prototype recording (it has no sound)
   - the prototype clip in "the working feature", which loops only while it's on screen */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function mmss(t) { t = Math.max(0, t || 0); return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); }

  var v = document.querySelector('[data-hero-video]');
  if (v) {
    var play = document.querySelector('[data-vplay]'), seek = document.querySelector('[data-vseek]');
    var cur = document.querySelector('[data-cur]'), dur = document.querySelector('[data-dur]');
    var go = function () { var r = v.play(); if (r && r.catch) r.catch(function () { sync(); }); };
    function sync() { play.setAttribute('aria-pressed', String(!v.paused)); }
    v.addEventListener('loadedmetadata', function () { dur.textContent = mmss(v.duration); });
    v.addEventListener('timeupdate', function () {
      if (!v.duration) return;
      var p = v.currentTime / v.duration;
      if (document.activeElement !== seek) seek.value = Math.round(p * 1000);
      seek.style.setProperty('--p', (p * 100).toFixed(2) + '%');
      cur.textContent = mmss(v.currentTime);
    });
    ['play', 'pause'].forEach(function (e) { v.addEventListener(e, sync); });
    play.addEventListener('click', function () { if (v.paused) go(); else v.pause(); });
    document.querySelector('[data-vrestart]').addEventListener('click', function () { v.currentTime = 0; go(); });
    seek.addEventListener('input', function () { if (v.duration) v.currentTime = seek.value / 1000 * v.duration; });
    // with reduced motion it waits for play; otherwise it plays (muted) while it's on screen
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { if (v.dataset.user !== 'paused' && getComputedStyle(v).display !== 'none') go(); } else v.pause(); }); }, { threshold: .25 }).observe(v);
      play.addEventListener('click', function () { v.dataset.user = v.paused ? 'paused' : ''; });
    }
    sync();
  }

  document.querySelectorAll('[data-clip]').forEach(function (c) {
    var p = function () { var r = c.play(); if (r && r.catch) r.catch(function () {}); };
    if (reduce) { c.style.cursor = 'pointer'; c.addEventListener('click', function () { if (c.paused) p(); else c.pause(); }); return; }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) p(); else c.pause(); }); }, { rootMargin: '120px 0px' }).observe(c);
  });
})();
