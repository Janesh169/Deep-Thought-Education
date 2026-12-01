/* ═══════════════════════════ Lesson 3: Which way? A Lenz's-law trainer ═══════════════════════════
   A random situation, drawn face-on (or, for a magnet, from the side). You choose the sense of the induced current (or
   whether the loop attracts or repels); then the four steps of the reasoning appear and the current starts to flow.
   Convention: ⊗ into the page, ⊙ out of it; an anticlockwise current (as you look at it) makes a field out of the page
   inside the loop. */
Sim.register('emi-lenz-lab', function (stage) {
  'use strict';
  var E = EMI, sc = null, picked = null, right = 0, total = 0, streak = 0, best = +(E.store('jee-prep:emi-lenz-best') || 0), clockT = 0, tick = E.clock(), phase = 0;
  var outS = stage.readout('Score'), outK = stage.readout('Streak'), outB = stage.readout('Best streak');
  var bA = stage.button({ label: 'Clockwise', onClick: function () { answer(0); } });
  var bB = stage.button({ label: 'Anticlockwise', onClick: function () { answer(1); } });
  stage.button({ label: 'Next situation →', onClick: function () { next(); } });
  stage.setAnimating(true);

  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  var KINDS = ['field', 'enter', 'wire', 'shrink', 'coplanar', 'magnet', 'field', 'enter', 'wire', 'magnet', 'away', 'coplanar'];
  var lastKind = '';
  function next() {
    var k; do { k = pick(KINDS); } while (k === lastKind);
    lastKind = k; picked = null; clockT = 0; phase = 0;
    sc = build(k); bA.textContent = sc.opts[0]; bB.textContent = sc.opts[1]; bA.disabled = bB.disabled = false;
    bA.removeAttribute('aria-pressed'); bB.removeAttribute('aria-pressed');
  }
  /** Each situation: what to draw, the right answer (0 = first option), and the four steps of the reasoning. */
  function build(k) {
    var B = pick(['in', 'out']), inc = Math.random() < 0.5, s = { kind: k, B: B, inc: inc, opts: ['Clockwise', 'Anticlockwise'] };
    var word = { in: 'into the page (⊗)', out: 'out of the page (⊙)' }, opp = { in: 'out', out: 'in' };
    function finish(fluxDir, increasing, why) {
      var ind = increasing ? opp[fluxDir] : fluxDir;
      s.induced = ind; s.ans = ind === 'out' ? 1 : 0;   // out of the page needs anticlockwise
      s.steps = ['Flux through the loop points ' + word[fluxDir] + '.', why,
        'So the induced field inside the loop points ' + word[ind] + (increasing ? ', against the increase.' : ', to make up the loss.'),
        'Right-hand grip: a field ' + (ind === 'out' ? 'out of the page needs an anticlockwise' : 'into the page needs a clockwise') + ' current.'];
    }
    if (k === 'field') { s.prompt = 'The field is ' + (inc ? 'getting stronger.' : 'getting weaker.'); finish(B, inc, 'The field is ' + (inc ? 'growing' : 'weakening') + ', so the flux is ' + (inc ? 'increasing.' : 'decreasing.')); }
    else if (k === 'enter') { s.prompt = 'The loop is sliding ' + (inc ? 'into' : 'out of') + ' a region of steady field.'; finish(B, inc, (inc ? 'More' : 'Less') + ' of the loop is in the field every moment, so the flux is ' + (inc ? 'increasing.' : 'decreasing.')); }
    else if (k === 'shrink') { s.prompt = 'A stretchy loop is ' + (inc ? 'expanding' : 'shrinking') + ' in a steady field.'; finish(B, inc, 'Its area is ' + (inc ? 'growing' : 'shrinking') + ', so the flux is ' + (inc ? 'increasing.' : 'decreasing.')); }
    else if (k === 'wire') {
      s.right = Math.random() < 0.5; s.above = Math.random() < 0.5;
      var f = (s.right === s.above) ? 'out' : 'in';   // current to the right: field out of the page above the wire
      s.prompt = 'The current in the wire is ' + (inc ? 'increasing.' : 'decreasing.');
      finish(f, inc, 'Above a current to the ' + (s.right ? 'right' : 'left') + ' the field points ' + (s.right ? 'out of' : 'into') + ' the page, below it the opposite. The current is ' + (inc ? 'growing, so the flux is increasing.' : 'dying, so the flux is decreasing.'));
    } else if (k === 'away') {
      s.right = Math.random() < 0.5; s.above = Math.random() < 0.5;
      var f2 = (s.right === s.above) ? 'out' : 'in';
      s.prompt = 'A steady current flows in the wire. The loop moves ' + (inc ? 'towards' : 'away from') + ' it.';
      finish(f2, inc, 'The wire’s field is stronger close to it, so moving ' + (inc ? 'closer increases' : 'away decreases') + ' the flux.');
    } else if (k === 'coplanar') {
      s.cw = Math.random() < 0.5; s.inside = Math.random() < 0.5;
      var fin = s.cw ? 'in' : 'out', fl = s.inside ? fin : opp[fin];
      s.prompt = 'The current in the big loop is ' + (inc ? 'increasing.' : 'decreasing.') + ' What happens in the small one?';
      finish(fl, inc, 'A ' + (s.cw ? 'clockwise' : 'anticlockwise') + ' current makes a field ' + word[fin].replace(/ \(.\)/, '') + ' inside it, and the opposite way outside it. The small loop is ' + (s.inside ? 'inside' : 'outside') + ' the big one, and the flux through it is ' + (inc ? 'increasing.' : 'decreasing.'));
    } else {   // a bar magnet seen from the side, moving along the loop's axis
      s.north = Math.random() < 0.5; s.force = Math.random() < 0.4;
      var P = s.north ? 'N' : 'S', near = inc ? P : (P === 'N' ? 'S' : 'N');
      s.prompt = 'The magnet’s ' + P + ' pole is ' + (inc ? 'moving towards' : 'moving away from') + ' the ring.' + (s.force ? ' Does the ring push or pull?' : ' Seen from the magnet, which way does the current flow?');
      s.near = near;
      if (s.force) { s.opts = ['Repels it', 'Attracts it']; s.ans = inc ? 0 : 1; }
      else s.ans = near === 'N' ? 1 : 0;
      s.steps = ['The ' + P + ' pole ' + (inc ? 'is coming closer, so the flux through the ring is increasing.' : 'is moving away, so the flux through the ring is decreasing.'),
        'The ring fights the change by turning its near face into a magnet pole.',
        'Its near face becomes ' + near + (inc ? ': like poles, so it repels the magnet coming in.' : ': unlike poles, so it pulls on the magnet leaving.'),
        s.force ? 'Approaching → repel, leaving → attract, whichever pole it is.' : 'Seen from that face, ' + (near === 'N' ? 'a N face has anticlockwise current.' : 'a S face has clockwise current.')];
    }
    return s;
  }
  function answer(i) {
    if (!sc || picked !== null) return;
    picked = i; total++; var ok = i === sc.ans;
    if (ok) { right++; streak++; if (streak > best) { best = streak; E.store('jee-prep:emi-lenz-best', best); } E.fx('correct', streak); } else { streak = 0; E.fx('wrong'); }
    (i === 0 ? bA : bB).setAttribute('aria-pressed', 'true'); bA.disabled = bB.disabled = true;
  }
  next();

  stage.draw(function (ctx, s) {
    var t = s.theme, W = s.w, H = s.h, dt = tick(s, true);
    clockT = (clockT + dt) % 2.4; var u = clockT / 2.4;
    var cx = W / 2, cy = H * 0.4, R = Math.min(H * 0.16, W * 0.12);
    E.wrap(ctx, sc.prompt, 18, 12, W - 36, { size: 14, color: t.ink, weight: 650 });
    var sense = sc.ans === 1 ? 1 : -1;   // +1 anticlockwise on screen
    if (picked !== null) phase += dt * 60;
    var loopPts = null, lx = cx, ly = cy, lr = R;

    if (sc.kind === 'field' || sc.kind === 'shrink') {
      var a = sc.kind === 'field' ? (sc.inc ? 0.15 + 0.75 * u : 0.9 - 0.75 * u) : 0.55;
      E.field(ctx, cx - R * 2.4, cy - R * 1.45, R * 4.8, R * 2.9, sc.B, t.violet, { alpha: a, step: Math.max(24, R * 0.42) });
      if (sc.kind === 'shrink') lr = R * (sc.inc ? 0.55 + 0.45 * u : 1 - 0.45 * u);
      E.text(ctx, sc.kind === 'field' ? (sc.inc ? 'B growing' : 'B shrinking') : (sc.inc ? 'area growing' : 'area shrinking'), cx + R * 2.4, cy + R * 1.45 + 14, { size: 11.5, color: t.violet, align: 'right' });
    } else if (sc.kind === 'enter') {
      var fx0 = cx;
      E.field(ctx, fx0, cy - R * 1.6, W - fx0 - 16, R * 3.2, sc.B, t.violet, { alpha: 0.55, step: Math.max(24, R * 0.42) });
      lx = sc.inc ? fx0 - R * 1.3 + R * 1.6 * u : fx0 + R * 0.3 - R * 1.6 * u;
      E.arrow(ctx, lx + (sc.inc ? R + 8 : -R - 8), cy - R - 14, lx + (sc.inc ? R + 40 : -R - 40), cy - R - 14, t.ink2, 2.2);
      E.text(ctx, 'v', lx + (sc.inc ? R + 48 : -R - 48), cy - R - 14, { size: 14, italic: true, math: true, color: t.ink2 });
    } else if (sc.kind === 'wire' || sc.kind === 'away') {
      var wy = sc.above ? cy + R * 1.5 : cy - R * 1.5, I = sc.kind === 'wire' ? (sc.inc ? 0.3 + 0.7 * u : 1 - 0.7 * u) : 0.7;
      if (sc.kind === 'away') { var d0 = sc.inc ? 1 - 0.45 * u : 0.55 + 0.45 * u; ly = sc.above ? wy - R * (1.0 + 0.9 * d0) : wy + R * (1.0 + 0.9 * d0); }
      E.line(ctx, 16, wy, W - 16, wy, t.ink2, 2 + 3 * I);
      E.dots(ctx, [[16, wy], [W - 16, wy]], (sc.right ? 1 : -1) * s.time * 70 * I, t.accent, { gap: 26, r: 2.6 });
      E.arrow(ctx, cx - 30 * (sc.right ? 1 : -1), wy + 18, cx + 30 * (sc.right ? 1 : -1), wy + 18, t.accent, 2.4);
      E.text(ctx, 'I ' + (sc.kind === 'wire' ? (sc.inc ? 'increasing' : 'decreasing') : 'steady'), cx + 44, wy + 18, { size: 12, color: t.accent, align: 'left' });
      // the wire's field: out of the page on one side, into it on the other
      var up = sc.right ? 'out' : 'in', dn = sc.right ? 'in' : 'out';
      E.field(ctx, 16, wy - R * 3, W - 32, R * 3 - 12, up, t.violet, { alpha: 0.3 * (0.5 + I), step: 34, region: false });
      E.field(ctx, 16, wy + 12, W - 32, R * 3, dn, t.violet, { alpha: 0.3 * (0.5 + I), step: 34, region: false });
      if (sc.kind === 'away') E.arrow(ctx, cx + R + 18, ly, cx + R + 18, ly + (sc.inc === sc.above ? 1 : -1) * 34, t.ink2, 2.2);
    } else if (sc.kind === 'coplanar') {
      var BR = sc.inside ? R * 1.6 : R * 1.05, bx = sc.inside ? cx : cx - R * 1.6, I2 = sc.inc ? 0.3 + 0.7 * u : 1 - 0.7 * u;
      E.ring(ctx, bx, cy, BR, t.ink2, 1.5 + 2.5 * I2);
      E.circArrow(ctx, bx, cy, BR, sc.cw ? -1 : 1, t.ink2, -2.0, 1.4);
      E.circArrow(ctx, bx, cy, BR, sc.cw ? -1 : 1, t.ink2, 1.1, 1.4);
      E.text(ctx, 'I ' + (sc.inc ? 'increasing' : 'decreasing'), bx, cy + BR + 16, { size: 12, color: t.ink2 });
      lr = sc.inside ? R * 0.55 : R * 0.6; lx = sc.inside ? cx : cx + R * 1.45;
    }

    if (sc.kind === 'magnet') {
      // side view: ring as an ellipse on the right, magnet on the axis to its left, an eye beside the magnet
      var rx = cx + R * 0.9, ex = R * 0.32, mlen = R * 1.9, gapX = sc.inc ? R * (3.2 - 1.6 * u) : R * (1.6 + 1.6 * u);
      ctx.save(); ctx.strokeStyle = t.accent; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(rx, cy, ex, R, 0, Math.PI / 2, Math.PI * 1.5); ctx.globalAlpha = 0.45; ctx.stroke(); ctx.restore();
      var mx = rx - gapX - mlen / 2;
      E.magnet(ctx, t, mx, cy, mlen, R * 0.5, 0, sc.north);
      ctx.save(); ctx.strokeStyle = t.accent; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(rx, cy, ex, R, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke(); ctx.restore();
      E.arrow(ctx, mx, cy + R * 0.5, mx + (sc.inc ? 34 : -34), cy + R * 0.5, t.ink2, 2.2);
      E.text(ctx, 'you look from this side →', mx - mlen / 2 - 6, cy - R * 0.62, { size: 11.5, color: t.ink3, align: 'left' });
      if (picked !== null) {
        E.text(ctx, sc.near, rx - ex - 14, cy - R - 6, { size: 15, color: sc.near === 'N' ? t.pos : t.neg, weight: 800 });
        if (sc.force) E.arrow(ctx, rx + ex + 10, cy, rx + ex + 10 + (sc.ans === 0 ? 34 : -34), cy, t.ok, 2.6);
        // a small face-on view of the ring, as seen from the magnet
        var fx1 = W - R * 0.9 - 14, fy1 = cy + R * 0.2;
        E.ring(ctx, fx1, fy1, R * 0.55, t.accent, 2.6);
        E.circArrow(ctx, fx1, fy1, R * 0.55, sc.near === 'N' ? 1 : -1, t.ok, -2.2, 4.2);
        E.text(ctx, 'seen from the magnet', fx1, fy1 + R * 0.55 + 14, { size: 10.5, color: t.ink3 });
      }
    } else {
      E.ring(ctx, lx, ly, lr, t.accent, 3.2);
      if (picked !== null) {
        E.mark(ctx, lx, ly, sc.induced, t.ok, Math.max(8, lr * 0.2));
        E.circArrow(ctx, lx, ly, lr + 1, sense, t.ok, -2.3, 1.6); E.circArrow(ctx, lx, ly, lr + 1, sense, t.ok, 0.85, 1.6);
        var pts = []; for (var q = 0; q < 40; q++) { var aa = -sense * q / 40 * E.TAU; pts.push([lx + lr * Math.cos(aa), ly + lr * Math.sin(aa)]); }
        E.dots(ctx, pts, phase, t.ok, { closed: true, gap: 20, r: 2.4 });
      } else E.text(ctx, '?', lx, ly, { size: 22, color: t.ink3, weight: 800 });
    }

    // the verdict and the reasoning
    var yb = H * 0.69;
    if (picked !== null) {
      var ok = picked === sc.ans;
      E.text(ctx, ok ? 'Right.' : 'Not quite: it’s “' + sc.opts[sc.ans] + '”.', 18, yb, { size: 14, color: ok ? t.ok : t.pos, weight: 800, align: 'left' });
      var y = yb + 16;
      sc.steps.forEach(function (st, i) { y += E.wrap(ctx, (i + 1) + '.  ' + st, 18, y, W - 36, { size: 12.5, color: i === 3 ? t.ink : t.ink2, weight: i === 3 ? 650 : 520 }) + 2; });
    } else E.text(ctx, 'Decide, then press a button below.', 18, yb, { size: 12.5, color: t.ink3, align: 'left' });
    outS(right + ' / ' + total, total ? Math.round(100 * right / total) + '% right' : '');
    outK(String(streak), streak >= 5 ? 'Lenz would approve' : '');
    outB(String(best), 'kept on this device');
  });
}, { aspect: 0.72, minHeight: 420, maxHeight: 620, hint: 'Decide, then press a button below' });
