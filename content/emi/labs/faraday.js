/* ═══════════════════════════ Lesson 1: Faraday's bench ═══════════════════════════
   Two of Faraday's experiments. (1) A bar magnet and a coil wired to a centre-zero galvanometer: flux through each turn
   is a smooth bump as the magnet passes, and the emf is −N dΦ/dt. (2) Two coils on an iron ring (29 August 1831): the
   primary current grows or dies with its own time constant when the switch moves, and the secondary sees −M dI/dt. */
Sim.register('emi-faraday-lab', function (stage) {
  'use strict';
  var E = EMI, mode = E.dataset(stage).mode || 'magnet', N = 200, strong = true, flip = false, auto = false, tick = E.clock();
  var mag = stage.handle({ x: -3.2, y: 0, radius: 22 }), magX = -0.55, magY = 0;    // magnet centre, in coil radii from the coil centre (x) and axis (y)
  var phi = 0, phiPrev = null, emf = 0, needle = 0, needleV = 0, phase = 0, autoT = 0, peak = 0, peakAt = -9;
  var closed = false, Ip = 0, emf2 = 0, phaseP = 0, msg = '', layout = null;
  var outF = stage.readout('Flux through one turn'), outR = stage.readout('Rate of change'), outE = stage.readout('Induced emf');
  E.radio(stage, [['magnet', 'Magnet and coil'], ['ring', 'Faraday’s iron ring']], mode, function (v) { mode = v; reset(); sync(); });
  var flipBtn = stage.toggle({ label: 'Flip the magnet', value: false, onChange: function (on) { flip = on; } });
  var autoBtn = stage.toggle({ label: 'Move it for me', value: false, onChange: function (on) { auto = on; autoT = 0; } });
  var swBtn = stage.button({ label: 'Close the switch', onClick: function () { closed = !closed; swBtn.textContent = closed ? 'Open the switch' : 'Close the switch'; E.fx('toggle', closed); } });
  stage.slider({ label: 'Turns N', min: 50, max: 500, step: 50, value: N, format: function (v) { return v + ' turns'; }, onInput: function (v) { N = v; } });
  var strongBtn = stage.toggle({ label: 'Strong magnet', value: true, onChange: function (on) { strong = on; } });
  var nRow = stage.controls.querySelector('.slider');
  function sync() {
    var m = mode === 'magnet';
    flipBtn.hidden = autoBtn.hidden = strongBtn.hidden = !m; swBtn.hidden = m; if (nRow) nRow.hidden = !m;
  }
  function reset() { phi = 0; phiPrev = null; emf = 0; emf2 = 0; needle = 0; needleV = 0; Ip = 0; closed = false; swBtn.textContent = 'Close the switch'; peak = 0; }
  sync();
  stage.setAnimating(true);

  /** Flux through one turn (Wb) with the magnet centre at (d, y) coil radii from the coil centre. */
  function fluxAt(d, y) {
    var f = 1 / Math.pow(1 + d * d / 1.3, 1.5) * Math.exp(-y * y / 0.9);
    return (strong ? 2.0e-4 : 0.8e-4) * f * (flip ? -1 : 1);
  }

  stage.draw(function (ctx, s) {
    var t = s.theme, dt = tick(s, true), W = s.w, H = s.h;
    if (mode === 'magnet') drawMagnet(ctx, s, t, dt, W, H); else drawRing(ctx, s, t, dt, W, H);
    // the needle has a little inertia and damping, like a real moving-coil meter
    var target = mode === 'magnet' ? emf / 0.6 : emf2 / 0.6;
    if (dt) { var w0 = 2 * Math.PI * 2.2, a = w0 * w0 * (target - needle) - 2 * 0.5 * w0 * needleV; needleV += a * dt; needle += needleV * dt; }
    else needle = target;
    var G = layout.g;
    E.gauge(ctx, t, G[0], G[1], G[2], needle, 'G');
    if (Math.abs(needle) > 1.12) E.text(ctx, 'off the scale!', G[0], G[1] - G[2] - 26, { size: 11, color: t.pos, weight: 800 });
    if (msg) E.text(ctx, msg, W / 2, 18, { size: 12.5, color: t.ink2, weight: 650, plate: t.plate });
  });

  function drawMagnet(ctx, s, t, dt, W, H) {
    var R = Math.min(H * 0.17, W * 0.11), cx = W * 0.6, cy = H * 0.4, len = R * 1.8, ml = Math.max(R * 2.1, W * 0.15), mw = R * 0.62;
    layout = { g: [W * 0.24, H * 0.86, Math.min(40, H * 0.1)] };
    // the magnet: dragged, or moved in and out automatically
    if (auto && !mag.active) {
      autoT += dt; magX = -(2.6 + 2.3 * Math.cos(autoT * 1.9)); magY = 0;
    } else if (mag.active) {
      var pp = s.toScreen(mag.x, mag.y); magX = (pp[0] - cx) / R; magY = (pp[1] - cy) / R;
    }
    magX = E.clamp(magX, -(cx - ml / 2 - 6) / R, (W - cx - ml / 2 - 6) / R); magY = E.clamp(magY, -1.6, 1.6);
    if (Math.abs(magY) < 0.18) magY = 0;   // snap onto the axis
    var mx = cx + magX * R, my = cy + magY * R;
    if (!mag.active) { var wp = s.toWorld(mx, my); mag.x = wp[0]; mag.y = wp[1]; }
    // flux and emf
    phi = fluxAt(magX, magY);
    if (phiPrev === null || !dt) phiPrev = phi;
    var raw = dt ? -N * (phi - phiPrev) / dt : 0; phiPrev = phi;
    emf += (raw - emf) * (dt ? Math.min(1, dt / 0.05) : 1);
    if (Math.abs(emf) > Math.abs(peak) || s.time - peakAt > 3) { peak = emf; peakAt = s.time; }
    phase += emf * dt * 90;
    // field lines of the magnet (dipole lines r = L sin²θ), faint, drawn under the coil's front turns
    var ang = 0, nAhead = !flip;
    ctx.save(); ctx.strokeStyle = t.violet; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.3;
    [1.05, 1.55, 2.3, 3.4].forEach(function (Lr) {
      [1, -1].forEach(function (sg) {
        ctx.beginPath();
        for (var k = 0; k <= 60; k++) {
          var th = 0.18 + (Math.PI - 0.36) * k / 60, r = Lr * ml * 0.62 * Math.pow(Math.sin(th), 2);
          var x = mx + r * Math.cos(th), y = my - sg * r * Math.sin(th);
          if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
      });
    });
    ctx.restore();
    E.coil(ctx, cx, cy, len, R, 7, true, t.accent, 'back');
    E.magnet(ctx, t, mx, my, ml, mw, ang, nAhead);
    E.coil(ctx, cx, cy, len, R, 7, true, t.accent, 'front');
    // the circuit: coil ends down to the galvanometer
    var G = layout.g, x1 = cx - len / 2 + len / 14, x2 = cx + len / 2 + len / 14, yb = H * 0.86;
    var wire = [[x1, cy + R], [x1, yb - 28], [G[0] + G[2] + 14, yb - 28]], wire2 = [[x2, cy + R], [x2, yb + 6], [G[0] + G[2] + 14, yb + 6]];
    E.poly(ctx, wire, t.ink3, 1.8); E.poly(ctx, wire2, t.ink3, 1.8);
    E.dots(ctx, [[x1, cy + R], [x1, yb - 28], [G[0] + G[2] + 14, yb - 28]], phase, t.accent, { gap: 20 });
    E.dots(ctx, [[G[0] + G[2] + 14, yb + 6], [x2, yb + 6], [x2, cy + R]], phase, t.accent, { gap: 20 });
    E.grip(ctx, s, mag, mx, my - mw / 2 - 16);
    E.text(ctx, N + ' turns', cx, cy - R - 16, { size: 11, color: t.ink3 });
    // readouts and the one-line story
    outF(E.num(phi * 1e6, 0) + ' µWb', 'NΦ = ' + E.num(N * phi * 1e3, 1) + ' mWb');
    outR(E.signed(-emf / N * 1e3, 1) + ' mWb/s', 'dΦ/dt');
    outE(E.signed(emf * 1e3, 0) + ' mV', 'ε = −N dΦ/dt');
    var big = Math.abs(phi) > 0.45 * (strong ? 2e-4 : 0.8e-4), moving = Math.abs(emf) > 0.004;
    msg = moving ? (phi * -emf > 0 ? 'Flux through the coil is growing → current one way' : 'Flux through the coil is shrinking → current the other way')
      : big ? 'Lots of flux, but it isn’t changing → no emf at all' : 'Drag the magnet into the coil and back out';
  }

  function drawRing(ctx, s, t, dt, W, H) {
    var cx = W * 0.5, cy = H * 0.42, Rr = Math.min(H * 0.27, W * 0.17), th = Math.max(12, Rr * 0.16);
    layout = { g: [W * 0.83, H * 0.86, Math.min(38, H * 0.095)] };
    // primary current: grows with τ = 0.35 s when closed, dies with τ = 0.12 s when opened
    var I0 = 2, tauOn = 0.35, tauOff = 0.12, prev = Ip;
    if (dt) Ip += (closed ? (I0 - Ip) / tauOn : -Ip / tauOff) * dt;
    var dIdt = dt ? (Ip - prev) / dt : 0;
    emf2 = -0.072 * dIdt;               // M = 0.072 H: closing gives about 0.4 V, opening about 1.2 V
    phase += emf2 * 140 * dt; phaseP += Ip * 30 * dt;
    // the iron ring, tinted by how much flux it carries, with arrows of B round it
    var fl = Ip / I0;
    ctx.save(); ctx.lineWidth = th; ctx.strokeStyle = t.ink3; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(cx, cy, Rr, 0, E.TAU); ctx.stroke();
    ctx.strokeStyle = t.violet; ctx.globalAlpha = 0.12 + 0.55 * fl; ctx.lineWidth = th * 0.7; ctx.beginPath(); ctx.arc(cx, cy, Rr, 0, E.TAU); ctx.stroke(); ctx.restore();
    if (fl > 0.04) for (var k = 0; k < 6; k++) {
      var a = k * E.TAU / 6 + 0.5, ax = cx + Rr * Math.cos(a), ay = cy + Rr * Math.sin(a), tx = -Math.sin(a), ty = Math.cos(a);
      ctx.save(); ctx.globalAlpha = Math.min(1, 0.2 + fl); E.arrow(ctx, ax - tx * 8, ay - ty * 8, ax + tx * 8, ay + ty * 8, t.violet, 2, 8); ctx.restore();
    }
    // windings: primary on the left, secondary on the right
    function winding(a0, a1, n, col) {
      for (var i = 0; i < n; i++) {
        var a = a0 + (a1 - a0) * (i + 0.5) / n, ix = cx + (Rr - th * 0.95) * Math.cos(a), iy = cy + (Rr - th * 0.95) * Math.sin(a), ox = cx + (Rr + th * 0.95) * Math.cos(a), oy = cy + (Rr + th * 0.95) * Math.sin(a);
        E.line(ctx, ix, iy, ox + 3 * Math.sin(a), oy - 3 * Math.cos(a), col, 2.6);
      }
    }
    winding(Math.PI * 0.68, Math.PI * 1.32, 9, t.accent); winding(-Math.PI * 0.32, Math.PI * 0.32, 9, t.accent);
    E.text(ctx, 'A (primary)', cx - Rr - th - 10, cy - Rr * 0.75, { size: 11, color: t.ink3, align: 'right' });
    E.text(ctx, 'B (secondary)', cx + Rr + th + 10, cy - Rr * 0.75, { size: 11, color: t.ink3, align: 'left' });
    // primary circuit: cell and switch on the far left
    var pL = cx - Rr - th, top = cy - Rr * 0.6, bot = cy + Rr * 0.6, xL = Math.max(26, W * 0.1);
    E.poly(ctx, [[pL, top], [xL, top], [xL, cy - 30]], t.ink3, 1.8); E.cell(ctx, xL, cy - 30, xL, cy + 6, t.ink2, true);
    E.poly(ctx, [[xL, cy + 6], [xL, bot]], t.ink3, 1.8); E.switchSym(ctx, xL, bot, pL, bot, t.ink2, closed);
    E.dots(ctx, [[pL, top], [xL, top], [xL, bot], [pL, bot]], -phaseP, t.accent, { gap: 18, alpha: Ip > 0.03 ? 0.9 : 0 });
    // secondary circuit to the galvanometer
    var G = layout.g, pR = cx + Rr + th;
    E.poly(ctx, [[pR, cy - Rr * 0.5], [G[0], cy - Rr * 0.5], [G[0], G[1] - G[2] - 16]], t.ink3, 1.8);
    E.poly(ctx, [[pR, cy + Rr * 0.5], [G[0] - G[2] - 16, cy + Rr * 0.5], [G[0] - G[2] - 16, G[1]]], t.ink3, 1.8);
    E.dots(ctx, [[pR, cy - Rr * 0.5], [G[0], cy - Rr * 0.5], [G[0], G[1] - G[2] - 16]], phase, t.accent, { gap: 18, alpha: Math.abs(emf2) > 0.01 ? 0.95 : 0 });
    E.dots(ctx, [[G[0] - G[2] - 16, G[1]], [G[0] - G[2] - 16, cy + Rr * 0.5], [pR, cy + Rr * 0.5]], phase, t.accent, { gap: 18, alpha: Math.abs(emf2) > 0.01 ? 0.95 : 0 });
    outF(E.num(Ip, 2) + ' A', 'current in coil A');
    outR(E.signed(dIdt, 1) + ' A/s', 'how fast it is changing');
    outE(E.signed(emf2 * 1e3, 0) + ' mV', 'emf in coil B');
    msg = Math.abs(dIdt) > 0.05 ? (dIdt > 0 ? 'Current in A is growing → a kick in B' : 'Current in A is dying → a kick the other way') : closed ? 'Big steady current in A, strong flux in the ring, and B feels nothing' : 'Close the switch and watch the needle';
  }
});
