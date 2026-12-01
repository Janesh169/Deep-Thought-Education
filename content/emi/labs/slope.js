/* ═══════════════════════════ Lesson 2: from a flux graph to an emf graph ═══════════════════════════
   Seven draggable points set Φ(t) at t = 0 … 6 s (straight segments, or a smooth curve through them). The lower graph is
   ε = −N dΦ/dt; the net charge through the resistor is N(Φ_start − Φ_end)/R whatever the shape in between. */
Sim.register('emi-slope-lab', function (stage) {
  'use strict';
  var E = EMI, T = 6, PMAX = 4, N = 50, R = 5, smooth = false, playing = true, cur = 0, tick = E.clock(), layout = null;
  var PRESETS = { ramp: [0, 2, 4, 4, 4, 0, 0], tri: [0, 3, 0, -3, 0, 3, 0], step: [1, 1, 3, 3, -1, -1, 1] };
  var vals = PRESETS.ramp.slice();
  var H = vals.map(function (v, i) { return stage.handle({ x: 0, y: 0, radius: 12, i: i }); });
  var outE = stage.readout('emf now'), outQ = stage.readout('Net charge through R'), outH = stage.readout('Heat in R (0 → 6 s)');
  E.radio(stage, [['ramp', 'Rise · hold · drop'], ['tri', 'Zig-zag'], ['step', 'Steps']], 'ramp', function (v) { vals = PRESETS[v].slice(); });
  stage.toggle({ label: 'Smooth curve', value: false, onChange: function (on) { smooth = on; } });
  var playBtn = stage.button({ label: 'Pause', onClick: function () { playing = !playing; playBtn.textContent = playing ? 'Pause' : 'Play'; } });
  stage.slider({ label: 'Turns N', min: 1, max: 100, step: 1, value: N, format: function (v) { return v; }, onInput: function (v) { N = v; } });
  stage.slider({ label: 'Resistance R', min: 1, max: 20, step: 1, value: R, format: function (v) { return v + ' Ω'; }, onInput: function (v) { R = v; } });
  stage.setAnimating(true);

  /** Φ(t) in mWb, and its slope, for straight segments or a Catmull–Rom curve through the points. */
  function phiAt(t) {
    t = E.clamp(t, 0, T); var i = Math.min(T - 1, Math.floor(t)), u = t - i;
    if (!smooth) return vals[i] + (vals[i + 1] - vals[i]) * u;
    var p0 = vals[Math.max(0, i - 1)], p1 = vals[i], p2 = vals[i + 1], p3 = vals[Math.min(T, i + 2)];
    return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
  }
  function slope(t) { var h = 1e-3; return (phiAt(Math.min(T, t + h)) - phiAt(Math.max(0, t - h))) / ((Math.min(T, t + h) - Math.max(0, t - h))); }

  stage.draw(function (ctx, s) {
    var th = s.theme, dt = tick(s, playing), W = s.w, Hh = s.h;
    if (dt) cur = (cur + dt * 0.8) % T;
    var x0 = 54, x1 = W - 24, top = { x: x0, y: 30, w: x1 - x0, h: Hh * 0.38 }, bot = { x: x0, y: Hh * 0.56, w: x1 - x0, h: Hh * 0.36 };
    // drag: the handle's height sets that point's flux (snapped to 0.5 mWb on straight segments)
    var Mt = E.plot(ctx, top, th, { xmin: 0, xmax: T, ymin: -PMAX, ymax: PMAX, label: 'Φ  (mWb, per turn)', xlabel: 't (s)', color: th.violet });
    H.forEach(function (h, i) {
      if (h.active) { var p = s.toScreen(h.x, h.y), v = (top.y + top.h - p[1]) / top.h * 2 * PMAX - PMAX; vals[i] = E.clamp(Math.round(v * 2) / 2, -PMAX, PMAX); }
    });
    // emf scale: fit the steepest slope
    var xs = [], ph = [], em = [], k, n = 360, maxE = 0.05;
    for (k = 0; k <= n; k++) { var tt = T * k / n; xs.push(tt); ph.push(phiAt(tt)); var e = -N * slope(tt) * 1e-3; em.push(e); maxE = Math.max(maxE, Math.abs(e)); }
    maxE = Math.ceil(maxE * 10 / 1.0) / 10 * 1.15;
    for (k = 1; k < T; k++) E.line(ctx, Mt.X(k), top.y, Mt.X(k), top.y + top.h, th.grid, 1);
    E.curve(ctx, Mt, xs, ph, th.violet, 2.6);
    var Me = E.plot(ctx, bot, th, { xmin: 0, xmax: T, ymin: -maxE, ymax: maxE, label: 'ε = −N dΦ/dt  (V)', xlabel: 't (s)', color: th.accent });
    for (k = 1; k < T; k++) E.line(ctx, Me.X(k), bot.y, Me.X(k), bot.y + bot.h, th.grid, 1);
    // shaded area under the emf curve: its total is −NΔΦ, which fixes the charge
    ctx.save(); ctx.beginPath(); ctx.moveTo(Me.X(0), Me.Y(0)); for (k = 0; k <= n; k++) ctx.lineTo(Me.X(xs[k]), Me.Y(em[k])); ctx.lineTo(Me.X(T), Me.Y(0)); ctx.closePath();
    ctx.fillStyle = th.accent; ctx.globalAlpha = 0.16; ctx.fill(); ctx.restore();
    E.curve(ctx, Me, xs, em, th.accent, 2.6);
    // the time cursor
    var cx = Mt.X(cur), ec = -N * slope(cur) * 1e-3;
    E.line(ctx, cx, top.y, cx, bot.y + bot.h, th.ink2, 1.2, [4, 4], 0.7);
    E.dot(ctx, cx, Mt.Y(phiAt(cur)), 4.5, th.violet); E.dot(ctx, cx, Me.Y(ec), 4.5, th.accent);
    // handles
    H.forEach(function (h, i) {
      var px = Mt.X(i), py = Mt.Y(vals[i]);
      if (!h.active) { var w = s.toWorld(px, py); h.x = w[0]; h.y = w[1]; }
      E.grip(ctx, s, h, px, py, th.violet);
    });
    // numbers
    var Q = N * (vals[0] - vals[T]) * 1e-3 / R, heat = 0;
    for (k = 0; k < n; k++) heat += em[k] * em[k] / R * (T / n);
    outE(E.signed(ec, 3) + ' V', ec > 1e-6 ? 'current one way' : ec < -1e-6 ? 'current the other way' : 'flux not changing: no current');
    outQ(E.signed(Q * 1e3, 1) + ' mC', 'N(Φ₀ − Φ₆)/R, whatever the path');
    outH(E.num(heat * 1e3, 2) + ' mJ', 'Σ ε²Δt / R: this one does depend on the path');
    E.text(ctx, 'drag the cyan points', x1, top.y + 9, { size: 11, color: th.ink3, align: 'right' });
  }, { });
});
