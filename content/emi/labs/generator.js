/* ═══════════════════════════ Lesson 6: the AC generator ═══════════════════════════
   A rectangular coil of N turns and area A spins at ω about a vertical axis in a uniform horizontal field B. With θ the
   angle between the coil's area vector and B: Φ = NBA cos θ and e = −dΦ/dt = NBAω sin θ. Drawn in a simple 3D view
   (turned 25° and tilted 14°) so the coil is visible at every angle. Slip rings give AC; a split-ring commutator flips
   the connections every half turn and gives pulsing DC. You can also turn it by hand with the crank. */
Sim.register('emi-generator-lab', function (stage) {
  'use strict';
  var E = EMI, TAU = E.TAU, N = 50, B = 0.4, A = 0.01, rps = 0.6, comm = false, hand = false, th = 0, omega = 0, tick = E.clock(), glow = 0, histT = 0;
  var crank = stage.handle({ x: 0, y: 0, radius: 18 }), prevTh = 0;
  var outA = stage.readout('Angle θ (area vector to B)'), outP = stage.readout('Flux linkage NΦ'), outE = stage.readout('emf'), outM = stage.readout('Peak emf NBAω');
  E.radio(stage, [['spin', 'Motor-driven'], ['hand', 'Turn it by hand']], 'spin', function (v) { hand = v === 'hand'; });
  stage.toggle({ label: 'Commutator (DC)', value: false, onChange: function (on) { comm = on; } });
  stage.slider({ label: 'Speed', min: 0.1, max: 3, step: 0.1, value: rps, format: function (v) { return v.toFixed(1) + ' rev/s'; }, onInput: function (v) { rps = v; } });
  stage.slider({ label: 'Turns N', min: 10, max: 200, step: 10, value: N, format: function (v) { return v; }, onInput: function (v) { N = v; } });
  stage.slider({ label: 'Field B', min: 0.1, max: 1, step: 0.05, value: B, format: function (v) { return v.toFixed(2) + ' T'; }, onInput: function (v) { B = v; } });
  stage.setAnimating(true);

  stage.draw(function (ctx, s) {
    var t = s.theme, W = s.w, H = s.h, dt = tick(s, true);
    var cx = W * 0.36, cy = H * 0.33, S = Math.min(W * 0.2, H * 0.24);   // S: half the coil width, in pixels
    var yaw = 0.44, pit = 0.24;
    function P(x, y, z) { var xr = x * Math.cos(yaw) + z * Math.sin(yaw), zr = -x * Math.sin(yaw) + z * Math.cos(yaw); return [cx + xr, cy - (y * Math.cos(pit) - zr * Math.sin(pit))]; }
    // crank, drawn at the right of the axle's lower end
    var kx = W * 0.72, ky = H * 0.33, kr = Math.min(48, H * 0.11);
    if (hand) {
      if (crank.active) { var hp = s.toScreen(crank.x, crank.y), na = Math.atan2(hp[1] - ky, hp[0] - kx); var d = na - prevTh; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; th += d; }
      var wv = dt ? (th - prevTh) / dt : 0; omega += (wv - omega) * (dt ? Math.min(1, dt / 0.12) : 1);
      if (!crank.active) { omega *= dt ? Math.exp(-dt * 1.5) : 1; th += omega * dt; }
    } else { omega = TAU * rps; th += omega * dt; }
    prevTh = th; histT += dt;
    var c = Math.cos(th), sn = Math.sin(th), emf = N * B * A * omega * sn, out = comm ? Math.abs(emf) : emf, peak = N * B * A * Math.abs(omega);
    // pole pieces and field lines (B along +x, from N to S)
    var gap = S * 1.55;
    [[-1, 'N', t.pos], [1, 'S', t.neg]].forEach(function (p) {
      var x0 = p[0] * gap, x1 = p[0] * (gap + S * 0.5), q = [P(x0, S * 1.05, -S * 0.9), P(x0, S * 1.05, S * 0.9), P(x0, -S * 1.05, S * 0.9), P(x0, -S * 1.05, -S * 0.9)];
      var qb = [P(x1, S * 1.05, -S * 0.9), P(x1, S * 1.05, S * 0.9), P(x1, -S * 1.05, S * 0.9), P(x1, -S * 1.05, -S * 0.9)];
      E.poly(ctx, qb, p[2], 1.5, { close: true, fill: p[2], fillAlpha: 0.5, alpha: 0.7 });
      E.poly(ctx, q, p[2], 1.5, { close: true, fill: p[2], fillAlpha: 0.75, alpha: 0.9 });
      var m = P((x0 + x1) / 2, S * 1.25, 0); E.text(ctx, p[1], m[0], m[1] - 6, { size: 16, color: p[2], weight: 800 });
    });
    [-0.6, 0, 0.6].forEach(function (yy) { [-0.5, 0.5].forEach(function (zz) {
      var a1 = P(-gap, yy * S, zz * S), a2 = P(gap, yy * S, zz * S);
      E.line(ctx, a1[0], a1[1], a2[0], a2[1], t.violet, 1.2, null, 0.4); var mm = P(gap * 0.75, yy * S, zz * S); E.arrow(ctx, mm[0] - 6, mm[1], mm[0] + 4, mm[1] + (a2[1] - a1[1]) / (a2[0] - a1[0]) * 10, t.violet, 1.2, 7);
    }); });
    E.text(ctx, 'B', P(gap * 0.6, S * 0.85, -S * 0.5)[0], P(gap * 0.6, S * 0.85, -S * 0.5)[1], { size: 14, italic: true, math: true, color: t.violet });
    // the coil: corners ± (a/2)u ± (b/2)ŷ, with u = (−sin θ, 0, cos θ) in its plane and n = (cos θ, 0, sin θ) its area vector
    var ux = -sn, uz = c, hb = S * 0.95;
    var corners = [P(-S * ux, hb, -S * uz), P(S * ux, hb, S * uz), P(S * ux, -hb, S * uz), P(-S * ux, -hb, -S * uz)];
    E.poly(ctx, corners, t.accent, 3.4, { close: true, fill: t.violet, fillAlpha: 0.08 + 0.3 * Math.abs(c) });
    var nTip = P(S * 0.9 * c, 0, S * 0.9 * sn), o = P(0, 0, 0);
    E.arrow(ctx, o[0], o[1], nTip[0], nTip[1], t.ok, 2.4);
    E.text(ctx, 'area vector', nTip[0] + 8, nTip[1] - 10, { size: 10.5, color: t.ok, align: 'left' });
    // axle, slip rings and brushes, wires to a bulb
    var ax1 = P(0, hb + S * 0.25, 0), ax2 = P(0, -hb - S * 0.75, 0);
    E.line(ctx, ax1[0], ax1[1], ax2[0], ax2[1], t.ink3, 3);
    var r1 = P(0, -hb - S * 0.35, 0), r2 = P(0, -hb - S * 0.6, 0);
    [r1, r2].forEach(function (r) { ctx.save(); ctx.strokeStyle = t.accent; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(r[0], r[1], S * 0.16, S * 0.05, 0, 0, TAU); ctx.stroke(); ctx.restore(); });
    if (comm) { E.text(ctx, 'split ring', r2[0] - S * 0.24, r2[1] + 14, { size: 10.5, color: t.ink3, align: 'right' }); }
    else E.text(ctx, 'slip rings', r2[0] - S * 0.24, r2[1] + 14, { size: 10.5, color: t.ink3, align: 'right' });
    var bx = W * 0.72, by = H * 0.6;
    E.poly(ctx, [[r1[0] + S * 0.17, r1[1]], [bx - 22, r1[1]], [bx - 22, by]], t.ink3, 1.6);
    E.poly(ctx, [[r2[0] + S * 0.17, r2[1]], [bx + 22, r2[1]], [bx + 22, by]], t.ink3, 1.6);
    E.line(ctx, bx - 22, by, bx - 10, by, t.ink3, 1.6); E.line(ctx, bx + 22, by, bx + 10, by, t.ink3, 1.6);
    var target = Math.min(1, out * out / 4);   // a 2 V lamp, roughly
    glow += (target - glow) * (dt ? Math.min(1, dt / 0.03) : 1);
    E.bulb(ctx, t, bx, by, 11, glow);
    // crank
    if (hand) {
      E.ring(ctx, kx, ky, kr, t.ink3, 1.4, 0.6, [3, 5]);
      var hx = kx + kr * Math.cos(th), hy = ky + kr * Math.sin(th);
      E.line(ctx, kx, ky, hx, hy, t.ink2, 3);
      if (!crank.active) { var w2 = s.toWorld(hx, hy); crank.x = w2[0]; crank.y = w2[1]; }
      E.grip(ctx, s, crank, hx, hy);
      E.text(ctx, 'turn the crank', kx, ky + kr + 16, { size: 11, color: t.ink3 });
    } else { crank.x = 99; crank.y = 99; }
    // Φ and e against angle, two full turns, with a marker at the present angle
    var box = { x: 40, y: H * 0.74, w: W - 64, h: H * 0.21 }, deg = ((th % TAU) + TAU) % TAU;
    var M = E.plot(ctx, box, t, { xmin: 0, xmax: 2 * TAU, ymin: -1.15, ymax: 1.15, label: 'Φ (cyan)   e (copper)', xlabel: 'θ', color: t.ink2 });
    var xs = [], ps = [], es = [];
    for (var k = 0; k <= 240; k++) { var a = 2 * TAU * k / 240; xs.push(a); ps.push(Math.cos(a)); es.push(comm ? Math.abs(Math.sin(a)) : Math.sin(a)); }
    E.curve(ctx, M, xs, ps, t.violet, 2.2); E.curve(ctx, M, xs, es, t.accent, 2.4);
    [1, 2, 3].forEach(function (q) { E.text(ctx, (q * 180) + '°', M.X(q * Math.PI), box.y + box.h + 10, { size: 10, color: t.ink3 }); });
    E.dot(ctx, M.X(deg), M.Y(Math.cos(deg)), 4.5, t.violet); E.dot(ctx, M.X(deg), M.Y(comm ? Math.abs(Math.sin(deg)) : Math.sin(deg)), 4.5, t.accent);
    E.line(ctx, M.X(deg), box.y, M.X(deg), box.y + box.h, t.ink2, 1, [3, 4], 0.6);
    var dd = Math.round(deg * 180 / Math.PI);
    outA(dd + '°', Math.abs(c) > 0.98 ? 'coil face-on to B: max flux, zero emf' : Math.abs(sn) > 0.98 ? 'coil edge-on to B: zero flux, max emf' : '');
    outP(E.signed(N * B * A * c * 1e3, 0) + ' mWb', 'NBA cos θ');
    outE(E.signed(out, 2) + ' V', comm ? 'commutator: never reverses' : 'NBAω sin θ');
    outM(E.num(peak, 2) + ' V', 'ω = ' + E.num(Math.abs(omega), 1) + ' rad/s');
    void histT;
  });
}, { aspect: 0.66, minHeight: 400, maxHeight: 620, hint: 'Watch it spin, or turn it by hand' });
