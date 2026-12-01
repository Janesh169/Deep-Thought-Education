/* ═══════════════════════════ Lesson 11: Scope Match ═══════════════════════════
   A different closing game: no words to read, just a situation playing out and three oscilloscope traces. Pick the trace
   that belongs to the situation (buttons or keys 1, 2, 3). Ten cards a round, 20 seconds each, faster answers and
   streaks score more, a missed card comes back later in the round, and the best score is kept on this device. */
Sim.register('emi-scope-lab', function (stage) {
  'use strict';
  var E = EMI, TAU = E.TAU, ROUND = 10, TIME = 20, KEY = 'jee-prep:emi-scope-best';
  function bump(x, c, w) { return Math.exp(-Math.pow((x - c) / w, 2)); }
  function rect(x, a, b) { return x >= a && x <= b ? 1 : 0; }
  // [scene, question, y-axis label, [right, wrong, wrong] as functions of x in [0, 1], why]
  var DECK = [
    ['drop', 'A magnet falls right through a coil. The emf in the coil?', 'ε',
      [function (x) { return 0.55 * bump(x, 0.36, 0.08) - 0.95 * bump(x, 0.6, 0.05); }, function (x) { return 0.75 * bump(x, 0.36, 0.07) - 0.75 * bump(x, 0.64, 0.07); }, function (x) { return 0.6 * bump(x, 0.36, 0.08) + 0.9 * bump(x, 0.6, 0.05); }],
      'Opposite signs (flux rises, then falls), and the second pulse is taller and shorter because the magnet is moving faster on its way out.'],
    ['strip', 'A square loop crosses a strip of field wider than itself, at steady speed. Its emf?', 'ε',
      [function (x) { return 0.8 * rect(x, 0.15, 0.35) - 0.8 * rect(x, 0.65, 0.85); }, function (x) { return 0.8 * rect(x, 0.15, 0.35) + 0.8 * rect(x, 0.65, 0.85); }, function (x) { return x < 0.5 ? 0.8 * Math.max(0, 1 - Math.abs(x - 0.25) / 0.12) : -0.8 * Math.max(0, 1 - Math.abs(x - 0.75) / 0.12); }],
      'Constant emf while one edge cuts the field, zero while the whole loop is inside (steady flux), the opposite sign on the way out.'],
    ['strip', 'Same loop, same strip. The flux through it?', 'Φ',
      [function (x) { return x < 0.15 ? 0 : x < 0.35 ? 0.85 * (x - 0.15) / 0.2 : x < 0.65 ? 0.85 : x < 0.85 ? 0.85 * (0.85 - x) / 0.2 : 0; }, function (x) { return 0.85 * rect(x, 0.15, 0.85); }, function (x) { return 0.85 * Math.max(0, 1 - Math.abs(x - 0.5) / 0.35); }],
      'Flux grows linearly as the loop goes in, stays flat while it is fully inside, and falls linearly as it comes out: a trapezium.'],
    ['tri', 'A triangular loop, point first, slides into a field at steady speed. Its emf while entering?', 'ε',
      [function (x) { return x < 0.15 ? 0 : x < 0.8 ? 0.85 * (x - 0.15) / 0.65 : 0; }, function (x) { return 0.85 * rect(x, 0.15, 0.8); }, function (x) { return x < 0.15 ? 0 : x < 0.8 ? 0.85 * (0.8 - x) / 0.65 : 0; }],
      'The emf is Bv × (height of the loop at the field’s edge). For a triangle going in point first that height grows steadily.'],
    ['lrOn', 'Switch closed at t = 0 in a series LR circuit. The current?', 'I',
      [function (x) { return 0.85 * (1 - Math.exp(-5 * x)); }, function (x) { return 0.85 * Math.min(1, x / 0.35); }, function (x) { return 0.85 * Math.exp(-5 * x); }],
      'I = (E/R)(1 − e^(−t/τ)): zero at first (the coil won’t let it jump), then a curve that flattens out at E/R.'],
    ['lrOn', 'Switch closed at t = 0 in a series LR circuit. The voltage across the inductor?', 'V_L',
      [function (x) { return 0.85 * Math.exp(-5 * x); }, function (x) { return 0.85 * (1 - Math.exp(-5 * x)); }, function (x) { return 0.85; }],
      'At t = 0 the inductor takes the whole of E (no current, so no drop across R). As the current grows, V_L = Ee^(−t/τ) dies away.'],
    ['lrOff', 'The cell is switched out and the LR loop shorted at t = 0. The current?', 'I',
      [function (x) { return 0.85 * Math.exp(-5 * x); }, function (x) { return 0.85 * Math.max(0, 1 - x / 0.35); }, function (x) { return x < 0.03 ? 0.85 : 0; }],
      'The coil keeps the current going and it dies away smoothly: I = I₀e^(−t/τ). It can’t drop to zero in an instant.'],
    ['spin', 'A coil spins in a uniform field; at t = 0 it faces the field (maximum flux). Its emf?', 'ε',
      [function (x) { return 0.85 * Math.sin(TAU * 1.5 * x); }, function (x) { return 0.85 * Math.cos(TAU * 1.5 * x); }, function (x) { return 0.85 * Math.abs(Math.sin(TAU * 1.5 * x)); }],
      'Φ = NBA cos ωt is at its peak at t = 0, so e = −dΦ/dt = NBAω sin ωt starts at zero. The |sin| shape needs a commutator.'],
    ['kick', 'A rod on smooth rails (joined by a resistor) gets a kick, then coasts. Its speed?', 'v',
      [function (x) { return 0.85 * Math.exp(-3.5 * x); }, function (x) { return 0.85 * Math.max(0, 1 - x / 0.7); }, function (x) { return 0.85; }],
      'The drag B²l²v/R is proportional to the speed, so the speed falls exponentially: v = v₀e^(−t/τ). It never quite stops.'],
    ['fall', 'A rod is let go on vertical rails in a horizontal field (a resistor joins the rails). Its speed?', 'v',
      [function (x) { return 0.75 * (1 - Math.exp(-4.5 * x)); }, function (x) { return Math.min(0.95, 1.4 * x); }, function (x) { return 0.9 * 4 * x * Math.exp(1 - 4 * x) * 0.9; }],
      'The drag grows with speed until it equals mg: then the rod falls at a steady terminal velocity mgR/B²l².'],
    ['mutual', 'The current in coil 1 rises at a steady rate. The emf induced in the nearby coil 2?', 'ε₂',
      [function (x) { return x < 0.1 ? 0 : -0.6; }, function (x) { return x < 0.1 ? 0 : -0.85 * (x - 0.1) / 0.9; }, function () { return 0; }],
      'ε₂ = −M dI₁/dt, and dI₁/dt is constant, so ε₂ is a constant. It is the rate that matters, not the current itself.'],
    ['grow', 'A circular loop’s radius grows at a steady rate in a uniform field. Its emf?', 'ε',
      [function (x) { return 0.15 + 0.7 * x; }, function () { return 0.6; }, function (x) { return 0.15 + 0.7 * x * x; }],
      'ε = B dA/dt = B · 2πr · dr/dt. With dr/dt fixed, ε grows in step with r, linearly in time.'],
    ['ringOut', 'A circular ring is pulled out of a field at steady speed. Its emf?', 'ε',
      [function (x) { return x < 0.15 || x > 0.85 ? 0 : -0.85 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 0.5) / 0.35, 2))); }, function (x) { return -0.85 * rect(x, 0.15, 0.85); }, function (x) { return x < 0.15 || x > 0.85 ? 0 : -0.85 * (1 - Math.abs(x - 0.5) / 0.35); }],
      'ε = Bv × (length of the chord along the field’s edge). For a circle the chord swells to a diameter and shrinks again: a semi-ellipse.'],
    ['sinB', 'The field through a resistive coil varies as B₀ sin ωt. The induced current?', 'I',
      [function (x) { return -0.85 * Math.cos(TAU * 1.5 * x); }, function (x) { return 0.85 * Math.sin(TAU * 1.5 * x); }, function (x) { return 0.85 * Math.pow(Math.sin(TAU * 1.5 * x), 2); }],
      'I ∝ −dB/dt = −B₀ω cos ωt: a quarter cycle out of step with the field, and biggest when the field passes through zero.'],
  ];

  var queue = [], card = null, order = [], picked = -1, cardAt = 0, score = 0, streak = 0, best = +(E.store(KEY) || 0) || 0, seen = 0, playing = false, timer = 0, missed = [], ended = false;
  var outS = stage.readout('Score'), outK = stage.readout('Streak'), outB = stage.readout('Best');
  var startBtn = stage.button({ label: 'Start round', onClick: function () { begin(); } });
  var opts = [0, 1, 2].map(function (i) { var b = stage.button({ label: 'Trace ' + (i + 1), onClick: function () { answer(i); } }); b.disabled = true; return b; });
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function begin() { queue = shuffle(DECK.slice()).slice(0, ROUND); score = 0; streak = 0; seen = 0; missed = []; playing = true; ended = false; startBtn.textContent = 'Restart round'; next(); clearInterval(timer); timer = setInterval(tickT, 100); stage.setAnimating(true); }
  function next() {
    if (!queue.length) { finish(); return; }
    card = queue.shift(); order = shuffle([0, 1, 2]); picked = -1; cardAt = performance.now(); seen++;
    opts.forEach(function (b) { b.disabled = false; b.removeAttribute('aria-pressed'); });
  }
  function answer(i) {
    if (!playing || picked !== -1 || !card) return;
    picked = i < 0 ? -2 : i; var right = i >= 0 && order[i] === 0;
    opts.forEach(function (b, j) { b.disabled = true; if (order[j] === 0) b.setAttribute('aria-pressed', 'true'); });
    if (right) { streak++; score += 10 + Math.min(streak, 5) * 2 + Math.max(0, Math.round((TIME - (performance.now() - cardAt) / 1000) / 2)); E.fx('correct', streak); }
    else { streak = 0; E.fx('wrong'); if (missed.indexOf(card) < 0) { missed.push(card); queue.splice(Math.min(queue.length, 3), 0, card); } }
    setTimeout(function () { if (playing) next(); }, right ? 1800 : 4200);
  }
  function tickT() { if (!playing) return; if (picked === -1 && (performance.now() - cardAt) / 1000 > TIME) answer(-1); }
  function finish() {
    playing = false; ended = true; clearInterval(timer); timer = 0; card = null;
    if (score > best) { best = score; E.store(KEY, best); }
    opts.forEach(function (b) { b.disabled = true; b.removeAttribute('aria-pressed'); }); E.fx('complete');
  }
  stage.canvas.addEventListener('keydown', function (e) { if (/^[123]$/.test(e.key)) { e.preventDefault(); answer(+e.key - 1); } });
  stage.setAnimating(true);

  /* ── the little scenes ── */
  function scene(ctx, t, kind, b, u) {
    var cx = b.x + b.w / 2, cy = b.y + b.h / 2, s = Math.min(b.w, b.h);
    if (kind === 'drop') {
      E.coil(ctx, cx, cy + s * 0.08, s * 0.16, s * 0.2, 5, false, t.accent, 'back');
      var y = b.y + 6 + (b.h - 12) * u * u;
      E.magnet(ctx, t, cx, y, s * 0.26, s * 0.12, Math.PI / 2, false);
      E.coil(ctx, cx, cy + s * 0.08, s * 0.16, s * 0.2, 5, false, t.accent, 'front');
    } else if (kind === 'strip' || kind === 'tri' || kind === 'ringOut') {
      var fx0 = cx - s * 0.35, fw = s * 0.7; E.field(ctx, fx0, cy - s * 0.32, fw, s * 0.64, 'in', t.violet, { alpha: 0.45, step: s * 0.13 });
      var a = s * 0.3, lead = kind === 'ringOut' ? fx0 + fw * 0.5 + a * 0.5 + u * (fw * 0.5 + a * 0.2) : b.x + 6 + u * (b.w - 12);
      if (kind === 'strip') E.poly(ctx, [[lead, cy - a / 2], [lead, cy + a / 2], [lead - a, cy + a / 2], [lead - a, cy - a / 2]], t.accent, 2.6, { close: true });
      else if (kind === 'tri') E.poly(ctx, [[lead, cy], [lead - a, cy + a / 2], [lead - a, cy - a / 2]], t.accent, 2.6, { close: true });
      else E.ring(ctx, lead - a / 2, cy, a / 2, t.accent, 2.6);
      E.arrow(ctx, lead + 4, cy - a / 2 - 8, lead + 22, cy - a / 2 - 8, t.ink2, 1.8, 7);
    } else if (kind === 'lrOn' || kind === 'lrOff') {
      var x0 = b.x + 14, x1 = b.x + b.w - 14, y0 = cy - s * 0.25, y1 = cy + s * 0.25;
      if (kind === 'lrOn') E.cell(ctx, x0, y1, x0, y0, t.ink2, false); else E.line(ctx, x0, y0, x0, y1, t.ink2, 2);
      E.resistor(ctx, x0, y0, x1, y0, t.ink2, s * 0.3); E.inductor(ctx, x1, y0, x1, y1, t.accent, 3, s * 0.05); E.line(ctx, x0, y1, x1, y1, t.ink2, 2);
      var amt = kind === 'lrOn' ? 1 - Math.exp(-5 * u) : Math.exp(-5 * u);
      E.dots(ctx, [[x0, y1], [x0, y0], [x1, y0], [x1, y1]], u * 200 * amt, t.accent, { closed: true, gap: 16, alpha: amt });
      E.text(ctx, kind === 'lrOn' ? 'switch closed at t = 0' : 'cell out, loop shorted', cx, y1 + 14, { size: 10.5, color: t.ink3 });
    } else if (kind === 'spin') {
      E.line(ctx, b.x + 8, cy, b.x + b.w - 8, cy, t.violet, 1.2, null, 0.5); E.arrow(ctx, b.x + b.w - 30, cy - s * 0.3, b.x + b.w - 10, cy - s * 0.3, t.violet, 1.6, 7);
      var w = s * 0.3 * Math.cos(TAU * u);
      E.poly(ctx, [[cx - w, cy - s * 0.3], [cx + w, cy - s * 0.3], [cx + w, cy + s * 0.3], [cx - w, cy + s * 0.3]], t.accent, 2.6, { close: true });
      E.line(ctx, cx, cy - s * 0.4, cx, cy + s * 0.4, t.ink3, 1.6);
    } else if (kind === 'kick' || kind === 'fall') {
      var vert = kind === 'fall', p = kind === 'kick' ? (1 - Math.exp(-3.5 * u)) / (1 - Math.exp(-3.5)) : (u - (1 - Math.exp(-4.5 * u)) / 4.5) / (1 - (1 - Math.exp(-4.5)) / 4.5);
      if (!vert) { E.line(ctx, b.x + 8, cy - s * 0.2, b.x + b.w - 8, cy - s * 0.2, t.ink2, 2); E.line(ctx, b.x + 8, cy + s * 0.2, b.x + b.w - 8, cy + s * 0.2, t.ink2, 2); var rx = b.x + 20 + p * (b.w - 40); E.line(ctx, rx, cy - s * 0.25, rx, cy + s * 0.25, t.accent, 4); }
      else { E.line(ctx, cx - s * 0.2, b.y + 6, cx - s * 0.2, b.y + b.h - 6, t.ink2, 2); E.line(ctx, cx + s * 0.2, b.y + 6, cx + s * 0.2, b.y + b.h - 6, t.ink2, 2); var ry = b.y + 12 + p * (b.h - 24); E.line(ctx, cx - s * 0.25, ry, cx + s * 0.25, ry, t.accent, 4); }
      E.field(ctx, b.x + 4, b.y + 4, b.w - 8, b.h - 8, 'in', t.violet, { alpha: 0.25, step: s * 0.16, region: false });
    } else if (kind === 'mutual') {
      E.coil(ctx, cx - s * 0.22, cy, s * 0.3, s * 0.18, 4, true, t.accent); E.coil(ctx, cx + s * 0.22, cy, s * 0.3, s * 0.18, 4, true, t.accent);
      E.text(ctx, 'I₁ ↑ steadily', cx - s * 0.22, cy - s * 0.3, { size: 10.5, color: t.ink2 }); E.text(ctx, 'coil 2', cx + s * 0.22, cy - s * 0.3, { size: 10.5, color: t.ink2 });
      E.dots(ctx, [[cx - s * 0.4, cy + s * 0.25], [cx - s * 0.04, cy + s * 0.25]], u * 80, t.accent, { gap: 10, alpha: 0.3 + 0.7 * u });
    } else if (kind === 'grow') {
      E.field(ctx, b.x + 4, b.y + 4, b.w - 8, b.h - 8, 'in', t.violet, { alpha: 0.35, step: s * 0.14 });
      E.ring(ctx, cx, cy, s * (0.1 + 0.3 * u), t.accent, 2.6);
    } else if (kind === 'sinB') {
      E.field(ctx, b.x + 4, b.y + 4, b.w - 8, b.h - 8, Math.sin(TAU * u) >= 0 ? 'in' : 'out', t.violet, { alpha: 0.15 + 0.6 * Math.abs(Math.sin(TAU * u)), step: s * 0.14 });
      E.ring(ctx, cx, cy, s * 0.3, t.accent, 2.6);
    }
  }

  stage.draw(function (ctx, s) {
    var t = s.theme, W = s.w, H = s.h;
    outS(String(score), playing ? 'card ' + seen + ' of ' + (ROUND + missed.length) : ''); outK(String(streak), streak >= 3 ? 'on a roll' : ''); outB(String(best), 'kept on this device');
    if (!card) {
      E.text(ctx, ended ? 'Round over: ' + score + ' points' : 'Scope Match', W / 2, H * 0.3, { size: 24, weight: 800, color: t.accent });
      E.wrap(ctx, ended ? (missed.length ? 'Missed ' + missed.length + '. Worth a second look:' : 'A clean sweep. Try to beat your best.') : 'Watch the situation, then pick the oscilloscope trace that belongs to it. ' + ROUND + ' cards, ' + TIME + ' seconds each. Press Start round.', W * 0.1, H * 0.3 + 22, W * 0.8, { size: 13, color: t.ink2, align: 'left' });
      if (ended) missed.slice(0, 3).forEach(function (m, i) { E.wrap(ctx, '• ' + m[1], W * 0.1, H * 0.3 + 64 + i * 34, W * 0.8, { size: 12, color: t.ink3 }); });
      // a sample trace, so the empty stage isn't empty
      var M0 = E.plot(ctx, { x: W * 0.25, y: H * 0.66, w: W * 0.5, h: H * 0.2 }, t, { xmin: 0, xmax: 1, ymin: -1, ymax: 1 });
      var xs = []; for (var k = 0; k <= 200; k++) xs.push(k / 200);
      E.curve(ctx, M0, xs, xs.map(function (x) { return 0.8 * Math.sin(TAU * 2 * x + s.time * 2) * Math.exp(-0.5 * x); }), t.accent, 2.2);
      return;
    }
    var frac = picked === -1 ? Math.max(0, 1 - (performance.now() - cardAt) / 1000 / TIME) : 0;
    ctx.save(); ctx.fillStyle = t.grid; ctx.fillRect(16, 10, W - 32, 6); ctx.fillStyle = frac < 0.3 ? t.warn : t.accent; ctx.fillRect(16, 10, (W - 32) * frac, 6); ctx.restore();
    var narrow = W < 560, sb = narrow ? { x: 16, y: 26, w: W - 32, h: H * 0.26 } : { x: 16, y: 26, w: W * 0.34, h: H * 0.42 };
    ctx.save(); ctx.fillStyle = t.grid; ctx.globalAlpha = 0.35; E.rrect(ctx, sb.x, sb.y, sb.w, sb.h, 10); ctx.fill(); ctx.restore();
    var u = ((performance.now() / 1000) % 3.2) / 3.2;
    ctx.save(); ctx.beginPath(); ctx.rect(sb.x, sb.y, sb.w, sb.h); ctx.clip(); scene(ctx, t, card[0], sb, u); ctx.restore();
    var qx = narrow ? 16 : sb.x + sb.w + 18, qy = narrow ? sb.y + sb.h + 10 : 30, qw = narrow ? W - 32 : W - qx - 16;
    var qh = E.wrap(ctx, card[1], qx, qy, qw, { size: narrow ? 14 : 16, color: t.ink, weight: 650 });
    if (picked !== -1) {
      var right = picked >= 0 && order[picked] === 0;
      E.text(ctx, right ? 'Yes!' : picked === -2 ? 'Time’s up.' : 'Not that one.', qx, qy + qh + 12, { size: 14, color: right ? t.ok : t.pos, weight: 800, align: 'left' });
      E.wrap(ctx, card[4], qx, qy + qh + 26, qw, { size: 12.5, color: t.ink2 });
    }
    // the three traces
    var gy = narrow ? Math.max(qy + qh + (picked !== -1 ? 110 : 16), H * 0.56) : H * 0.56, gh = H - gy - 18, gw = (W - 32 - 2 * 12) / 3;
    for (var i = 0; i < 3; i++) {
      var box = { x: 16 + i * (gw + 12), y: gy + 14, w: gw, h: gh - 14 }, fn = card[3][order[i]];
      var col = picked === -1 ? t.accent : order[i] === 0 ? t.ok : i === picked ? t.pos : t.ink3;
      var M = E.plot(ctx, box, t, { xmin: 0, xmax: 1, ymin: -1, ymax: 1, label: card[2], color: t.ink3, xlabel: 't' });
      var xs2 = []; for (var k2 = 0; k2 <= 160; k2++) xs2.push(k2 / 160);
      E.curve(ctx, M, xs2, xs2.map(fn), col, 2.4);
      E.text(ctx, String(i + 1), box.x + box.w - 10, box.y + 10, { size: 13, weight: 800, color: col });
    }
  });
}, { aspect: 0.72, minHeight: 440, maxHeight: 640, hint: 'Press Start round below' });
