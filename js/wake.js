/* wake.js: the sleep mode project page.
   - the hero: play, pause, restart and seek the demo (it loops, muted)
   - try it live: the real app loads into the iPhone as you scroll near it */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function mmss(t) { t = Math.max(0, t || 0); return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); }

  /* ---------- the hero ---------- */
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
    play.addEventListener('click', function () { v.dataset.user = v.paused ? '' : 'paused'; if (v.paused) go(); else v.pause(); });
    document.querySelector('[data-vrestart]').addEventListener('click', function () { v.currentTime = 0; go(); });
    seek.addEventListener('input', function () { if (v.duration) v.currentTime = seek.value / 1000 * v.duration; });
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { if (v.dataset.user !== 'paused') go(); } else v.pause(); }); }, { threshold: .25 }).observe(v);
    }
    sync();
  }

  /* ---------- try it live ----------
     the real app loads on its own once you scroll near it, so it's already running when you get there.
     The icon covers the screen until the app has loaded (or for a few seconds at most).
     Pause switches the app off (the icon comes back) and play starts it again from 8:29. */
  var live = document.querySelector('[data-live]');
  if (live) {
    var LIVE = 'https://psage0817.github.io/wakeup/';
    var load = function () {
      if (live.querySelector('iframe')) return;
      var f = document.createElement('iframe');
      f.src = LIVE; f.title = 'Sleep Mode, running live';
      f.allow = 'autoplay; fullscreen';
      var show = function () { if (f.isConnected) live.classList.add('on'); };
      f.addEventListener('load', function () { setTimeout(show, 400); });
      setTimeout(show, 6000);
      var scr = live.querySelector('.live-screen');
      scr.insertBefore(f, scr.firstChild);
    };
    if ('IntersectionObserver' in window) {
      var seen = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { load(); seen.disconnect(); }
      }, { rootMargin: '400px 0px' });
      seen.observe(live);
    } else load();
    var pause = live.querySelector('[data-live-pause]');
    pause.addEventListener('click', function () {
      var f = live.querySelector('iframe');
      if (f) { live.classList.remove('on'); f.remove(); }
      else load();
      pause.textContent = f ? 'play' : 'pause';
      pause.setAttribute('aria-pressed', String(!!f));
    });
    live.querySelector('[data-live-fs]').addEventListener('click', function () {
      var el = live.querySelector('.live-screen');
      try { (el.requestFullscreen ? el.requestFullscreen() : Promise.reject()).catch(function () { window.open(LIVE, '_blank', 'noopener'); }); } catch (e) { window.open(LIVE, '_blank', 'noopener'); }
    });
  }
})();
