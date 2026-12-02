/* sens.js: the sens synth project page.
   - the hero: play, pause, restart, seek and sound for the screen recording (it starts muted)
   - the chord pad: hold a letter (or a to g) to hear its chord, through the same synth as the app
   - the songs: drawn from SONGS below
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

  /* ---------- the chord pad ----------
     the same synth as the app (psage0817.github.io/sens-synth), ported from its code: each chord is a
     bass note plus the chord's notes from C3 up, and each note is two slightly detuned sawtooths and a
     sine, with a slow vibrato, through a soft low-pass, a short reverb and a gentle compressor.
     A chord rings while the letter is held, like holding the sign up to the camera. */
  var SHAPES = { maj: [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7] };
  var SUFFIX = { maj: '', m: 'm', '7': '7', maj7: 'maj7', sus4: 'sus4' };
  var PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  var NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  var pad = document.querySelector('[data-pad]');
  if (pad) {
    var ac = null, bus = null, playing = null, kind = 'maj';
    var out = pad.querySelector('[data-pad-chord]'), notes = pad.querySelector('[data-pad-notes]');
    var hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
    function reverb(c) {
      var len = c.sampleRate * 2.2, buf = c.createBuffer(2, len, c.sampleRate);
      for (var ch = 0; ch < 2; ch++) { var d = buf.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
      var cv = c.createConvolver(); cv.buffer = buf; return cv;
    }
    function audio() {
      if (!ac) {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
        ac = new AC();
        var master = ac.createGain(); master.gain.value = .8;
        var comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
        bus = ac.createBiquadFilter(); bus.type = 'lowpass'; bus.frequency.value = 1900; bus.Q.value = .6;
        var dry = ac.createGain(); dry.gain.value = .8;
        var wet = ac.createGain(); wet.gain.value = .32;
        bus.connect(dry).connect(comp);
        bus.connect(reverb(ac)).connect(wet).connect(comp);
        comp.connect(master).connect(ac.destination);
      }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    }
    function voice(c, midi, level) {
      var t = c.currentTime, f = hz(midi), g = c.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + .09); g.gain.setTargetAtTime(level * .82, t + .09, .4);
      g.connect(bus);
      var lfo = c.createOscillator(); lfo.frequency.value = 5.1;
      var depth = c.createGain(); depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(f * .0035, t + .6);
      lfo.connect(depth);
      var oscs = [['sawtooth', -7, .32], ['sawtooth', 7, .32], ['sine', 0, .7]].map(function (o) {
        var osc = c.createOscillator(); osc.type = o[0]; osc.frequency.value = f; osc.detune.value = o[1];
        depth.connect(osc.frequency);
        var vg = c.createGain(); vg.gain.value = o[2];
        osc.connect(vg).connect(g); osc.start(t); return osc;
      });
      lfo.start(t);
      return function stop(at) {
        g.gain.cancelScheduledValues(at); g.gain.setValueAtTime(g.gain.value, at); g.gain.setTargetAtTime(0, at, .16);
        oscs.concat([lfo]).forEach(function (o) { o.stop(at + 1.2); });
      };
    }
    function release() {
      if (!playing) return;
      var p = playing; playing = null;
      // a quick tap still rings for a moment, so it can be heard
      var at = Math.max(ac.currentTime, p.t0 + .45);
      p.stops.forEach(function (s) { s(at); });
      var k = pad.querySelector('[data-letter="' + p.letter + '"]'); if (k) k.classList.remove('on');
    }
    function press(letter) {
      var c = audio(); if (!c) return;
      release();
      var root = 48 + PC[letter], midi = [root - 12].concat(SHAPES[kind].map(function (s) { return root + s; }));
      var level = .22 / Math.sqrt(midi.length);
      playing = { letter: letter, t0: c.currentTime, stops: midi.map(function (m, i) { return voice(c, m, i === 0 ? level * .8 : level); }) };
      out.textContent = letter + SUFFIX[kind];
      notes.textContent = SHAPES[kind].map(function (s) { return NAMES[(root + s) % 12]; }).join(' · ');
      var k = pad.querySelector('[data-letter="' + letter + '"]'); if (k) k.classList.add('on');
    }
    pad.addEventListener('pointerdown', function (e) {
      var k = e.target.closest('[data-letter]'); if (!k || e.button > 0) return;
      e.preventDefault(); press(k.dataset.letter);
      try { k.setPointerCapture(e.pointerId); } catch (err) {}
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) { pad.addEventListener(ev, release); });
    // keyboard: Enter or Space on a focused letter, or a to g anywhere while the pad is on screen
    pad.addEventListener('keydown', function (e) {
      var k = e.target.closest('[data-letter]');
      if (k && (e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); press(k.dataset.letter); }
    });
    pad.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') release(); });
    pad.addEventListener('click', function (e) {
      var q = e.target.closest('[data-kind]');
      if (q) { kind = q.dataset.kind; pad.querySelectorAll('[data-kind]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === q)); }); }
    });
    var seen = false;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(pad);
    document.addEventListener('keydown', function (e) {
      if (!seen || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test(e.target.tagName) || e.target.closest('[data-letter]')) return;
      var L = e.key.toUpperCase(); if (PC[L] != null) { e.preventDefault(); press(L); }
    });
    document.addEventListener('keyup', function (e) { if (playing && e.key.toUpperCase() === playing.letter) release(); });
    addEventListener('blur', release);
  }

  /* ---------- the songs ---------- */
  var SONGS = [
    ['Fall 2026 · Sensasians & Reverb Fall Concert', [
      ['Put Your Records On x Libai', 'Corinne Bailey Rae, 李荣浩', 'Alexander Yang'],
      ['Ano Yume wo Nazotte', 'YOASOBI', 'Sophia Lu & Hanrui Xu'],
      ['The Cure', 'Olivia Rodrigo', 'Travis Kuo & Josh Cheng'],
      ['One of These Nights', 'Red Velvet', 'Travis Kuo']]],
    ['Spring 2026 · Cyber A-Sens-cion', [
      ['Cruel Angel’s Thesis', 'Yoko Takahashi', 'Sage Park & Travis Kuo', true],
      ['Leave the Door Open', 'Silk Sonic', 'Alexander Yang, Travis Kuo & Rena Wang'],
      ['Perfect Man', 'Shinhwa', 'Sophia Lu'],
      ['Isha’s Song', 'Eason Chan', 'Josh Cheng'],
      ['Michi Teyu Ku', 'Fujii Kaze', 'Travis Kuo & Kiki Sakano'],
      ['For Good', 'Stephen Schwartz', 'Travis Kuo'],
      ['Nightingale Lane', 'RAYE', 'Josh Cheng, Travis Kuo & Kiki Sakano']]],
    ['ICCA 2026', [
      ['Drag Path x Let Down', 'Twenty One Pilots, Radiohead', 'Sophia Lu'],
      ['Is This What Love Is?', 'Wasia Project', 'Josh Cheng & Travis Kuo']]],
    ['Fall 2025', [
      ['Vodka Cranberry', 'Conan Gray', 'Sophia Lu'],
      ['Everytime x All the Things You Never Knew', 'Britney Spears, Leehom Wang', 'Josh Cheng'],
      ['Free', 'KPop Demon Hunters', 'Travis Kuo & Ritvick'],
      ['Lover Girl', 'Laufey', 'Travis Kuo'],
      ['Your Idol', 'Saja Boys (KPop Demon Hunters)', 'Travis Kuo']]]
  ];
  var list = document.querySelector('[data-songs]');
  if (list) {
    var n = 0, esc = function (x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
    list.innerHTML = SONGS.map(function (g) {
      return '<p class="set-head">' + esc(g[0]) + '</p><ol class="set" start="' + (n + 1) + '">' + g[1].map(function (x) {
        n++;
        return '<li' + (x[3] ? ' class="mine"' : '') + '><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + ' · arr. ' + esc(x[2]) + '</span></li>';
      }).join('') + '</ol>';
    }).join('');
    var count = document.querySelector('[data-song-count]'); if (count) count.textContent = n + ' songs';
  }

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
