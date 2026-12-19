/**
 * Welcome-back recap — coming back to a chapter after 12 hours or more, the learner first sees what the chapter has
 * covered so far, from its start to exactly where they stopped in the lesson they are opening.
 *
 *   Earlier lessons   each lesson's own Recap box (callout kind="recap"); a lesson without one gives its key ideas, or
 *                     at least the titles of its parts
 *   This lesson       only the part already read: the titles of the parts read so far, with their key ideas, JEE traps
 *                     and recaps, then "You stopped here" naming the part to pick up from. Nothing past that point, and
 *                     nothing still folded behind a lesson gate (content/shared/gate.js), is shown
 *
 * "Where they stopped" is the furthest block of the lesson that has been scrolled to (its top past the middle of the
 * screen), remembered per lesson. Lessons read before this module existed fall back to the last answered question.
 * A block folded away again (by "Reset lesson") no longer counts, so the recap never runs ahead of the lesson.
 *
 * The last time anything was done in each chapter is kept too, refreshed while the learner reads; opening one of its
 * lessons RECAP_AFTER or more later shows the recap once. A quiet "Recap so far" link in the line above every lesson's
 * title opens it at any time. Both are kept on the device (localStorage 'jee-prep:recap').
 *
 * The recap shows copies of the lesson's own rendered boxes (formulas included). Patched into the end of assets/app.js
 * after the lesson resets (tools/add_chapter.py apply_shared). Like them it only adds a link inside a lesson's title
 * block, never a block of a lesson's own: handwriting is stored by the position of each block in the lesson.
 */
(function () {
  'use strict';
  var view = document.getElementById('view'), mf = document.getElementById('manifest'), M;
  if (!view || !mf) return;
  try { M = JSON.parse(mf.textContent); } catch (e) { return; }

  var RECAP_AFTER = 12 * 3600 * 1000, KEY = 'jee-prep:recap', HEARTBEAT = 60 * 1000;
  var store = { seen: {}, far: {} };
  try { var s0 = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s0 && typeof s0 === 'object') { store.seen = s0.seen || {}; store.far = s0.far || {}; } } catch (e) { /* fresh */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* memory only */ } }

  function chapterById(id) { for (var i = 0; i < M.chapters.length; i++) if (M.chapters[i].id === id) return M.chapters[i]; return null; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ico(n) { return '<svg class="ico" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
  function motionOK() { return window.FX && FX.motionOK ? FX.motionOK() : !document.documentElement.classList.contains('motion-off'); }
  function lessonEl(cid, n) { return view.querySelector('.lesson[data-chapter="' + cid + '"][data-lesson="' + n + '"]'); }
  function openLesson() { return view.querySelector('.lesson:not([hidden])'); }
  function keyOf(art) { return art.dataset.chapter + '/' + art.dataset.lesson; }

  function isFrame(el) { return el.classList.contains('lesson__hero') || el.classList.contains('pager') || el.classList.contains('summary') || /^(TEMPLATE|SCRIPT|STYLE)$/.test(el.tagName); }
  function isFolded(el) { return el.classList.contains('gate-held') || el.classList.contains('gate-peek'); }
  function isQ(el) { return el.classList.contains('q') && !!el.dataset.qid; }

  /** The index (among the lesson's blocks) of the furthest block read, never past what is unfolded. -1: nothing yet. */
  function stopIndex(art) {
    var kids = art.children, far = store.far[keyOf(art)];
    if (typeof far !== 'number') { // read before this module: the last answered question
      far = -1;
      for (var j = 0; j < kids.length; j++) if (isQ(kids[j]) && kids[j].classList.contains('is-locked')) far = j;
    }
    var last = -1;
    for (var i = 0; i < kids.length && i <= far; i++) {
      if (isFrame(kids[i]) || kids[i].hidden) continue;
      if (isFolded(kids[i])) break;
      last = i;
    }
    return last;
  }

  /** Clean copy of a lesson box for the recap: no ids, search anchors or interactive leftovers. */
  function copy(el) {
    var c = el.cloneNode(true);
    [c].concat(Array.prototype.slice.call(c.querySelectorAll('*'))).forEach(function (n) {
      n.removeAttribute('id'); n.removeAttribute('data-find'); n.removeAttribute('inert'); n.removeAttribute('aria-hidden');
      n.classList && n.classList.remove('gate-held', 'gate-peek', 'gate-at', 'find-hit', 'flash');
    });
    // KaTeX keeps its visual layer aria-hidden; put that back where we stripped it
    Array.prototype.forEach.call(c.querySelectorAll('.katex-html'), function (k) { k.setAttribute('aria-hidden', 'true'); });
    Array.prototype.forEach.call(c.querySelectorAll('.gate, canvas, button'), function (k) { k.remove(); });
    return c;
  }
  /** A part's title as rendered (formulas included), and as plain text for the "Next up" line. */
  function titleHTML(h) { var c = copy(h); return c.innerHTML.trim(); }
  function titleText(h) { var c = h.cloneNode(true); Array.prototype.forEach.call(c.querySelectorAll('.katex-mathml'), function (m) { m.remove(); }); return c.textContent.replace(/\s+/g, ' ').trim(); }
  function titlesIn(block) { return Array.prototype.filter.call(block.querySelectorAll('h2'), function (h) { return h.textContent.trim(); }).map(titleHTML); }
  function lessonTitlesOf(art) {
    var out = [];
    Array.prototype.forEach.call(art.children, function (b) { if (!isFrame(b) && !isQ(b)) out = out.concat(titlesIn(b)); });
    return out;
  }
  function answeredIn(art) {
    var a = (window.JEEApp && JEEApp.state && JEEApp.state().answers) || {}, qs = art.querySelectorAll('.q[data-qid]'), n = 0;
    Array.prototype.forEach.call(qs, function (q) { if (a[q.dataset.qid]) n++; });
    return { n: n, of: qs.length };
  }

  /** Everything the recap shows for lesson n of chapter ch, opened at art. null when there is nothing to recap yet. */
  function collect(ch, art) {
    var n = +art.dataset.lesson, parts = [];
    for (var i = 1; i < n; i++) {
      var la = lessonEl(ch.id, i), l = ch.lessons[i - 1]; if (!la || !l) continue;
      var boxes = la.querySelectorAll('.callout--recap');
      if (!boxes.length) boxes = la.querySelectorAll('.callout--key');
      var ans = answeredIn(la);
      parts.push({ n: i, title: l.title, boxes: Array.prototype.slice.call(boxes), titles: boxes.length ? [] : lessonTitlesOf(la), untried: ans.of > 0 && ans.n === 0 });
    }
    var kids = art.children, stop = stopIndex(art), topics = [], cur = null, next = null;
    for (var k = 0; k <= stop; k++) {
      var b = kids[k]; if (isFrame(b) || b.hidden || isQ(b)) continue;
      var ts = titlesIn(b);
      if (ts.length || !cur) { cur = { title: ts.join(' · '), boxes: [], at: k }; topics.push(cur); }
      Array.prototype.forEach.call(b.querySelectorAll('.callout--key, .callout--trap, .callout--recap'), function (c) { cur.boxes.push(c); });
    }
    topics = topics.filter(function (t) { return t.title || t.boxes.length; });
    // the part to pick up from: the one the reader was in, or the next one if they had reached its end
    for (var m = stop + 1; m < kids.length && !next; m++) if (!isFrame(kids[m]) && !kids[m].hidden && titlesIn(kids[m]).length) next = { title: titleText(kids[m].querySelector('h2')), at: m };
    if (!parts.length && !topics.length) return null;
    return { ch: ch, art: art, n: n, lesson: ch.lessons[n - 1], parts: parts, topics: topics, stop: stop, next: next };
  }

  function ago(ms) {
    var h = Math.floor(ms / 3600000), d = Math.floor(ms / 86400000);
    if (d >= 2) return d + ' days';
    if (d === 1) return 'a day';
    return h + ' hours';
  }

  /* ── the panel ── */
  var box = null, lastFocus = null, current = null;
  function render(r, away) {
    var h = '<div class="rc__scrim" data-rc-close></div>' +
      '<div class="rc__panel glass" role="dialog" aria-modal="true" aria-labelledby="rcTitle">' +
      '<header class="rc__head"><div><p class="eyebrow">' + (away ? 'Welcome back · ' + esc(ago(away)) + ' since you were here' : 'Recap so far') + '</p>' +
      '<h2 id="rcTitle">' + esc(r.ch.title) + ', up to where you stopped</h2>' +
      '<p class="rc__sub">' + (r.parts.length ? (r.parts.length > 1 ? 'Lessons 1–' + r.parts.length : 'Lesson 1') + ', then ' : '') + 'Lesson ' + r.n + ' (“' + esc(r.lesson.title) + '”) as far as you got.</p></div>' +
      '<button type="button" class="btn btn--ghost rc__close" data-rc-close aria-label="Close the recap">' + ico('close') + '</button></header>' +
      '<div class="rc__body prose">';
    if (r.parts.length > 2) h += '<p class="rc__tools"><button type="button" class="reset-link rc__all" data-rc-all>Open every lesson</button></p>';
    r.parts.forEach(function (p, i) {
      var open = i >= r.parts.length - 2; // the two lessons just before this one start open, older ones folded
      h += '<details class="rc__part"' + (open ? ' open' : '') + ' data-rc-part="' + p.n + '"><summary><span class="rc__num">' + p.n + '</span><b>' + esc(p.title) + '</b>' +
        (p.untried ? '<small>not tried yet</small>' : '') + '</summary><div class="rc__boxes"></div></details>';
    });
    h += '<section class="rc__now"><h3><span class="rc__num rc__num--now">' + r.n + '</span>' + esc(r.lesson.title) + ' <small>so far</small></h3>';
    if (!r.topics.length) h += '<p class="rc__empty">You had only just opened this lesson.</p>';
    r.topics.forEach(function (t, i) { h += '<div class="rc__topic" data-rc-topic="' + i + '">' + (t.title ? '<h4>' + ico('check') + '<span>' + t.title + '</span></h4>' : '') + '<div class="rc__boxes"></div></div>'; });
    h += '<p class="rc__here">' + ico('pin') + '<span><b>You stopped here.</b> ' + (r.next ? 'Next up: “' + esc(r.next.title) + '”.' : 'Pick up from the end of what you read.') + '</span></p></section>';
    h += '</div><footer class="rc__foot"><button type="button" class="btn btn--primary" data-rc-go>Continue where I left off' + ico('arrow') + '</button></footer></div>';
    box.innerHTML = h;
    // the lesson's own rendered boxes, copied in
    r.parts.forEach(function (p) {
      var dst = box.querySelector('[data-rc-part="' + p.n + '"] .rc__boxes');
      p.boxes.forEach(function (b) { dst.appendChild(copy(b)); });
      if (p.titles.length) dst.insertAdjacentHTML('beforeend', '<ul class="rc__list">' + p.titles.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>');
    });
    r.topics.forEach(function (t, i) {
      var dst = box.querySelector('[data-rc-topic="' + i + '"] .rc__boxes');
      t.boxes.forEach(function (b) { dst.appendChild(copy(b)); });
    });
  }
  function open(r, away) {
    if (!box) { box = document.createElement('div'); box.className = 'rc'; box.hidden = true; document.body.appendChild(box); }
    current = r; lastFocus = document.activeElement;
    render(r, away);
    box.hidden = false; void box.offsetWidth; box.classList.add('is-on');
    document.documentElement.classList.add('rc-open');
    var go = box.querySelector('[data-rc-go]'); if (go) setTimeout(function () { try { go.focus({ preventScroll: true }); } catch (e) { go.focus(); } }, 30);
    if (window.FX && FX.play) FX.play('reveal');
  }
  function close(toStop) {
    if (!box || box.hidden) return;
    var r = current; current = null;
    box.classList.remove('is-on'); document.documentElement.classList.remove('rc-open');
    setTimeout(function () { if (!box.classList.contains('is-on')) { box.hidden = true; box.innerHTML = ''; } }, motionOK() ? 240 : 0);
    if (toStop && r) here(r); else if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* gone */ }
  }
  /** Scroll the lesson to the block where the reader stopped, and mark it for a moment. */
  function here(r) {
    var el = r.stop >= 0 ? r.art.children[r.stop] : null; if (!el) return;
    setTimeout(function () {
      el.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: el.offsetHeight > innerHeight * 0.7 ? 'end' : 'center' });
      el.classList.remove('rc-here'); void el.offsetWidth; el.classList.add('rc-here');
      setTimeout(function () { el.classList.remove('rc-here'); }, 2600);
    }, 60);
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-rc-close], [data-rc-go], [data-rc-all], .recap-link') : null; if (!t) return;
    if (t.classList.contains('recap-link')) { var art = t.closest('.lesson'), ch = art && chapterById(art.dataset.chapter), r = ch && collect(ch, art); if (r) open(r, 0); return; }
    if (t.hasAttribute('data-rc-all')) { Array.prototype.forEach.call(box.querySelectorAll('.rc__part'), function (d) { d.open = true; }); t.remove(); return; }
    close(t.hasAttribute('data-rc-go'));
  });
  document.addEventListener('keydown', function (e) {
    if (!box || box.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); return; }
    if (e.key === 'Tab') { // keep focus inside the panel
      var f = Array.prototype.filter.call(box.querySelectorAll('button, summary, a[href]'), function (x) { return x.offsetParent; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  }, true);
  window.addEventListener('hashchange', function () { close(false); });

  /* ── the "Recap so far" link above a lesson's title ── */
  var LINK_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v4l2.5 2.5"/><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4v4.4h4.4"/></svg>';
  function decorate(art) {
    var hero = art.querySelector(':scope > .lesson__hero'), line = hero && hero.querySelector(':scope > .eyebrow'); if (!line) return;
    var want = +art.dataset.lesson > 1 || stopIndex(art) >= 0, has = line.querySelector('.recap-lesson');
    if (!want) { if (has) has.remove(); return; }
    if (has) return;
    var span = document.createElement('span'); span.className = 'recap-lesson';
    span.innerHTML = ' · <button type="button" class="reset-link recap-link">' + LINK_ICO + 'Recap so far</button>';
    var reset = line.querySelector('.reset-lesson');
    if (reset) line.insertBefore(span, reset); else line.appendChild(span);
  }

  /* ── when a lesson opens: show the recap if the chapter has been left alone long enough ── */
  var shown = null;
  function onShow() {
    var art = openLesson();
    if (!art) { shown = null; return; }
    var k = keyOf(art), cid = art.dataset.chapter, ch = chapterById(cid);
    decorate(art);
    if (k === shown || !ch) return;
    shown = k;
    var now = Date.now(), last = store.seen[cid];
    store.seen[cid] = now; save();
    if (typeof last === 'number' && now - last >= RECAP_AFTER) {
      var r = collect(ch, art);
      if (r) setTimeout(function () { if (openLesson() === art) open(r, now - last); }, 350);
    }
  }
  window.addEventListener('hashchange', function () { setTimeout(onShow, 60); });
  window.addEventListener('deepthought:chapter', function () { setTimeout(onShow, 120); });

  /* ── while reading: how far down the lesson, and that the chapter is still in use ── */
  var raf = 0, beat = 0;
  function track() {
    raf = 0;
    var art = openLesson(); if (!art || (box && !box.hidden)) return;
    var k = keyOf(art), kids = art.children, line = innerHeight * 0.5, far = typeof store.far[k] === 'number' ? store.far[k] : -1, moved = false;
    // folded up again since (Reset lesson, Clear all saved answers): start counting from what is still open
    if (far >= 0 && (!kids[far] || isFolded(kids[far]))) { far = stopIndex(art); store.far[k] = far; moved = true; }
    for (var i = Math.max(0, far + 1); i < kids.length; i++) {
      var el = kids[i];
      if (isFrame(el) || el.hidden) continue;
      if (isFolded(el) || el.getBoundingClientRect().top > line) break;
      far = i; moved = true;
    }
    var now = Date.now();
    if (moved) { store.far[k] = far; decorate(art); }
    if (moved || now - beat > HEARTBEAT) { beat = now; store.seen[art.dataset.chapter] = now; save(); }
  }
  function soon() { if (!raf) raf = requestAnimationFrame(track); }
  window.addEventListener('scroll', soon, { passive: true });
  document.addEventListener('click', soon, true);
  document.addEventListener('keydown', soon, true);

  setTimeout(onShow, 120);
})();
