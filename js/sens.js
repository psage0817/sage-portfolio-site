/* sens.js: the sens synth project page.
   - the hero: play, pause, restart, seek and sound for the screen recording (it starts muted)
   - the clips in "how you play" and the easter egg, which loop only while they're on screen
   - try it live: the real app loads into the window only when someone switches it on */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function mmss(t) { t = Math.max(0, t || 0); return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); }

  /* ---------- the hero ---------- */
  var v = document.querySelector('[data-hero-video]');
  if (v) {
    var play = document.querySelector('[data-vplay]'), seek = document.querySelector('[data-vseek]');
    var cur = document.querySelector('[data-cur]'), dur = document.querySelector('[data-dur]'), snd = document.querySelector('[data-sound]');
    var go = function () { var r = v.play(); if (r && r.catch) r.catch(function () { sync(); }); };
    function sync() { play.setAttribute('aria-pressed', String(!v.paused)); snd.setAttribute('aria-pressed', String(!v.muted)); }
    v.addEventListener('loadedmetadata', function () { dur.textContent = mmss(v.duration); });
    v.addEventListener('timeupdate', function () {
      if (!v.duration) return;
      var p = v.currentTime / v.duration;
      if (document.activeElement !== seek) seek.value = Math.round(p * 1000);
      seek.style.setProperty('--p', (p * 100).toFixed(2) + '%');
      cur.textContent = mmss(v.currentTime);
    });
    ['play', 'pause', 'volumechange'].forEach(function (e) { v.addEventListener(e, sync); });
    play.addEventListener('click', function () { if (v.paused) go(); else v.pause(); });
    document.querySelector('[data-vrestart]').addEventListener('click', function () { v.currentTime = 0; go(); });
    seek.addEventListener('input', function () { if (v.duration) v.currentTime = seek.value / 1000 * v.duration; });
    // the synth is half the point: one button turns the recording's sound on
    snd.addEventListener('click', function () { v.muted = !v.muted; if (!v.muted && v.paused) go(); });
    // with reduced motion it waits for play; otherwise it plays (muted) while it's on screen
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { if (v.dataset.user !== 'paused') go(); } else v.pause(); }); }, { threshold: .25 }).observe(v);
      play.addEventListener('click', function () { v.dataset.user = v.paused ? 'paused' : ''; });
    }
    sync();
  }

  /* ---------- the short clips in "how you play": they loop like gifs, but only while they're on screen.
     With reduced motion they stay still on their first frame, and a click plays or pauses them. */
  document.querySelectorAll('[data-clip]').forEach(function (c) {
    var play = function () { var r = c.play(); if (r && r.catch) r.catch(function () {}); };
    if (reduce) {
      c.style.cursor = 'pointer';
      c.addEventListener('click', function () { if (c.paused) play(); else c.pause(); });
      return;
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) play(); else c.pause(); }); }, { rootMargin: '120px 0px' }).observe(c);
    else { c.autoplay = true; play(); }
  });

  /* ---------- try it live ---------- */
  var live = document.querySelector('[data-live]');
  if (live) {
    var LIVE = 'https://psage0817.github.io/sens-synth/';
    live.querySelector('[data-live-on]').addEventListener('click', function () {
      if (live.classList.contains('on')) return;
      var f = document.createElement('iframe');
      f.src = LIVE; f.title = 'sens synth, running live';
      // the app asks for the camera itself; this lets it ask from inside the window
      f.allow = 'camera; microphone; autoplay; fullscreen';
      live.querySelector('.live-screen').appendChild(f);
      live.classList.add('on');
      var off = live.querySelector('[data-live-off]'); if (off) off.hidden = false;
    });
    var offBtn = live.querySelector('[data-live-off]');
    if (offBtn) offBtn.addEventListener('click', function () {
      var f = live.querySelector('iframe'); if (f) f.remove();   // removing it switches the camera off too
      live.classList.remove('on'); offBtn.hidden = true;
    });
    var fs = live.querySelector('[data-live-fs]');
    if (fs) fs.addEventListener('click', function () {
      var el = live.querySelector('.live-screen');
      try { (el.requestFullscreen ? el.requestFullscreen() : Promise.reject()).catch(function () { window.open(LIVE, '_blank', 'noopener'); }); } catch (e) { window.open(LIVE, '_blank', 'noopener'); }
    });
  }
})();
