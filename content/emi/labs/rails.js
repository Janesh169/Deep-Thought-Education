/* ═══════════════════════════ Lessons 4–5: a rod on rails ═══════════════════════════
   A rod of length l slides on two rails joined by a resistor R, in a uniform field B. emf = Bvl, I = Bvl/R, and the
   field pushes back on the rod with F = BIl = B²l²v/R. Four ways to move it: drag it yourself; kick it and let it coast
   (v = v₀e^(−t/τ), τ = mR/B²l²); pull it with a steady force (terminal velocity FR/B²l²); or stand the rails up and let
   it fall (terminal velocity mgR/B²l²). Everything is drawn in a frame along the rails, then turned for the falling case. */
Sim.register('emi-rails-lab', function (stage) {
  'use strict';
  var E = EMI, mode = E.dataset(stage).mode || 'drag', B = 1.0, l = 0.5, R = 1.0, m = 0.1, F = 0.25, into = true, g = 9.8;
  var LEN = 3.0, pos = 0.6, v = 0, phase = 0, tick = E.clock(), hist = [], simT = 0, prevPos = null;
  var rod = stage.handle({ x: 0, y: 0, radius: 18 });
  var outE = stage.readout('emf = Bvl'), outI = stage.readout('Current'), outF = stage.readout('Magnetic force on rod'), outP = stage.readout('Power');
  E.radio(stage, [['drag', 'Drag it'], ['kick', 'Kick it'], ['pull', 'Pull steadily'], ['fall', 'Let it fall']], mode, function (v2) { mode = v2; restart(); });
  stage.button({ label: 'Restart', onClick: function () { restart(); } });
  stage.toggle({ label: 'Field out of the page', value: false, onChange: function (on) { into = !on; } });
  stage.slider({ label: 'Field B', min: 0.2, max: 1.5, step: 0.1, value: B, format: function (x) { return x.toFixed(1) + ' T'; }, onInput: function (x) { B = x; } });
  stage.slider({ label: 'Resistance R', min: 0.5, max: 4, step: 0.5, value: R, format: function (x) { return x.toFixed(1) + ' Ω'; }, onInput: function (x) { R = x; } });
  stage.slider({ label: 'Rod mass m', min: 0.05, max: 0.4, step: 0.05, value: m, format: function (x) { return Math.round(x * 1000) + ' g'; }, onInput: function (x) { m = x; } });
  stage.setAnimating(true);
  function restart() { pos = mode === 'fall' ? 0.25 : 0.6; v = mode === 'kick' ? 3 : 0; hist = []; simT = 0; prevPos = null; }
  restart();

  stage.draw(function (ctx, s) {
    var t = s.theme, W = s.w, H = s.h, dt = tick(s, true), vert = mode === 'fall';
    // frame along the rails: local x (m) along, local y (m) across; P() maps to the screen
    var px, x0, y0, cx, cy, Lpx;
    if (!vert) { Lpx = W * 0.78; px = Lpx / LEN; x0 = W * 0.1; cy = H * 0.4; }
    else { Lpx = H * 0.84; px = Lpx / LEN; y0 = H * 0.08; cx = W * 0.36; }
    var hw = l / 2;
    function P(x, y) { return vert ? [cx + y * px, y0 + x * px] : [x0 + x * px, cy - y * px]; }
    // motion
    var k = B * B * l * l / R;
    if (mode === 'drag') {
      if (rod.active) { var hp = s.toScreen(rod.x, rod.y); pos = E.clamp(vert ? (hp[1] - y0) / px : (hp[0] - x0) / px, 0.15, LEN - 0.05); }
      if (prevPos === null) prevPos = pos;
      var vraw = dt ? (pos - prevPos) / dt : 0; prevPos = pos; v += (vraw - v) * (dt ? Math.min(1, dt / 0.06) : 1);
    } else if (dt) {
      var steps = 8, h = dt / steps;
      for (var i = 0; i < steps; i++) {
        var a = (mode === 'pull' ? F : mode === 'fall' ? m * g : 0) / m - k * v / m;
        v += a * h; pos += v * h;
      }
      simT += dt;
      if (pos > LEN - 0.05) { if (mode === 'kick') { pos = LEN - 0.05; v = 0; } else pos -= LEN - 0.4; }   // coasting rod stops at the bumper; the others loop round
      hist.push([simT, v]); while (hist.length && simT - hist[0][0] > 6) hist.shift();
    }
    var emf = B * v * l * (into ? 1 : -1), I = emf / R, Fm = k * v;
    phase += I * dt * 80;
    // field
    var a0 = P(-0.05, hw + 0.28), a1 = P(LEN + 0.05, -hw - 0.28);
    E.field(ctx, Math.min(a0[0], a1[0]), Math.min(a0[1], a1[1]), Math.abs(a1[0] - a0[0]), Math.abs(a1[1] - a0[1]), into ? 'in' : 'out', t.violet, { alpha: 0.42, step: 30 });
    // rails, resistor, rod
    var tl = P(0, hw), tr = P(LEN, hw), bl = P(0, -hw), br = P(LEN, -hw);
    E.line(ctx, tl[0], tl[1], tr[0], tr[1], t.ink2, 3); E.line(ctx, bl[0], bl[1], br[0], br[1], t.ink2, 3);
    E.resistor(ctx, tl[0], tl[1], bl[0], bl[1], t.ink2, Math.min(60, Math.abs(tl[0] - bl[0] + tl[1] - bl[1]) * 0.6));
    var r0 = P(pos, hw + 0.06), r1 = P(pos, -hw - 0.06);
    E.line(ctx, r0[0], r0[1], r1[0], r1[1], t.accent, 6);
    // current: round the loop rod → (+ end) → rail → resistor → rail → rod
    var sgn = (v * (into ? 1 : -1)) >= 0 ? 1 : -1, loopPts = [P(pos, -hw), P(pos, hw), P(0, hw), P(0, -hw)];
    if (Math.abs(I) > 0.003) E.dots(ctx, loopPts, phase, t.accent, { closed: true, gap: 24, r: 2.8 });
    // + and − at the ends of the rod (the end the field pushes positive charge towards)
    if (Math.abs(v) > 0.02) {
      var pe = P(pos, sgn * (hw + 0.17)), ne = P(pos, -sgn * (hw + 0.17));
      E.text(ctx, '+', pe[0], pe[1], { size: 18, color: t.pos, weight: 800 }); E.text(ctx, '−', ne[0], ne[1], { size: 18, color: t.neg, weight: 800 });
    }
    // arrows: velocity, magnetic drag, applied force or weight
    var mid = P(pos, 0), dir = vert ? [0, 1] : [1, 0], sc = 28;
    if (Math.abs(v) > 0.02) {
      var vl = E.clamp(Math.abs(v) / 2, 0.2, 1.4) * sc * Math.sign(v);
      E.arrow(ctx, mid[0] + (vert ? -38 : 0), mid[1] + (vert ? 0 : -l * px * 0.5 - 30), mid[0] + (vert ? -38 : vl * dir[0]), mid[1] + (vert ? vl : -l * px * 0.5 - 30), t.ink, 2.2);
      E.text(ctx, 'v', mid[0] + (vert ? -50 : vl + 10), mid[1] + (vert ? vl * 0.5 : -l * px * 0.5 - 30), { size: 14, italic: true, math: true, color: t.ink });
      var fl = -E.clamp(Fm / 0.5, 0.15, 2.2) * sc * Math.sign(v);
      E.arrow(ctx, mid[0], mid[1], mid[0] + fl * dir[0], mid[1] + fl * dir[1], t.pos, 3);
      E.text(ctx, 'F = B²l²v/R', mid[0] + fl * dir[0] + (vert ? 46 : fl > 0 ? 44 : -44), mid[1] + fl * dir[1] + (vert ? 0 : 14), { size: 11.5, color: t.pos, weight: 700 });
    }
    if (mode === 'pull' || mode === 'fall') {
      var fa = (mode === 'pull' ? F / 0.5 : m * g / 0.5) * sc * 0.9;
      E.arrow(ctx, mid[0] + (vert ? 22 : 0), mid[1] + (vert ? 0 : 22), mid[0] + (vert ? 22 : fa), mid[1] + (vert ? fa : 22), t.ok, 3);
      E.text(ctx, mode === 'pull' ? 'F' : 'mg', mid[0] + (vert ? 36 : fa + 12), mid[1] + (vert ? fa : 22), { size: 13, italic: true, math: true, color: t.ok });
    }
    if (mode === 'drag') {
      var hp2 = P(pos, 0);
      if (!rod.active) { var w = s.toWorld(hp2[0], hp2[1]); rod.x = w[0]; rod.y = w[1]; }
      E.grip(ctx, s, rod, hp2[0], hp2[1]);
      if (Math.abs(v) < 0.02 && !rod.active) E.text(ctx, 'drag the rod along the rails', hp2[0], hp2[1] + l * px * 0.5 + 34, { size: 11.5, color: t.ink3 });
    } else { rod.x = 99; rod.y = 99; }
    E.text(ctx, 'R', tl[0] + (vert ? 0 : -16), (tl[1] + bl[1]) / 2 + (vert ? -18 : 0), { size: 14, italic: true, math: true, color: t.ink2 });
    E.text(ctx, 'l', r1[0] + (vert ? 0 : 12), r1[1] + (vert ? 12 : -l * px * 0.5), { size: 14, italic: true, math: true, color: t.accent });
    // v–t graph for the free-running modes
    if (mode !== 'drag') {
      var vt = mode === 'pull' ? F / k : mode === 'fall' ? m * g / k : 0, vmax = Math.max(3.2, vt * 1.2);
      var box = vert ? { x: W * 0.6, y: H * 0.16, w: W * 0.36, h: H * 0.5 } : { x: W * 0.1, y: H * 0.68, w: W * 0.5, h: H * 0.26 };
      var M = E.plot(ctx, box, t, { xmin: 0, xmax: 6, ymin: 0, ymax: vmax, label: 'v (m/s)', xlabel: 't (s)', color: t.ink2 });
      if (vt) { E.line(ctx, box.x, M.Y(vt), box.x + box.w, M.Y(vt), t.ok, 1.4, [5, 4]); E.text(ctx, 'terminal ' + vt.toFixed(2) + ' m/s', box.x + box.w - 4, M.Y(vt) - 9, { size: 10.5, color: t.ok, align: 'right' }); }
      if (mode === 'kick') { var tau = m / k; E.text(ctx, 'τ = mR/B²l² = ' + tau.toFixed(2) + ' s', box.x + box.w - 4, box.y + 10, { size: 10.5, color: t.ink3, align: 'right' }); }
      var t0 = hist.length ? hist[0][0] : 0;
      E.curve(ctx, M, hist.map(function (p) { return p[0] - t0; }), hist.map(function (p) { return p[1]; }), t.accent, 2.4);
    }
    outE(E.num(Math.abs(emf), 3) + ' V', 'v = ' + E.num(v, 2) + ' m/s');
    outI(E.num(Math.abs(I), 3) + ' A', Math.abs(I) > 0.003 ? (sgn > 0 ? 'anticlockwise' : 'clockwise') + ' round the loop' : 'rod at rest: no current');
    outF(E.num(Fm, 3) + ' N', 'always against the motion');
    outP(E.num(Fm * Math.abs(v), 3) + ' W', 'I²R = ' + E.num(I * I * R, 3) + ' W (the same)');
  });
}, { aspect: 0.62, minHeight: 360 });
