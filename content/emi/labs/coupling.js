/* ═══════════════════════════ Lesson 9: two coils that share flux ═══════════════════════════
   (1) A wireless charger: an AC current in the pad's coil sends flux up through the phone's coil. Only a fraction k of
   it gets there (the coupling coefficient), so M = k√(L₁L₂) and the phone's emf is ωMI₁. k falls as the phone is lifted,
   slid off-centre or tilted. (2) A transformer: both coils wound on one iron core, so k ≈ 1 and every turn carries the same
   flux. Then V_s/V_p = N_s/N_p; an ideal transformer passes on all the power, so I_p/I_s = N_s/N_p; a real one loses a few
   per cent in the copper (I²R), the iron (eddy currents and hysteresis) and stray flux. A transformer needs AC: steady
   DC gives steady flux, and steady flux induces nothing. */
Sim.register('emi-coupling-lab', function (stage) {
  'use strict';
  var E = EMI, mode = E.dataset(stage).mode || 'air', tick = E.clock(), ph = 0;
  // wireless
  var phone = stage.handle({ x: 0, y: 0, radius: 22 }), ox = 0, hgt = 0.6, tilt = 0, L1 = 24e-6, L2 = 12e-6, I1 = 1.5, f = 140e3;
  // transformer
  var Np = 500, Ns = 100, Rload = 20, real = false, laminated = true, dc = false, Vp = 230;
  var out1 = stage.readout('—'), out2 = stage.readout('—'), out3 = stage.readout('—'), out4 = stage.readout('—');
  var names = stage.host.querySelectorAll('.readout > span');
  E.radio(stage, [['air', 'Wireless charger'], ['core', 'Transformer']], mode, function (v) { mode = v; sync(); });
  var tiltSl = stage.slider({ label: 'Tilt the phone', min: 0, max: 90, step: 5, value: 0, format: function (v) { return v + '°'; }, onInput: function (v) { tilt = v; } });
  var npSl = stage.slider({ label: 'Primary turns Nₚ', min: 50, max: 1000, step: 50, value: Np, format: function (v) { return v; }, onInput: function (v) { Np = v; } });
  var nsSl = stage.slider({ label: 'Secondary turns Nₛ', min: 50, max: 1000, step: 50, value: Ns, format: function (v) { return v; }, onInput: function (v) { Ns = v; } });
  var rSl = stage.slider({ label: 'Load R', min: 5, max: 500, step: 5, value: Rload, format: function (v) { return v + ' Ω'; }, onInput: function (v) { Rload = v; } });
  var dcBtn = stage.toggle({ label: 'Feed it DC', value: false, onChange: function (on) { dc = on; } });
  var realBtn = stage.toggle({ label: 'Real transformer (losses)', value: false, onChange: function (on) { real = on; } });
  var lamBtn = stage.toggle({ label: 'Laminated core', value: true, onChange: function (on) { laminated = on; } });
  function sync() {
    var air = mode === 'air';
    [tiltSl].forEach(function (sl) { sl.row.hidden = !air; });
    [npSl, nsSl, rSl].forEach(function (sl) { sl.row.hidden = air; });
    dcBtn.hidden = realBtn.hidden = lamBtn.hidden = air;
    var lab = air ? ['Coupling k', 'Mutual inductance M', 'emf in the phone coil', 'Phone'] : ['Secondary voltage Vₛ', 'Secondary current Iₛ', 'Primary current Iₚ', 'Efficiency'];
    names.forEach(function (n, i) { if (i < 4) n.textContent = lab[i]; });
  }
  // sliders don't expose their row, so find each one by its position among the controls
  var rows = stage.controls.querySelectorAll('.slider');
  tiltSl.row = rows[0]; npSl.row = rows[1]; nsSl.row = rows[2]; rSl.row = rows[3];
  sync();
  stage.setAnimating(true);

  stage.draw(function (ctx, s) {
    var t = s.theme, W = s.w, H = s.h, dt = tick(s, true);
    ph += dt * E.TAU * 0.6;   // the AC, slowed right down so you can see it reverse
    if (mode === 'air') air(ctx, s, t, W, H); else core(ctx, s, t, W, H, dt);
  });

  function air(ctx, s, t, W, H) {
    var cx = W * 0.42, base = H * 0.82, a = Math.min(W * 0.16, H * 0.24);   // a: coil radius in pixels
    // the phone: dragged anywhere above the pad
    if (phone.active) { var hp = s.toScreen(phone.x, phone.y); ox = E.clamp((hp[0] - cx) / a, -2.6, 2.6); hgt = E.clamp((base - hp[1]) / a, 0.25, 3.2); }
    var px = cx + ox * a, py = base - hgt * a;
    if (!phone.active) { var wv = s.toWorld(px, py); phone.x = wv[0]; phone.y = wv[1]; }
    var k = 0.82 * Math.cos(tilt * Math.PI / 180) / Math.pow(1 + Math.pow(hgt - 0.25, 2) * 1.4, 1.5) * Math.exp(-ox * ox * 0.9);
    var M = k * Math.sqrt(L1 * L2), emf = E.TAU * f * M * I1, sgn = Math.sin(ph);
    // field lines of the pad: loops up through the middle and down round the outside, reversing with the AC
    ctx.save(); ctx.strokeStyle = t.violet; ctx.lineWidth = 1.3;
    [0.35, 0.65, 1.0, 1.45, 2.0].forEach(function (q, i) {
      ctx.globalAlpha = (0.15 + 0.45 * Math.abs(sgn)) * (1 - i * 0.12);
      [-1, 1].forEach(function (side) {
        ctx.beginPath(); ctx.moveTo(cx + side * a * q * 0.35, base);
        ctx.bezierCurveTo(cx + side * a * q * 0.2, base - a * (1.2 + 1.5 * q), cx + side * a * (0.8 + 1.4 * q), base - a * (1.0 + 1.2 * q), cx + side * a * (1.05 + 0.9 * q), base);
        ctx.stroke();
      });
    });
    ctx.restore();
    E.arrow(ctx, cx, base - a * 0.4, cx, base - a * 0.4 - 26 * sgn, t.violet, 2.4);
    // the pad coil (seen edge-on) and the phone coil (tilted)
    ctx.save(); ctx.fillStyle = t.ink3; ctx.globalAlpha = 0.18; E.rrect(ctx, cx - a * 1.4, base, a * 2.8, 14, 6); ctx.fill(); ctx.restore();
    E.coil(ctx, cx, base - 3, 10, a, 3, false, t.accent, undefined, { tilt: 0.18 });
    E.text(ctx, 'charging pad (AC)', cx, base + 26, { size: 11.5, color: t.ink3 });
    ctx.save(); ctx.translate(px, py); ctx.rotate(-tilt * Math.PI / 180);
    ctx.fillStyle = t.ink2; ctx.globalAlpha = 0.14; E.rrect(ctx, -a * 0.95, -12, a * 1.9, 22, 6); ctx.fill(); ctx.globalAlpha = 1;
    E.coil(ctx, 0, 0, 8, a * 0.7, 3, false, t.accent, undefined, { tilt: 0.2 });
    ctx.restore();
    E.grip(ctx, s, phone, px, py - 22, t.ink2);
    E.text(ctx, 'phone', px + a * 0.95 + 8, py - 4, { size: 11.5, color: t.ink3, align: 'left' });
    // charging indicator
    var on = emf > 5;
    E.bulb(ctx, t, W * 0.86, H * 0.22, 12, E.clamp(emf / 20, 0, 1));
    E.text(ctx, on ? 'charging' : 'not charging', W * 0.86, H * 0.22 + 28, { size: 12, color: on ? t.ok : t.ink3, weight: 700 });
    out1(E.num(k, 2), k > 0.5 ? 'well lined up' : k > 0.2 ? 'some flux misses the phone' : 'most flux misses it');
    out2(E.num(M * 1e6, 1) + ' µH', 'k√(L₁L₂)');
    out3(E.num(emf, 1) + ' V', 'peak, = ωMI₁ at 140 kHz');
    out4(on ? 'Charging' : 'Idle', 'drag it, lift it, tilt it');
  }

  function core(ctx, s, t, W, H, dt) {
    var cx = W * 0.42, cy = H * 0.44, cw = Math.min(W * 0.46, H * 0.9), ch = Math.min(H * 0.6, cw * 0.72), th = Math.max(18, cw * 0.11);
    // losses: copper about 2%, iron 1% if laminated (about 12% if solid), stray flux 1%
    var eff = !real ? 1 : 0.96 - (laminated ? 0.01 : 0.12);
    var Vs = dc ? 0 : Vp * Ns / Np * (real ? 0.99 : 1), Is = Vs / Rload, Ip = dc ? Vp / 2 : Vs * Is / (eff * Vp);
    // the core and the flux in it
    ctx.save(); ctx.strokeStyle = laminated || !real ? t.ink3 : t.warn; ctx.globalAlpha = 0.5; ctx.lineWidth = th; E.rrect(ctx, cx - cw / 2, cy - ch / 2, cw, ch, 4); ctx.stroke(); ctx.restore();
    if (laminated) for (var k = 1; k < 4; k++) { ctx.save(); ctx.strokeStyle = t.ink; ctx.globalAlpha = 0.12; ctx.lineWidth = 1; E.rrect(ctx, cx - cw / 2 - th / 2 + k * th / 4, cy - ch / 2 - th / 2 + k * th / 4, cw + th - k * th / 2, ch + th - k * th / 2, 4); ctx.stroke(); ctx.restore(); }
    var fl = dc ? 1 : Math.sin(ph), pts = [[cx - cw / 2, cy + ch / 2], [cx - cw / 2, cy - ch / 2], [cx + cw / 2, cy - ch / 2], [cx + cw / 2, cy + ch / 2]];
    ctx.save(); ctx.globalAlpha = 0.25 + 0.6 * Math.abs(fl); E.loopArrows(ctx, pts, fl >= 0 ? 1 : -1, t.violet, 4); ctx.restore();
    // windings: their drawn turn counts follow N (one drawn turn per 50)
    function wind(x, n) { var m = Math.max(2, Math.round(n / 50)), hh = ch * 0.62; for (var i = 0; i < m; i++) { var y = cy - hh / 2 + hh * (i + 0.5) / m; E.line(ctx, x - th * 0.85, y + 2, x + th * 0.85, y - 2, t.accent, 2.4); } }
    wind(cx - cw / 2, Np); wind(cx + cw / 2, Ns);
    E.text(ctx, 'Nₚ = ' + Np, cx - cw / 2 - th - 8, cy - ch / 2 - th, { size: 12, color: t.ink2, align: 'right' });
    E.text(ctx, 'Nₛ = ' + Ns, cx + cw / 2 + th + 8, cy - ch / 2 - th, { size: 12, color: t.ink2, align: 'left' });
    // supply and load
    var xl = cx - cw / 2 - th * 2.2, xr = cx + cw / 2 + th * 2.2;
    E.poly(ctx, [[cx - cw / 2 - th, cy - ch * 0.3], [xl, cy - ch * 0.3], [xl, cy + ch * 0.3], [cx - cw / 2 - th, cy + ch * 0.3]], t.ink3, 1.6);
    ctx.save(); ctx.fillStyle = t.plate; ctx.beginPath(); ctx.arc(xl, cy, 15, 0, E.TAU); ctx.fill(); ctx.restore(); E.ring(ctx, xl, cy, 15, t.ink2, 1.6);
    if (dc) E.text(ctx, 'DC', xl, cy, { size: 11, color: t.ink2, weight: 800 }); else E.poly(ctx, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return [xl - 9 + i * 2.25, cy - 6 * Math.sin(i / 8 * E.TAU)]; }), t.ink2, 1.6);
    E.text(ctx, dc ? '230 V DC' : '230 V AC', xl, cy + ch * 0.3 + 18, { size: 11, color: t.ink3 });
    E.poly(ctx, [[cx + cw / 2 + th, cy - ch * 0.3], [xr, cy - ch * 0.3], [xr, cy - 16]], t.ink3, 1.6);
    E.poly(ctx, [[cx + cw / 2 + th, cy + ch * 0.3], [xr, cy + ch * 0.3], [xr, cy + 16]], t.ink3, 1.6);
    E.bulb(ctx, t, xr, cy, 14, E.clamp(Vs * Is / 300, 0, 1));
    if (real && !laminated) E.text(ctx, 'solid core: eddy currents heat it', cx, cy + ch / 2 + th + 14, { size: 11.5, color: t.warn, weight: 700 });
    if (dc) E.text(ctx, 'steady flux → no emf in the secondary (and a big, wasteful primary current)', cx, H - 14, { size: 11.5, color: t.pos, weight: 700 });
    else E.text(ctx, Ns > Np ? 'step-up: more volts, fewer amps' : Ns < Np ? 'step-down: fewer volts, more amps' : '1 : 1 isolation transformer', cx, H - 14, { size: 11.5, color: t.ink2, weight: 700 });
    out1(E.num(Vs, 1) + ' V', 'Vₚ × Nₛ/Nₚ' + (real ? ' (less a little)' : ''));
    out2(E.num(Is, 2) + ' A', 'Vₛ / R');
    out3(E.num(Ip, 2) + ' A', dc ? 'only the wire’s resistance limits it' : real ? 'a bit more than the ideal Iₛ × Nₛ/Nₚ' : 'Iₛ × Nₛ/Nₚ');
    out4(dc ? '0%' : Math.round(eff * 100) + '%', real ? (laminated ? 'copper + iron + stray flux' : 'eddy currents waste a lot') : 'ideal: power in = power out');
  }
}, { aspect: 0.62, minHeight: 380, hint: 'Drag the phone, or switch to the transformer' });
