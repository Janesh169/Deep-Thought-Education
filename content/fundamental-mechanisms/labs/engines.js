/**
 * The Four Engines card: a tab on the right edge of every Fundamental Mechanisms lesson that slides out a pocket
 * card of the four engines: one short row each (name and a one-line cue), which expands to the engine's question,
 * both endings and its lessons. It starts closed, so a student first tries to recall an engine and only then peeks; the engine of the
 * lesson being read is marked. Not a lab: it lives here only because this file is the chapter's own script, run once
 * when chapters/fundamental-mechanisms.js loads. It adds nothing inside a lesson (handwriting is stored by the
 * position of each lesson block), only one element at the end of <body>, shown on this chapter's lessons.
 */
(function () {
  'use strict';
  if (window.FMEngines || !document.body) return;
  var CID = 'fundamental-mechanisms';
  var GEAR = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M33.7 16.9 L37.8 17.7 L37.8 22.3 L33.7 23.1 L31.8 27.5 L34.3 31.0 L31.0 34.3 L27.5 31.8 L23.1 33.7 L22.3 37.8 L17.7 37.8 L16.9 33.7 L12.5 31.8 L9.0 34.3 L5.7 31.0 L8.2 27.5 L6.3 23.1 L2.2 22.3 L2.2 17.7 L6.3 16.9 L8.2 12.5 L5.7 9.0 L9.0 5.7 L12.5 8.2 L16.9 6.3 L17.7 2.2 L22.3 2.2 L23.1 6.3 L27.5 8.2 L31.0 5.7 L34.3 9.0 L31.8 12.5Z" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="20" cy="20" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  // [number, name, one-line cue, lessons, the engine's question, [answer, ending], [answer, ending], more]  (Lesson 1, "The four engines")
  var ENGINES = [
    [1, 'The carbonyl', 'Leaving group on C=O?', [2, 3, 4], 'Is there a leaving group on the carbonyl carbon?',
      ['No', 'addition: Grignard, hydride, HCN, bisulphite, oximes'],
      ['Yes', 'substitution: esters, amides, acid chlorides, anhydrides']],
    [2, 'The α-carbon', 'H on the carbon next to C=O?', [5, 6, 7], 'Is there an H on the carbon next to C=O?',
      ['Yes', 'a base pulls it off: enolates, aldol, iodoform, HVZ'],
      ['No', 'Cannizzaro'], 'Plus decarboxylation.'],
    [3, 'Nitrogen’s lone pair', 'Is N’s lone pair free?', [8, 9, 10], 'Where is nitrogen’s lone pair, and is it free?',
      ['Free', 'strong base, good attacker: alkyl amines, benzylamine'],
      ['Shared', 'weak: aniline (ring), amides (C=O)'], 'Acetylation, carbylamine, Hinsberg, diazonium salts.'],
    [4, 'Charge stability', 'How well is the charge held?', [11], 'How well does the molecule hold its charge?',
      ['Calm anion', 'strong acid'],
      ['Free lone pair', 'strong base'], 'Spread or pull the charge: the atom holding it, resonance, −I / +I, hybridisation.']
  ];
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lessons(ls) { return ls.length > 1 ? 'Lessons ' + ls[0] + '–' + ls[ls.length - 1] : 'Lesson ' + ls[0]; }

  var html = '<button type="button" class="fm-eng__tab" aria-expanded="false" aria-controls="fm-eng-panel" title="The four engines (G)">' +
    '<span class="fm-eng__gear">' + GEAR + '</span><span class="fm-eng__label">4 engines</span></button>' +
    '<div class="fm-eng__panel glass" id="fm-eng-panel" role="dialog" aria-label="The four engines" hidden>' +
    '<div class="fm-eng__head"><b>The four engines</b><button type="button" class="fm-eng__close" aria-label="Close">×</button></div>' +
    '<div class="fm-eng__list">' + ENGINES.map(function (e) {
      return '<details data-engine="' + e[0] + '"><summary><i>' + e[0] + '</i><span><b>' + esc(e[1]) + '</b><small>' + esc(e[2]) + '</small></span></summary>' +
        '<div class="fm-eng__body"><p class="fm-eng__q">' + esc(e[4]) + '</p>' +
        '<ul class="fm-eng__forks">' + [e[5], e[6]].map(function (f) { return '<li><b>' + esc(f[0]) + '</b> ' + esc(f[1]) + '</li>'; }).join('') + '</ul>' +
        '<p class="fm-eng__more">' + (e[7] ? esc(e[7]) + ' ' : '') + lessons(e[3]) + '.</p></div></details>';
    }).join('') + '</div></div>';

  var root = document.createElement('div');
  root.className = 'fm-eng'; root.setAttribute('data-tone', 'orchid'); root.hidden = true; root.innerHTML = html;
  document.body.appendChild(root);
  var tab = root.querySelector('.fm-eng__tab'), panel = root.querySelector('.fm-eng__panel');

  function lessonNo() { var m = new RegExp('^#/c/' + CID + '/(\\d+)').exec(location.hash); return m ? parseInt(m[1], 10) : 0; }
  function setOpen(open, focus) {
    panel.hidden = !open; root.classList.toggle('is-open', open); tab.setAttribute('aria-expanded', String(open));
    if (open && focus) root.querySelector('.fm-eng__close').focus();
    if (!open && focus) tab.focus();
  }
  function sync() {
    var n = lessonNo();
    root.hidden = !n;
    if (!n) { setOpen(false); return; }
    [].forEach.call(root.querySelectorAll('.fm-eng__list > details'), function (li) {
      var e = ENGINES[+li.getAttribute('data-engine') - 1];
      li.classList.toggle('is-here', e[3].indexOf(n) >= 0);
    });
  }
  tab.addEventListener('click', function () { setOpen(panel.hidden, true); });
  root.querySelector('.fm-eng__close').addEventListener('click', function () { setOpen(false, true); });
  document.addEventListener('keydown', function (e) {
    if (root.hidden) return;
    if (e.key === 'Escape' && !panel.hidden) { setOpen(false, true); return; }
    var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if ((e.key === 'g' || e.key === 'G') && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); setOpen(panel.hidden, true); }
  });
  document.addEventListener('pointerdown', function (e) { if (!panel.hidden && !root.contains(e.target)) setOpen(false); });
  window.addEventListener('hashchange', sync);
  sync();
  window.FMEngines = { open: function () { setOpen(true); }, close: function () { setOpen(false); } };
})();
