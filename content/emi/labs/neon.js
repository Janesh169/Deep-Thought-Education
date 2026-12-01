/* ═══════════════════════════ Lesson 8: a shock from a 1.5 V cell ═══════════════════════════
   A 1.5 V cell, a switch and a big iron-cored coil (L = 5 H, wire resistance r = 15 Ω, so I∞ = 0.1 A and τ = 0.33 s),
   with a neon lamp (strikes at 80 V) across the coil. Closing the switch: the current creeps up. Opening it: the switch
   resistance climbs from 0.01 Ω by a factor e¹⁸ over the "contact time" you set; the coil keeps its current flowing by
   raising whatever voltage it takes, V = −L dI/dt. Fast enough, and that is far above 80 V: the neon flashes (or, with
   no lamp, the contacts spark). The release is simulated at 1 µs steps and shown on a zoomed scope. */
Sim.register('emi-neon-lab', function (stage) {
  'use strict';
  var E = EMI, Ecell = 1.5, L = 5, r = 15, closed = false, I = 0, neon = true, tb = 0.002, tick = E.clock(), hist = [], simT = 0;
  var ev = null, flash = 0, spark = 0;
  var BREAKS = [0.0005, 0.001, 0.003, 0.01, 0.03, 0.1, 0.3];
  var outI = stage.readout('Current in the coil'), outV = stage.readout('Peak coil voltage'), outU = stage.readout('Energy stored ½LI²');
  var sw = stage.button({ label: 'Close the switch', onClick: function () { toggle(); } });
  stage.toggle({ label: 'Neon lamp across the coil', value: true, onChange: function (on) { neon = on; } });
  stage.slider({ label: 'Contacts part in', min: 0, max: BREAKS.length - 1, step: 1, value: 1, format: function (k) { var v = BREAKS[k]; return v < 0.01 ? (v * 1000).toFixed(1) + ' ms' : Math.round(v * 1000) + ' ms'; }, onInput: function (k) { tb = BREAKS[k]; } });
  stage.setAnimating(true);

  function toggle() {
    closed = !closed; sw.textContent = closed ? 'Open the switch' : 'Close the switch'; E.fx('toggle', closed);
    if (!closed) release();
  }
  /** Simulate the release, in 1 µs steps, until the current has gone (at least 60 ms). */
  function release() {
    var Tend = Math.max(0.06, 4 * tb), dt = 1e-6, n = Math.round(Tend / dt), every = Math.max(1, Math.round(n / 600)), i0 = I, cur = I, lit = false, peak = 0, sparked = false, Wn = 0, samp = [], Vn = 65, Rn = 200;
    for (var k = 0; k <= n; k++) {
      var t = k * dt, Rs = 0.01 * Math.exp(Math.min(t / tb, 1) * 18) * (t > tb ? Math.exp((t - tb) / tb * 4) : 1), V, In = 0;
      V = Ecell - Rs * cur;                                    // with no lamp current, the switch carries the coil current
      if (neon && (lit || V < -80)) {                          // the lamp strikes at 80 V and then holds about 65 V
        var Vl = (Ecell / Rs - cur - Vn / Rn) / (1 / Rs + 1 / Rn);
        if (Vl < -Vn) { V = Vl; In = (-V - Vn) / Rn; lit = true; } else lit = false;
      }
      if (!lit && Ecell - V > 350) { V = Ecell - 300; sparked = true; }   // air between the contacts breaks down: a spark at ~300 V
      if (In > 0) Wn += -V * In * dt;
      peak = Math.max(peak, -V);
      cur += (V - r * cur) / L * dt;
      if (cur < 0) cur = 0;
      if (k % every === 0) samp.push([t * 1000, -V, cur]);
    }
    ev = { samp: samp, peak: peak, lit: Wn > 1e-6, sparked: sparked, W: Wn, U: 0.5 * L * i0 * i0, i0: i0, tb: tb, T: Tend * 1000 };
    I = 0; flash = ev.lit ? 1 : 0; spark = ev.sparked ? 1 : 0;
    if (ev.lit || ev.sparked) E.fx('correct', 3);
  }

  stage.draw(function (ctx, s) {
    var t = s.theme, W = s.w, H = s.h, dt = tick(s, true);
    if (closed && dt) { var st = 20, h = dt / st; for (var q = 0; q < st; q++) I += (Ecell - r * I) / L * h; }
    simT += dt; if (dt) { hist.push([simT, I]); while (hist.length && simT - hist[0][0] > 3) hist.shift(); }
    flash = Math.max(0, flash - dt * 1.6); spark = Math.max(0, spark - dt * 2.5);
    // the circuit
    var x0 = W * 0.08, x1 = W * 0.46, y0 = H * 0.12, y1 = H * 0.5, xm = (x0 + x1) / 2;
    E.cell(ctx, x0, y1, x0, y0, t.ink2, false);
    E.text(ctx, '1.5 V', x0 - 12, (y0 + y1) / 2, { size: 11.5, color: t.ink2, align: 'right' });
    E.switchSym(ctx, x0, y0, x1, y0, t.ink2, closed);
    E.inductor(ctx, x1, y0, x1, y1, t.accent, 6, Math.min(9, (y1 - y0) / 14));
    E.line(ctx, x1 + 14, y0 + 18, x1 + 14, y1 - 18, t.ink3, 1.4); E.line(ctx, x1 + 18, y0 + 18, x1 + 18, y1 - 18, t.ink3, 1.4);
    E.text(ctx, '5 H, iron core', x1 + 26, (y0 + y1) / 2, { size: 11, color: t.ink3, align: 'left' });
    E.line(ctx, x0, y1, x1, y1, t.ink2, 2);
    if (I > 0.002) E.dots(ctx, [[x0, y1], [x0, y0], [x1, y0], [x1, y1]], s.time * 90 * I * 6, t.accent, { closed: true, gap: 22 });
    // spark at the switch contacts
    if (spark > 0) {
      var sx = xm + 14, sy = y0 - 4;
      ctx.save(); ctx.globalAlpha = spark; var gr = ctx.createRadialGradient(sx, sy, 1, sx, sy, 30); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, t.violet); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(sx, sy, 30, 0, E.TAU); ctx.fill(); ctx.restore();
      E.text(ctx, 'spark!', sx, sy - 34, { size: 13, color: t.violet, weight: 800, alpha: spark });
    }
    // the neon lamp across the coil
    if (neon) {
      var nx = x1 + W * 0.17, ny = (y0 + y1) / 2;
      E.poly(ctx, [[x1, y0], [nx, y0], [nx, ny - 24]], t.ink3, 1.6); E.poly(ctx, [[x1, y1], [nx, y1], [nx, ny + 24]], t.ink3, 1.6);
      if (flash > 0) { ctx.save(); var g2 = ctx.createRadialGradient(nx, ny, 2, nx, ny, 46); g2.addColorStop(0, '#ff9a4a'); g2.addColorStop(1, 'rgba(255,120,40,0)'); ctx.globalAlpha = flash; ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(nx, ny, 46, 0, E.TAU); ctx.fill(); ctx.restore(); }
      ctx.save(); ctx.strokeStyle = t.ink2; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(nx, ny, 13, 22, 0, 0, E.TAU); ctx.stroke(); ctx.restore();
      E.line(ctx, nx, ny - 24, nx, ny - 5, flash > 0 ? '#ff9a4a' : t.ink2, 2.4); E.line(ctx, nx, ny + 5, nx, ny + 24, flash > 0 ? '#ff9a4a' : t.ink2, 2.4);
      E.text(ctx, 'neon lamp', nx, ny + 38, { size: 11, color: t.ink3 }); E.text(ctx, 'needs 80 V', nx, ny + 52, { size: 10.5, color: t.ink3 });
    }
    // scope 1: current over the last three seconds
    var b1 = { x: W * 0.06 + 6, y: H * 0.62, w: W * 0.36, h: H * 0.3 };
    var M1 = E.plot(ctx, b1, t, { xmin: 0, xmax: 3, ymin: 0, ymax: 0.12, label: 'I (A), last 3 s', color: t.accent });
    var tt0 = hist.length ? hist[0][0] : 0;
    E.curve(ctx, M1, hist.map(function (p) { return p[0] - tt0; }), hist.map(function (p) { return p[1]; }), t.accent, 2.2);
    // scope 2: the 60 ms after letting go
    var b2 = { x: W * 0.5 + 6, y: H * 0.62, w: W * 0.44, h: H * 0.3 };
    var vmax = ev ? Math.max(100, ev.peak * 1.15) : 400;
    var M2 = E.plot(ctx, b2, t, { xmin: 0, xmax: ev ? ev.T : 60, ymin: 0, ymax: vmax, label: 'coil voltage after letting go (V)', xlabel: 't (ms)', color: t.pos });
    if (ev) {
      E.curve(ctx, M2, ev.samp.map(function (p) { return p[0]; }), ev.samp.map(function (p) { return p[1]; }), t.pos, 2.2);
      E.line(ctx, b2.x, M2.Y(80), b2.x + b2.w, M2.Y(80), t.warn, 1, [4, 4], 0.7); E.text(ctx, '80 V', b2.x + b2.w - 2, M2.Y(80) - 8, { size: 10, color: t.warn, align: 'right' });
      var msg = ev.i0 < 0.005 ? 'The current never built up: no stored energy, no kick.' : ev.lit ? 'Peak ' + Math.round(ev.peak) + ' V from a 1.5 V cell. The lamp flashed, using ' + (ev.W * 1000).toFixed(0) + ' mJ of the ' + (ev.U * 1000).toFixed(0) + ' mJ the coil stored.' : ev.sparked ? 'Peak ' + Math.round(ev.peak) + ' V: with no lamp, the energy jumps the switch gap as a spark.' : 'Peak only ' + Math.round(ev.peak) + ' V: you opened it too slowly, so L dI/dt stayed small.';
      E.wrap(ctx, msg, W * 0.5, H * 0.14, W * 0.46, { size: 12.5, color: t.ink2, weight: 600 });
    } else E.wrap(ctx, 'Close the switch, wait for the current to build, then open it.', W * 0.5, H * 0.14, W * 0.46, { size: 12.5, color: t.ink3, weight: 600 });
    outI(E.num(I * 1000, 1) + ' mA', closed ? (I < 0.095 ? 'rising: τ = L/r = 0.33 s' : 'steady at E/r') : 'switch open');
    outV(ev ? Math.round(ev.peak) + ' V' : '—', ev ? 'contacts parted in ' + +(ev.tb * 1000).toFixed(1) + ' ms' : 'open the switch to see');
    outU(E.num(0.5 * L * I * I * 1000, 1) + ' mJ', 'this is what has to go somewhere');
  });
}, { aspect: 0.62, minHeight: 380, hint: 'Close the switch, wait, then open it' });
