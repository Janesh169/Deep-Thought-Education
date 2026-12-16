/**
 * Lesson gates — every lesson unfolds one question at a time, in every chapter.
 *
 * Everything after the first unanswered question (concept check or PYQ) stays folded away until that question has
 * been tried: checked right or wrong, or "Show solution". Only the start of the next block shows through, fading out
 * under a lock badge; answering it unfolds the next part smoothly, down to the next unanswered question. The pager
 * (Previous / Next lesson) is never folded away.
 *
 * A question that has once been tried keeps its part open for good, even after "Try again": passed checkpoints are
 * remembered on the device (localStorage 'jee-prep:gates'), and any question that carries an answer counts as passed
 * too, so answers restored from a backup open their parts. "Clear all saved answers" closes everything again.
 *
 * Search is free to browse: opening a search result that is still folded away opens the lesson down to it, at once,
 * and that part stays open too (the questions above it count as passed checkpoints, answered or not).
 *
 * It only adds classes to the lesson's existing blocks and puts the badge inside the question it belongs to, never a
 * new block of its own: handwriting is stored by the position of each block in the lesson, which must not change.
 *
 *   LessonGate.folded()    the height still folded away in the open lesson (the reading bar adds it to the page's)
 *   LessonGate.reach(el)   make `el` visible: open its lesson down to the block it is in, without animation, so it can
 *                          be scrolled to straight away; returns `el` (used by search)
 *   LessonGate.has(ids)    whether any of these question ids is a passed checkpoint
 *   LessonGate.forget(ids) these questions are checkpoints again: their lessons fold back up (used by "Reset this
 *                          lesson" / "Reset chapter progress", content/shared/reset.js)
 */
(function () {
  'use strict';
  var view = document.getElementById('view');
  if (!view || !window.MutationObserver) return;

  var KEY = 'jee-prep:gates', passed = {};
  try { passed = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { passed = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(passed)); } catch (e) { /* memory only */ } }
  function motionOK() { return window.FX && FX.motionOK ? FX.motionOK() : !document.documentElement.classList.contains('motion-off'); }

  var LOCK = '<svg class="gate__lock" viewBox="0 0 24 24" aria-hidden="true"><path class="gate__shackle" d="M8 11V8.2a4 4 0 0 1 8 0V11"/>' +
    '<rect x="5.25" y="11" width="13.5" height="9.5" rx="2.8"/><path d="M12 14.9v1.9"/></svg>';

  function isQ(el) { return el.classList.contains('q') && !!el.dataset.qid; }
  function isPassed(q) { return q.classList.contains('is-locked') || !!passed[q.dataset.qid]; }
  /** Blocks that are never folded away, or that are not lesson content (the scorecard comes with the content). */
  function isFrame(el) { return el.classList.contains('lesson__hero') || el.classList.contains('pager') || el.tagName === 'TEMPLATE' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE'; }
  function isContent(el) { return !isFrame(el) && !el.classList.contains('summary') && !el.hidden; }

  /** Where the lesson stops for now: the first unanswered question with something to read after it. */
  function stopOf(kids) {
    for (var i = 0; i < kids.length; i++) {
      if (!isQ(kids[i]) || isPassed(kids[i])) continue;
      for (var j = i + 1; j < kids.length; j++) if (isContent(kids[j])) return { at: i, peek: j };
    }
    return null;
  }

  function badge(art, q) {
    var qs = Array.prototype.filter.call(art.children, isQ), n = qs.indexOf(q) + 1;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'gate';
    b.innerHTML = '<span class="gate__ico">' + LOCK + '</span><span class="gate__text"><b>Answer to unlock the next part</b>' +
      '<small>Checkpoint ' + n + ' of ' + qs.length + '</small></span>';
    b.setAttribute('aria-label', 'The rest of this lesson opens once you have tried this question (checkpoint ' + n + ' of ' + qs.length + '). Go to the question.');
    return b;
  }

  /** Bring a lesson in line with its answers. `animate`: unfold what just opened (after an answer), rather than snap. */
  function apply(art, animate) {
    var kids = Array.prototype.slice.call(art.children), stop = stopOf(kids), g = art.__gate || (art.__gate = { q: null, b: null, peek: null });
    var q = stop ? kids[stop.at] : null, peek = stop ? kids[stop.peek] : null;
    if (g.q === q && g.peek === peek) { if (q) place(art); return; }
    var oldPeek = g.peek, oldBadge = g.b, oldQ = g.q;

    kids.forEach(function (el, i) {
      var held = !!stop && i > stop.at && !isFrame(el) && el !== peek;
      el.classList.toggle('gate-held', held);
      if (el === peek) {
        el.classList.add('gate-peek'); el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true');
      } else if (el.classList.contains('gate-peek')) {
        el.classList.remove('gate-peek'); el.removeAttribute('inert'); el.removeAttribute('aria-hidden');
      }
    });

    g.q = q; g.peek = peek; g.b = null;
    if (q) { q.classList.add('gate-at'); g.b = badge(art, q); q.appendChild(g.b); }

    var opening = animate && motionOK() && oldPeek && oldPeek !== peek && !oldPeek.classList.contains('gate-held') && !art.hidden;
    function release() { if (oldBadge) oldBadge.remove(); if (oldQ && oldQ !== art.__gate.q) oldQ.classList.remove('gate-at'); }
    if (oldBadge && opening) {
      // the old badge stays above the opening block while its lock springs open and it fades away
      oldBadge.classList.add('is-opening'); oldBadge.setAttribute('aria-hidden', 'true'); oldBadge.tabIndex = -1;
      setTimeout(release, 720);
    } else release();
    if (opening) unfold(oldPeek);
    if (q) place(art);
    if (!opening && animate) after(art, 0);
  }

  /** The block that was peeking grows to its full height while its fade lifts. */
  function unfold(el) {
    var h0 = el.getBoundingClientRect().height;
    el.classList.add('gate-opening'); el.style.height = h0 + 'px';
    var h1 = el.scrollHeight;
    if (h1 <= h0 + 2) { finish(); return; }
    void el.offsetWidth;
    el.classList.add('is-open'); el.style.height = h1 + 'px';
    var done = false, t = setTimeout(finish, 950);
    el.addEventListener('transitionend', function te(e) { if (e.target === el && e.propertyName === 'height') { el.removeEventListener('transitionend', te); finish(); } });
    function finish() {
      if (done) return; done = true; clearTimeout(t);
      el.classList.remove('gate-opening', 'is-open'); el.style.height = '';
      after(el.closest('.lesson'), 0);
    }
  }

  /** After something opened: labs redraw at their new size. */
  function after(art, ms) {
    setTimeout(function () {
      if (window.Sim && Sim.refreshAll) Sim.refreshAll();
      window.dispatchEvent(new Event('resize'));
    }, ms);
  }

  /** The badge sits over the faded peek, a little below the middle of what shows of it. */
  function place(art) {
    var g = art.__gate; if (!g || !g.q || !g.b || !g.peek || art.hidden) return;
    var qr = g.q.getBoundingClientRect(), pr = g.peek.getBoundingClientRect(), bh = g.b.offsetHeight || 56;
    if (!qr.height || !pr.height) return;
    var drop = Math.max(8, pr.top - qr.bottom + pr.height * 0.56 - bh / 2);
    g.b.style.setProperty('--gate-drop', drop.toFixed(1) + 'px');
  }
  function placeAll() { Array.prototype.forEach.call(view.querySelectorAll('.lesson:not([hidden])'), place); }
  var placeRaf = 0;
  function placeSoon() { if (!placeRaf) placeRaf = requestAnimationFrame(function () { placeRaf = 0; placeAll(); }); }
  window.addEventListener('resize', placeSoon);
  window.addEventListener('hashchange', function () { setTimeout(placeSoon, 30); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeSoon);
  if (window.ResizeObserver) new ResizeObserver(placeSoon).observe(view);

  function lessonOf(el) { var a = el.parentElement; return a && a.classList.contains('lesson') ? a : null; }
  function blockOf(el) { while (el && el.parentElement && !el.parentElement.classList.contains('lesson')) el = el.parentElement; return el && el.parentElement ? el : null; }
  function applyAll(root, animate) {
    Array.prototype.forEach.call((root || view).querySelectorAll('.lesson'), function (art) {
      Array.prototype.forEach.call(art.children, function (q) { if (isQ(q) && q.classList.contains('is-locked') && !passed[q.dataset.qid]) { passed[q.dataset.qid] = 1; dirty = true; } });
      apply(art, animate);
    });
    if (dirty) { dirty = false; save(); }
  }
  var dirty = false;

  /* answers come and go through the quiz engine's paint(), which toggles .is-locked on the question */
  new MutationObserver(function (recs) {
    var arts = [], changed = false;
    recs.forEach(function (r) {
      var q = r.target; if (!q.classList || !q.classList.contains('q')) return;
      var was = /(^|\s)is-locked(\s|$)/.test(r.oldValue || ''), now = q.classList.contains('is-locked');
      if (was === now) return;
      var art = lessonOf(q); if (!art || !isQ(q)) return;
      if (now && !passed[q.dataset.qid]) { passed[q.dataset.qid] = 1; changed = true; }
      if (arts.indexOf(art) < 0) arts.push(art);
    });
    if (changed) save();
    arts.forEach(function (art) { apply(art, true); });
  }).observe(view, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });

  /* a chapter's lessons just arrived (its saved answers are already painted) */
  window.addEventListener('deepthought:chapter', function () { applyAll(view, false); placeSoon(); });

  /* "Clear all saved answers" starts every lesson over, folded */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('button') : null; if (!t) return;
    if (t.id === 'resetAll') {
      var st = window.JEEApp && JEEApp.state ? JEEApp.state() : null;
      if (st && (!st.answers || !Object.keys(st.answers).length)) {
        passed = {}; save();
        Array.prototype.forEach.call(view.querySelectorAll('.lesson'), function (art) { apply(art, false); });
      }
      return;
    }
    if (t.classList.contains('gate')) {
      var q = t.closest('.q'); if (!q) return;
      q.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: 'center' });
      q.classList.remove('flash'); void q.offsetWidth; q.classList.add('flash');
      var first = q.querySelector('.opt:not([disabled]), .q__num input:not([disabled])');
      if (first) setTimeout(function () { try { first.focus({ preventScroll: true }); } catch (err) { first.focus(); } }, motionOK() ? 450 : 0);
    }
  });

  /** How much taller the open lesson would be with nothing folded away (so the reading bar can count the whole lesson).
   *  Measured by unfolding everything for an instant, without a repaint in between; cached per checkpoint and width. */
  function folded() {
    var art = view.querySelector('.lesson:not([hidden])'), g = art && art.__gate;
    if (!g || !g.q || !g.peek) return 0;
    var key = g.q.dataset.qid + '|' + art.clientWidth;
    if (g.fold && g.fold.key === key) return g.fold.h;
    var held = Array.prototype.filter.call(art.children, function (el) { return el.classList.contains('gate-held'); });
    var shut = art.offsetHeight;
    held.forEach(function (el) { el.classList.remove('gate-held'); });
    g.peek.classList.remove('gate-peek'); g.b.style.display = 'none';
    var open = art.offsetHeight;
    held.forEach(function (el) { el.classList.add('gate-held'); });
    g.peek.classList.add('gate-peek'); g.b.style.display = '';
    var h = Math.max(0, open - shut);
    if (!art.querySelector(':scope > .gate-opening')) g.fold = { key: key, h: h }; // mid-unfold heights are not final
    return h;
  }

  window.LessonGate = {
    folded: folded,
    reach: function (el) {
      var blk = el && blockOf(el), art = blk && blk.parentElement;
      if (!blk || !(blk.classList.contains('gate-held') || blk.classList.contains('gate-peek'))) return el;
      // every question above the result counts as passed, so the lesson stays open down to it
      var kids = Array.prototype.slice.call(art.children), at = kids.indexOf(blk);
      kids.slice(0, at).forEach(function (q) { if (isQ(q)) passed[q.dataset.qid] = 1; });
      save(); apply(art, false); after(art, 0);
      return el;
    },
    has: function (ids) { return ids.some(function (id) { return !!passed[id]; }); },
    forget: function (ids) {
      ids.forEach(function (id) { delete passed[id]; });
      save();
      Array.prototype.forEach.call(view.querySelectorAll('.lesson'), function (art) { apply(art, false); });
    },
  };

  applyAll(view, false);
})();
