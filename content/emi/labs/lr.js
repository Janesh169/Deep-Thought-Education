/* ═══════════════════════════ Lesson 10: LR circuits on an oscilloscope ═══════════════════════════
   (1) A cell E, a two-way switch, a resistor R and an inductor L. Switch to the cell: I = (E/R)(1 − e^(−t/τ)); switch to
   the short (cell out of the loop): I = I₀e^(−t/τ); τ = L/R. The traces show I, the voltage across L and across R, with
   marks at τ, 2τ and 3τ. Fast transients are slowed down so you can watch them.
   (2) Two bulbs on one switch: bulb A in series with a resistor, bulb B in series with a coil. Close the switch and A
   lights at once while B creeps up. Open it, and the coil drives its current round through A, the wrong way: A flashes
   brighter than it ever was, then both fade. */
Sim.register('emi-lr-lab', function (stage) {
  'use strict';
  var E = EMI, mode = E.dataset(stage).mode || 'scope', tick = E.clock();
  var L = 2, R = 10, Ecell = 10, onBat = false, I = 0, tSince = 0, trace = [], I0 = 0, phase = 0;
  var bOn = false, iA = 0, iB = 0, phA = 0, phB = 0, peakA = 0;
  var out1 = stage.readout('Time constant τ = L/R'), out2 = stage.readout('Current'), out3 = stage.readout('Voltage across L'), out4 = stage.readout('Energy in L');
  var names = stage.host.querySelectorAll('.readout > span');
  E.radio(stage, [['scope', 'LR on a scope'], ['bulbs', 'Two bulbs']], mode, function (v) { mode = v; sync(); });
  var b1 = stage.button({ label: 'Switch to the cell', onClick: function () { flip(true); } });
  var b2 = stage.button({ label: 'Switch to the short', onClick: function () { flip(false); } });
  var b3 = stage.button({ label: 'Close the switch', onClick: function () { bOn = !bOn; b3.textContent = bOn ? 'Open the switch' : 'Close the switch'; E.fx('toggle', bOn); } });
  var lSl = stage.slider({ label: 'Inductance L', min: 0.5, max: 5, step: 0.5, value: L, format: function (v) { return v.toFixed(1) + ' H'; }, onInput: function (v) { L = v; } });
  var rSl = stage.slider({ label: 'Resistance R', min: 2, max: 20, step: 1, value: R, format: function (v) { return v + ' Ω'; }, onInput: function (v) { R = v; } });
  var rows = stage.controls.querySelectorAll('.slider');
  function sync() {
    var sc = mode === 'scope';
    b1.hidden = b2.hidden = !sc; b3.hidden = sc; rows[0].hidden = rows[1].hidden = !sc;
    var lab = sc ? ['Time constant τ = L/R', 'Current', 'Voltage across L', 'Energy in L'] : ['Bulb A (with resistor)', 'Bulb B (with coil)', 'Coil current', 'Watch for'];
    names.forEach(function (n, i) { if (i < 4) n.textContent = lab[i]; });
  }
  function flip(toCell) { if (onBat === toCell && trace.length) return; onBat = toCell; tSince = 0; I0 = I; trace = []; E.fx('toggle', toCell); }
  sync();
  stage.setAnimating(true);

  stage.draw(function (ctx, s) {
    var t = s.theme, W = s.w, H = s.h, dt = tick(s, true);
    if (mode === 'scope') scope(ctx, s, t, W, H, dt); else bulbs(ctx, s, t, W, H, dt);
  });

  function scope(ctx, s, t, W, H, dt) {
    var tau = L / R, slow = tau < 0.4 ? Math.ceil(0.4 / tau) : 1, h = dt / slow;
    if (h) { var st = 20; for (var q = 0; q < st; q++) I += ((onBat ? Ecell : 0) - R * I) / L * (h / st); tSince += h; if (tSince <= 5 * tau) trace.push([tSince, I]); }
    var VL = (onBat ? Ecell : 0) - R * I, VR = R * I, If = Ecell / R;
    phase += I * dt * 60;
    // circuit: cell on the left, switch at the top-left, R along the top, L down the right side
    var x0 = W * 0.07, x1 = W * 0.42, y0 = H * 0.12, y1 = H * 0.44, xs = x0 + (x1 - x0) * 0.32;
    E.cell(ctx, x0, y1, x0, y0, t.ink2, false);
    E.text(ctx, 'E', x0 - 16, (y0 + y1) / 2, { size: 14, italic: true, math: true, color: t.ink2 });
    E.line(ctx, x0, y0, xs - 22, y0, t.ink2, 2);
    // the two-way switch: blade from the junction J to the cell side or the short
    var J = [xs + 6, y0], A = [xs - 22, y0], Bk = [xs - 6, y0 + (y1 - y0) * 0.45];
    E.line(ctx, J[0], J[1], onBat ? A[0] : Bk[0], onBat ? A[1] : Bk[1], t.ink, 2.4);
    E.dot(ctx, A[0], A[1], 3.2, t.ink2); E.dot(ctx, Bk[0], Bk[1], 3.2, t.ink2); E.dot(ctx, J[0], J[1], 3.2, t.ink2);
    E.text(ctx, 'to cell', A[0] - 4, A[1] - 12, { size: 10.5, color: t.ink3, align: 'right' });
    E.poly(ctx, [Bk, [Bk[0], y1]], t.ink3, 1.6); E.text(ctx, 'short', Bk[0] + 8, (Bk[1] + y1) / 2, { size: 10.5, color: t.ink3, align: 'left' });
    E.resistor(ctx, J[0], y0, x1, y0, t.ink2, 46); E.text(ctx, 'R', (J[0] + x1) / 2, y0 - 16, { size: 14, italic: true, math: true, color: t.ink2 });
    E.inductor(ctx, x1, y0, x1, y1, t.accent, 5, Math.min(9, (y1 - y0) / 12)); E.text(ctx, 'L', x1 + 18, (y0 + y1) / 2, { size: 14, italic: true, math: true, color: t.accent });
    E.line(ctx, x0, y1, x1, y1, t.ink2, 2);
    if (I > 0.005) E.dots(ctx, onBat ? [[x0, y1], [x0, y0], [J[0], y0], [x1, y0], [x1, y1]] : [[Bk[0], y1], [Bk[0], Bk[1]], [J[0], y0], [x1, y0], [x1, y1]], phase, t.accent, { closed: true, gap: 22 });
    if (slow > 1) E.text(ctx, 'slowed down ×' + slow, (x0 + x1) / 2, y1 + 18, { size: 11, color: t.ink3 });
    // traces: current (as a fraction of E/R) and the two voltages (as fractions of E)
    var bx = W * 0.5, bw = W * 0.46, bh = H * 0.36;
    var M1 = E.plot(ctx, { x: bx, y: H * 0.07, w: bw, h: bh }, t, { xmin: 0, xmax: 5, ymin: 0, ymax: 1.1, label: 'I / (E/R)', xlabel: 't / τ', color: t.accent });
    var M2 = E.plot(ctx, { x: bx, y: H * 0.55, w: bw, h: bh }, t, { xmin: 0, xmax: 5, ymin: -1.1, ymax: 1.1, label: 'V_L / E (cyan)   V_R / E (red)', xlabel: 't / τ', color: t.ink2 });
    [1, 2, 3].forEach(function (k) {
      E.line(ctx, M1.X(k), M1.box.y, M1.X(k), M1.box.y + M1.box.h, t.ink3, 1, [2, 4], 0.6); E.text(ctx, k + 'τ', M1.X(k), M1.box.y + M1.box.h + 10, { size: 10, color: t.ink3 });
      E.line(ctx, M2.X(k), M2.box.y, M2.X(k), M2.box.y + M2.box.h, t.ink3, 1, [2, 4], 0.6);
    });
    var xs2 = trace.map(function (p) { return p[0] / tau; }), Ii = trace.map(function (p) { return p[1] / If; });
    E.curve(ctx, M1, xs2, Ii, t.accent, 2.6);
    E.curve(ctx, M2, xs2, trace.map(function (p) { return ((onBat ? Ecell : 0) - R * p[1]) / Ecell; }), t.violet, 2.2);
    E.curve(ctx, M2, xs2, trace.map(function (p) { return R * p[1] / Ecell; }), t.pos, 2.2);
    if (trace.length) {
      var last = trace[trace.length - 1], frac = last[1] / If;
      if (last[0] < 5 * tau) E.dot(ctx, M1.X(last[0] / tau), M1.Y(frac), 4.5, t.accent);
    } else E.text(ctx, 'flip the switch to start a trace', bx + bw / 2, H * 0.07 + bh / 2, { size: 12, color: t.ink3 });
    out1(E.num(tau * 1000, 0) + ' ms', 'L = ' + L.toFixed(1) + ' H, R = ' + R + ' Ω');
    out2(E.num(I, 3) + ' A', Math.round(I / If * 100) + '% of E/R = ' + E.num(If, 2) + ' A');
    out3(E.signed(VL, 2) + ' V', onBat ? 'all of E at t = 0, then dying away' : 'it now drives the current itself');
    out4(E.num(0.5 * L * I * I, 3) + ' J', '½LI²');
  }

  function bulbs(ctx, s, t, W, H, dt) {
    var Ecl = 6, Rb = 10, RA = 20, rL = 2, Lc = 6, RAt = Rb + RA, RBt = Rb + rL;
    if (dt) {
      var st = 30, h = dt / st;
      for (var q = 0; q < st; q++) {
        if (bOn) { iB += (Ecl - RBt * iB) / Lc * h; iA = Ecl / RAt; }
        else { iB += (-(RAt + RBt) * iB) / Lc * h; iA = -iB; }    // switch open: one loop, the coil's current goes back through A
      }
    }
    if (!bOn && Math.abs(iA) > Math.abs(peakA)) peakA = iA;
    if (bOn) peakA = 0;
    phA += iA * dt * 120; phB += iB * dt * 120;
    var x0 = W * 0.1, xa = W * 0.38, xb = W * 0.62, y0 = H * 0.16, y1 = H * 0.82, ym = (y0 + y1) / 2;
    E.cell(ctx, x0, y1, x0, ym, t.ink2, false); E.text(ctx, '6 V', x0 - 14, (ym + y1) / 2, { size: 11.5, color: t.ink2, align: 'right' });
    E.switchSym(ctx, x0, ym, x0, y0, t.ink2, bOn);
    E.line(ctx, x0, y0, xb, y0, t.ink2, 2); E.line(ctx, x0, y1, xb, y1, t.ink2, 2);
    // branch A: bulb + resistor; branch B: bulb + coil
    var bA = y0 + (y1 - y0) * 0.28, bB = bA;
    E.line(ctx, xa, y0, xa, bA - 14, t.ink2, 2); E.bulb(ctx, t, xa, bA, 14, Math.min(1, iA * iA / 0.25)); E.resistor(ctx, xa, bA + 14, xa, y1, t.ink2, 50);
    E.line(ctx, xb, y0, xb, bB - 14, t.ink2, 2); E.bulb(ctx, t, xb, bB, 14, Math.min(1, iB * iB / 0.25)); E.inductor(ctx, xb, bB + 14, xb, y1, t.accent, 5, 9);
    E.text(ctx, 'A', xa - 26, bA, { size: 15, color: t.ink, weight: 800 }); E.text(ctx, 'B', xb + 26, bB, { size: 15, color: t.ink, weight: 800 });
    E.text(ctx, 'R', xa - 20, (bA + y1) / 2 + 8, { size: 13, italic: true, math: true, color: t.ink2 }); E.text(ctx, 'L', xb + 22, (bB + y1) / 2 + 8, { size: 13, italic: true, math: true, color: t.accent });
    if (Math.abs(iA) > 0.004) E.dots(ctx, [[xa, y0], [xa, y1]], phA, t.accent, { gap: 22 });
    if (Math.abs(iB) > 0.004) E.dots(ctx, [[xb, y0], [xb, y1]], phB, t.accent, { gap: 22 });
    if (Math.abs(iA) > 0.004) E.arrow(ctx, xa - 38, (bA + y1) / 2 - 14 * Math.sign(iA), xa - 38, (bA + y1) / 2 + 14 * Math.sign(iA), iA < 0 ? t.pos : t.accent, 2.4);
    if (!bOn && iA < -0.01) E.text(ctx, 'A runs backwards!', xa, y1 + 18, { size: 12, color: t.pos, weight: 800 });
    out1(E.num(Math.abs(iA) * 1000, 0) + ' mA', iA < -0.004 ? 'reversed, driven by the coil' : bOn ? 'on at once: E / 30 Ω' : 'off');
    out2(E.num(iB * 1000, 0) + ' mA', bOn ? (iB < 0.48 ? 'creeping up: τ = L/12 Ω = 0.5 s' : 'steady: E / 12 Ω') : iB > 0.004 ? 'fading: τ = L/42 Ω' : 'off');
    out3(E.num(iB * 1000, 0) + ' mA', 'a coil’s current can’t jump');
    out4(bOn ? 'B lags behind A' : peakA < -0.25 ? 'A flashed at ' + Math.round(-peakA * 1000) + ' mA' : 'open the switch', '');
  }
}, { aspect: 0.62, minHeight: 380, hint: 'Use the switch buttons below' });
