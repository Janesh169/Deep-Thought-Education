/* ═══════════════════════════ Lesson 9: Amine Detective ═══════════════════════════
   Four unlabelled bottles: a 1° aliphatic, a 1° aromatic, a 2° and a 3° amine, shuffled each round. Run the three
   classic tests on any bottle (every result goes into the notebook), name each bottle, then check. Every result
   follows from one question: how many N–H bonds does the nitrogen have, and is the ring attached? */
Sim.register('fm-amine-lab', function (stage) {
  'use strict';
  var KINDS = {
    p1al: { name: 'Ethanamine', f: 'C₂H₅NH₂', cls: '1° aliphatic' },
    p1ar: { name: 'Aniline', f: 'C₆H₅NH₂', cls: '1° aromatic' },
    s2: { name: 'Diethylamine', f: '(C₂H₅)₂NH', cls: '2°' },
    t3: { name: 'Triethylamine', f: '(C₂H₅)₃N', cls: '3°' },
  };
  var TESTS = [
    { id: 'hins', name: 'Hinsberg', full: 'Hinsberg: C₆H₅SO₂Cl, then KOH' },
    { id: 'carb', name: 'CHCl₃ + KOH', full: 'Carbylamine: CHCl₃ + alcoholic KOH, warm' },
    { id: 'nitr', name: 'HNO₂ → β-naphthol', full: 'NaNO₂ + HCl at 0–5 °C, then β-naphthol in NaOH' },
  ];
  var R = {
    hins: {
      p1al: ['dissolve', 'solid, dissolves in KOH', 'A white solid forms, then dissolves in KOH: a sulphonamide that still has an N–H, acidic enough to lose to the base. Primary amine.'],
      p1ar: ['dissolve', 'solid, dissolves in KOH', 'A white solid forms, then dissolves in KOH: a sulphonamide that still has an N–H, acidic enough to lose to the base. Primary amine.'],
      s2: ['ppt', 'solid, stays in KOH', 'A solid that stays put in KOH: the sulphonamide has no N–H left, so the base cannot dissolve it. Secondary amine.'],
      t3: ['none', 'no reaction', 'Nothing forms: with no N–H, the nitrogen cannot end up as a stable sulphonamide. Tertiary amine.'] },
    carb: {
      p1al: ['smell', 'foul smell!', 'A dreadful smell: an isocyanide, R–N≡C. Losing two HCl needs two N–H bonds, so this means a primary amine.'],
      p1ar: ['smell', 'foul smell!', 'A dreadful smell: an isocyanide, Ar–N≡C. Losing two HCl needs two N–H bonds, so this means a primary amine.'],
      s2: ['none', 'no smell', 'No smell: one N–H is not enough to make an isocyanide.'],
      t3: ['none', 'no smell', 'No smell: no N–H, no isocyanide.'] },
    nitr: {
      p1ar: ['dye', 'orange-red dye', 'A diazonium salt survives at 0–5 °C (the ring steadies it) and couples with β-naphthol to give an orange-red azo dye. Primary aromatic amine.'],
      p1al: ['bubbles', 'N₂ bubbles', 'Brisk bubbles even in the cold: an aliphatic diazonium ion falls apart at once into N₂ (and an alcohol). Primary aliphatic amine.'],
      s2: ['oil', 'yellow oil', 'A yellow oily layer: an N-nitrosamine, R₂N–N=O. Secondary amine.'],
      t3: ['none', 'no visible change', 'No visible change: a tertiary aliphatic amine just forms a soluble salt.'] },
  };
  var ORDER = ['p1al', 'p1ar', 's2', 't3'];
  var bottles, notes, calls, sel = 0, tests = 0, lastRun = null, checked = false, msg = '', tone = 'ink', rounds = 0, perfect = 0;
  var outB = stage.readout('Bottle'), outT = stage.readout('Tests run'), outS = stage.readout('Score');
  var bsel = FM.radio(stage, [['0', 'Bottle A'], ['1', 'Bottle B'], ['2', 'Bottle C'], ['3', 'Bottle D']], '0', function (v) { choose(+v); });
  TESTS.forEach(function (T) { stage.button({ label: T.name, onClick: function () { run(T.id); } }); });
  var callSel = FM.select(stage, 'Your call for bottle A', [['', '— choose —']].concat(ORDER.map(function (k) { return [k, KINDS[k].cls + ' (' + KINDS[k].name.toLowerCase() + ')']; })), '', function (v) { if (checked) return; calls[sel] = v || null; msg = ''; stage.invalidate(); });
  stage.button({ label: 'Check ✓', onClick: function () { check(); } });
  stage.button({ label: '↺ New bottles', onClick: function () { round(); } });
  function round() {
    bottles = FM.shuffle(ORDER.slice()); notes = [{}, {}, {}, {}]; calls = [null, null, null, null];
    sel = 0; tests = 0; lastRun = null; checked = false; msg = ''; tone = 'ink'; bsel.set('0'); sync(); stage.invalidate();
  }
  function sync() { callSel.set(calls[sel] || ''); var lab = callSel.el.parentNode.querySelector('span'); if (lab) lab.textContent = 'Your call for bottle ' + 'ABCD'[sel]; }
  function choose(i) { sel = i; bsel.set(String(i)); sync(); FM.fx('tap'); stage.invalidate(); }
  function run(id) {
    var kind = bottles[sel], r = R[id][kind];
    if (!notes[sel][id]) tests++;
    notes[sel][id] = r; lastRun = { id: id, kind: r[0], t: performance.now(), bottle: sel };
    msg = 'Bottle ' + 'ABCD'[sel] + ' · ' + TESTS.filter(function (T) { return T.id === id; })[0].full + ': ' + r[2]; tone = 'ink';
    FM.fx(r[0] === 'none' ? 'select' : 'tap');
    if (FM.motion()) { stage.setAnimating(true); setTimeout(function () { stage.setAnimating(false); stage.invalidate(); }, 3200); }
    stage.invalidate();
  }
  function check() {
    if (calls.some(function (x) { return !x; })) { msg = 'Name all four bottles first (pick a bottle, then use “Your call”).'; tone = 'warn'; FM.fx('wrong'); stage.invalidate(); return; }
    var good = calls.filter(function (x, i) { return x === bottles[i]; }).length;
    checked = true; rounds++; if (good === 4) perfect++;
    msg = (good === 4 ? 'All four right! ' : good + ' of 4 right. ') + 'You ran ' + tests + ' test' + (tests === 1 ? '' : 's') + '. The fewest possible is 3: the nitrous-acid test tells all four apart, and the last bottle is whatever is left.';
    tone = good === 4 ? 'ok' : 'bad'; FM.fx(good === 4 ? 'complete' : 'wrong'); stage.invalidate();
  }
  var last = null;
  FM.tap(stage, function (x, y) { if (!last) return; for (var i = 0; i < 4; i++) { var b = last.bx[i]; if (Math.abs(x - b[0]) < b[2] && y > b[1] - b[3] && y < b[1] + b[3]) { choose(i); return; } } });
  stage.host._fm = { choose: choose, run: run, call: function (i, k) { calls[i] = k; }, check: check, bottles: function () { return bottles; } }; // for scripted screenshots
  round();

  /* ── drawing helpers ── */
  function bottle(ctx, x, y, w, h, t, c, on, i) { // every bottle looks the same: no clues from colour
    ctx.save();
    if (on) FM.glow(ctx, x, y, w * 1.4, t.accent, 0.35);
    ctx.strokeStyle = on ? t.accent : t.ink3; ctx.lineWidth = on ? 2.2 : 1.5; ctx.fillStyle = t.plate;
    FM.rrect(ctx, x - w / 2, y - h / 2 + h * 0.22, w, h * 0.78, 8); ctx.fill(); ctx.stroke();
    FM.rrect(ctx, x - w * 0.2, y - h / 2, w * 0.4, h * 0.24, 3); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 0.35; ctx.fillStyle = t.ink3; FM.rrect(ctx, x - w / 2 + 3, y + h * 0.05, w - 6, h * 0.42, 6); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = t.ink; ctx.font = '800 ' + Math.round(w * 0.42) + 'px ' + FM.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ABCD'[i], x, y - h * 0.02);
    ctx.restore();
  }
  function tube(ctx, x, y, w, h, t, c, run, now) {
    var k = run ? Math.min(1, (now - run.t) / 2600) : 0, kind = run ? run.kind : 'none', top = y - h / 2, bot = y + h / 2, lev = top + h * 0.3;
    ctx.save();
    // liquid
    var col = kind === 'dye' ? 'rgba(232,96,40,' + (0.25 + 0.55 * k) + ')' : t.light ? 'rgba(80,120,170,.18)' : 'rgba(140,190,255,.14)';
    ctx.beginPath(); ctx.moveTo(x - w / 2, lev); ctx.lineTo(x - w / 2, bot - w / 2); ctx.arc(x, bot - w / 2, w / 2, Math.PI, 0, true); ctx.lineTo(x + w / 2, lev); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    if (kind === 'oil') { ctx.fillStyle = 'rgba(240,200,60,' + (0.7 * k) + ')'; ctx.fillRect(x - w / 2, lev, w, h * 0.09 * k + 1); }
    var seed = function (n) { return (Math.sin(n * 91.7) * 43758.5) % 1; };
    if (kind === 'ppt' || kind === 'dissolve' || kind === 'dye') {
      var gone = kind === 'dissolve' ? Math.max(0, (k - 0.55) / 0.45) : 0;
      for (var j = 0; j < 46; j++) {
        var fx = x + (Math.abs(seed(j)) - 0.5) * (w - 8), fall = Math.min(1, k * 1.6 + Math.abs(seed(j + 7)) * 0.3), fy = lev + 6 + (bot - lev - 14) * fall * (0.55 + 0.45 * Math.abs(seed(j + 3)));
        ctx.globalAlpha = (1 - gone) * Math.min(1, k * 3); ctx.fillStyle = kind === 'dye' ? '#e2501f' : t.ink;
        ctx.beginPath(); ctx.arc(fx, fy, 1.8, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (kind === 'dissolve' && k > 0.5) Sim.label(ctx, '+ KOH', x, top - 10, { size: 11, weight: 700, color: t.ok });
    }
    if (kind === 'bubbles') for (var b = 0; b < 14; b++) { var ph = ((now / 900) + Math.abs(seed(b))) % 1, bx = x + (Math.abs(seed(b + 2)) - 0.5) * (w - 10), by = bot - 10 - ph * (bot - lev - 12); ctx.strokeStyle = t.ink2; ctx.globalAlpha = 0.8 * Math.min(1, k * 4); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(bx, by, 2 + 2 * Math.abs(seed(b + 5)), 0, 7); ctx.stroke(); }
    ctx.globalAlpha = 1;
    if (kind === 'smell') for (var s = 0; s < 3; s++) { ctx.strokeStyle = c.nu; ctx.lineWidth = 2; ctx.globalAlpha = Math.min(1, k * 2) * (0.9 - s * 0.2); ctx.beginPath(); for (var q = 0; q <= 20; q++) { var yy = top - 6 - q * 2.4 - (now / 40 % 10), xx = x - 14 + s * 14 + Math.sin(q / 2.5 + now / 300 + s) * 5; if (q === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); } ctx.stroke(); }
    ctx.globalAlpha = 1;
    // glass
    ctx.strokeStyle = t.ink2; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - w / 2, top); ctx.lineTo(x - w / 2, bot - w / 2); ctx.arc(x, bot - w / 2, w / 2, Math.PI, 0, true); ctx.lineTo(x + w / 2, top); ctx.stroke();
    ctx.restore();
  }

  stage.draw(function (ctx, st) {
    var t = st.theme, c = FM.colors(stage), now = performance.now(), narrow = st.w < 560;
    var text = msg || 'Pick a bottle, run tests (the notebook records every result), name all four, then check. Can you do it in three tests?';
    var top = FM.caption(ctx, st, text, t, { color: tone === 'bad' ? c.nu : tone === 'ok' ? t.ok : tone === 'warn' ? t.warn : t.ink });
    var tubeW = narrow ? 0 : Math.min(150, st.w * 0.22), left = 14, right = st.w - 14 - tubeW;
    // bottles
    var bw = Math.min(54, (right - left) / 4 * 0.45), bh = bw * 1.25, by = 18 + bh / 2, bx = [];
    for (var i = 0; i < 4; i++) {
      var x = left + (right - left) * (i + 0.5) / 4; bx.push([x, by, bw * 0.6, bh / 2]);
      bottle(ctx, x, by, bw, bh, t, c, i === sel, i);
      var call = calls[i] ? KINDS[calls[i]].cls : '—', ok = checked && calls[i] === bottles[i];
      Sim.label(ctx, checked ? (ok ? '✓ ' : '✗ ') + KINDS[bottles[i]].cls : 'call: ' + call, x, by + bh / 2 + 12, { size: narrow ? 9.5 : 11, weight: 700, color: checked ? (ok ? t.ok : c.nu) : calls[i] ? t.ink : t.ink3 });
      if (checked) Sim.label(ctx, KINDS[bottles[i]].f, x, by + bh / 2 + 27, { size: 10.5, weight: 600, color: t.ink2 });
    }
    // the notebook
    var gy = by + bh / 2 + (checked ? 44 : 30), gh = top - gy - 10, rowH = Math.min(30, gh / 5), colW0 = narrow ? 28 : 64, colW = (right - left - colW0) / 3;
    ctx.save(); ctx.font = '700 ' + (narrow ? 9.5 : 11) + 'px ' + FM.FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillStyle = t.ink3;
    TESTS.forEach(function (T, j) { ctx.fillText(narrow ? ['Hinsberg', 'CHCl₃/KOH', 'HNO₂'][j] : T.name, left + colW0 + colW * (j + 0.5), gy + rowH / 2); });
    for (var r = 0; r < 4; r++) {
      var ry = gy + rowH * (r + 1.5);
      ctx.globalAlpha = r === sel ? 0.12 : 0.05; ctx.fillStyle = r === sel ? t.accent : t.ink; FM.rrect(ctx, left, ry - rowH / 2 + 1, right - left, rowH - 2, 6); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = t.ink; ctx.font = '800 12px ' + FM.FONT; ctx.fillText('ABCD'[r], left + colW0 / 2, ry);
      TESTS.forEach(function (T, j) {
        var n = notes[r][T.id], kind = n ? n[0] : null;
        ctx.font = (n ? '650 ' : '500 ') + (narrow ? 9.5 : 11.5) + 'px ' + FM.FONT;
        ctx.fillStyle = !n ? t.ink3 : kind === 'none' ? t.ink2 : kind === 'smell' ? c.nu : kind === 'dye' ? '#f0743a' : kind === 'oil' ? t.warn : kind === 'bubbles' ? c.el : t.ok;
        ctx.fillText(n ? n[1] : '·', left + colW0 + colW * (j + 0.5), ry);
      });
    }
    ctx.restore();
    // the test tube (wide screens)
    if (!narrow) {
      var tx = st.w - 14 - tubeW / 2, th = Math.min(top - 70, 230);
      tube(ctx, tx, 28 + th / 2 + 20, 38, th, t, c, lastRun, now);
      Sim.label(ctx, lastRun ? 'Bottle ' + 'ABCD'[lastRun.bottle] : 'last test', tx, 22, { size: 11, weight: 700, color: t.ink2 });
      if (lastRun) Sim.label(ctx, TESTS.filter(function (T) { return T.id === lastRun.id; })[0].name, tx, 28 + th + 34, { size: 11, weight: 700, color: t.ink2 });
    }
    last = { bx: bx };
    outB('Bottle ' + 'ABCD'[sel], calls[sel] ? 'your call: ' + KINDS[calls[sel]].cls : 'not named yet');
    outT(String(tests), 'tests so far');
    outS(checked ? calls.filter(function (x, i) { return x === bottles[i]; }).length + ' / 4' : '—', rounds ? perfect + ' perfect round' + (perfect === 1 ? '' : 's') + ' of ' + rounds : 'check when ready');
  });
}, { unitsWide: 10, aspect: 0.62, minHeight: 380, maxHeight: 520, hint: '' });
