/* ═══════════════════════════ Lesson 5: a loop crossing a strip of field ═══════════════════════════
   A loop (square, triangle or circle, size a = 10 cm) moves at v through a strip of field B (into the page) of width D.
   If h(u) is the loop's height a distance u behind its leading point, then with the leading point at X:
     Φ = B × (area inside the strip),   ε = Bv[h(X) − h(X − D)],   F = BI|h(X) − h(X − D)|  (against the motion).
   The graphs below the picture share its horizontal scale and fill in as the loop moves, so you can predict first. */
Sim.register('emi-loop-lab', function (stage) {
  'use strict';
  var E = EMI, shape = 'square', D = 2.0, playing = true, showAll = false, Bf = 0.5, a = 0.1, vel = 0.1, Rl = 0.05, X = -0.4, tick = E.clock(), seen = -9;
  var grab = stage.handle({ x: 0, y: 0, radius: 18 });
  var outP = stage.readout('Flux Φ'), outE = stage.readout('emf'), outF = stage.readout('Magnetic force');
  E.radio(stage, [['square', 'Square'], ['triangle', 'Triangle'], ['circle', 'Circle']], shape, function (v) { shape = v; restart(); });
  var playBtn = stage.button({ label: 'Pause', onClick: function () { playing = !playing; playBtn.textContent = playing ? 'Pause' : 'Play'; } });
  stage.button({ label: 'Restart', onClick: function () { restart(); } });
  stage.toggle({ label: 'Show the whole graph', value: false, onChange: function (on) { showAll = on; } });
  stage.slider({ label: 'Field width D', min: 0.5, max: 3, step: 0.25, value: D, format: function (x) { return (x * 10).toFixed(1) + ' cm'; }, onInput: function (x) { D = x; restart(); } });
  stage.setAnimating(true);
  function restart() { X = -0.4; seen = X; }
  restart();
  /** Height of the loop (in units of a) a distance u behind its leading point. */
  function h(u) {
    if (u < 0 || u > 1) return 0;
    if (shape === 'square') return 1;
    if (shape === 'triangle') return u;          // apex first: the height grows as it goes in
    return 2 * Math.sqrt(Math.max(0, 0.25 - (u - 0.5) * (u - 0.5)));
  }
  function area(Xl) { var s = 0, n = 200; for (var i = 0; i < n; i++) { var u = (i + 0.5) / n, x = Xl - u; if (x >= 0 && x <= D) s += h(u) / n; } return s; }
  function emfAt(Xl) { return Bf * vel * a * (h(Xl) - h(Xl - D)); }   // volts (h in units of a, so × a)

  stage.draw(function (ctx, s) {
    var t = s.theme, W = s.w, H = s.h, dt = tick(s, playing && !grab.active);
    var xmin = -0.4, xmax = D + 1.4, L = 26, Rr = W - 22, sx = (Rr - L) / (xmax - xmin), Xs = function (x) { return L + (x - xmin) * sx; };
    var cy = H * 0.19, ah = Math.min(sx, H * 0.2);
    // motion: steady, or dragged
    if (grab.active) { var hp = s.toScreen(grab.x, grab.y); X = E.clamp(xmin + (hp[0] - L) / sx, xmin, xmax); }
    else if (dt) { X += vel / a * dt * 1.0; if (X > xmax) { X = xmin; seen = X; } }
    seen = Math.max(seen, X);
    // the strip of field and the loop
    E.field(ctx, Xs(0), cy - ah * 0.95, Xs(D) - Xs(0), ah * 1.9, 'in', t.violet, { alpha: 0.5, step: Math.max(22, ah * 0.3) });
    E.text(ctx, 'D', (Xs(0) + Xs(D)) / 2, cy + ah * 0.95 + 13, { size: 13, italic: true, math: true, color: t.violet });
    var pts = [], k, lead = Xs(X);
    if (shape === 'square') pts = [[lead, cy - ah / 2], [lead, cy + ah / 2], [lead - ah, cy + ah / 2], [lead - ah, cy - ah / 2]];
    else if (shape === 'triangle') pts = [[lead, cy], [lead - ah, cy + ah / 2], [lead - ah, cy - ah / 2]];
    else for (k = 0; k < 48; k++) { var an = k / 48 * E.TAU; pts.push([lead - ah / 2 + ah / 2 * Math.cos(an), cy + ah / 2 * Math.sin(an)]); }
    var e = emfAt(X), I = e / Rl, F = Bf * Math.abs(I) * a * Math.abs(h(X) - h(X - D));
    ctx.save(); ctx.strokeStyle = t.accent; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.stroke(); ctx.restore();
    if (Math.abs(e) > 1e-5) { var sense = e > 0 ? 1 : -1; E.dots(ctx, sense > 0 ? pts.slice().reverse() : pts, s.time * 40, t.ok, { closed: true, gap: 18, r: 2.4 }); }
    var cxL = lead - ah / 2;
    if (!grab.active) { var w = s.toWorld(cxL, cy); grab.x = w[0]; grab.y = w[1]; }
    E.grip(ctx, s, grab, cxL, cy, t.ink2);
    E.arrow(ctx, lead + 8, cy - ah / 2 - 10, lead + 36, cy - ah / 2 - 10, t.ink2, 2); E.text(ctx, 'v', lead + 44, cy - ah / 2 - 10, { size: 13, italic: true, math: true, color: t.ink2 });
    if (F > 1e-6) E.arrow(ctx, cxL, cy, cxL - E.clamp(F / 0.004, 0.3, 1.4) * 34, cy, t.pos, 3);
    // the three graphs, on the same horizontal scale as the picture
    var gh = (H - (cy + ah + 34) - 24) / 3 - 10, gy = cy + ah + 30, xs = [], ps = [], es = [], fs = [], n = 300, Emax = Bf * vel * a * 1.15, Amax = 1.1;
    for (k = 0; k <= n; k++) { var xx = xmin + (xmax - xmin) * k / n; if (!showAll && xx > seen) break; xs.push(xx); ps.push(area(xx)); var ee = emfAt(xx); es.push(ee); fs.push(Bf * Math.abs(ee / Rl) * a * Math.abs(h(xx) - h(xx - D))); }
    var Fmax = Bf * (Bf * vel * a / Rl) * a * 1.15;
    var box1 = { x: L, y: gy, w: Rr - L, h: gh }, box2 = { x: L, y: gy + gh + 12, w: Rr - L, h: gh }, box3 = { x: L, y: gy + 2 * gh + 24, w: Rr - L, h: gh };
    var M1 = E.plot(ctx, box1, t, { xmin: xmin, xmax: xmax, ymin: 0, ymax: Amax, label: 'Φ', color: t.violet });
    E.curve(ctx, M1, xs, ps, t.violet, 2.4);
    var M2 = E.plot(ctx, box2, t, { xmin: xmin, xmax: xmax, ymin: -Emax, ymax: Emax, label: 'ε', color: t.accent });
    E.curve(ctx, M2, xs, es, t.accent, 2.4);
    var M3 = E.plot(ctx, box3, t, { xmin: xmin, xmax: xmax, ymin: 0, ymax: Fmax, label: 'F (against v)', color: t.pos, xlabel: 'position of the leading point' });
    E.curve(ctx, M3, xs, fs, t.pos, 2.4);
    [0, D].forEach(function (b) { E.line(ctx, Xs(b), cy - ah, Xs(b), box3.y + box3.h, t.violet, 1, [2, 5], 0.6); });
    E.line(ctx, lead, cy - ah / 2, lead, box3.y + box3.h, t.ink2, 1.2, [4, 4], 0.8);
    outP(E.num(Bf * area(X) * a * a * 1e3, 2) + ' mWb', 'B × (area inside)');
    outE(E.signed(e * 1e3, 2) + ' mV', Math.abs(e) < 1e-6 ? (area(X) > 0.01 ? 'flux steady: zero' : 'outside: zero') : e > 0 ? 'flux rising: anticlockwise' : 'flux falling: clockwise');
    outF(E.num(F * 1e3, 2) + ' mN', 'B²v(Δh)²/R, always opposing v');
  });
}, { aspect: 0.78, minHeight: 440, maxHeight: 660 });
