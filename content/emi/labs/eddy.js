/* ═══════════════════════════ Lesson 7: eddy currents ═══════════════════════════
   (1) Three magnets dropped together down a plastic tube, a copper tube with a slit, and a solid copper tube. The moving
   magnet's flux changes through every ring of the tube wall, so eddy currents circle the tube: one way just below the
   magnet (flux growing), the other way just above it (flux shrinking). Their drag is proportional to the speed and to
   the metal's conductivity: m dv/dt = mg − kv, so the magnet soon falls at a steady v = mg/k. A slit breaks the circles.
   Chilling copper in liquid nitrogen cuts its resistivity about eight times (NIST data: about 0.20 µΩ·cm at 77 K against
   1.7 µΩ·cm at room temperature), and the magnet falls about eight times slower.
   (2) Three pendulums swing a plate through the gap of a magnet: solid aluminium, slotted aluminium, and plastic. */
Sim.register('emi-eddy-lab', function (stage) {
  'use strict';
  var E = EMI, mode = 'tubes', cold = false, fast = false, tick = E.clock(), g = 9.8, LEN = 0.5;
  var TUBES = [{ name: 'Plastic', vt: Infinity }, { name: 'Copper, slit', vt: 3.0 }, { name: 'Copper', vt: 0.15 }];
  var mags = TUBES.map(function () { return { y: 0, v: 0, done: false, t: 0 }; }), running = false;
  var PLATES = [{ name: 'Plastic', c: 0 }, { name: 'Slotted aluminium', c: 0.55 }, { name: 'Solid aluminium', c: 5.5 }];
  var pend = PLATES.map(function () { return { a: 0.9, w: 0 }; }), swinging = false;
  var outA = stage.readout('Plastic'), outB = stage.readout('Metal with a slit'), outC = stage.readout('Solid metal');
  E.radio(stage, [['tubes', 'Magnets down tubes'], ['pend', 'Swinging plates']], mode, function (v) { mode = v; relabel(); });
  stage.button({ label: 'Drop / release', onClick: function () { go(); } });
  var coldBtn = stage.toggle({ label: 'Chill the copper (77 K)', value: false, onChange: function (on) { cold = on; } });
  stage.toggle({ label: 'Fast-forward ×4', value: false, onChange: function (on) { fast = on; } });
  stage.setAnimating(true);
  function relabel() { coldBtn.hidden = mode !== 'tubes'; }
  function go() {
    if (mode === 'tubes') { mags.forEach(function (m) { m.y = 0; m.v = 0; m.done = false; m.t = 0; }); running = true; }
    else { pend.forEach(function (p) { p.a = 0.9; p.w = 0; }); swinging = true; }
    E.fx('tick');
  }
  relabel();

  stage.draw(function (ctx, s) {
    var t = s.theme, W = s.w, H = s.h, dt = tick(s, true) * (fast ? 4 : 1);
    if (mode === 'tubes') tubes(ctx, s, t, W, H, dt); else plates(ctx, s, t, W, H, dt);
  });

  function tubes(ctx, s, t, W, H, dt) {
    var top = H * 0.12, bot = H * 0.86, tw = Math.min(54, W * 0.09), pxm = (bot - top) / LEN;
    TUBES.forEach(function (tb, i) {
      var cx = W * (0.2 + 0.3 * i), m = mags[i], vt = i === 2 && cold ? tb.vt / 8 : tb.vt;
      // motion: m dv/dt = mg − kv with k = mg/vt (so v → vt)
      if (running && !m.done && dt) {
        var st = 10, h = dt / st;
        for (var q = 0; q < st; q++) { var a = g - (isFinite(vt) ? g * m.v / vt : 0); m.v += a * h; m.y += m.v * h; m.t += h; }
        if (m.y >= LEN) { m.y = LEN; m.done = true; E.fx('drop'); }
      }
      // the tube
      var metal = i > 0, col = metal ? (i === 2 && cold ? t.violet : t.accent) : t.ink3;
      ctx.save(); ctx.fillStyle = col; ctx.globalAlpha = metal ? 0.18 : 0.08; ctx.fillRect(cx - tw / 2, top, tw, bot - top); ctx.restore();
      E.line(ctx, cx - tw / 2, top, cx - tw / 2, bot, col, 2.2); E.line(ctx, cx + tw / 2, top, cx + tw / 2, bot, col, 2.2);
      if (i === 1) E.line(ctx, cx + tw * 0.18, top, cx + tw * 0.18, bot, t.ink, 2.4, null, 0.7);   // the slit
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, top, tw / 2, tw * 0.16, 0, 0, E.TAU); ctx.stroke(); ctx.restore();
      E.text(ctx, tb.name + (i === 2 && cold ? ' at 77 K' : ''), cx, top - 22, { size: 12, color: t.ink2, weight: 700 });
      // the magnet
      var my = top + 14 + m.y * pxm * 0.97;
      E.magnet(ctx, t, cx, my, tw * 0.62, tw * 0.5, Math.PI / 2, false);
      // eddy currents: rings below (flux rising) and above (flux falling), circulating opposite ways. The magnet falls S
      // first, so the ring below turns its top face into an S pole to push back (clockwise seen from above: leftward on
      // the near side, which is the lower edge of the drawn ellipse), and the ring above turns its lower face into
      // an S pole to hold back the departing N end (anticlockwise from above: rightward on the near side).
      if (metal && m.v > 0.01 && !m.done) {
        var strength = i === 1 ? 0.25 : E.clamp(m.v / vt, 0, 1);
        [-1, 1].forEach(function (side) {
          var ry = my + side * tw * 0.55;
          ctx.save(); ctx.strokeStyle = t.warn; ctx.lineWidth = 2.6; ctx.globalAlpha = 0.25 + 0.7 * strength;
          if (i === 1) ctx.setLineDash([tw * 0.9, tw * 0.5]);
          ctx.beginPath(); ctx.ellipse(cx, ry, tw / 2 + 3, tw * 0.17, 0, 0, E.TAU); ctx.stroke(); ctx.restore();
          if (i === 2) { var dir = -side; E.arrow(ctx, cx - 8 * dir, ry + tw * 0.17, cx + 8 * dir, ry + tw * 0.17, t.warn, 2.2, 8); }
        });
      }
      var tm = m.done ? m.t.toFixed(2) + ' s' : running ? m.t.toFixed(1) + ' s' : '—';
      [outA, outB, outC][i](tm, m.done ? 'landed' : running ? 'falling at ' + m.v.toFixed(2) + ' m/s' : 'press Drop');
    });
    E.text(ctx, 'tubes 50 cm long; copper rings glow where eddy currents flow', W / 2, bot + 18, { size: 11, color: t.ink3 });
  }

  function plates(ctx, s, t, W, H, dt) {
    var top = H * 0.1, L = H * 0.58;
    PLATES.forEach(function (pl, i) {
      var px = W * (0.2 + 0.3 * i), p = pend[i];
      if (swinging && dt) {
        var st = 12, h = dt / st;
        for (var q = 0; q < st; q++) {
          var inField = Math.abs(p.a) < 0.2 ? 1 : Math.abs(p.a) < 0.34 ? (0.34 - Math.abs(p.a)) / 0.14 : 0;
          var acc = -(9.8 / 0.6) * Math.sin(p.a) - pl.c * inField * p.w - 0.03 * p.w;
          p.w += acc * h; p.a += p.w * h;
        }
      }
      var bx = px + L * Math.sin(p.a), by = top + L * Math.cos(p.a), pw = Math.min(46, W * 0.07);
      E.line(ctx, px, top, bx, by, t.ink3, 2.2); E.dot(ctx, px, top, 4, t.ink2);
      // the magnet at the bottom of the swing (its gap, seen from the front, as a shaded window)
      var my = top + L, mw = pw * 1.1;
      ctx.save(); ctx.fillStyle = t.violet; ctx.globalAlpha = 0.1; ctx.fillRect(px - mw / 2, my - pw * 0.7, mw, pw * 1.4); ctx.restore();
      E.line(ctx, px - mw / 2, my + pw * 0.7 + 5, px + mw / 2, my + pw * 0.7 + 5, t.pos, 6);
      // the plate
      ctx.save(); ctx.translate(bx, by); ctx.rotate(-p.a);
      ctx.fillStyle = i === 0 ? t.ink3 : t.accent; ctx.globalAlpha = i === 0 ? 0.3 : 0.55; ctx.fillRect(-pw / 2, -pw * 0.45, pw, pw * 0.9);
      if (i === 1) for (var k = 0; k < 4; k++) ctx.clearRect(-pw / 2 + pw * (k + 0.6) / 5 - 2, -pw * 0.45, 4, pw * 0.7);   // the slots
      ctx.restore();
      var inF = Math.abs(p.a) < 0.3 && Math.abs(p.w) > 0.2 && pl.c > 0;
      if (inF) { ctx.save(); ctx.globalAlpha = E.clamp(Math.abs(p.w) / 3, 0.2, 0.9) * (i === 1 ? 0.35 : 1); E.circArrow(ctx, bx, by, pw * 0.26, p.w > 0 ? 1 : -1, t.warn, -2.4, 4.4); ctx.restore(); }
      E.text(ctx, pl.name, px, top + L + pw + 22, { size: 12, color: t.ink2, weight: 700 });
      [outA, outB, outC][i](Math.round(Math.abs(p.a) * 180 / Math.PI) + '°', i === 0 ? 'no free electrons to push' : i === 1 ? 'slots break the loops' : 'big loops, strong braking');
    });
    E.text(ctx, 'each plate swings through a magnet’s gap at the bottom of its swing', W / 2, H - 14, { size: 11, color: t.ink3 });
  }
}, { aspect: 0.62, minHeight: 380, hint: 'Press Drop / release below' });
