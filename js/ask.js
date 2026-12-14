/* ask about sage: a small messenger window that answers questions about me.
   Any element with data-ask opens it (the "ask sage" link in the menu bar, and "ask sagebot" in the start menu).
   The answers come from window.SPAskCfg.endpoint, a small worker (chat/worker.js) that holds the
   API key and my notes; it streams plain text back. A page can pass its own SPAskCfg.send instead. */
(function () {
  'use strict';
  // the worker's address, once it's deployed (chat/README.md has the steps). until then the chat stays hidden.
  var ENDPOINT = 'https://ask-sage.sagepark.workers.dev';
  var cfg = window.SPAskCfg = window.SPAskCfg || {};
  cfg.endpoint = cfg.endpoint || ENDPOINT;
  if (!cfg.endpoint && !cfg.send) return;
  var EMAIL = 'sagespark19@gmail.com';
  var MAX_TURNS = 12, MAX_LEN = 500;
  var LINK_HOSTS = /^(www\.)?(sagepark\.design|linkedin\.com|issuu\.com|instagram\.com|psage0817\.github\.io)$/;
  var TRY = cfg.suggestions || ['what is your design process?', 'what is your favorite project?', 'what is your favorite part of design?', 'what do you do outside of design?', 'explain your personal branding'];
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');

  var svgX = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3 3 9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
  var svgNew = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M10 6.2A4 4 0 1 1 8.7 3.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M9.3 1.2v2.4H6.9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var win = document.createElement('section');
  win.className = 'ask'; win.id = 'ask'; win.dataset.state = 'closed';
  win.setAttribute('role', 'dialog'); win.setAttribute('aria-modal', 'false'); win.setAttribute('aria-labelledby', 'ask-title');
  win.innerHTML =
    '<div class="ask-bar"><span class="app-orb" aria-hidden="true"></span><span class="t" id="ask-title">sagebot <span>· s.park messenger</span></span>' +
      '<button class="msg-x ask-new" type="button" data-ask-new aria-label="Start a new chat" title="new chat">' + svgNew + '</button>' +
      '<button class="msg-x" type="button" data-ask-close aria-label="Close sagebot">' + svgX + '</button></div>' +
    '<div class="ask-paper">' +
      '<ol class="ask-log" aria-live="polite" aria-relevant="additions"></ol>' +
      '<form class="ask-form"><label class="sr-only" for="ask-in">ask sagebot a question</label>' +
        '<textarea id="ask-in" rows="1" maxlength="' + MAX_LEN + '" placeholder="ask me anything about my work…" enterkeyhint="send" autocomplete="off"></textarea>' +
        '<button class="ask-send" type="submit" aria-label="Send" disabled>' +
          '<svg class="go" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3.5M3.8 7.5 8 3.3l4.2 4.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '<svg class="stop" viewBox="0 0 16 16" aria-hidden="true"><rect x="4.5" y="4.5" width="7" height="7" rx="1.5" fill="currentColor"/></svg>' +
        '</button></form>' +
    '</div>' +
    '<p class="ask-note">sagebot is an ai that answers from my site and resume, and it can get things wrong. for anything important, email me at <a href="mailto:' + EMAIL + '">' + EMAIL + '</a>.</p>';
  document.body.appendChild(win);

  document.querySelectorAll('.nav-ask[hidden]').forEach(function (b) { b.hidden = false; });

  var scrim = document.createElement('div'); scrim.className = 'ask-scrim'; scrim.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(scrim, win);
  var root = document.documentElement;
  function keyboard() {
    var vv = window.visualViewport; if (!vv) return;
    win.style.setProperty('--ask-kb', Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + 'px');
  }
  if (window.visualViewport) { visualViewport.addEventListener('resize', keyboard); visualViewport.addEventListener('scroll', keyboard); }

  var log = win.querySelector('.ask-log'), form = win.querySelector('.ask-form'), box = win.querySelector('textarea'), send = win.querySelector('.ask-send');
  var turns = [], busy = null, opener = null, epoch = 0;

  // ---- text: paragraphs, with links only to my own places, set as text (never as markup) ----
  function fill(el, text) {
    el.textContent = '';
    String(text).trim().split(/\n\s*\n/).forEach(function (para) {
      var p = document.createElement('p');
      var re = /(https:\/\/[^\s)]+[^\s).,!?;:'"])|([A-Za-z0-9._%+-]+@gmail\.com)/g, at = 0, m;
      while ((m = re.exec(para))) {
        p.appendChild(document.createTextNode(para.slice(at, m.index)));
        var a = document.createElement('a'), ok = false;
        if (m[1]) { try { var u = new URL(m[1]); ok = LINK_HOSTS.test(u.hostname); } catch (e) {} if (ok) { a.href = m[1]; a.textContent = m[1].replace(/^https:\/\/(www\.)?/, ''); if (!/sagepark\.design$/.test(new URL(m[1]).hostname)) { a.target = '_blank'; a.rel = 'noopener'; } } }
        else if (m[2] === EMAIL) { ok = true; a.href = 'mailto:' + EMAIL; a.textContent = EMAIL; }
        p.appendChild(ok ? a : document.createTextNode(m[0]));
        at = m.index + m[0].length;
      }
      p.appendChild(document.createTextNode(para.slice(at)));
      el.appendChild(p);
    });
  }
  function row(who, text) {
    var li = document.createElement('li'); li.className = 'ask-' + who;
    var b = document.createElement('div'); b.className = 'ask-bubble';
    if (text != null) fill(b, text);
    li.appendChild(b); log.appendChild(li); scroll();
    return b;
  }
  // follow the newest message only while the reader is already at the bottom, so scrolling up to reread isn't yanked away
  var stick = true;
  function scroll(force) { if (force) stick = true; if (stick) log.scrollTop = log.scrollHeight; }
  log.addEventListener('scroll', function () { stick = log.scrollHeight - log.scrollTop - log.clientHeight < 48; }, { passive: true });

  // an answer can end with one line of follow-ups: "[more] question | question". it never shows as text.
  function split(text) {
    text = String(text || '');
    var m = /\[more\]([^\n]*)/i.exec(text), more = [];
    if (m) {
      more = m[1].split('|').map(function (q) { return q.trim().replace(/^[↳>\-\s]+/, '').slice(0, 120); }).filter(Boolean).slice(0, 4);
      text = text.slice(0, m.index);
    } else text = text.replace(/\[(m(o(r(e)?)?)?)?$/i, ''); // half a marker while it streams in
    return { body: text.trim(), more: more };
  }
  function questions(list, cls, label) {
    var li = document.createElement('li'); li.className = 'ask-try' + (cls ? ' ' + cls : '');
    if (label) { var p = document.createElement('p'); p.textContent = label; li.appendChild(p); }
    var ul = document.createElement('ul');
    list.forEach(function (q) {
      var it = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      if (cls) { var arrow = document.createElement('span'); arrow.className = 'arr'; arrow.setAttribute('aria-hidden', 'true'); arrow.textContent = '↳'; b.appendChild(arrow); }
      b.appendChild(document.createTextNode(q));
      b.addEventListener('click', function () { ask(q); });
      it.appendChild(b); ul.appendChild(it);
    });
    li.appendChild(ul); log.appendChild(li); scroll();
  }
  function followUps(list) { if (list && list.length) questions(list, 'ask-more'); }

  function greet() {
    log.textContent = '';
    row('them', 'hi! i’m sagebot, sage’s ai twin.\n\nask away!');
    if (cfg.showSuggestions === false || turns.length) return;
    questions(TRY, '', 'you could ask');
  }
  function restore() {
    greet();
    turns.forEach(function (t) { row(t.role === 'user' ? 'me' : 'them', t.content); });
    var last = turns[turns.length - 1];
    if (last && last.role === 'assistant') followUps(last.more);
  }

  // ---- sending ----
  function viaEndpoint(list, onText, signal) {
    if (!cfg.endpoint) return Promise.reject({ code: 'no_endpoint' });
    return fetch(cfg.endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: list }), signal: signal })
      .then(function (r) {
        if (r.status === 429) throw { code: 'rate_limited' };
        if (!r.ok || !r.body) throw { code: 'upstream_error' };
        var rd = r.body.getReader(), dec = new TextDecoder(), text = '';
        return (function pump() {
          return rd.read().then(function (c) {
            if (c.done) return text;
            text += dec.decode(c.value, { stream: true }); onText(text); return pump();
          });
        })();
      });
  }

  function ask(q) {
    q = String(q || '').trim().slice(0, MAX_LEN);
    if (!q || busy) return;
    log.querySelectorAll('.ask-try').forEach(function (l) { l.remove(); });
    stick = true; row('me', q);
    turns.push({ role: 'user', content: q });
    box.value = ''; grow(); update();
    var bubble = row('them', null);
    bubble.innerHTML = '<span class="ask-dots" aria-label="thinking"><i></i><i></i><i></i></span>';
    var my = epoch, ctl = new AbortController(); busy = ctl; win.classList.add('busy'); update();
    var list = turns.slice(-MAX_TURNS).map(function (t) { return { role: t.role, content: t.content }; }); if (list[0].role !== 'user') list = list.slice(1);
    var got = '';
    var go = (cfg.send || viaEndpoint)(list, function (t) { got = t; var b = split(t).body; if (b) { fill(bubble, b); scroll(); } }, ctl.signal);
    Promise.resolve(go).then(function (text) {
      if (my !== epoch) return; // the chat was cleared while this was answering
      var s = split(text || got);
      if (!s.body) throw { code: 'empty' };
      fill(bubble, s.body); turns.push({ role: 'assistant', content: s.body, more: s.more }); save();
      followUps(s.more);
    }).catch(function (e) {
      if (my !== epoch) return;
      var keep = split((e && e.text) || got).body;
      if (e && (e.code === 'cancelled' || e.name === 'AbortError')) {
        if (keep) { fill(bubble, keep); turns.push({ role: 'assistant', content: keep }); save(); }
        else { bubble.parentNode.remove(); turns.pop(); }
        return;
      }
      if (keep) { fill(bubble, keep); turns.push({ role: 'assistant', content: keep }); }
      else bubble.parentNode.remove();
      var li = document.createElement('li'); li.className = 'ask-err'; var b = document.createElement('div'); b.className = 'ask-bubble';
      fill(b, e && e.code === 'rate_limited'
        ? 'that’s a lot of questions at once. give it a minute, or email me at ' + EMAIL + '.'
        : 'something went wrong and i couldn’t answer. you can try again, or email me at ' + EMAIL + '.');
      li.appendChild(b); log.appendChild(li); scroll();
    }).then(function () {
      busy = null; win.classList.remove('busy'); update();
      if (win.dataset.state === 'open' && !matchMedia('(hover: none)').matches) box.focus();
    });
  }

  function update() {
    send.disabled = !busy && !box.value.trim();
    send.setAttribute('aria-label', busy ? 'Stop the answer' : 'Send');
  }
  function grow() { box.style.height = 'auto'; box.style.height = Math.min(box.scrollHeight, 120) + 'px'; }
  box.addEventListener('input', function () { grow(); update(); });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!busy) ask(box.value); }
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); if (busy) busy.abort(); else ask(box.value); });

  // the conversation lasts while this tab is open, across pages
  function save() { try { sessionStorage.setItem('sp-ask', JSON.stringify(turns.slice(-MAX_TURNS))); } catch (e) {} }
  try { var s = JSON.parse(sessionStorage.getItem('sp-ask') || '[]'); if (Array.isArray(s)) turns = s.filter(function (t) { return t && (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string'; }).map(function (t) { return { role: t.role, content: t.content, more: Array.isArray(t.more) ? t.more.filter(function (q) { return typeof q === 'string'; }).slice(0, 4) : [] }; }); } catch (e) {}
  restore();

  // ---- open and close ----
  function triggers() { return document.querySelectorAll('[data-ask]'); }
  function open(from) {
    if (win.dataset.state === 'open') { box.focus(); return; }
    opener = from || document.activeElement;
    // the "sage says" tip sits where the chat opens: put it away
    var tip = document.querySelector('.msg[data-note]:not(.later):not(.is-gone) [data-msg-close]'); if (tip) tip.click();
    win.dataset.state = 'open'; root.classList.add('ask-open'); keyboard();
    triggers().forEach(function (t) { t.setAttribute('aria-expanded', 'true'); });
    scroll(true);
    // phones: don't pop the keyboard up over the conversation straight away
    if (!matchMedia('(hover: none)').matches) setTimeout(function () { box.focus({ preventScroll: true }); }, reduce.matches ? 0 : 60);
    else send.focus({ preventScroll: true });
  }
  function close() {
    if (win.dataset.state !== 'open') return;
    win.dataset.state = 'closed'; root.classList.remove('ask-open');
    triggers().forEach(function (t) { t.setAttribute('aria-expanded', 'false'); });
    if (opener && opener.isConnected && opener !== document.body && getComputedStyle(opener).visibility !== 'hidden') opener.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-ask]');
    if (t) { e.preventDefault(); win.dataset.state === 'open' ? close() : open(t); }
  });
  win.querySelector('[data-ask-close]').addEventListener('click', close);
  scrim.addEventListener('click', close);
  // the reload button: forget this conversation and start over
  function fresh() {
    epoch++; if (busy) busy.abort();
    turns = []; save(); greet();
    box.value = ''; grow(); update();
    if (!matchMedia('(hover: none)').matches) box.focus({ preventScroll: true });
  }
  win.querySelector('[data-ask-new]').addEventListener('click', fresh);
  win.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); if (busy) busy.abort(); else close(); } });
  triggers().forEach(function (t) { t.setAttribute('aria-controls', 'ask'); t.setAttribute('aria-expanded', 'false'); });

  window.SPAsk = {
    open: open, close: close,
    reset: fresh,
    refresh: function () { restore(); }
  };
})();
