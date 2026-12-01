/* ═══════════════════════════ Lesson 2: an electric-guitar pickup ═══════════════════════════
   A steel string vibrates over a magnetised pole piece wound with a coil. The string's motion changes the flux through
   the coil, Φ ∝ 1/(gap − y)², so the coil's emf is −N dΦ/dt = −N Φ′(y)·dy/dt. That emf (not the string's
   displacement) is what goes to the amplifier, and it is what you hear: this lab computes it sample by sample and plays it.
   String model: a plucked string as a sum of harmonics, each dying away a little faster than the one below it. */
Sim.register('emi-pickup-lab', function (stage) {
  'use strict';
  var E = EMI, TAU = E.TAU;
  var NOTES = { E2: ['Low E', 82.41], A2: ['A', 110.0], G3: ['G', 196.0], E4: ['High E', 329.63] };
  var note = 'A2', gap = 3.0, where = 'neck', nylon = false;
  var pluck = null, peakRef = null, lastPeak = 0, wasActive = false;
  var S = stage.handle({ x: 0, y: 0, radius: 16 }), sx = 0.3, sy = 0;   // where the string is held (fraction along, mm down)
  var outN = stage.readout('Note'), outP = stage.readout('Peak emf'), outW = stage.readout('What you hear');
  E.radio(stage, Object.keys(NOTES).map(function (k) { return [k, NOTES[k][0] + ' string']; }), note, function (v) { note = v; });
  E.radio(stage, [['neck', 'Neck pickup'], ['bridge', 'Bridge pickup']], where, function (v) { where = v; });
  stage.toggle({ label: 'Nylon string', value: false, onChange: function (on) { nylon = on; } });
  stage.button({ label: 'Pluck', onClick: function () { start(0.3, 1.4); } });
  stage.slider({ label: 'Pickup gap', min: 1.6, max: 6, step: 0.2, value: gap, format: function (v) { return v.toFixed(1) + ' mm'; }, onInput: function (v) { gap = v; } });
  stage.setAnimating(true);

  /** Mode amplitudes (mm) at the pickup for a pluck at fraction p of the length with peak displacement A (mm). */
  function modes(p, A, xp) {
    var out = [];
    for (var n = 1; n <= 14; n++) {
      var an = 2 * A / (n * n * Math.PI * Math.PI * p * (1 - p)) * Math.sin(n * Math.PI * p);
      out.push([n, an * Math.sin(n * Math.PI * xp), 2.6 / Math.pow(n, 0.75)]);   // [harmonic, amplitude at pickup, decay time s]
    }
    return out;
  }
  function xpick() { return where === 'neck' ? 0.74 : 0.92; }
  /** y (mm, towards the pickup) and dy/dt at the pickup, time t after the pluck. */
  function yAt(P, t) {
    var y = 0, v = 0, f = P.f;
    for (var i = 0; i < P.m.length; i++) {
      var n = P.m[i][0], a = P.m[i][1], tau = P.m[i][2], w = TAU * n * f, d = Math.exp(-t / tau), c = Math.cos(w * t), s = Math.sin(w * t);
      y += a * c * d; v += a * d * (-w * s - c / tau);
    }
    return [y, v];
  }
  /** emf in arbitrary units: −dΦ/dt with Φ ∝ 1/(gap − y)². */
  function emfAt(P, t) { var r = yAt(P, t), dd = Math.max(0.35, P.gap - r[0]); return P.steel ? -2 * r[1] / (dd * dd * dd) : 0; }
  function start(p, A) {
    p = E.clamp(p, 0.08, 0.92);
    var A2 = (A < 0 ? -1 : 1) * Math.min(Math.abs(A), 0.62 * gap);
    pluck = { t0: performance.now() / 1000, f: NOTES[note][1], m: modes(p, A2, xpick()), gap: gap, steel: !nylon, p: p, A: A2, note: note };
    if (peakRef === null) {   // calibrate once: the A string, plucked normally, 3 mm gap, neck pickup → 0.3 V peak
      var R = { f: 110, m: modes(0.3, 1.4, 0.74), gap: 3, steel: true }, pk = 0;
      for (var k = 0; k < 2000; k++) pk = Math.max(pk, Math.abs(emfAt(R, k / 2000 * 0.05)));
      peakRef = pk;
    }
    var P = pluck, pk2 = 0;
    for (var j = 0; j < 3000; j++) pk2 = Math.max(pk2, Math.abs(emfAt(P, j / 3000 * 0.06)));
    lastPeak = pk2 / peakRef * 0.3;
    E.fx('tick');
    if (!P.steel) { if (window.FX) window.FX.toast('<span><b>Silence.</b> Nylon isn’t magnetic, so the moving string changes no flux through the coil. Classical guitars use microphones or piezo pickups instead.</span>', 5200); return; }
    E.Sound.play(2.6, function (rate, n) {
      var out = new Float32Array(n), g = 0.42 / peakRef;
      for (var i = 0; i < n; i++) {
        var tt = i / rate, v = emfAt(P, tt) * g;
        v = Math.tanh(v * 1.1);                                   // an amplifier that gently overdrives when it is pushed hard
        var fade = Math.min(1, i / (rate * 0.002)) * Math.min(1, (n - i) / (rate * 0.25));
        out[i] = v * fade;
      }
      return out;
    });
  }

  stage.draw(function (ctx, s) {
    var t = s.theme, W = s.w, H = s.h;
    var x0 = W * 0.06, x1 = W * 0.94, ys = H * 0.27, L = x1 - x0, mmPx = Math.min(16, H * 0.035);
    var xp = x0 + L * xpick(), now = performance.now() / 1000, age = pluck ? now - pluck.t0 : 99;
    // holding the string: the handle bends it into a triangle; letting go plucks it
    if (S.active) { var hp = s.toScreen(S.x, S.y); sx = E.clamp((hp[0] - x0) / L, 0.06, 0.94); sy = E.clamp((hp[1] - ys) / mmPx, -2.2, 2.2); pluck = null; }
    if (wasActive && !S.active) { if (Math.abs(sy) > 0.15) start(sx, sy); sy = 0; }
    wasActive = S.active;
    // nut, bridge, body
    E.line(ctx, x0, ys - 18, x0, ys + 18, t.ink2, 4); E.line(ctx, x1, ys - 18, x1, ys + 18, t.ink2, 4);
    E.text(ctx, 'nut', x0, ys - 28, { size: 10.5, color: t.ink3 }); E.text(ctx, 'bridge', x1, ys - 28, { size: 10.5, color: t.ink3 });
    // the pickup: a pole piece (magnet) wound with copper, sitting `gap` below the string
    var pw = Math.max(28, W * 0.045), ptop = ys + gap * mmPx, ph = H * 0.17;
    var flux = 1 / (gap * gap);
    if (pluck && age < 4) { var yy = yAt(pluck, age)[0]; flux = 1 / Math.pow(Math.max(0.35, pluck.gap - yy), 2); }
    var glow = E.clamp(flux * gap * gap, 0, 2.5);
    if (!nylon) {
      ctx.save(); var gr = ctx.createRadialGradient(xp, ptop, 2, xp, ptop, pw * 1.6 * Math.sqrt(glow)); gr.addColorStop(0, t.violet); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.35; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(xp, ptop, pw * 1.8, 0, TAU); ctx.fill(); ctx.restore();
    }
    ctx.save(); ctx.fillStyle = t.pos; ctx.globalAlpha = 0.85; E.rrect(ctx, xp - pw * 0.28, ptop, pw * 0.56, ph, 4); ctx.fill(); ctx.restore();
    E.text(ctx, 'N', xp, ptop + 11, { size: 11, color: '#fff', weight: 800 });
    for (var k = 0; k < 9; k++) { var yk = ptop + ph * 0.22 + k * ph * 0.085; E.line(ctx, xp - pw / 2, yk, xp + pw / 2, yk + 3, t.accent, 2.6); }
    E.text(ctx, 'magnet + coil', xp + pw / 2 + 8, ptop + ph * 0.55, { size: 11, color: t.ink3, align: 'left' });
    // the string: held, ringing (drawn slowed right down), or still
    ctx.save(); ctx.strokeStyle = nylon ? t.ink : t.ink2; ctx.lineWidth = nylon ? 3 : 2.2; ctx.beginPath();
    if (S.active) { ctx.moveTo(x0, ys); ctx.lineTo(x0 + L * sx, ys + sy * mmPx); ctx.lineTo(x1, ys); }
    else if (pluck && age < 4) {
      var fv = 2.2;   // on screen: about 2 vibrations a second, so the eye can follow it
      for (var i = 0; i <= 120; i++) {
        var u = i / 120, yv = 0;
        for (var j = 0; j < 6; j++) { var n = j + 1, an = 2 * pluck.A / (n * n * Math.PI * Math.PI * pluck.p * (1 - pluck.p)) * Math.sin(n * Math.PI * pluck.p); yv += an * Math.sin(n * Math.PI * u) * Math.cos(TAU * n * fv * age) * Math.exp(-age / (2.6 / Math.pow(n, 0.75))); }
        if (i) ctx.lineTo(x0 + L * u, ys + yv * mmPx); else ctx.moveTo(x0, ys);
      }
    } else { ctx.moveTo(x0, ys); ctx.lineTo(x1, ys); }
    ctx.stroke(); ctx.restore();
    var gx = x0 + L * sx, gy = ys + (S.active ? sy * mmPx : 0);
    if (!S.active) { var wv = s.toWorld(gx, gy); S.x = wv[0]; S.y = wv[1]; }
    E.grip(ctx, s, S, gx, gy, t.ink2);
    if (!pluck && !S.active) E.text(ctx, 'drag the string down and let go', gx, gy - 26, { size: 11.5, color: t.ink3 });
    if (pluck && age < 4) E.text(ctx, 'string slowed down about 100× on screen', W / 2, ys - 44, { size: 10.5, color: t.ink3 });
    // the oscilloscope: the real emf, 30 ms at a time
    var box = { x: x0 + 10, y: H * 0.62, w: L - 20, h: H * 0.3 };
    var M = E.plot(ctx, box, t, { xmin: 0, xmax: 30, ymin: -0.8, ymax: 0.8, label: 'coil emf (V) → amplifier', xlabel: 't (ms)', color: t.accent });
    E.line(ctx, xp, ptop + ph, xp, box.y - 6, t.ink3, 1.4, [3, 4]);
    if (pluck && age < 4 && pluck.steel) {
      var xs = [], es = [], t0w = Math.max(0, age - 0.03);
      for (var q = 0; q <= 400; q++) { var tq = t0w + 0.03 * q / 400; xs.push(30 * q / 400); es.push(emfAt(pluck, tq) / peakRef * 0.3); }
      E.curve(ctx, M, xs, es, t.accent, 2);
    }
    outN(NOTES[note][0] + ' · ' + NOTES[note][1].toFixed(1) + ' Hz', 'the emf repeats at the string’s frequency');
    outP(pluck ? (pluck.steel ? E.num(lastPeak * 1e3, 0) + ' mV' : '0 mV') : '—', pluck ? (pluck.steel ? (pluck.gap < 2.6 ? 'closer gap: bigger dΦ/dt' : 'try a smaller gap') : 'nylon: no flux change') : 'pluck to measure');
    outW(!pluck ? '—' : !pluck.steel ? 'nothing' : where === 'bridge' ? 'brighter, twangier' : 'warmer, rounder', pluck && pluck.steel && pluck.gap < 2.2 ? 'and a little growl: Φ(y) isn’t linear' : '');
  });
}, { aspect: 0.62, minHeight: 340 });
