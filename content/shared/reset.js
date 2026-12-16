/**
 * Reset one lesson or one chapter — start it over without touching anything else.
 *
 * Two quiet text buttons, each shown only when there is something to reset:
 *   "Reset lesson"             at the end of the small line above a lesson's title ("Chapter · Lesson 2 · 35 min"),
 *                              which is never folded away (the scorecard at the end is, until the lesson is open)
 *   "Reset chapter progress"   at the foot of a chapter overview
 *
 * Resetting clears the saved answers of that lesson's (or chapter's) questions and folds its lesson gates back up
 * (content/shared/gate.js). Every other answer, the handwritten notes, settings, ambient sound and "Jump back in" stay
 * exactly as they are.
 *
 * Patched into the end of assets/app.js after the lesson gates, like them (tools/add_chapter.py apply_shared). It only
 * adds a button inside a lesson's title block and at the end of the chapter overview, never a block of a lesson's own:
 * handwriting is stored by the position of each block in the lesson, which must not change.
 */
(function () {
  'use strict';
  var view = document.getElementById('view'), mf = document.getElementById('manifest'), M;
  if (!view || !mf || !window.MutationObserver) return;
  try { M = JSON.parse(mf.textContent); } catch (e) { return; }

  function chapterById(id) { for (var i = 0; i < M.chapters.length; i++) if (M.chapters[i].id === id) return M.chapters[i]; return null; }
  /** The question ids of one lesson (n) or of the whole chapter. */
  function idsOf(ch, n) {
    var out = [];
    (n ? [ch.lessons[n - 1]] : ch.lessons).forEach(function (l) { if (l) l.questions.forEach(function (q) { out.push(q.id); }); });
    return out;
  }
  function app() { return window.JEEApp && JEEApp.state && JEEApp.replace ? JEEApp : null; }
  function hasProgress(ids) {
    var st = app() && JEEApp.state(), a = (st && st.answers) || {};
    return ids.some(function (id) { return !!a[id]; }) || !!(window.LessonGate && LessonGate.has && LessonGate.has(ids));
  }
  var ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/></svg>';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function reset(ids) {
    var st = JEEApp.state();
    st.answers = st.answers || {};
    ids.forEach(function (id) { delete st.answers[id]; });
    JEEApp.replace(st); // repaints every question, scorecards, the sidebar and the page
    // after the repaint: the questions are unlocked, so their checkpoints can close again
    if (window.LessonGate && LessonGate.forget) LessonGate.forget(ids);
  }

  /** Put the buttons where they belong (idempotent: runs after every re-render of a scorecard or the overview). */
  function decorate() {
    if (!app()) return;
    Array.prototype.forEach.call(view.querySelectorAll('.lesson > .lesson__hero'), function (hero) {
      var art = hero.parentElement, ch = chapterById(art.dataset.chapter), n = +art.dataset.lesson;
      var line = hero.querySelector(':scope > .eyebrow'), btn = hero.querySelector('.reset-lesson');
      var want = !!(ch && line && hasProgress(idsOf(ch, n)));
      if (!want) { if (btn) btn.remove(); return; }
      if (btn) return;
      line.insertAdjacentHTML('beforeend', '<span class="reset-lesson"> · <button type="button" class="reset-link" data-reset="' + esc(ch.id) + '" data-lesson="' + n + '">' + ICO + 'Reset lesson</button></span>');
    });
    var home = document.getElementById('home'), m = /^#\/c\/([\w-]+)\/?$/.exec(location.hash), ch = m && chapterById(m[1]);
    if (!home || !home.querySelector('.chapter--page')) return;
    var foot = home.querySelector(':scope > .reset-foot'), want = !!(ch && hasProgress(idsOf(ch)));
    if (!want) { if (foot) foot.remove(); return; }
    if (!foot) home.insertAdjacentHTML('beforeend', '<p class="reset-foot"><button type="button" class="reset-link" data-reset="' + esc(ch.id) + '">' + ICO + 'Reset chapter progress</button></p>');
  }

  // a lesson's scorecard is rebuilt whenever its answers change, the chapter overview whenever it is shown: watch those
  var raf = 0;
  new MutationObserver(function (recs) {
    for (var i = 0; i < recs.length; i++) {
      var t = recs[i].target;
      if (t.id === 'home' || (t.classList && t.classList.contains('summary'))) {
        if (!raf) raf = requestAnimationFrame(function () { raf = 0; decorate(); });
        return;
      }
    }
  }).observe(view, { childList: true, subtree: true });
  window.addEventListener('deepthought:chapter', function () { setTimeout(decorate, 0); });

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('.reset-link') : null; if (!t || !app()) return;
    var ch = chapterById(t.dataset.reset); if (!ch) return;
    var n = +t.dataset.lesson || 0, l = n && ch.lessons[n - 1];
    var what = l ? 'Lesson ' + n + ' (“' + l.title + '”)' : 'every lesson of ' + ch.title;
    if (!confirm('Start ' + what + ' over?\n\n' + (l ? 'Its answers are cleared and the lesson folds up again.' : 'Their answers are cleared and every lesson folds up again.') +
      ' Other ' + (l ? 'lessons and chapters' : 'chapters') + ', your handwritten notes and settings are kept.')) return;
    reset(idsOf(ch, n));
    if (window.FX && FX.toast) FX.toast('<span><b>' + esc(l ? 'Lesson ' + n + ' reset' : ch.title + ' reset') + '</b> · ready to start again</span>', 3200);
    decorate();
  });

  decorate();
})();
