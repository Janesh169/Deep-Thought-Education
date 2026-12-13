/* ═══════════════════════════ Lesson 7: CO₂ Popper ═══════════════════════════
   Predict how many CO₂ molecules an acid loses on gentle heating, then heat it and watch them pop. The rule: a
   –COOH leaves if the carbon it hangs on also carries another C=O (a ketone next door, or a second –COOH). Each loss
   is checked again on the new molecule, so a chain reaction can pop more than one. Tap any –COOH to test it. */
Sim.register('fm-co2-lab', function (stage) {
  'use strict';
  // chain: one entry per carbon, from left: 'k' ketone carbon, 'c' plain carbon, 'p' a phenyl ring (C6H5);
  // g: COOH groups [carbon index (1-based), 1 = on the outside of the zigzag, -1 = on the inside]
  var MOLS = [
    { name: 'Propanoic acid', chain: 'cc', g: [[2, 1]], ans: 0, prod: 'Propanoic acid (no change on gentle heating; it would need soda lime)' },
    { name: '3-Oxobutanoic acid (acetoacetic acid)', chain: 'ckc', g: [[3, 1]], ans: 1, prod: 'Acetone, CH₃COCH₃' },
    { name: '4-Oxopentanoic acid (levulinic acid)', chain: 'ckcc', g: [[4, 1]], ans: 0, prod: 'No change: the C=O is too far away to help' },
    { name: 'Propanedioic acid (malonic acid)', chain: 'c', g: [[1, 1], [1, -1]], ans: 1, prod: 'Ethanoic acid, CH₃COOH' },
    { name: 'Butanedioic acid (succinic acid)', chain: 'cc', g: [[1, 1], [2, 1]], ans: 0, prod: 'No CO₂: the two –COOH groups sit on different carbons (on strong heating it forms a cyclic anhydride instead)' },
    { name: 'Methylpropanedioic acid', chain: 'cc', g: [[2, 1], [2, -1]], ans: 1, prod: 'Propanoic acid, CH₃CH₂COOH' },
    { name: '3-Oxopentanedioic acid', chain: 'ckc', g: [[1, 1], [3, 1]], ans: 2, prod: 'Acetone, CH₃COCH₃ (one CO₂ from each side)' },
    { name: 'A triple popper', chain: 'ckccc', g: [[3, 1], [3, -1], [5, 1], [5, -1]], ans: 3, prod: '5-Oxohexanoic acid, CH₃CO(CH₂)₃COOH' },
    { name: 'Benzoic acid', chain: 'p', g: [[1, 1]], ans: 0, prod: 'No change (the ring has no C=O; soda lime would give benzene)' },
  ];
  var cur = 0, guess = null, groups = [], popped = 0, heating = false, done = false, msg = '', tone = 'ink', right = 0, played = 0, last = null, tested = null, timers = [];
  var outM = stage.readout('Acid'), outC = stage.readout('CO₂ lost'), outS = stage.readout('Predictions');
  FM.select(stage, 'Acid', MOLS.map(function (m, i) { return [String(i), m.name]; }), '0', function (v) { load(+v); });
  var g = FM.radio(stage, [['0', 'Guess 0'], ['1', 'Guess 1'], ['2', 'Guess 2'], ['3', 'Guess 3']], null, function (v) { if (!heating && !done) { guess = +v; msg = 'Your guess: ' + v + '. Now heat it.'; tone = 'ink'; heatBtn.disabled = false; stage.invalidate(); } });
  var heatBtn = stage.button({ label: '🔥 Heat', onClick: function () { heat(); } });
  stage.button({ label: '↺ Reset', onClick: function () { load(cur); } });
  stage.button({ label: 'Next ▶', onClick: function () { load((cur + 1) % MOLS.length); var s = stage.controls.querySelector('select'); if (s) s.value = String(cur); } });
  function m() { return MOLS[cur]; }
  function load(i) {
    timers.forEach(clearTimeout); timers = [];
    cur = i; guess = null; popped = 0; heating = false; done = false; msg = ''; tone = 'ink'; tested = null;
    groups = m().g.map(function (x) { return { at: x[0], side: x[1], gone: false, t: 0 }; });
    g.set(null); heatBtn.disabled = true; stage.setAnimating(false); stage.invalidate();
  }
  /* the rule, on the molecule as it is now */
  function why(gr) {
    var M = m(), i = gr.at, ch = M.chain;
    if (ch[i - 1] === 'p') return [false, 'This –COOH sits on a benzene ring carbon. No C=O on that carbon, so it stays put.'];
    var twin = groups.some(function (o) { return o !== gr && !o.gone && o.at === i; });
    if (twin) return [true, 'Its carbon also holds another –COOH, so a six-membered ring can form: it pops.'];
    var ketoNext = (i > 1 && ch[i - 2] === 'k') || (i < ch.length && ch[i] === 'k');
    if (ketoNext) return [true, 'Its carbon is bonded to a C=O (a β-keto acid), so a six-membered ring can form: it pops.'];
    return [false, 'Its carbon carries no other C=O, so no six-membered ring can form: it stays.'];
  }
  function heat() {
    if (heating || done || guess === null) return;
    heating = true; heatBtn.disabled = true; FM.fx('tap');
    function step() {
      var next = groups.find(function (gr) { return !gr.gone && why(gr)[0]; });
      if (!next) { finish(); return; }
      next.gone = true; next.t = performance.now(); popped++; FM.fx('select');
      stage.setAnimating(true); stage.invalidate();
      timers.push(setTimeout(step, FM.motion() ? 1100 : 250));
    }
    timers.push(setTimeout(step, 400));
  }
  function finish() {
    heating = false; done = true; played++;
    var M = m(), ok = guess === popped;
    if (ok) right++;
    msg = (ok ? 'Spot on! ' : 'Not quite: you guessed ' + guess + '. ') + popped + ' CO₂ lost. Product: ' + M.prod + '.';
    tone = ok ? 'ok' : 'bad'; FM.fx(ok ? 'correct' : 'wrong');
    timers.push(setTimeout(function () { stage.setAnimating(false); stage.invalidate(); }, 1400));
    stage.invalidate();
  }
  function tapGroup(id) {
    if (!id || id.charAt(0) !== 'g' || heating) return;
    var gr = groups[+id.slice(1)]; if (!gr || gr.gone) return;
    tested = gr; var w = why(gr); msg = 'Tested: ' + w[1]; tone = w[0] ? 'warn' : 'ink'; FM.fx('tap'); stage.invalidate();
  }
  stage.host._fm = { load: load, guess: function (v) { guess = v; heatBtn.disabled = false; }, heat: heat, tap: tapGroup }; // for scripted screenshots
  FM.tap(stage, function (x, y) { if (last) tapGroup(FM.hit(last.ctx, last.M, last.P, x, y, last.size, last.gids)); });
  load(0);

  stage.draw(function (ctx, st) {
    var t = st.theme, c = FM.colors(stage), M = m(), ch = M.chain, n = ch.length, now = performance.now();
    var text = msg || 'How many CO₂ will this acid lose on gentle heating? Tap a –COOH to test it, pick a guess, then heat.';
    var top = FM.caption(ctx, st, text, t, { color: tone === 'bad' ? c.nu : tone === 'ok' ? t.ok : tone === 'warn' ? t.warn : t.ink });
    // build the molecule: hydrogens on each carbon follow what is still attached
    var Mo = { at: {}, bo: [], lp: {}, q: {}, halo: {} }, P = {}, gids = [];
    function hcount(i) {
      if (ch[i - 1] === 'p') return 0;
      var nb = (i > 1 ? 1 : 0) + (i < n ? 1 : 0), sub = groups.filter(function (gr) { return gr.at === i && !gr.gone; }).length;
      return ch[i - 1] === 'k' ? 0 : 4 - nb - sub;
    }
    for (var i = 1; i <= n; i++) {
      var up = i % 2 === 0, h = hcount(i), lab = ch[i - 1] === 'p' ? 'C6H5' : 'C' + (h ? 'H' + (h > 1 ? h : '') : '');
      Mo.at['c' + i] = [lab, (i - 1) * 70, up ? -20 : 20, 'c'];
      if (i > 1) Mo.bo.push(['c' + (i - 1), 'c' + i, 1]);
      if (ch[i - 1] === 'k') { Mo.at['o' + i] = ['O', (i - 1) * 70, up ? -84 : 84, 'c']; Mo.bo.push(['c' + i, 'o' + i, 2]); Mo.lp['o' + i] = up ? [30, 150] : [-30, -150]; }
    }
    var bubbles = [];
    groups.forEach(function (gr, j) {
      var cx = (gr.at - 1) * 70, cy = gr.at % 2 === 0 ? -20 : 20, y = cy + gr.side * 72 * (cy > 0 ? 1 : -1), id = 'g' + j;
      if (!gr.gone) { Mo.at[id] = ['COOH', cx, y, 'c']; Mo.bo.push(['c' + gr.at, id, 1]); gids.push(id); if (tested === gr) Mo.halo[id] = why(gr)[0] ? 'lg' : 'el'; }
      else bubbles.push({ x: cx, y: y, t: gr.t, dir: y > cy ? 1 : -1 });
    });
    // fixed frame so popping does not rescale
    var mid = (n - 1) * 35, frame = { at: { f1: ['x', mid - 190, -130], f2: ['x', mid + 190, 130] } };
    var fitR = FM.fit([Mo, frame], 12, 30, st.w - 24, top - 40, 1.4), size = Math.max(12, Math.min(19, 15 * fitR.scale));
    Object.keys(Mo.at).forEach(function (id) { P[id] = fitR.map(Mo.at[id][1], Mo.at[id][2]); });
    // heat shimmer under the molecule while heating
    if (heating) { var hy = fitR.map(0, 120)[1]; for (var f = 0; f < 7; f++) { var fx = st.w * (0.2 + f * 0.1), ph = now / 260 + f; FM.glow(ctx, fx, hy + Math.sin(ph) * 4, 26, t.warn, 0.18 + 0.08 * Math.sin(ph * 1.3)); } }
    FM.mol(ctx, Mo, { P: P, size: size, t: t, c: c });
    // groups that will pop get a hint ring after a test; CO₂ bubbles rise and fade
    bubbles.forEach(function (b) {
      var k = Math.min(1, (now - b.t) / 1300), p = fitR.map(b.x, b.y), dy = b.dir * k * 46 * fitR.scale, r = 16 + 10 * k;
      if (k >= 1) return;
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = t.accent; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1] + dy, r, 0, 7); ctx.stroke();
      FM.chem(ctx, 'CO2', p[0], p[1] + dy, { size: size * 0.85, color: t.accent, weight: 600 }); ctx.restore();
      if (k < 0.3) FM.glow(ctx, p[0], p[1], 40, t.warn, 0.6 * (1 - k / 0.3));
    });
    last = { ctx: ctx, M: Mo, P: P, size: size, gids: gids };
    // a CO₂ tally in the top-right corner
    ctx.save(); ctx.font = '700 12px ' + FM.FONT; ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillStyle = t.ink2;
    ctx.fillText('CO₂ popped: ' + popped + (guess !== null ? '   ·   your guess: ' + guess : ''), st.w - 18, 14); ctx.restore();
    outM(M.name, groups.filter(function (x) { return !x.gone; }).length + ' –COOH left');
    outC(String(popped), done ? (guess === popped ? 'as you predicted' : 'you said ' + guess) : heating ? 'heating…' : 'not heated yet');
    outS(right + ' / ' + played, played ? Math.round(100 * right / played) + '% right' : 'guess, then heat');
  });
}, { unitsWide: 10, aspect: 0.56, minHeight: 330, maxHeight: 470, hint: '' });
