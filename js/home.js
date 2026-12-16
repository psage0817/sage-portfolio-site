/* home.js: the home page.
   - the opening: the window opens, its screen switches on and the day plays up to now
   - the transport: play/pause holds the waves and the train, previous/next swap the city,
     the seek bar is the time of day; the clock in the menu bar opens the same slider
   - minimize and full screen in the title bar, the rotating words, the work filters */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function toast(m) { if (window.SP) window.SP.toast(m); }

  /* the seek bar is the time of day: fill it up to the thumb */
  var range = document.getElementById('sky-time');
  function fill() { range.style.setProperty('--p', (range.value / 1439 * 100).toFixed(2) + '%'); }
  range.addEventListener('input', fill);
  setInterval(fill, 500); fill();

  /* previous / next: the other city */
  var picks = { sd: document.querySelector('[data-pick-city="sd"]'), stl: document.querySelector('[data-pick-city="stl"]') };
  function city() { return document.querySelector('[data-sky]').getAttribute('data-city'); }
  document.querySelectorAll('[data-city-step]').forEach(function (b) {
    b.addEventListener('click', function () { (city() === 'sd' ? picks.stl : picks.sd).click();  });
  });

  /* play / pause the waves and the train */
  var play = document.querySelector('[data-play]');
  play.addEventListener('click', function () {
    var on = play.getAttribute('aria-pressed') !== 'true';
    play.setAttribute('aria-pressed', String(on));
    window.SPGlassPaused = !on;
  });

  /* minimize / widen */
  var desk = document.querySelector('.desk'), heroP = document.querySelector('.hero-player');
  document.querySelector('.win-min').addEventListener('click', function () {
    var on = heroP.classList.toggle('is-min'); this.setAttribute('aria-pressed', String(on));
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 480);
  });
  document.querySelector('.win-max').addEventListener('click', function () {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else heroP.requestFullscreen().catch(function () { toast('full screen isn’t available here'); });
    } catch (e) { toast('full screen isn’t available here'); }
  });

  /* the opening: the window opens, its screen switches on and the day plays from nine hours ago up to now.
     Grab the seek bar or draw on the glass to take over. */
  var h1 = document.querySelector('.hero-copy h1');
  // 450ms in, then gaps of 80, 66, 54ms...: a wave rather than an even tick
  h1.innerHTML = h1.textContent.split(' ').map(function (w, i) {
    var d = 450 + 80 * (1 - Math.pow(0.82, i)) / (1 - 0.82);
    return '<span class="w" style="--d:' + Math.round(d) + 'ms">' + w + '</span>';
  }).join(' ');
  var nowBtn = document.querySelector('[data-now]'), lapseOn = false;

  /* the hint: a new message on the glass. ok or the x closes it (drawing a stroke closes it too, in sky.js) */
  var msg = document.querySelector('.msg'), msgClosed = false;
  if (msg) {
    // clicks on the message don't draw on the glass behind it
    msg.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    msg.querySelectorAll('[data-msg-close]').forEach(function (b) {
      b.addEventListener('click', function () {
        msgClosed = true;
        // if it's still popping, hold it where it is, then fade out from there
        if (msg.classList.contains('pop')) {
          var cs = getComputedStyle(msg);
          msg.style.opacity = cs.opacity; msg.style.transform = cs.transform;
          msg.classList.remove('pop'); void msg.offsetWidth;
          msg.style.opacity = ''; msg.style.transform = '';
        }
        msg.classList.add('is-fall');
        setTimeout(function () { msg.classList.add('is-gone'); }, 240);
      });
    });
    msg.addEventListener('keydown', function (e) { if (e.key === 'Escape') msg.querySelector('.msg-ok').click(); });
  }
  function frame(v) { range.value = ((v % 1440) + 1440) % 1440; range.dispatchEvent(new Event('input')); fill(); }
  function lapse(dur, delay) {
    nowBtn.click();
    var target = Number(range.value), start = target - 540, t0 = 0;
    lapseOn = true; heroP.classList.add('lapsing');
    // the first frame goes in straight away, in the same moment as "now" was worked out,
    // so the window never shows the current time before the day starts playing
    frame(start);
    function step(now) {
      if (!lapseOn) return;
      if (!t0) t0 = now;
      var k = Math.min(1, (now - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      frame(Math.round(start + (target - start) * e));
      if (k < 1) requestAnimationFrame(step); else endLapse(true);
    }
    setTimeout(function () { if (lapseOn) requestAnimationFrame(step); }, delay || 0);
  }
  function endLapse(toNow) {
    if (!lapseOn) return;
    lapseOn = false; heroP.classList.remove('lapsing');
    if (toNow) nowBtn.click();
    // the hint pops up like a notification the moment the day lands on now
    if (msg && msg.classList.contains('later')) {
      setTimeout(function () {
        msg.classList.remove('later'); msg.classList.add('pop');
        msg.addEventListener('animationend', function () { msg.classList.remove('pop'); }, { once: true });
      }, toNow ? 120 : 0);
    }
  }
  range.addEventListener('pointerdown', function () { endLapse(false); });
  range.addEventListener('keydown', function () { endLapse(false); });
  document.querySelector('[data-sky]').addEventListener('pointerdown', function () { endLapse(true); });
  var introRan = false;
  function intro() {
    // with reduced motion there's no opening: the message is simply there
    if (reduce) { if (msg) msg.classList.remove('later'); return; }
    endLapse(false);
    // the first time, the page head has already started the window opening; replays restart it
    if (introRan || !root.classList.contains('opening')) { root.classList.remove('opening'); void heroP.offsetWidth; root.classList.add('opening'); }
    introRan = true;
    if (msg && !msgClosed) msg.classList.add('later');
    clearTimeout(window.__openT); window.__openT = setTimeout(function () { root.classList.remove('opening'); }, 2600);
    // the day starts playing as the window opens
    lapse(3600, 350);
  }
  window.SPIntro = function () { window.scrollTo(0, 0); intro(); };

  /* the time slider in the menu bar: the same time as the big seek bar */
  var clockBtn = document.querySelector('.clock'), pop = document.getElementById('clock-pop'), mini = document.getElementById('mini-time');
  function syncMini() {
    if (document.activeElement !== mini) mini.value = range.value;
    mini.style.setProperty('--p', (mini.value / 1439 * 100).toFixed(2) + '%');
    pop.querySelectorAll('[data-go-city]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-go-city') === city())); });
  }
  function setPop(on) { pop.hidden = !on; clockBtn.setAttribute('aria-expanded', String(on)); if (on) syncMini(); }
  clockBtn.addEventListener('click', function () { setPop(pop.hidden); });
  document.addEventListener('pointerdown', function (e) { if (!pop.hidden && !e.target.closest('.clock-wrap')) setPop(false); });
  pop.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setPop(false); clockBtn.focus(); } });
  mini.addEventListener('input', function () { endLapse(false); range.value = mini.value; range.dispatchEvent(new Event('input')); fill(); syncMini(); });
  pop.querySelector('[data-now-proxy]').addEventListener('click', function () { nowBtn.click(); syncMini(); });
  pop.querySelectorAll('[data-go-city]').forEach(function (b) { b.addEventListener('click', function () { picks[b.getAttribute('data-go-city')].click(); syncMini();  }); });
  setInterval(function () { if (!pop.hidden) syncMini(); }, 400);
  range.addEventListener('input', function () { if (!pop.hidden) syncMini(); });
  // the day starts playing when the window's photo is ready (js/sky.js), so it never plays on a dark screen
  (window.SPSkyReady || Promise.resolve()).then(intro);

  /* the rotating words, one slot at a time */
  var WORDS = {
    adj: ['human centered', 'coffee addicted', 'animal loving', 'music obsessed'],
    tail: ['is based in st. louis and san diego', 'has too many tabs open', 'loooves to sing', 'always takes the scenic route']
  };
  var idx = { adj: 0, tail: 0 }, turn = 0;
  if (!reduce) setInterval(function () {
    var key = turn++ % 2 ? 'tail' : 'adj', el = document.querySelector('[data-rotate="' + key + '"]');
    el.classList.add('out');
    setTimeout(function () { idx[key] = (idx[key] + 1) % WORDS[key].length; el.textContent = WORDS[key][idx[key]]; el.classList.remove('out'); }, 360);
  }, 3200);

  /* filters */
  var projs = document.querySelectorAll('.proj');
  document.querySelectorAll('[data-filter]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-filter');
      document.querySelectorAll('[data-filter]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      projs.forEach(function (p) {
        // a card can sit in more than one filter (data-cat="extra code"); a data-only card shows just for its own filter
        var cats = p.getAttribute('data-cat').split(' ');
        var hide = p.hasAttribute('data-only') ? cats.indexOf(f) < 0 : (f !== 'all' && cats.indexOf(f) < 0);
        // the ones that come back settle in, instead of popping into place
        if (p.hidden && !hide) {
          p.classList.remove('is-back'); void p.offsetWidth; p.classList.add('is-back');
          p.addEventListener('animationend', function () { p.classList.remove('is-back'); }, { once: true });
        }
        p.hidden = hide;
      });
      // the design extras row hides when none of its cards are showing
      var exp = document.querySelector('[data-experiments]');
      if (exp) exp.hidden = !exp.querySelector('.proj:not([hidden])');
    });
  });

  /* the work cards: each card's clip loops while it's on screen (not for people who turn off animations) */
  document.querySelectorAll('[data-exp-loop]').forEach(function (v) {
    if (reduce || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { var r = v.play(); if (r && r.catch) r.catch(function () {}); } else v.pause(); });
    }, { rootMargin: '100px 0px' }).observe(v);
  });

})();
