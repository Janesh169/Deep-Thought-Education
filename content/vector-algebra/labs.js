/**
 * Labs for Vector Algebra. Shared helpers first (VA: number formatting, vector names on a canvas, a small 3D camera
 * that can be turned by dragging), then twelve labs:
 *   va-equal-lab    (Lesson 1)  six challenges: make your arrow equal to a, its negative, its unit vector, …
 *   va-add-lab      (Lesson 2)  head to tail, the parallelogram, subtraction and scaling, with the triangle inequality
 *   va-3d-lab       (Lesson 3)  a point in space: components, the box, direction cosines and l² + m² + n² = 1
 *   va-section-lab  (Lesson 4)  dividing a segment internally and externally, the centroid and the incentre
 *   va-golf-lab     (Lesson 5)  Vector Golf: reach the flag with x·a + y·b, whole numbers only
 *   va-dot-lab      (Lesson 6)  the dot product as a shadow, with the sign map of a·b
 *   va-split-lab    (Lesson 7)  splitting b along and across a; the angle bisector â + b̂
 *   va-centres-lab  (Lesson 8)  orthocentre, centroid and circumcentre on the Euler line, HG : GO = 2 : 1
 *   va-cross-lab    (Lesson 9)  a × b in 3D: the parallelogram, the normal and the right-hand rule
 *   va-box-lab      (Lesson 11) [a b c] as the volume of a box; leaning keeps the volume, flattening kills it
 *   va-bac-lab      (Lesson 12) a × (b × c) always lands back in the plane of b and c
 *   va-run-lab      (Lesson 14) Fjord Run: quick vector calculations with fresh numbers every round
 * Everything is drawn from the page's CSS colours, so the labs follow light/dark mode and the chapter tone.
 */
var VA = (function () {
  'use strict';
  var FONT = 'Inter Variable, Roboto, system-ui, sans-serif', MATH = 'KaTeX_Math, "Times New Roman", serif';
  function fx(n, a) { if (window.FX) window.FX.play(n, a); }
  function motion() { return !window.FX || window.FX.motionOK(); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function round(v, d) { var k = Math.pow(10, d == null ? 2 : d), r = Math.round(v * k) / k; return Math.abs(r) < 1e-12 ? 0 : r; }
  /** 2.5 → "2.5", −3 → "−3" (true minus sign), 0.30000001 → "0.3". */
  function num(v, d) { var r = round(v, d); return r < 0 ? '−' + String(-r) : String(r); }
  /** [2, −1, 0] → "2i − j"; [0, 0, 0] → "0". */
  function vstr(v, d) {
    var u = ['i', 'j', 'k'], s = '';
    v.forEach(function (c, i) {
      var r = round(c, d); if (!r) return;
      var m = Math.abs(r), co = m === 1 ? '' : String(m);
      s += (s ? (r < 0 ? ' − ' : ' + ') : (r < 0 ? '−' : '')) + co + u[i];
    });
    return s || '0';
  }
  function surd(n2) { // |v| from |v|² for whole numbers: 25 → "5", 17 → "√17"
    var r = Math.round(Math.sqrt(n2));
    if (Math.abs(r * r - n2) < 1e-9) return String(r);
    if (Math.abs(n2 - Math.round(n2)) < 1e-9) return '√' + Math.round(n2);
    return num(Math.sqrt(n2), 2);
  }
  function dot(u, v) { var s = 0; for (var i = 0; i < u.length; i++) s += u[i] * v[i]; return s; }
  function cross(u, v) { return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; }
  function len(u) { return Math.sqrt(dot(u, u)); }
  function add(u, v) { return u.map(function (c, i) { return c + v[i]; }); }
  function sub(u, v) { return u.map(function (c, i) { return c - v[i]; }); }
  function mul(u, k) { return u.map(function (c) { return c * k; }); }
  function det3(a, b, c) { return dot(a, cross(b, c)); }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
  function line(ctx, x1, y1, x2, y2, color, lw, dash, alpha) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw || 1; ctx.lineCap = 'round'; if (dash) ctx.setLineDash(dash); if (alpha != null) ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
  }
  function disc(ctx, x, y, r, color, alpha) { ctx.save(); ctx.fillStyle = color; if (alpha != null) ctx.globalAlpha = alpha; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  function poly(ctx, pts, color, alpha) {
    ctx.save(); ctx.fillStyle = color; ctx.globalAlpha = alpha == null ? 0.15 : alpha; ctx.beginPath();
    pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function text(ctx, str, x, y, o) {
    o = o || {}; ctx.save();
    ctx.font = (o.italic ? 'italic ' : '') + (o.weight || 600) + ' ' + (o.size || 12) + 'px ' + (o.math ? MATH : FONT);
    ctx.fillStyle = o.color || '#fff'; ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle';
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ctx.fillText(str, x, y); ctx.restore();
  }
  /** Word-wrapped text; returns the height used. */
  function wrap(ctx, str, x, y, maxW, o) {
    o = o || {};
    var size = o.size || 12.5, lh = o.lh || size * 1.38, words = String(str).split(' '), cur = '', lines = [];
    ctx.save(); ctx.font = (o.weight || 560) + ' ' + size + 'px ' + FONT;
    words.forEach(function (wd) { var t = cur ? cur + ' ' + wd : wd; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = t; });
    if (cur) lines.push(cur);
    ctx.fillStyle = o.color || '#fff'; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'top';
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
    ctx.restore();
    return lines.length * lh;
  }
  /** A vector's name with a small arrow over it (hat = true draws a hat, for unit vectors). */
  function vname(ctx, name, x, y, color, o) {
    o = o || {}; var size = o.size || 16;
    ctx.save(); ctx.font = 'italic 600 ' + size + 'px ' + MATH; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var w = ctx.measureText(name).width;
    if (o.plate) { ctx.fillStyle = o.plate; rrect(ctx, x - w / 2 - 5, y - size * 0.95, w + 10, size * 1.65, 7); ctx.fill(); }
    ctx.fillStyle = color; ctx.fillText(name, x, y + 1);
    ctx.strokeStyle = color; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.beginPath();
    var ay = y - size * 0.62, hw = Math.max(4, w / 2);
    if (o.hat) { ctx.moveTo(x - 3.5, ay + 2); ctx.lineTo(x, ay - 1.5); ctx.lineTo(x + 3.5, ay + 2); }
    else { ctx.moveTo(x - hw, ay); ctx.lineTo(x + hw, ay); ctx.moveTo(x + hw - 3.2, ay - 2.4); ctx.lineTo(x + hw, ay); ctx.lineTo(x + hw - 3.2, ay + 2.4); }
    ctx.stroke();
    if (o.sub) { ctx.font = '600 ' + Math.round(size * 0.62) + 'px ' + FONT; ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.fillText(o.sub, x + w / 2 + 1, y + size * 0.35); }
    ctx.restore();
  }
  /** Name an arrow from p to q: placed beside its middle, on the left (side 1) or right (side −1). */
  function nameArrow(ctx, p, q, name, color, o) {
    o = o || {}; var L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L, side = o.side || 1, off = o.off || 15, t = o.t == null ? 0.5 : o.t;
    vname(ctx, name, p[0] + (q[0] - p[0]) * t + nx * off * side, p[1] + (q[1] - p[1]) * t + ny * off * side, color, o);
  }
  function arrow(ctx, p, q, color, o) { o = o || {}; Sim.arrow(ctx, p[0], p[1], q[0], q[1], { color: color, width: o.width || 2.6, head: o.head || 11, dash: o.dash, alpha: o.alpha }); }
  /** A draggable handle: a soft disc with a ring, larger while held, outlined when picked with the keyboard. */
  function knob(ctx, s, h, color) {
    var p = s.toScreen(h.x, h.y);
    disc(ctx, p[0], p[1], h.active ? 13 : 10, color, 0.28); disc(ctx, p[0], p[1], h.active ? 6.5 : 5.5, color);
    if (s.focused(h)) { ctx.save(); ctx.strokeStyle = s.theme.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1], 16, 0, 7); ctx.stroke(); ctx.restore(); }
    return p;
  }
  function snap(h, step) { h.onDrag = function () { h.x = Math.round(h.x / step) * step; h.y = Math.round(h.y / step) * step; if (h.after) h.after(); }; return h; }
  /** Grid with darker axes through the world origin. */
  function axes2(s, step) {
    s.grid(step || 1);
    var t = s.theme, o = s.toScreen(0, 0);
    line(s.ctx, 0, o[1], s.w, o[1], t.ink3, 1, null, 0.55); line(s.ctx, o[0], 0, o[0], s.h, t.ink3, 1, null, 0.55);
  }
  /** Screen angle (radians, maths sense) of the vector from p to q on screen. */
  function sang(p, q) { return Math.atan2(-(q[1] - p[1]), q[0] - p[0]); }
  /** An angle arc at screen point c from angle a1 to a2 (maths sense, radians) the short way round. */
  function arcBetween(ctx, c, r, a1, a2, color, lw) {
    var d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw || 1.6; ctx.beginPath(); ctx.arc(c[0], c[1], r, -a1, -(a1 + d), d > 0); ctx.stroke(); ctx.restore();
    return a1 + d / 2;
  }
  /** A small 3D camera: z up; yaw turns about z, pitch tilts the view. Returns p(x, y, z) → [X, Y, depth]. */
  function cam(view, scale, cx, cy) {
    var c = Math.cos(view.yaw), s = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
    return function (x, y, z) {
      if (x && x.length) { z = x[2]; y = x[1]; x = x[0]; }
      return [cx + (-x * s + y * c) * scale, cy - (-x * sp * c - y * sp * s + z * cp) * scale, x * cp * c + y * cp * s + z * sp];
    };
  }
  /** Drag empty canvas with a mouse or pen to turn a 3D view (touch keeps scrolling the page; use the slider there). */
  function orbit(stage, view, onTurn) {
    var c = stage.canvas, drag = null;
    c.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      var p = stage._local(e); if (stage._hit(p[0], p[1], false)) return;
      drag = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch, id: e.pointerId };
      try { c.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
      stage.tip.classList.add('is-gone'); e.preventDefault();
    });
    c.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      view.yaw = drag.yaw - (e.clientX - drag.x) * 0.01; view.pitch = clamp(drag.pitch + (e.clientY - drag.y) * 0.008, -0.25, 1.3);
      if (onTurn) onTurn(); stage.invalidate();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { c.addEventListener(ev, function () { drag = null; }); });
  }
  /** Axes for a 3D view, with tick marks at whole numbers; colours x pos, y ok, z warn (as in the lesson figures). */
  function axes3(ctx, P, t, L, neg) {
    var cols = [t.pos, t.ok, t.warn], names = ['x', 'y', 'z'];
    for (var i = 0; i < 3; i++) {
      var a = [0, 0, 0], b = [0, 0, 0]; a[i] = -(neg == null ? 0.6 : neg); b[i] = L;
      var A = P(a), B = P(b);
      line(ctx, A[0], A[1], P(0, 0, 0)[0], P(0, 0, 0)[1], t.ink3, 1, [3, 4], 0.7);
      Sim.arrow(ctx, P(0, 0, 0)[0], P(0, 0, 0)[1], B[0], B[1], { color: t.ink3, width: 1.2, head: 8, alpha: 0.9 });
      for (var k = 1; k < L; k++) { var q = [0, 0, 0]; q[i] = k; var Q = P(q); disc(ctx, Q[0], Q[1], 1.8, t.ink3, 0.8); }
      var e = [0, 0, 0]; e[i] = L + 0.35; var E = P(e);
      text(ctx, names[i], E[0], E[1], { size: 14, italic: true, math: true, color: cols[i], weight: 600 });
    }
  }
  return { fx: fx, motion: motion, clamp: clamp, round: round, num: num, vstr: vstr, surd: surd, dot: dot, cross: cross, len: len, add: add, sub: sub, mul: mul, det3: det3,
    rrect: rrect, line: line, disc: disc, poly: poly, text: text, wrap: wrap, vname: vname, nameArrow: nameArrow, arrow: arrow, knob: knob, snap: snap, axes2: axes2,
    sang: sang, arcBetween: arcBetween, cam: cam, orbit: orbit, axes3: axes3, FONT: FONT, MATH: MATH };
})();

/* ── Lesson 1 · Make it equal ─────────────────────────────────────────────────────────────────────────────── */
Sim.register('va-equal-lab', function (stage) {
  'use strict';
  var C = VA, A = [4, 3], AT = [-5.6, -0.4];
  var ROUNDS = [
    { ask: 'Make your arrow equal to a. (Anywhere on the grid: only length and direction count.)', ok: function (v) { return near(v, A); }, why: 'Same length, same direction: equal vectors, wherever they start.' },
    { ask: 'Now make −a, the negative of a.', ok: function (v) { return near(v, [-4, -3]); }, why: 'Same length, opposite direction. Its components are the negatives of a’s.' },
    { ask: 'Make â, the unit vector along a (one grid square is one unit).', ok: function (v) { return near(v, [0.8, 0.6]); }, why: '|a| = 5, so â = a/5 = 0.8i + 0.6j: length 1, same direction as a.' },
    { ask: 'Make a vector parallel to a, pointing the other way, half as long.', ok: function (v) { return near(v, [-2, -1.5]); }, why: 'That is −½a = −2i − 1.5j: collinear with a, unlike direction.' },
    { ask: 'Make the zero vector.', ok: function (v) { return near(v, [0, 0]); }, why: 'Tail and head together: length 0 and no particular direction.' },
    { ask: 'Make a vector as long as a (length 5) that is perpendicular to a.', ok: function (v) { return near(v, [-3, 4]) || near(v, [3, -4]); }, why: '−3i + 4j or 3i − 4j: swap the components and change one sign. Lesson 6 explains why this always works.' },
  ];
  var round = 0, solved = false, copies = false;
  function near(v, w) { return Math.abs(v[0] - w[0]) < 0.06 && Math.abs(v[1] - w[1]) < 0.06; }
  var T = C.snap(stage.handle({ x: 0.5, y: -2, radius: 12 }), 0.1), H = C.snap(stage.handle({ x: 2.5, y: -1, radius: 12 }), 0.1);
  T.after = H.after = check;
  var outV = stage.readout('Your arrow'), outL = stage.readout('Length'), outD = stage.readout('Direction');
  var nextBtn = stage.button({ label: 'Next challenge', onClick: function () {
    if (round >= ROUNDS.length - 1 && solved) { round = 0; } else if (solved) round++; else return;
    solved = false; T.x = 0.5; T.y = -2; H.x = 2.5; H.y = -1; nextBtn.disabled = true; nextBtn.textContent = 'Next challenge';
  } });
  nextBtn.disabled = true;
  stage.toggle({ label: 'Show copies of a', value: false, onChange: function (on) { copies = on; } });
  function check() {
    var v = [C.round(H.x - T.x, 1), C.round(H.y - T.y, 1)];
    if (!solved && ROUNDS[round].ok(v)) { solved = true; nextBtn.disabled = false; if (round === ROUNDS.length - 1) nextBtn.textContent = 'Start again'; C.fx('correct'); }
  }
  stage.draw(function (ctx, s) {
    var t = s.theme; C.axes2(s, 1);
    // the reference vector a, and (optionally) faint equal copies of it
    if (copies) [[-1.2, 1.4], [1.6, -3.6], [-6.5, -4.2], [2.4, 0.6]].forEach(function (q) { C.arrow(ctx, s.toScreen(q[0], q[1]), s.toScreen(q[0] + A[0], q[1] + A[1]), t.violet, { alpha: 0.35, width: 2 }); });
    var a0 = s.toScreen(AT[0], AT[1]), a1 = s.toScreen(AT[0] + A[0], AT[1] + A[1]);
    C.arrow(ctx, a0, a1, t.violet, { width: 3 }); C.nameArrow(ctx, a0, a1, 'a', t.violet, { plate: t.plate });
    C.text(ctx, 'a = 4i + 3j,  |a| = 5', a0[0] + 4, a0[1] + 18, { size: 12, weight: 700, color: t.violet, align: 'left' });
    // your arrow
    var p = s.toScreen(T.x, T.y), q = s.toScreen(H.x, H.y), v = [C.round(H.x - T.x, 1), C.round(H.y - T.y, 1)], L = Math.hypot(v[0], v[1]);
    var col = solved ? t.ok : t.accent;
    if (L > 0.05) C.arrow(ctx, p, q, col, { width: 3.2 });
    C.knob(ctx, s, T, col); C.knob(ctx, s, H, col);
    C.text(ctx, 'tail', p[0], p[1] + 20, { size: 11, color: t.ink3 }); C.text(ctx, 'head', q[0], q[1] - 20, { size: 11, color: t.ink3 });
    outV(C.vstr(v, 1), '(' + C.num(v[0], 1) + ', ' + C.num(v[1], 1) + ')');
    outL(C.num(L, 2), L < 0.05 ? 'zero vector' : Math.abs(L - 1) < 0.02 ? 'a unit vector' : '');
    outD(L < 0.05 ? '—' : C.num(Math.atan2(v[1], v[0]) * 180 / Math.PI, 1) + '°', 'from the +x direction');
    // the challenge
    var W = Math.min(s.w - 32, 640);
    ctx.save(); ctx.fillStyle = t.plate; C.rrect(ctx, 12, 10, W + 8, solved ? 64 : 44, 12); ctx.fill(); ctx.restore();
    C.text(ctx, 'Challenge ' + (round + 1) + ' of ' + ROUNDS.length, 24, 24, { size: 11.5, weight: 800, color: t.accent, align: 'left' });
    C.wrap(ctx, ROUNDS[round].ask, 24, 33, W - 16, { size: 12.5, color: t.ink, weight: 620 });
    if (solved) C.wrap(ctx, '✓ ' + ROUNDS[round].why, 24, 52, W - 16, { size: 12, color: t.ok, weight: 650 });
  });
}, { unitsWide: 15, aspect: 0.62, minHeight: 400, maxHeight: 520, hint: 'Drag the tail and the head' });

/* ── Lesson 2 · Adding arrows ─────────────────────────────────────────────────────────────────────────────── */
Sim.register('va-add-lab', function (stage) {
  'use strict';
  var C = VA, mode = 'tail', lam = 1.5;
  var HA = C.snap(stage.handle({ x: 3, y: 1, radius: 12 }), 0.5), HB = C.snap(stage.handle({ x: 1, y: 2.5, radius: 12 }), 0.5);
  var outS = stage.readout('Result'), outM = stage.readout('Its length'), outT = stage.readout('|a| + |b|');
  var btns = {};
  [['tail', 'Head to tail'], ['para', 'Parallelogram'], ['diff', 'Subtract: a − b'], ['scale', 'Scale: λa']].forEach(function (m) {
    btns[m[0]] = stage.toggle({ label: m[1], value: m[0] === mode, onChange: function () { mode = m[0]; for (var k in btns) btns[k].setAttribute('aria-pressed', String(k === mode)); } });
  });
  stage.slider({ label: 'λ (for Scale)', min: -2, max: 2, step: 0.25, value: lam, format: function (v) { return C.num(v, 2); }, onInput: function (v) { lam = v; if (mode !== 'scale') { mode = 'scale'; for (var k in btns) btns[k].setAttribute('aria-pressed', String(k === mode)); } } });
  stage.draw(function (ctx, s) {
    var t = s.theme; C.axes2(s, 1);
    var a = [HA.x, HA.y], b = [HB.x, HB.y], O = s.toScreen(0, 0), PA = s.toScreen(a[0], a[1]), PB = s.toScreen(b[0], b[1]);
    var sum = C.add(a, b), dif = C.sub(a, b), PS = s.toScreen(sum[0], sum[1]);
    var la = C.len(a), lb = C.len(b), res, note = '';
    if (mode === 'tail') {
      C.arrow(ctx, O, PB, t.violet, { alpha: 0.25, width: 2, dash: [5, 5] });
      C.arrow(ctx, O, PA, t.accent); C.arrow(ctx, PA, PS, t.violet); C.arrow(ctx, O, PS, t.warn, { width: 3.4 });
      C.nameArrow(ctx, O, PA, 'a', t.accent, { side: -1, plate: t.plate }); C.nameArrow(ctx, PA, PS, 'b', t.violet, { side: -1, plate: t.plate });
      C.text(ctx, 'a + b', (O[0] + PS[0]) / 2 - 20, (O[1] + PS[1]) / 2 - 14, { size: 14, weight: 800, color: t.warn });
      res = sum; note = 'Slide b so its tail sits on a’s head; a + b runs from the first tail to the last head.';
    } else if (mode === 'para') {
      C.line(ctx, PA[0], PA[1], PS[0], PS[1], t.violet, 1.5, [5, 5], 0.8); C.line(ctx, PB[0], PB[1], PS[0], PS[1], t.accent, 1.5, [5, 5], 0.8);
      C.poly(ctx, [O, PA, PS, PB], t.accent, 0.08);
      C.arrow(ctx, O, PA, t.accent); C.arrow(ctx, O, PB, t.violet); C.arrow(ctx, O, PS, t.warn, { width: 3.4 });
      C.arrow(ctx, PB, PA, t.pos, { width: 2, dash: [6, 4], alpha: 0.85 });
      C.nameArrow(ctx, O, PA, 'a', t.accent, { side: -1, plate: t.plate }); C.nameArrow(ctx, O, PB, 'b', t.violet, { plate: t.plate });
      C.text(ctx, 'a + b', PS[0] + 8, PS[1] - 12, { size: 14, weight: 800, color: t.warn, align: 'left' });
      C.text(ctx, 'a − b', (PA[0] + PB[0]) / 2 + 10, (PA[1] + PB[1]) / 2 + 14, { size: 12.5, weight: 800, color: t.pos, align: 'left' });
      res = sum; note = 'Both from one point: the diagonal from that point is a + b; the other diagonal is a − b.';
    } else if (mode === 'diff') {
      var nb = s.toScreen(a[0] - b[0], a[1] - b[1]);
      C.arrow(ctx, O, PA, t.accent); C.arrow(ctx, O, PB, t.violet); C.arrow(ctx, PB, PA, t.pos, { width: 3.4 });
      C.arrow(ctx, PA, nb, t.violet, { dash: [5, 5], alpha: 0.6, width: 2 }); C.arrow(ctx, O, nb, t.pos, { dash: [5, 5], alpha: 0.5, width: 2 });
      C.nameArrow(ctx, O, PA, 'a', t.accent, { side: -1, plate: t.plate }); C.nameArrow(ctx, O, PB, 'b', t.violet, { plate: t.plate });
      C.text(ctx, '−b', (PA[0] + nb[0]) / 2 + 12, (PA[1] + nb[1]) / 2, { size: 12.5, weight: 800, color: t.violet, align: 'left' });
      C.text(ctx, 'a − b', (PB[0] + PA[0]) / 2, (PB[1] + PA[1]) / 2 - 14, { size: 14, weight: 800, color: t.pos });
      res = dif; note = 'a − b = a + (−b), and it runs from the head of b to the head of a: “head minus tail”.';
    } else {
      var L = s.toScreen(lam * a[0], lam * a[1]), far = s.toScreen(-2.4 * a[0], -2.4 * a[1]), far2 = s.toScreen(2.4 * a[0], 2.4 * a[1]);
      C.line(ctx, far[0], far[1], far2[0], far2[1], t.ink3, 1, [4, 6], 0.7);
      C.arrow(ctx, O, PA, t.accent, { alpha: 0.45 });
      if (Math.abs(lam) > 0.01) C.arrow(ctx, O, L, lam < 0 ? t.pos : t.warn, { width: 3.4 });
      C.nameArrow(ctx, O, PA, 'a', t.accent, { side: -1, plate: t.plate });
      C.text(ctx, C.num(lam, 2) + 'a', L[0] + 10, L[1] - 12, { size: 14, weight: 800, color: lam < 0 ? t.pos : t.warn, align: 'left' });
      res = C.mul(a, lam); note = lam < 0 ? 'Negative λ flips the direction; the length becomes |λ| times |a|.' : lam === 0 ? '0·a is the zero vector.' : 'λa stays on the same line as a; its length is |λ| times |a|.';
    }
    C.knob(ctx, s, HA, t.accent); if (mode !== 'scale') C.knob(ctx, s, HB, t.violet);
    var lr = C.len(res);
    outS(C.vstr(res, 2), mode === 'diff' ? 'a − b' : mode === 'scale' ? 'λa' : 'a + b');
    outM(C.num(lr, 2), mode === 'scale' ? '|λ||a| = ' + C.num(Math.abs(lam) * la, 2) : '');
    outT(C.num(la + lb, 2), mode === 'scale' ? '' : (Math.abs(C.len(sum) - (la + lb)) < 0.01 ? '= |a + b|: same direction!' : '|a + b| = ' + C.num(C.len(sum), 2) + ' is shorter'));
    ctx.save(); ctx.fillStyle = t.plate; C.rrect(ctx, 10, 10, s.w - 20, 26, 10); ctx.fill(); ctx.restore();
    C.text(ctx, note, s.w / 2, 23, { size: s.w < 520 ? 10.5 : 12, weight: 600, color: t.ink2 });
  });
}, { unitsWide: 12, aspect: 0.62, minHeight: 380, maxHeight: 500, hint: 'Drag the heads of a and b' });

/* ── Lesson 3 · A point in space ──────────────────────────────────────────────────────────────────────────── */
Sim.register('va-3d-lab', function (stage) {
  'use strict';
  var C = VA, P = [2, 3, 2], view = { yaw: 0.6, pitch: 0.38 }, angles = false, unit = false, spin = false, yawSl;
  var outR = stage.readout('Vector r'), outL = stage.readout('Length |r|'), outC = stage.readout('Direction cosines'), outS = stage.readout('Sum of their squares');
  ['x', 'y', 'z'].forEach(function (nm, i) { stage.slider({ label: nm, min: -3, max: 3, step: 1, value: P[i], onInput: function (v) { P[i] = v; } }); });
  yawSl = stage.slider({ label: 'Turn the view', min: -180, max: 180, step: 1, value: Math.round(view.yaw * 180 / Math.PI), format: function (v) { return v + '°'; }, onInput: function (v) { view.yaw = v * Math.PI / 180; } });
  stage.toggle({ label: 'Show α, β, γ', value: false, onChange: function (on) { angles = on; } });
  stage.toggle({ label: 'Show the unit vector', value: false, onChange: function (on) { unit = on; } });
  stage.toggle({ label: 'Slow spin', value: false, onChange: function (on) { spin = on; stage.setAnimating(on); } });
  C.orbit(stage, view, function () { yawSl.set(Math.round(((view.yaw * 180 / Math.PI + 540) % 360) - 180)); });
  var last = 0;
  stage.draw(function (ctx, s) {
    var t = s.theme, dt = last ? Math.min(0.05, s.time - last) : 0; last = s.time;
    if (spin && C.motion()) { view.yaw += dt * 0.25; yawSl.set(Math.round(((view.yaw * 180 / Math.PI + 540) % 360) - 180)); }
    var sc = Math.min(s.w, s.h * 1.4) / (s.w < 520 ? 8.4 : 10.5), Pj = C.cam(view, sc, s.w * 0.42, s.h * 0.58);
    C.axes3(ctx, Pj, t, 3.6, 0.8);
    var x = P[0], y = P[1], z = P[2], O = Pj(0, 0, 0), E = Pj(x, y, z), n2 = x * x + y * y + z * z, L = Math.sqrt(n2);
    // the box from the origin to P
    [[[x, 0, 0], [x, y, 0]], [[0, y, 0], [x, y, 0]], [[x, y, 0], [x, y, z]], [[0, 0, z], [x, 0, z]], [[x, 0, z], [x, y, z]], [[0, y, z], [x, y, z]],
      [[0, 0, z], [0, y, z]], [[x, 0, 0], [x, 0, z]], [[0, y, 0], [0, y, z]]].forEach(function (e) { var p = Pj(e[0]), q = Pj(e[1]); C.line(ctx, p[0], p[1], q[0], q[1], t.ink3, 1, [3, 4], 0.75); });
    // head-to-tail path: x i, then y j, then z k
    var p1 = Pj(x, 0, 0), p2 = Pj(x, y, 0);
    if (x) C.arrow(ctx, O, p1, t.pos, { width: 2.6 }); if (y) C.arrow(ctx, p1, p2, t.ok, { width: 2.6 }); if (z) C.arrow(ctx, p2, E, t.warn, { width: 2.6 });
    if (x) C.text(ctx, C.num(x, 0) + 'i', (O[0] + p1[0]) / 2 - 10, (O[1] + p1[1]) / 2 + 12, { size: 13, weight: 800, color: t.pos });
    if (y) C.text(ctx, C.num(y, 0) + 'j', (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2 + 14, { size: 13, weight: 800, color: t.ok });
    if (z) C.text(ctx, C.num(z, 0) + 'k', (p2[0] + E[0]) / 2 + 16, (p2[1] + E[1]) / 2, { size: 13, weight: 800, color: t.warn });
    if (L > 0) { C.arrow(ctx, O, E, t.accent, { width: 3.4 }); C.nameArrow(ctx, O, E, 'r', t.accent, { side: 1, t: 0.6, plate: t.plate }); }
    C.disc(ctx, E[0], E[1], 4.5, t.accent);
    C.text(ctx, 'P(' + x + ', ' + y + ', ' + z + ')', E[0] + 10, E[1] - 12, { size: 13, weight: 800, color: t.ink, align: 'left' });
    if (unit && L > 0) {
      ctx.save(); ctx.strokeStyle = t.violet; ctx.globalAlpha = 0.45; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(O[0], O[1], sc, 0, 7); ctx.stroke(); ctx.restore();
      var U = Pj(x / L, y / L, z / L); C.arrow(ctx, O, U, t.violet, { width: 3.6 }); C.vname(ctx, 'r', U[0] + 12, U[1] - 10, t.violet, { hat: true, plate: t.plate });
    }
    if (angles && L > 0) {
      var cols = [t.pos, t.ok, t.warn], nm = ['α', 'β', 'γ'], dirs = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], u = [x / L, y / L, z / L];
      dirs.forEach(function (d, i) {
        var r = 0.55 + i * 0.22, cs = C.dot(u, d), ang = Math.acos(C.clamp(cs, -1, 1)), perp = C.sub(u, C.mul(d, cs)), pl = C.len(perp);
        if (pl < 1e-6) return; perp = C.mul(perp, 1 / pl);
        ctx.save(); ctx.strokeStyle = cols[i]; ctx.lineWidth = 2; ctx.beginPath();
        for (var k = 0; k <= 24; k++) { var th = ang * k / 24, q = Pj(C.add(C.mul(d, r * Math.cos(th)), C.mul(perp, r * Math.sin(th)))); if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
        ctx.stroke(); ctx.restore();
        var m = Pj(C.add(C.mul(d, (r + 0.25) * Math.cos(ang / 2)), C.mul(perp, (r + 0.25) * Math.sin(ang / 2))));
        C.text(ctx, nm[i], m[0], m[1], { size: 14, weight: 700, math: true, italic: true, color: cols[i] });
      });
    }
    outR(C.vstr(P, 0), 'x i + y j + z k');
    outL(L ? C.surd(n2) : '0', L ? '√(' + x * x + ' + ' + y * y + ' + ' + z * z + ')' + (C.surd(n2).charAt(0) === '√' ? ' ≈ ' + C.num(L, 2) : '') : 'the zero vector has no direction');
    if (L) {
      var nm2 = C.surd(n2);
      outC(nm2.charAt(0) === '√' ? '(' + C.num(x, 0) + ', ' + C.num(y, 0) + ', ' + C.num(z, 0) + ')/' + nm2 : C.num(x / L, 3) + ', ' + C.num(y / L, 3) + ', ' + C.num(z / L, 3), 'α = ' + C.num(Math.acos(x / L) * 180 / Math.PI, 1) + '°, β = ' + C.num(Math.acos(y / L) * 180 / Math.PI, 1) + '°, γ = ' + C.num(Math.acos(z / L) * 180 / Math.PI, 1) + '°');
      outS(C.num((x * x + y * y + z * z) / n2, 3), '(' + x * x + ' + ' + y * y + ' + ' + z * z + ')/' + n2 + ', always');
    } else { outC('—', 'no direction'); outS('—', ''); }
  });
}, { unitsWide: 10, aspect: 0.7, minHeight: 420, maxHeight: 540, hint: 'Sliders set x, y, z · drag the empty space to turn the view' });

/* ── Lesson 4 · Dividing a segment ───────────────────────────────────────────────────────────────────────── */
Sim.register('va-section-lab', function (stage) {
  'use strict';
  var C = VA, mode = 'int', m = 2, n = 1;
  var HA = C.snap(stage.handle({ x: -4, y: -1.5, radius: 12 }), 0.5), HB = C.snap(stage.handle({ x: 3, y: 2, radius: 12 }), 0.5), HC = C.snap(stage.handle({ x: 2.5, y: -2.5, radius: 12 }), 0.5);
  var outP = stage.readout('Point'), outF = stage.readout('Formula'), outR = stage.readout('Check');
  var btns = {};
  [['int', 'Internal m : n'], ['ext', 'External m : n'], ['cen', 'Centroid'], ['inc', 'Incentre']].forEach(function (q) {
    btns[q[0]] = stage.toggle({ label: q[1], value: q[0] === mode, onChange: function () { mode = q[0]; for (var k in btns) btns[k].setAttribute('aria-pressed', String(k === mode)); } });
  });
  stage.slider({ label: 'm', min: 1, max: 6, step: 1, value: m, onInput: function (v) { m = v; } });
  stage.slider({ label: 'n', min: 1, max: 6, step: 1, value: n, onInput: function (v) { n = v; } });
  function pv(ctx, s, p, name, col) {
    var O = s.toScreen(0, 0), q = s.toScreen(p[0], p[1]);
    C.arrow(ctx, O, q, col, { width: 1.6, alpha: 0.45, dash: [5, 4], head: 8 });
    C.text(ctx, name, q[0] + 10, q[1] - 12, { size: 15, weight: 700, italic: true, math: true, color: s.theme.ink, align: 'left' });
  }
  stage.draw(function (ctx, s) {
    var t = s.theme; C.axes2(s, 1);
    var a = [HA.x, HA.y], b = [HB.x, HB.y], c = [HC.x, HC.y], O = s.toScreen(0, 0);
    C.text(ctx, 'O', O[0] - 10, O[1] + 12, { size: 14, italic: true, math: true, color: t.ink3 });
    var tri = mode === 'cen' || mode === 'inc';
    pv(ctx, s, a, 'A', t.accent); pv(ctx, s, b, 'B', t.accent); if (tri) pv(ctx, s, c, 'C', t.accent);
    var PA = s.toScreen(a[0], a[1]), PB = s.toScreen(b[0], b[1]), PC = s.toScreen(c[0], c[1]);
    if (!tri) {
      var far1 = s.toScreen(a[0] - (b[0] - a[0]) * 3, a[1] - (b[1] - a[1]) * 3), far2 = s.toScreen(b[0] + (b[0] - a[0]) * 3, b[1] + (b[1] - a[1]) * 3);
      C.line(ctx, far1[0], far1[1], far2[0], far2[1], t.ink3, 1, [4, 6], 0.6); C.line(ctx, PA[0], PA[1], PB[0], PB[1], t.ink, 2.2);
      var P = null;
      if (mode === 'int') P = [(m * b[0] + n * a[0]) / (m + n), (m * b[1] + n * a[1]) / (m + n)];
      else if (m !== n) P = [(m * b[0] - n * a[0]) / (m - n), (m * b[1] - n * a[1]) / (m - n)];
      if (P) {
        var PP = s.toScreen(P[0], P[1]); C.arrow(ctx, O, PP, t.violet, { width: 2.6 }); C.disc(ctx, PP[0], PP[1], 6, t.violet);
        C.text(ctx, 'P', PP[0] + 12, PP[1] + 14, { size: 16, weight: 700, italic: true, math: true, color: t.violet, align: 'left' });
        var dAP = Math.hypot(P[0] - a[0], P[1] - a[1]), dPB = Math.hypot(b[0] - P[0], b[1] - P[1]);
        outP('P(' + C.num(P[0]) + ', ' + C.num(P[1]) + ')', mode === 'int' ? 'between A and B' : 'outside AB, beyond ' + (m > n ? 'B' : 'A'));
        outF(mode === 'int' ? '(' + m + 'b + ' + n + 'a)/' + (m + n) : '(' + m + 'b − ' + n + 'a)/' + (m - n), mode === 'int' ? '(m b + n a)/(m + n)' : '(m b − n a)/(m − n)');
        outR('AP : PB = ' + C.num(dAP / (dPB || 1), 3) + ' : 1', 'and m : n = ' + C.num(m / n, 3) + ' : 1');
      } else { outP('none', 'm = n externally: P runs off to infinity'); outF('m − n = 0', 'the formula divides by zero'); outR('—', ''); }
    } else {
      C.poly(ctx, [PA, PB, PC], t.accent, 0.08);
      C.line(ctx, PA[0], PA[1], PB[0], PB[1], t.ink, 2); C.line(ctx, PB[0], PB[1], PC[0], PC[1], t.ink, 2); C.line(ctx, PC[0], PC[1], PA[0], PA[1], t.ink, 2);
      var area2 = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
      if (mode === 'cen') {
        var G = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3], PG = s.toScreen(G[0], G[1]);
        [[a, b, c], [b, c, a], [c, a, b]].forEach(function (tr) { var v = s.toScreen(tr[0][0], tr[0][1]), mm = s.toScreen((tr[1][0] + tr[2][0]) / 2, (tr[1][1] + tr[2][1]) / 2); C.line(ctx, v[0], v[1], mm[0], mm[1], t.violet, 1.4, [5, 4]); C.disc(ctx, mm[0], mm[1], 3, t.violet); });
        C.arrow(ctx, O, PG, t.violet, { width: 2.6 }); C.disc(ctx, PG[0], PG[1], 6, t.violet);
        C.text(ctx, 'G', PG[0] + 12, PG[1] + 14, { size: 16, weight: 700, italic: true, math: true, color: t.violet, align: 'left' });
        var mid = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], AG = Math.hypot(G[0] - a[0], G[1] - a[1]), GD = Math.hypot(mid[0] - G[0], mid[1] - G[1]);
        outP('G(' + C.num(G[0]) + ', ' + C.num(G[1]) + ')', 'where the medians meet');
        outF('(a + b + c)/3', 'average of the three position vectors');
        outR('AG : GD = ' + C.num(AG / (GD || 1), 2) + ' : 1', 'D = midpoint of BC; always 2 : 1');
      } else {
        var la = Math.hypot(c[0] - b[0], c[1] - b[1]), lb = Math.hypot(a[0] - c[0], a[1] - c[1]), lc = Math.hypot(b[0] - a[0], b[1] - a[1]), per = la + lb + lc;
        if (area2 < 1e-6) { outP('—', 'the three points are collinear'); outF('—', ''); outR('—', ''); }
        else {
          var I = [(la * a[0] + lb * b[0] + lc * c[0]) / per, (la * a[1] + lb * b[1] + lc * c[1]) / per], PI = s.toScreen(I[0], I[1]), r = area2 / per;
          [a, b, c].forEach(function (v) { var q = s.toScreen(v[0], v[1]); C.line(ctx, q[0], q[1], PI[0], PI[1], t.violet, 1.3, [5, 4]); });
          ctx.save(); ctx.strokeStyle = t.violet; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(PI[0], PI[1], r * s.scale, 0, 7); ctx.stroke(); ctx.restore();
          C.arrow(ctx, O, PI, t.violet, { width: 2.6 }); C.disc(ctx, PI[0], PI[1], 5.5, t.violet);
          C.text(ctx, 'I', PI[0] + 12, PI[1] + 14, { size: 16, weight: 700, italic: true, math: true, color: t.violet, align: 'left' });
          outP('I(' + C.num(I[0]) + ', ' + C.num(I[1]) + ')', 'a = BC = ' + C.num(la) + ', b = CA = ' + C.num(lb) + ', c = AB = ' + C.num(lc));
          outF('(a·A + b·B + c·C)/(a + b + c)', 'each vertex weighted by the side opposite it');
          outR('r = ' + C.num(r), 'inradius = area ÷ semi-perimeter');
        }
      }
    }
    C.knob(ctx, s, HA, t.accent); C.knob(ctx, s, HB, t.accent); if (tri) C.knob(ctx, s, HC, t.accent);
  });
}, { unitsWide: 13, aspect: 0.62, minHeight: 390, maxHeight: 520, hint: 'Drag A, B (and C)' });

/* ── Lesson 5 · Vector Golf ───────────────────────────────────────────────────────────────────────────────── */
Sim.register('va-golf-lab', function (stage) {
  'use strict';
  var C = VA;
  var HOLES = [
    { a: [1, 0], b: [0, 1], T: [3, 2] },
    { a: [2, 1], b: [-1, 1], T: [5, 1] },
    { a: [3, 1], b: [1, 2], T: [-1, 3] },
    { a: [2, -1], b: [1, 3], T: [-1, 4] },
    { a: [1, 2], b: [-2, -4], T: [3, 1], none: true },
    { a: [1, 1], b: [2, -1], T: [1, 4] },
    { a: [-1, 2], b: [3, -1], T: [4, 2] },
  ];
  var hole = 0, x = 0, y = 0, putts = 0, total = 0, done = false, msg = 'Choose x and y, then putt. The ball rolls x steps of a, then y steps of b.', msgCol = null, anim = null, grid = false;
  var best = 0; try { best = +(localStorage.getItem('jee-prep:va-golf-best') || 0) || 0; } catch (e) { best = 0; }
  var outH = stage.readout('Hole'), outP = stage.readout('Putts'), outB = stage.readout('Best round');
  var sx = stage.slider({ label: 'x (copies of a)', min: -5, max: 5, step: 1, value: 0, onInput: function (v) { x = v; } });
  var sy = stage.slider({ label: 'y (copies of b)', min: -5, max: 5, step: 1, value: 0, onInput: function (v) { y = v; } });
  stage.button({ label: 'Putt', onClick: putt });
  stage.button({ label: 'Unreachable!', onClick: function () {
    if (done || anim) return; var H = HOLES[hole]; putts++; total++;
    if (H.none) { win('Right! b = −2a, so x a + y b always lands on one line through O, and the flag is off that line. Parallel vectors can’t reach the whole plane.'); }
    else { msg = 'It is reachable: a and b point in different directions, so whole-number steps of them cover a grid over the whole plane.'; msgCol = 'pos'; C.fx('wrong'); }
  } });
  var nextBtn = stage.button({ label: 'Next hole', onClick: function () {
    if (!done) return;
    if (hole === HOLES.length - 1) { hole = 0; total = 0; } else hole++;
    done = false; putts = 0; x = 0; y = 0; sx.set(0); sy.set(0); msg = hole ? 'New hole. Read a, b and the flag first.' : 'New round!'; msgCol = null; nextBtn.disabled = true;
  } });
  nextBtn.disabled = true;
  stage.toggle({ label: 'Show the a–b grid', value: false, onChange: function (on) { grid = on; } });
  function win(text) {
    done = true; msg = text; msgCol = 'ok'; C.fx('correct'); nextBtn.disabled = false;
    if (hole === HOLES.length - 1) { if (!best || total < best) { best = total; try { localStorage.setItem('jee-prep:va-golf-best', String(best)); } catch (e) { /* memory only */ } } nextBtn.textContent = 'Play again'; }
    else nextBtn.textContent = 'Next hole';
  }
  function putt() {
    if (done || anim) return; var H = HOLES[hole]; putts++; total++;
    anim = { t0: performance.now(), x: x, y: y }; stage.setAnimating(true);
    var land = [x * H.a[0] + y * H.b[0], x * H.a[1] + y * H.b[1]];
    anim.hit = land[0] === H.T[0] && land[1] === H.T[1]; anim.land = land;
    if (!C.motion()) finishPutt();
  }
  function finishPutt() {
    var H = HOLES[hole], a = anim; anim = null; stage.setAnimating(false);
    if (a.hit) win(putts === 1 ? 'Hole in one! ' + a.x + 'a + ' + a.y + 'b lands exactly on the flag.' : 'In! ' + a.x + 'a + ' + a.y + 'b = (' + H.T[0] + ', ' + H.T[1] + ').');
    else {
      msg = 'Landed at (' + a.land[0] + ', ' + a.land[1] + '), flag at (' + H.T[0] + ', ' + H.T[1] + '). ' + (H.none && putts >= 2 ? 'Look at a and b: what do you notice?' : 'Compare the x and y components: two equations, two unknowns.');
      msgCol = 'pos'; C.fx('wrong');
    }
  }
  stage.draw(function (ctx, s) {
    var t = s.theme, H = HOLES[hole], O = s.toScreen(0, 0); C.axes2(s, 1);
    // the skew grid of whole-number combinations of a and b
    if (grid) {
      ctx.save(); ctx.strokeStyle = t.violet; ctx.globalAlpha = 0.28; ctx.lineWidth = 1;
      for (var k = -9; k <= 9; k++) {
        var p1 = s.toScreen(k * H.a[0] - 9 * H.b[0], k * H.a[1] - 9 * H.b[1]), p2 = s.toScreen(k * H.a[0] + 9 * H.b[0], k * H.a[1] + 9 * H.b[1]);
        var q1 = s.toScreen(k * H.b[0] - 9 * H.a[0], k * H.b[1] - 9 * H.a[1]), q2 = s.toScreen(k * H.b[0] + 9 * H.a[0], k * H.b[1] + 9 * H.a[1]);
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.stroke();
      }
      ctx.restore();
    }
    // the flag
    var F = s.toScreen(H.T[0], H.T[1]);
    C.disc(ctx, F[0], F[1], 9, t.warn, 0.25); C.line(ctx, F[0], F[1], F[0], F[1] - 30, t.ink, 2);
    ctx.save(); ctx.fillStyle = t.warn; ctx.beginPath(); ctx.moveTo(F[0], F[1] - 30); ctx.lineTo(F[0] + 18, F[1] - 24); ctx.lineTo(F[0], F[1] - 18); ctx.closePath(); ctx.fill(); ctx.restore();
    C.text(ctx, '(' + H.T[0] + ', ' + H.T[1] + ')', F[0] + 22, F[1] - 6, { size: 12, weight: 700, color: t.warn, align: 'left' });
    // a and b at the tee
    var A = s.toScreen(H.a[0], H.a[1]), B = s.toScreen(H.b[0], H.b[1]);
    C.arrow(ctx, O, A, t.accent, { width: 3 }); C.arrow(ctx, O, B, t.violet, { width: 3 });
    C.nameArrow(ctx, O, A, 'a', t.accent, { side: -1, plate: t.plate }); C.nameArrow(ctx, O, B, 'b', t.violet, { side: 1, plate: t.plate });
    // the planned path (or the ball rolling along it)
    var steps = [], cur = [0, 0], px = anim ? anim.x : x, py = anim ? anim.y : y, k2;
    for (k2 = 0; k2 < Math.abs(px); k2++) { var n1 = [cur[0] + Math.sign(px) * H.a[0], cur[1] + Math.sign(px) * H.a[1]]; steps.push([cur, n1, 'a']); cur = n1; }
    for (k2 = 0; k2 < Math.abs(py); k2++) { var n2 = [cur[0] + Math.sign(py) * H.b[0], cur[1] + Math.sign(py) * H.b[1]]; steps.push([cur, n2, 'b']); cur = n2; }
    var frac = 1;
    if (anim) { frac = Math.min(1, (performance.now() - anim.t0) / 1000 / Math.max(0.8, steps.length * 0.22)); if (frac >= 1) setTimeout(function () { if (anim) { finishPutt(); stage.invalidate(); } }, 0); }
    var shown = frac * steps.length, ball = [0, 0];
    steps.forEach(function (st, i) {
      var u = Math.max(0, Math.min(1, shown - i)); if (u <= 0) return;
      var e = [st[0][0] + (st[1][0] - st[0][0]) * u, st[0][1] + (st[1][1] - st[0][1]) * u], P0 = s.toScreen(st[0][0], st[0][1]), P1 = s.toScreen(e[0], e[1]);
      C.arrow(ctx, P0, P1, st[2] === 'a' ? t.accent : t.violet, { width: 2, alpha: anim ? 0.9 : 0.45, dash: anim ? null : [4, 4], head: 8 });
      ball = e;
    });
    if (!steps.length) ball = [0, 0];
    var BP = s.toScreen(ball[0], ball[1]); C.disc(ctx, BP[0], BP[1], 7, t.ink); C.disc(ctx, BP[0], BP[1], 4, t.plate);
    C.text(ctx, 'tee', O[0] - 14, O[1] + 14, { size: 11, color: t.ink3 });
    outH((hole + 1) + ' of ' + HOLES.length, 'a = ' + C.vstr(H.a) + ', b = ' + C.vstr(H.b));
    outP(String(putts), 'this round: ' + total + ' (par ' + HOLES.length + ')');
    outB(best ? String(best) : '—', 'fewest putts for all seven holes');
    ctx.save(); ctx.fillStyle = t.plate; C.rrect(ctx, 10, 10, Math.min(s.w - 20, 660), 48, 12); ctx.fill(); ctx.restore();
    C.text(ctx, 'Plan: ' + x + 'a + ' + y + 'b = (' + (x * H.a[0] + y * H.b[0]) + ', ' + (x * H.a[1] + y * H.b[1]) + ')', 22, 23, { size: 12, weight: 800, color: t.accent, align: 'left' });
    C.wrap(ctx, msg, 22, 33, Math.min(s.w - 44, 636), { size: 11.5, weight: 620, color: msgCol === 'ok' ? t.ok : msgCol === 'pos' ? t.pos : t.ink2 });
  });
}, { unitsWide: 15, aspect: 0.64, minHeight: 420, maxHeight: 540, hint: '' });

/* ── Lesson 6 · The dot product as a shadow ───────────────────────────────────────────────────────────────── */
Sim.register('va-dot-lab', function (stage) {
  'use strict';
  var C = VA, shadow = true, map = true;
  var HA = C.snap(stage.handle({ x: 4, y: 1, radius: 12 }), 0.5), HB = C.snap(stage.handle({ x: 1.5, y: 3, radius: 12 }), 0.5);
  var outD = stage.readout('a · b'), outC = stage.readout('a₁b₁ + a₂b₂'), outA = stage.readout('Angle θ');
  stage.toggle({ label: 'Show the shadow', value: true, onChange: function (on) { shadow = on; } });
  stage.toggle({ label: 'Show the sign map', value: true, onChange: function (on) { map = on; } });
  stage.draw(function (ctx, s) {
    var t = s.theme, a = [HA.x, HA.y], b = [HB.x, HB.y], O = s.toScreen(0, 0), la = C.len(a), lb = C.len(b), d = C.dot(a, b);
    if (map && la > 0.01) {
      // tint the half of the plane where a·b > 0 green, where a·b < 0 red; the dashed line through O is a·b = 0
      var ux = a[0] / la, uy = a[1] / la, R = 40, nx = -uy, ny = ux;
      var corner = function (p, q) { return s.toScreen(p * ux * R + q * nx * R, p * uy * R + q * ny * R); };
      C.poly(ctx, [corner(0, -1), corner(1, -1), corner(1, 1), corner(0, 1)], t.ok, 0.07);
      C.poly(ctx, [corner(0, -1), corner(-1, -1), corner(-1, 1), corner(0, 1)], t.pos, 0.07);
      var z1 = s.toScreen(nx * 20, ny * 20), z2 = s.toScreen(-nx * 20, -ny * 20); C.line(ctx, z1[0], z1[1], z2[0], z2[1], t.ink3, 1.2, [6, 5], 0.8);
      var lbl = s.toScreen(nx * 3.2 - ux * 0.3, ny * 3.2 - uy * 0.3); C.text(ctx, 'a·b = 0 on this line', lbl[0], lbl[1], { size: 11, weight: 700, color: t.ink3 });
    } else C.axes2(s, 1);
    if (map) s.grid(1);
    var PA = s.toScreen(a[0], a[1]), PB = s.toScreen(b[0], b[1]);
    if (shadow && la > 0.01) {
      var k = d / (la * la), F = s.toScreen(k * a[0], k * a[1]), ext1 = s.toScreen(-8 * a[0] / la, -8 * a[1] / la), ext2 = s.toScreen(8 * a[0] / la, 8 * a[1] / la);
      C.line(ctx, ext1[0], ext1[1], ext2[0], ext2[1], t.accent, 1, [3, 5], 0.6);
      C.line(ctx, PB[0], PB[1], F[0], F[1], t.ink3, 1.2, [4, 4]);
      C.line(ctx, O[0], O[1], F[0], F[1], d >= 0 ? t.ok : t.pos, 7, null, 0.55);
      C.text(ctx, 'shadow of b: ' + C.num(d / la, 2), F[0], F[1] + 18, { size: 11.5, weight: 700, color: d >= 0 ? t.ok : t.pos });
    }
    C.arrow(ctx, O, PA, t.accent, { width: 3 }); C.arrow(ctx, O, PB, t.violet, { width: 3 });
    C.nameArrow(ctx, O, PA, 'a', t.accent, { side: -1, plate: t.plate }); C.nameArrow(ctx, O, PB, 'b', t.violet, { side: 1, plate: t.plate });
    var th = 0;
    if (la > 0.01 && lb > 0.01) {
      th = Math.acos(C.clamp(d / (la * lb), -1, 1));
      var mid = C.arcBetween(ctx, O, 30, C.sang(O, PA), C.sang(O, PB), t.warn, 2);
      C.text(ctx, 'θ', O[0] + 46 * Math.cos(mid), O[1] - 46 * Math.sin(mid), { size: 15, italic: true, math: true, weight: 700, color: t.warn });
    }
    C.knob(ctx, s, HA, t.accent); C.knob(ctx, s, HB, t.violet);
    var deg = th * 180 / Math.PI, kind = Math.abs(d) < 1e-9 ? 'zero: a ⟂ b' : d > 0 ? 'positive: θ is acute' : 'negative: θ is obtuse';
    outD(C.num(d, 2), kind);
    outC(C.num(a[0], 1) + '·' + C.num(b[0], 1) + ' + ' + C.num(a[1], 1) + '·' + C.num(b[1], 1), '= ' + C.num(d, 2) + ', the same number');
    outA(la > 0.01 && lb > 0.01 ? C.num(deg, 1) + '°' : '—', '|a||b| cos θ = ' + C.num(la, 2) + ' × ' + C.num(lb, 2) + ' × ' + C.num(Math.cos(th), 3));
  });
}, { unitsWide: 12, aspect: 0.62, minHeight: 380, maxHeight: 500, hint: 'Drag the heads of a and b' });

/* ── Lesson 7 · Along and across ──────────────────────────────────────────────────────────────────────────── */
Sim.register('va-split-lab', function (stage) {
  'use strict';
  var C = VA, mode = 'split', swap = false;
  var HA = C.snap(stage.handle({ x: 4.5, y: 1, radius: 12 }), 0.5), HB = C.snap(stage.handle({ x: 2, y: 3.5, radius: 12 }), 0.5);
  var out1 = stage.readout('Along'), out2 = stage.readout('Across'), out3 = stage.readout('Check');
  var bS = stage.toggle({ label: 'Split one along the other', value: true, onChange: function () { mode = 'split'; bS.setAttribute('aria-pressed', 'true'); bB.setAttribute('aria-pressed', 'false'); } });
  var bB = stage.toggle({ label: 'Bisect the angle', value: false, onChange: function () { mode = 'bis'; bB.setAttribute('aria-pressed', 'true'); bS.setAttribute('aria-pressed', 'false'); } });
  stage.toggle({ label: 'Swap: split a along b', value: false, onChange: function (on) { swap = on; } });
  stage.draw(function (ctx, s) {
    var t = s.theme; C.axes2(s, 1);
    var a = [HA.x, HA.y], b = [HB.x, HB.y], O = s.toScreen(0, 0), la = C.len(a), lb = C.len(b);
    var PA = s.toScreen(a[0], a[1]), PB = s.toScreen(b[0], b[1]);
    if (mode === 'split') {
      var base = swap ? b : a, v = swap ? a : b, lbase = C.len(base), nb = swap ? 'b' : 'a', nv = swap ? 'a' : 'b';
      if (lbase > 0.01) {
        var k = C.dot(v, base) / (lbase * lbase), par = C.mul(base, k), per = C.sub(v, par), PP = s.toScreen(par[0], par[1]), PV = s.toScreen(v[0], v[1]);
        var e1 = s.toScreen(-9 * base[0] / lbase, -9 * base[1] / lbase), e2 = s.toScreen(9 * base[0] / lbase, 9 * base[1] / lbase);
        C.line(ctx, e1[0], e1[1], e2[0], e2[1], t.ink3, 1, [3, 5], 0.7);
        C.arrow(ctx, O, PA, t.accent, { width: 3, alpha: swap ? 0.95 : 0.95 }); C.arrow(ctx, O, PB, t.violet, { width: 3 });
        C.arrow(ctx, O, PP, t.ok, { width: 4 }); C.arrow(ctx, PP, PV, t.warn, { width: 3, dash: [7, 4] });
        // right-angle mark at the foot
        if (C.len(per) > 0.05 && Math.abs(k) > 0.02) {
          var u = C.mul(base, 1 / lbase), w = C.mul(per, 1 / C.len(per)), m = 0.28, q1 = s.toScreen(par[0] - u[0] * m * Math.sign(k), par[1] - u[1] * m * Math.sign(k)), q2 = s.toScreen(par[0] - u[0] * m * Math.sign(k) + w[0] * m, par[1] - u[1] * m * Math.sign(k) + w[1] * m), q3 = s.toScreen(par[0] + w[0] * m, par[1] + w[1] * m);
          ctx.save(); ctx.strokeStyle = t.ink2; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.lineTo(q3[0], q3[1]); ctx.stroke(); ctx.restore();
        }
        C.nameArrow(ctx, O, PA, 'a', t.accent, { side: -1, plate: t.plate, t: 0.85 }); C.nameArrow(ctx, O, PB, 'b', t.violet, { side: 1, plate: t.plate, t: 0.8 });
        C.text(ctx, 'along ' + nb, (O[0] + PP[0]) / 2 + 6, (O[1] + PP[1]) / 2 + 18, { size: 12.5, weight: 800, color: t.ok });
        C.text(ctx, 'across ' + nb, (PP[0] + PV[0]) / 2 + 40, (PP[1] + PV[1]) / 2, { size: 12.5, weight: 800, color: t.warn });
        out1(C.vstr(par, 2), 'scalar projection of ' + nv + ' on ' + nb + ' = ' + C.num(C.dot(v, base) / lbase, 2));
        out2(C.vstr(per, 2), nv + ' − (' + nv + '·' + nb + '/|' + nb + '|²) ' + nb);
        out3(C.num(C.dot(par, per), 3), 'along · across = 0: perpendicular');
      }
    } else {
      if (la > 0.01 && lb > 0.01) {
        var ua = C.mul(a, 1 / la), ub = C.mul(b, 1 / lb), sum = C.add(ua, ub), dif = C.sub(ua, ub), U1 = s.toScreen(ua[0], ua[1]), U2 = s.toScreen(ub[0], ub[1]), S = s.toScreen(sum[0], sum[1]);
        C.arrow(ctx, O, PA, t.accent, { width: 2.2, alpha: 0.5 }); C.arrow(ctx, O, PB, t.violet, { width: 2.2, alpha: 0.5 });
        C.poly(ctx, [O, U1, S, U2], t.warn, 0.14);
        C.line(ctx, U1[0], U1[1], S[0], S[1], t.ink3, 1, [4, 4]); C.line(ctx, U2[0], U2[1], S[0], S[1], t.ink3, 1, [4, 4]);
        C.arrow(ctx, O, U1, t.accent, { width: 3.4 }); C.arrow(ctx, O, U2, t.violet, { width: 3.4 });
        var far = C.mul(sum, 4 / (C.len(sum) || 1)), FF = s.toScreen(far[0], far[1]);
        C.line(ctx, O[0], O[1], FF[0], FF[1], t.warn, 1.4, [6, 5]); C.arrow(ctx, O, S, t.warn, { width: 3.6 });
        if (C.len(dif) > 0.01) { C.arrow(ctx, U2, U1, t.pos, { width: 2, dash: [5, 4] }); C.text(ctx, 'â − b̂', (U1[0] + U2[0]) / 2 + 18, (U1[1] + U2[1]) / 2 + 14, { size: 12, weight: 800, color: t.pos }); }
        C.vname(ctx, 'a', U1[0] + 12, U1[1] + 12, t.accent, { hat: true, plate: t.plate }); C.vname(ctx, 'b', U2[0] - 12, U2[1] - 12, t.violet, { hat: true, plate: t.plate });
        C.text(ctx, 'â + b̂', S[0] + 12, S[1] - 14, { size: 13, weight: 800, color: t.warn, align: 'left' });
        var ang1 = Math.acos(C.clamp(C.dot(ua, sum) / C.len(sum), -1, 1)) * 180 / Math.PI, ang2 = Math.acos(C.clamp(C.dot(ub, sum) / C.len(sum), -1, 1)) * 180 / Math.PI;
        out1(C.vstr(sum, 3), 'â + b̂: along the inner bisector');
        out2(C.num(ang1, 1) + '° and ' + C.num(ang2, 1) + '°', 'angle from a and from b: equal');
        out3(C.num(C.dot(sum, dif), 3), 'the two bisectors are perpendicular');
      }
    }
    C.knob(ctx, s, HA, t.accent); C.knob(ctx, s, HB, t.violet);
  });
}, { unitsWide: 12, aspect: 0.62, minHeight: 380, maxHeight: 500, hint: 'Drag the heads of a and b' });

/* ── Lesson 8 · Centres of a triangle: H, G and O on the Euler line ──────────────────────────────────────────── */
Sim.register('va-centres-lab', function (stage) {
  'use strict';
  var C = VA, show = { alt: true, bis: true, med: false, circ: true };
  var HA = C.snap(stage.handle({ x: -4.5, y: -2.5, radius: 12 }), 0.25), HB = C.snap(stage.handle({ x: 4.5, y: -2.5, radius: 12 }), 0.25), HC = C.snap(stage.handle({ x: -2, y: 3, radius: 12 }), 0.25);
  var outH = stage.readout('Orthocentre H'), outO = stage.readout('Circumcentre O'), outR = stage.readout('HG : GO');
  stage.toggle({ label: 'Altitudes', value: true, onChange: function (on) { show.alt = on; } });
  stage.toggle({ label: 'Perpendicular bisectors', value: true, onChange: function (on) { show.bis = on; } });
  stage.toggle({ label: 'Medians', value: false, onChange: function (on) { show.med = on; } });
  stage.toggle({ label: 'Circumcircle', value: true, onChange: function (on) { show.circ = on; } });
  function perp(v) { return [-v[1], v[0]]; }
  /** The whole line through p in direction d, drawn across the stage (the canvas clips it). */
  function longLine(ctx, s, p, d, color, lw, dash, alpha) {
    var L = C.len(d) || 1, k = 40 / L, P1 = s.toScreen(p[0] - d[0] * k, p[1] - d[1] * k), P2 = s.toScreen(p[0] + d[0] * k, p[1] + d[1] * k);
    C.line(ctx, P1[0], P1[1], P2[0], P2[1], color, lw, dash, alpha);
  }
  function mark(ctx, s, p, name, color, dx, dy) {
    var P = s.toScreen(p[0], p[1]); C.disc(ctx, P[0], P[1], 6.5, color);
    C.text(ctx, name, P[0] + (dx || 13), P[1] + (dy || -13), { size: 16, weight: 800, italic: true, math: true, color: color });
  }
  stage.draw(function (ctx, s) {
    var t = s.theme; s.grid(1);
    var a = [HA.x, HA.y], b = [HB.x, HB.y], c = [HC.x, HC.y], V = [a, b, c];
    var PA = s.toScreen(a[0], a[1]), PB = s.toScreen(b[0], b[1]), PC = s.toScreen(c[0], c[1]);
    var d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
    C.poly(ctx, [PA, PB, PC], t.accent, 0.08);
    [[PA, PB], [PB, PC], [PC, PA]].forEach(function (e) { C.line(ctx, e[0][0], e[0][1], e[1][0], e[1][1], t.ink, 2.2); });
    ['A', 'B', 'C'].forEach(function (nm, i) {
      var g0 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3], out = C.sub(V[i], g0), L = C.len(out) || 1, q = s.toScreen(V[i][0] + out[0] / L * 0.55, V[i][1] + out[1] / L * 0.55);
      C.text(ctx, nm, q[0], q[1], { size: 16, weight: 700, italic: true, math: true, color: t.ink });
    });
    if (Math.abs(d) < 1e-6) {
      outH('—', 'the three corners are on one line'); outO('—', 'no circle passes through them'); outR('—', '');
    } else {
      var sq = V.map(function (v) { return v[0] * v[0] + v[1] * v[1]; });
      var O = [(sq[0] * (b[1] - c[1]) + sq[1] * (c[1] - a[1]) + sq[2] * (a[1] - b[1])) / d, (sq[0] * (c[0] - b[0]) + sq[1] * (a[0] - c[0]) + sq[2] * (b[0] - a[0])) / d];
      var G = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
      var H = [a[0] + b[0] + c[0] - 2 * O[0], a[1] + b[1] + c[1] - 2 * O[1]];
      var R = C.len(C.sub(a, O)), PO = s.toScreen(O[0], O[1]);
      if (show.circ) { ctx.save(); ctx.strokeStyle = t.ok; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(PO[0], PO[1], R * s.scale, 0, 7); ctx.stroke(); ctx.restore(); }
      for (var i = 0; i < 3; i++) {
        var p = V[i], q = V[(i + 1) % 3], r = V[(i + 2) % 3], mid = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2];
        if (show.alt) longLine(ctx, s, p, perp(C.sub(r, q)), t.violet, 1.3, [6, 5], 0.85);
        if (show.bis) longLine(ctx, s, mid, perp(C.sub(r, q)), t.ok, 1.2, [3, 4], 0.8);
        if (show.med) { var M = s.toScreen(mid[0], mid[1]), P = s.toScreen(p[0], p[1]); C.line(ctx, P[0], P[1], M[0], M[1], t.accent, 1.3, [6, 4], 0.9); C.disc(ctx, M[0], M[1], 3, t.accent); }
      }
      var HO = C.sub(O, H), equi = C.len(HO) < 1e-6;
      if (!equi) longLine(ctx, s, H, HO, t.warn, 2.4, null, 0.9);
      mark(ctx, s, H, 'H', t.violet, -14, -12); mark(ctx, s, O, 'O', t.ok, 14, 14); mark(ctx, s, G, 'G', t.warn, 14, -12);
      var hg = C.len(C.sub(G, H)), go = C.len(C.sub(O, G));
      outH('(' + C.num(H[0]) + ', ' + C.num(H[1]) + ')', 'h = a + b + c − 2o');
      outO('(' + C.num(O[0]) + ', ' + C.num(O[1]) + ')', 'R = ' + C.num(R));
      outR(equi ? 'all one point' : C.num(hg / go, 3) + ' : 1', equi ? 'equilateral: no Euler line' : 'HG = ' + C.num(hg) + ', GO = ' + C.num(go));
    }
    C.knob(ctx, s, HA, t.accent); C.knob(ctx, s, HB, t.accent); C.knob(ctx, s, HC, t.accent);
  });
}, { unitsWide: 13, aspect: 0.66, minHeight: 400, maxHeight: 540, hint: 'Drag A, B and C' });

/* ── Lesson 9 · The cross product in 3D ───────────────────────────────────────────────────────────────────── */
Sim.register('va-cross-lab', function (stage) {
  'use strict';
  var C = VA, la = 2, lb = 1.5, th = 60, tilt = 0, swap = false, curl = true, spin = false, view = { yaw: 0.75, pitch: 0.62 }, yawSl, last = 0;
  var outA = stage.readout('|a × b|'), outV = stage.readout('The cross product'), outC = stage.readout('a and b');
  stage.slider({ label: '|a|', min: 0.5, max: 2.5, step: 0.5, value: la, format: function (v) { return C.num(v, 1); }, onInput: function (v) { la = v; } });
  stage.slider({ label: '|b|', min: 0.5, max: 2.5, step: 0.5, value: lb, format: function (v) { return C.num(v, 1); }, onInput: function (v) { lb = v; } });
  stage.slider({ label: 'θ', min: 0, max: 180, step: 5, value: th, format: function (v) { return v + '°'; }, onInput: function (v) { th = v; } });
  stage.slider({ label: 'Tilt the plane', min: 0, max: 90, step: 5, value: tilt, format: function (v) { return v + '°'; }, onInput: function (v) { tilt = v; } });
  yawSl = stage.slider({ label: 'Turn the view', min: -180, max: 180, step: 1, value: Math.round(view.yaw * 180 / Math.PI), format: function (v) { return v + '°'; }, onInput: function (v) { view.yaw = v * Math.PI / 180; } });
  stage.button({ label: 'Swap the order', onClick: function () { swap = !swap; C.fx('toggle', swap); } });
  stage.toggle({ label: 'Right-hand curl', value: true, onChange: function (on) { curl = on; } });
  stage.toggle({ label: 'Slow spin', value: false, onChange: function (on) { spin = on; stage.setAnimating(on || curl); } });
  stage.setAnimating(true);
  C.orbit(stage, view, function () { yawSl.set(Math.round(((view.yaw * 180 / Math.PI + 540) % 360) - 180)); });
  stage.draw(function (ctx, s) {
    var t = s.theme, dt = last ? Math.min(0.05, s.time - last) : 0; last = s.time;
    if (spin && C.motion()) { view.yaw += dt * 0.25; yawSl.set(Math.round(((view.yaw * 180 / Math.PI + 540) % 360) - 180)); }
    var r = th * Math.PI / 180, f = tilt * Math.PI / 180;
    var a = [la, 0, 0], b = [lb * Math.cos(r), lb * Math.sin(r) * Math.cos(f), lb * Math.sin(r) * Math.sin(f)];
    var u = swap ? b : a, v = swap ? a : b, n = C.cross(u, v), area = C.len(n);
    var sc = Math.min(s.w, s.h * 1.45) / (s.w < 520 ? 7.6 : 9.5), P = C.cam(view, sc, s.w * 0.44, s.h * 0.62), O = P(0, 0, 0);
    C.axes3(ctx, P, t, 3, 0.5);
    // the parallelogram on a and b
    var A = P(a), B = P(b), S = P(C.add(a, b));
    C.poly(ctx, [O, A, S, B], t.accent, 0.16); C.line(ctx, A[0], A[1], S[0], S[1], t.accent, 1, [4, 4], 0.7); C.line(ctx, B[0], B[1], S[0], S[1], t.violet, 1, [4, 4], 0.7);
    C.text(ctx, 'area ' + C.num(area, 2), (O[0] + S[0]) / 2, (O[1] + S[1]) / 2 + 4, { size: 12, weight: 800, color: t.ink2 });
    // the right-hand curl: from the first vector towards the second, round the normal
    if (curl && area > 0.01) {
      var e1 = C.mul(u, 1 / C.len(u)), nn = C.mul(n, 1 / area), e2 = C.cross(nn, e1), ang = Math.acos(C.clamp(C.dot(u, v) / (C.len(u) * C.len(v)), -1, 1));
      var rad = 0.55, ph = C.motion() ? (s.time * 0.6) % 1 : 0.5;
      ctx.save(); ctx.strokeStyle = t.warn; ctx.lineWidth = 2.2; ctx.beginPath();
      for (var k = 0; k <= 30; k++) { var q = P(C.add(C.mul(e1, rad * Math.cos(ang * k / 30)), C.mul(e2, rad * Math.sin(ang * k / 30)))); if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
      ctx.stroke(); ctx.restore();
      var tip = P(C.add(C.mul(e1, rad * Math.cos(ang * ph)), C.mul(e2, rad * Math.sin(ang * ph)))); C.disc(ctx, tip[0], tip[1], 4.5, t.warn);
    }
    C.arrow(ctx, O, A, t.accent, { width: 3.2 }); C.arrow(ctx, O, B, t.violet, { width: 3.2 });
    C.nameArrow(ctx, O, A, 'a', t.accent, { side: 1, plate: t.plate, t: 0.75 }); C.nameArrow(ctx, O, B, 'b', t.violet, { side: -1, plate: t.plate, t: 0.75 });
    if (area > 0.01) {
      var N = P(n); C.arrow(ctx, O, N, t.warn, { width: 3.8 });
      C.text(ctx, swap ? 'b × a' : 'a × b', N[0] + 10, N[1] - 10, { size: 14, weight: 800, color: t.warn, align: 'left' });
    } else C.text(ctx, 'a × b = 0 (parallel vectors)', O[0], O[1] - 30, { size: 13, weight: 800, color: t.warn });
    outA(C.num(area, 2), '|a||b| sin θ = the area');
    outV(C.vstr(n, 2), swap ? 'swapped: the same length, the opposite direction' : 'perpendicular to both a and b');
    outC(C.vstr(a, 2) + ';  ' + C.vstr(b, 2), 'both dotted with a × b: ' + C.num(C.dot(a, C.cross(a, b)), 3) + ', ' + C.num(C.dot(b, C.cross(a, b)), 3));
  });
}, { unitsWide: 10, aspect: 0.7, minHeight: 430, maxHeight: 560, hint: 'Drag the empty space to turn the view' });

/* ── Lesson 11 · The box product ───────────────────────────────────────────────────────────────────────────── */
Sim.register('va-box-lab', function (stage) {
  'use strict';
  var C = VA, BASES = [[[3, 0, 0], [1, 2.5, 0]], [[2.5, 0, 0], [0, 2.5, 0]], [[3, -0.5, 0], [-1, 2, 0]]], base = 0, lean = 0.8, hgt = 2, side = 0.5, tet = false, spin = false;
  var view = { yaw: 0.7, pitch: 0.4 }, yawSl, last = 0;
  var outB = stage.readout('Base area |a × b|'), outH = stage.readout('Height of c'), outV = stage.readout('[a b c]');
  stage.slider({ label: 'c: lean', min: -2, max: 2, step: 0.25, value: lean, format: function (v) { return C.num(v, 2); }, onInput: function (v) { lean = v; } });
  stage.slider({ label: 'c: height', min: -2.5, max: 2.5, step: 0.25, value: hgt, format: function (v) { return C.num(v, 2); }, onInput: function (v) { hgt = v; } });
  yawSl = stage.slider({ label: 'Turn the view', min: -180, max: 180, step: 1, value: Math.round(view.yaw * 180 / Math.PI), format: function (v) { return v + '°'; }, onInput: function (v) { view.yaw = v * Math.PI / 180; } });
  stage.button({ label: 'Another base', onClick: function () { base = (base + 1) % BASES.length; } });
  stage.toggle({ label: 'Tetrahedron inside', value: false, onChange: function (on) { tet = on; } });
  stage.toggle({ label: 'Slow spin', value: false, onChange: function (on) { spin = on; stage.setAnimating(on); } });
  C.orbit(stage, view, function () { yawSl.set(Math.round(((view.yaw * 180 / Math.PI + 540) % 360) - 180)); });
  stage.draw(function (ctx, s) {
    var t = s.theme, dt = last ? Math.min(0.05, s.time - last) : 0; last = s.time;
    if (spin && C.motion()) { view.yaw += dt * 0.25; yawSl.set(Math.round(((view.yaw * 180 / Math.PI + 540) % 360) - 180)); }
    var a = BASES[base][0], b = BASES[base][1], c = [lean, side, hgt], n = C.cross(a, b), area = C.len(n), V = C.det3(a, b, c), h = V / area;
    var sc = Math.min(s.w, s.h * 1.45) / (s.w < 520 ? 8.0 : 10), P = C.cam(view, sc, s.w * 0.42, s.h * 0.62), O = P(0, 0, 0);
    C.axes3(ctx, P, t, 3.2, 0.4);
    var vt = {}; for (var k = 0; k < 8; k++) vt[k] = C.add(C.add(k & 1 ? a : [0, 0, 0], k & 2 ? b : [0, 0, 0]), k & 4 ? c : [0, 0, 0]);
    var flat = Math.abs(hgt) < 1e-9;
    C.poly(ctx, [P(vt[0]), P(vt[1]), P(vt[3]), P(vt[2])], t.accent, 0.2);
    if (!flat) {
      C.poly(ctx, [P(vt[4]), P(vt[5]), P(vt[7]), P(vt[6])], V > 0 ? t.ok : t.pos, 0.12);
      for (k = 0; k < 8; k++) for (var i = 0; i < 3; i++) if (!(k >> i & 1)) { var m = k | 1 << i, p = P(vt[k]), q = P(vt[m]); C.line(ctx, p[0], p[1], q[0], q[1], t.ink2, 1.3, (k === 0 || m === 0) ? null : [5, 4], 0.8); }
      // the height: drop from the top of c straight down to the base plane
      var foot = [c[0], c[1], 0], F = P(foot), Ct = P(c); C.line(ctx, Ct[0], Ct[1], F[0], F[1], t.warn, 1.8, [4, 4]);
      C.text(ctx, 'h = ' + C.num(Math.abs(h), 2), (Ct[0] + F[0]) / 2 + 30, (Ct[1] + F[1]) / 2, { size: 12, weight: 800, color: t.warn });
    } else C.text(ctx, 'flat: a, b, c are coplanar, so the volume is 0', s.w / 2, 30, { size: 13, weight: 800, color: t.warn });
    if (tet && !flat) { var T0 = P(0, 0, 0), T1 = P(a), T2 = P(b), T3 = P(c); C.poly(ctx, [T1, T2, T3], t.violet, 0.28); C.poly(ctx, [T0, T1, T3], t.violet, 0.16); C.line(ctx, T1[0], T1[1], T2[0], T2[1], t.violet, 2); C.line(ctx, T2[0], T2[1], T3[0], T3[1], t.violet, 2); C.line(ctx, T3[0], T3[1], T1[0], T1[1], t.violet, 2); }
    var A = P(a), B = P(b), Cc = P(c);
    C.arrow(ctx, O, A, t.accent, { width: 3.2 }); C.arrow(ctx, O, B, t.accent, { width: 3.2 }); C.arrow(ctx, O, Cc, t.violet, { width: 3.2 });
    C.nameArrow(ctx, O, A, 'a', t.accent, { side: 1, plate: t.plate, t: 0.8 }); C.nameArrow(ctx, O, B, 'b', t.accent, { side: -1, plate: t.plate, t: 0.8 }); C.nameArrow(ctx, O, Cc, 'c', t.violet, { side: 1, plate: t.plate, t: 0.8 });
    outB(C.num(area, 2), 'a = ' + C.vstr(a, 2) + ', b = ' + C.vstr(b, 2));
    outH(C.num(h, 2), 'only the height of c counts');
    outV(C.num(V, 2), flat ? 'zero: coplanar' : (V > 0 ? 'right-handed' : 'left-handed') + (tet ? ' · tetrahedron ' + C.num(Math.abs(V) / 6, 3) : ' · volume ' + C.num(Math.abs(V), 2)));
  });
}, { unitsWide: 10, aspect: 0.7, minHeight: 430, maxHeight: 560, hint: 'Drag the empty space to turn the view' });

/* ── Lesson 12 · a × (b × c) lands in the plane of b and c ────────────────────────────────────────────────── */
Sim.register('va-bac-lab', function (stage) {
  'use strict';
  var C = VA, az = 200, el = 35, la = 1.2, which = 'a(bc)', view = { yaw: 0.65, pitch: 0.45 }, yawSl;
  var b = [2, 0, 0], c = [0.7, 1.8, 0];
  var outR = stage.readout('Result'), outK = stage.readout('As (a·c)b − (a·b)c'), outP = stage.readout('Check');
  stage.slider({ label: 'a: direction', min: 0, max: 360, step: 5, value: az, format: function (v) { return v + '°'; }, onInput: function (v) { az = v; } });
  stage.slider({ label: 'a: elevation', min: -80, max: 80, step: 5, value: el, format: function (v) { return v + '°'; }, onInput: function (v) { el = v; } });
  stage.slider({ label: '|a|', min: 0.5, max: 2, step: 0.1, value: la, format: function (v) { return C.num(v, 1); }, onInput: function (v) { la = v; } });
  yawSl = stage.slider({ label: 'Turn the view', min: -180, max: 180, step: 1, value: Math.round(view.yaw * 180 / Math.PI), format: function (v) { return v + '°'; }, onInput: function (v) { view.yaw = v * Math.PI / 180; } });
  var b1 = stage.toggle({ label: 'a × (b × c)', value: true, onChange: function () { which = 'a(bc)'; b1.setAttribute('aria-pressed', 'true'); b2.setAttribute('aria-pressed', 'false'); } });
  var b2 = stage.toggle({ label: '(a × b) × c', value: false, onChange: function () { which = '(ab)c'; b2.setAttribute('aria-pressed', 'true'); b1.setAttribute('aria-pressed', 'false'); } });
  C.orbit(stage, view, function () { yawSl.set(Math.round(((view.yaw * 180 / Math.PI + 540) % 360) - 180)); });
  stage.draw(function (ctx, s) {
    var t = s.theme, r1 = az * Math.PI / 180, r2 = el * Math.PI / 180;
    var a = [la * Math.cos(r2) * Math.cos(r1), la * Math.cos(r2) * Math.sin(r1), la * Math.sin(r2)];
    var sc = Math.min(s.w, s.h * 1.45) / (s.w < 520 ? 7.2 : 9), P = C.cam(view, sc, s.w * 0.45, s.h * 0.58), O = P(0, 0, 0);
    var res, k1, k2, v1, v2, n1, n2, plane, inner;
    if (which === 'a(bc)') { inner = C.cross(b, c); res = C.cross(a, inner); k1 = C.dot(a, c); k2 = -C.dot(a, b); v1 = b; v2 = c; n1 = 'b'; n2 = 'c'; plane = [b, c]; }
    else { inner = C.cross(a, b); res = C.cross(inner, c); k1 = C.dot(a, c); k2 = -C.dot(b, c); v1 = b; v2 = a; n1 = 'b'; n2 = 'a'; plane = [a, b]; }
    // the plane that the answer must lie in
    var p0 = plane[0], p1 = plane[1], ext = 1.35, corners = [C.add(C.mul(p0, -ext), C.mul(p1, -ext)), C.add(C.mul(p0, ext), C.mul(p1, -ext)), C.add(C.mul(p0, ext), C.mul(p1, ext)), C.add(C.mul(p0, -ext), C.mul(p1, ext))].map(function (q) { return P(q); });
    C.poly(ctx, corners, t.accent, 0.1);
    C.text(ctx, 'plane of ' + (which === 'a(bc)' ? 'b and c' : 'a and b'), corners[1][0], corners[1][1] + 14, { size: 11.5, weight: 700, color: t.accent });
    // the inner cross product, standing up out of its plane
    var I = P(inner); C.arrow(ctx, O, I, t.ink3, { width: 2, dash: [5, 4] });
    C.text(ctx, which === 'a(bc)' ? 'b × c' : 'a × b', I[0] + 8, I[1] - 8, { size: 12, weight: 700, color: t.ink3, align: 'left' });
    var B = P(b), Cc = P(c), A = P(a);
    C.arrow(ctx, O, B, t.accent, { width: 3 }); C.arrow(ctx, O, Cc, t.accent, { width: 3 }); C.arrow(ctx, O, A, t.violet, { width: 3 });
    C.nameArrow(ctx, O, B, 'b', t.accent, { side: 1, plate: t.plate, t: 0.85 }); C.nameArrow(ctx, O, Cc, 'c', t.accent, { side: -1, plate: t.plate, t: 0.85 }); C.nameArrow(ctx, O, A, 'a', t.violet, { side: 1, plate: t.plate, t: 0.85 });
    // the decomposition: k1·v1 then k2·v2, head to tail
    var Q1 = P(C.mul(v1, k1)), R = P(res);
    C.arrow(ctx, O, Q1, t.ok, { width: 2, dash: [6, 4], alpha: 0.9 }); C.arrow(ctx, Q1, R, t.ok, { width: 2, dash: [6, 4], alpha: 0.9 });
    C.arrow(ctx, O, R, t.warn, { width: 4 }); C.disc(ctx, R[0], R[1], 4, t.warn);
    C.text(ctx, which === 'a(bc)' ? 'a × (b × c)' : '(a × b) × c', R[0] + 10, R[1] + 16, { size: 13, weight: 800, color: t.warn, align: 'left' });
    var pn = C.cross(plane[0], plane[1]);
    outR(C.vstr(res, 2), 'drawn in orange');
    outK('(' + C.num(k1, 2) + ')' + n1 + ' + (' + C.num(k2, 2) + ')' + n2, which === 'a(bc)' ? 'a·c = ' + C.num(k1, 2) + ', a·b = ' + C.num(-k2, 2) : 'a·c = ' + C.num(k1, 2) + ', b·c = ' + C.num(-k2, 2));
    outP(C.num(C.dot(res, pn), 3), 'result · normal = 0: in the plane');
  });
}, { unitsWide: 10, aspect: 0.7, minHeight: 430, maxHeight: 560, hint: 'Drag the empty space to turn the view' });

/* ── Lesson 14 · Fjord Run ────────────────────────────────────────────────────────────────────────────────── */
Sim.register('va-run-lab', function (stage) {
  'use strict';
  var C = VA, ROUND = 10, TIME = 25, KEY = 'jee-prep:va-run-best';
  var queue = [], card = null, order = [], picked = -1, cardAt = 0, score = 0, streak = 0, best = 0, seen = 0, playing = false, ended = false, timer = 0, missedTypes = [], pos = 0, shown = 0;
  try { best = +(localStorage.getItem(KEY) || 0) || 0; } catch (e) { best = 0; }
  function rnd(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  function rv(lo, hi, nz) { var v; do { v = [rnd(lo, hi), rnd(lo, hi), rnd(lo, hi)]; } while (nz && !v[0] && !v[1] && !v[2]); return v; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  var V = C.vstr, N = function (v) { return C.num(v, 3); };
  var QUAD = [[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [4, 4, 7, 9], [2, 6, 9, 11], [6, 6, 7, 11], [3, 4, 12, 13], [2, 10, 11, 15]];
  function quad() { var q = pick(QUAD), v = shuffle([q[0], q[1], q[2]]).map(function (c) { return Math.random() < 0.5 ? -c : c; }); return { v: v, n: q[3] }; }
  function frac(p, q) { if (q < 0) { p = -p; q = -q; } var g = function (x, y) { return y ? g(y, x % y) : Math.abs(x); }, d = g(p, q) || 1; p /= d; q /= d; return q === 1 ? C.num(p, 0) : (p < 0 ? '−' : '') + Math.abs(p) + '/' + q; }
  /** "2i + λj − 3k": a vector with an unknown λ in the middle. */
  function lin(c1, c3) { var s = (c1 ? (c1 === 1 ? '' : c1 === -1 ? '−' : C.num(c1, 0)) + 'i + ' : '') + 'λj'; if (c3) s += (c3 < 0 ? ' − ' : ' + ') + (Math.abs(c3) === 1 ? '' : Math.abs(c3)) + 'k'; return s; }
  /** Three different options: the right one first; a clashing slip is replaced by a nearby wrong value. */
  function three(r, w1, w2, alt) { var o = [r]; [w1, w2].concat(alt || []).forEach(function (w) { if (o.length < 3 && o.indexOf(w) < 0) o.push(w); }); var k = 1; while (o.length < 3) { var x = isNaN(+String(r).replace('−', '-')) ? r + ' ' + k : C.num(+String(r).replace('−', '-') + k, 3); if (o.indexOf(x) < 0) o.push(x); k = k > 0 ? -k : -k + 1; } return o; }
  /* Each maker returns [question, prompt, [right, wrong, wrong], why]. Wrong answers are the usual slips. */
  var MAKE = {
    dot: function () { var a = rv(-4, 4, 1), b = rv(-4, 4, 1), d = C.dot(a, b), w1 = d - 2 * a[2] * b[2], w2 = d - 2 * a[1] * b[1]; return ['a = ' + V(a) + ',  b = ' + V(b), 'a · b = ?', three(N(d), N(w1), N(w2), [N(d + 3), N(d - 2)]), '(' + C.num(a[0] * b[0], 0) + ') + (' + C.num(a[1] * b[1], 0) + ') + (' + C.num(a[2] * b[2], 0) + ') = ' + C.num(d, 0) + '. Multiply matching components, then add.']; },
    mag: function () { var q = quad(), s1 = Math.abs(q.v[0]) + Math.abs(q.v[1]) + Math.abs(q.v[2]); return ['a = ' + V(q.v), '|a| = ?', three(String(q.n), String(s1), String(q.n + 1), [String(q.n - 1)]), '√(' + q.v[0] * q.v[0] + ' + ' + q.v[1] * q.v[1] + ' + ' + q.v[2] * q.v[2] + ') = √' + q.n * q.n + ' = ' + q.n + '.']; },
    cross: function () { var a, b, c; do { a = rv(-3, 3, 1); b = rv(-3, 3, 1); c = C.cross(a, b); } while (!c[0] || !c[1] || !c[2]); return ['a = ' + V(a) + ',  b = ' + V(b), 'a × b = ?', three(V(c), V(C.mul(c, -1)), V([c[0], -c[1], c[2]])), 'i(' + C.num(a[1] * b[2], 0) + ' − (' + C.num(a[2] * b[1], 0) + ')) − j(' + C.num(a[0] * b[2], 0) + ' − (' + C.num(a[2] * b[0], 0) + ')) + k(' + C.num(a[0] * b[1], 0) + ' − (' + C.num(a[1] * b[0], 0) + ')) = ' + V(c) + '. Watch the minus in front of j.']; },
    perp: function () { var a = [rnd(-4, 4), rnd(1, 4) * (Math.random() < 0.5 ? -1 : 1), Math.random() < 0.5 ? 1 : -1], lam = rnd(-4, 4), b1 = rnd(-4, 4), b3 = -(a[0] * b1 + a[1] * lam) / a[2], k0 = a[0] * b1 + a[2] * b3; return ['a = ' + V(a) + ',  b = ' + lin(b1, b3), 'a ⟂ b when λ = ?', three(N(lam), N(-lam), N(lam + 1), [N(lam - 1), N(lam + 2)]), 'a·b = ' + (k0 ? C.num(k0, 0) + (a[1] < 0 ? ' − ' : ' + ') + (Math.abs(a[1]) === 1 ? '' : Math.abs(a[1])) : (a[1] === 1 ? '' : a[1] === -1 ? '−' : C.num(a[1], 0))) + 'λ = 0, so λ = ' + C.num(lam, 0) + '.']; },
    box: function () { var a, b, c, d; do { a = rv(-2, 2, 1); b = rv(-2, 2, 1); c = rv(-2, 2, 1); d = C.det3(a, b, c); } while (!d); return ['a = ' + V(a) + ',  b = ' + V(b) + ',  c = ' + V(c), '[a b c] = ?', three(N(d), N(-d), N(d + (Math.random() < 0.5 ? 2 : -2)), [N(d + 4)]), 'The determinant with rows a, b, c is ' + C.num(d, 0) + '. Swapping two rows would flip the sign.']; },
    area: function () { var a, b, c, L2, n; do { a = rv(-3, 3, 1); b = rv(-3, 3, 1); c = C.cross(a, b); L2 = C.dot(c, c); n = Math.round(Math.sqrt(L2)); } while (!L2 || n * n !== L2); return ['Triangle with sides AB = ' + V(a) + ',  AC = ' + V(b), 'Its area = ?', [frac(n, 2), String(n), frac(n, 4)], 'AB × AC = ' + V(c) + ', of length ' + n + '. A triangle is half the parallelogram: ' + frac(n, 2) + '.']; },
    proj: function () { var q = quad(), a, d; do { a = rv(-4, 4, 1); d = C.dot(a, q.v); } while (!d); return ['a = ' + V(a) + ',  b = ' + V(q.v), 'Projection of a on b (a number) = ?', three(frac(d, q.n), C.num(d, 0), frac(d, q.n * q.n)), 'a·b/|b| = ' + C.num(d, 0) + '/' + q.n + '. Divide by the length of the vector you project on.']; },
    dc: function () { var q = quad(), v = q.v, n = q.n, f = function (x) { return frac(x, n); }; return ['a = ' + V(v), 'Direction cosines of a = ?', three('(' + v.map(f).join(', ') + ')', '(' + v.map(function (x) { return frac(x, n * n); }).join(', ') + ')', '(' + [v[1], v[0], v[2]].map(f).join(', ') + ')', ['(' + [-v[0], v[1], v[2]].map(f).join(', ') + ')']), 'Each component divided by |a| = ' + n + '. Check: their squares add to 1.']; },
    coll: function () { var a = [rnd(1, 4), rnd(-4, 4), rnd(1, 3)], k = pick([2, 3, -2, -1]), lam = k * a[1]; return ['a = ' + V(a) + ',  b = ' + lin(k * a[0], k * a[2]), 'a ∥ b when λ = ?', three(N(lam), N(a[1]), N(-lam), [N(lam + 1), N(lam - 2)]), 'b = ' + (k === -1 ? '−' : C.num(k, 0)) + 'a: every component is ' + C.num(k, 0) + ' times a’s, so λ = ' + C.num(k, 0) + ' × (' + C.num(a[1], 0) + ') = ' + C.num(lam, 0) + '.']; },
    fact: function () {
      return pick([
        ['', 'i × k = ?', ['−j', 'j', '0'], 'Going round i → j → k is +; k × i = j, so i × k = −j.'],
        ['', 'j × j = ?', ['the zero vector', '1', 'j'], 'Any vector crossed with itself: sin 0 = 0.'],
        ['', 'k · (i × j) = ?', ['1', '0', '−1'], 'i × j = k and k · k = 1. That is [i j k] = 1.'],
        ['', 'a · (a × b) = ?', ['0', '|a|²|b|', '|a × b|'], 'a × b is perpendicular to a.'],
        ['Non-zero vectors a, b with a · b = 0:', 'Then', ['a ⟂ b', 'a ∥ b', 'a = −b'], 'cos θ = 0, so θ = 90°.'],
        ['', '|a × b|² + (a · b)² = ?', ['|a|²|b|²', '|a + b|²', '0'], 'sin²θ + cos²θ = 1, times |a|²|b|². Lagrange’s identity.'],
        ['[a b c] = 0 means', 'a, b, c are', ['coplanar', 'mutually perpendicular', 'unit vectors'], 'The box has no volume, so it is flat.'],
        ['', 'a × (b × c) = ?', ['(a·c)b − (a·b)c', '(a·b)c − (a·c)b', '(a × b) × c'], 'BAC − CAB: the outer vector dots the far one first.'],
        ['', 'b × a = ?', ['−(a × b)', 'a × b', '0'], 'Swapping the order flips the direction.'],
        ['â, b̂ unit vectors:', 'Angle between â + b̂ and â − b̂ = ?', ['90°', '0°', '45°'], '(â + b̂)·(â − b̂) = 1 − 1 = 0.'],
        ['Triangle on vectors a and b:', 'Area = ?', ['½|a × b|', '|a × b|', '½ a · b'], 'Half of the parallelogram.'],
        ['Tetrahedron on edges a, b, c:', 'Volume = ?', ['⅙|[a b c]|', '⅓|[a b c]|', '|[a b c]|'], 'One sixth of the box.'],
        ['Direction angles α, β, γ:', 'cos²α + cos²β + cos²γ = ?', ['1', '2', '0'], 'l² + m² + n² = 1. (And sin² terms add to 2.)'],
        ['P divides AB internally in m : n.', 'p = ?', ['(m b + n a)/(m + n)', '(m a + n b)/(m + n)', '(m b − n a)/(m − n)'], 'The weight m goes with the far end B.'],
        ['', 'Unit vector along a = ?', ['a / |a|', '|a| a', 'a / |a|²'], 'Divide by the length.'],
        ['', '[i j k] = ?', ['1', '0', '−1'], 'The unit cube, right-handed.'],
      ]);
    },
  };
  var TYPES = ['dot', 'mag', 'cross', 'perp', 'box', 'area', 'proj', 'dc', 'coll', 'fact', 'fact'];
  function make(type) { var c = MAKE[type](); c.type = type; return c; }
  stage.make = make; stage.types = Object.keys(MAKE); // used by tools/verify_answers.py's lab check
  var outS = stage.readout('Score'), outK = stage.readout('Streak'), outB = stage.readout('Best');
  var startBtn = stage.button({ label: 'Start a run', onClick: begin });
  var opts = [0, 1, 2].map(function (i) { var b = stage.button({ label: '—', onClick: function () { answer(i); } }); b.disabled = true; return b; });
  function begin() {
    var types = shuffle(TYPES.slice()).slice(0, ROUND); queue = types.map(make);
    score = 0; streak = 0; seen = 0; missedTypes = []; playing = true; ended = false; pos = 0; shown = 0;
    startBtn.textContent = 'Restart'; next(); clearInterval(timer); timer = setInterval(tick, 100); stage.setAnimating(true);
  }
  function next() {
    if (!queue.length) { finish(); return; }
    card = queue.shift(); order = shuffle([0, 1, 2]); picked = -1; cardAt = performance.now(); seen++;
    opts.forEach(function (b, i) { b.textContent = (i + 1) + '. ' + card[2][order[i]]; b.disabled = false; b.removeAttribute('aria-pressed'); });
    stage.invalidate();
  }
  function answer(i) {
    if (!playing || picked !== -1) return;
    picked = i < 0 ? -2 : i; var right = i >= 0 && order[i] === 0;
    opts.forEach(function (b, j) { b.disabled = true; if (order[j] === 0) b.setAttribute('aria-pressed', 'true'); });
    if (right) { streak++; pos++; score += 10 + Math.min(streak, 5) * 2 + Math.max(0, Math.round(TIME - (performance.now() - cardAt) / 1000)); C.fx('correct', streak); }
    else { streak = 0; C.fx('wrong'); if (missedTypes.length < 4) { missedTypes.push(card.type); queue.splice(Math.min(queue.length, 2), 0, make(card.type)); } }
    setTimeout(function () { if (playing) next(); }, right ? 1300 : 4200);
    stage.invalidate();
  }
  function tick() { if (!playing) return; if (picked === -1 && (performance.now() - cardAt) / 1000 > TIME) answer(-1); stage.invalidate(); }
  function finish() {
    playing = false; ended = true; clearInterval(timer); timer = 0; card = null;
    if (score > best) { best = score; try { localStorage.setItem(KEY, String(best)); } catch (e) { /* memory only */ } }
    opts.forEach(function (b) { b.disabled = true; b.textContent = '—'; b.removeAttribute('aria-pressed'); });
    C.fx('complete'); setTimeout(function () { stage.setAnimating(false); }, 2500); stage.invalidate();
  }
  stage.canvas.addEventListener('keydown', function (e) { if (/^[123]$/.test(e.key)) { e.preventDefault(); answer(+e.key - 1); } });
  stage.draw(function (ctx, s) {
    var t = s.theme, cx = s.w / 2, W = Math.min(s.w - 40, 640), top = 18, bandH = Math.min(96, s.h * 0.27);
    outS(String(score), playing ? 'question ' + seen + ' of ' + (seen + queue.length) : ''); outK(String(streak), streak >= 3 ? 'flying' : ''); outB(String(best), 'kept on this device');
    // the fjord: hills, water, ten buoys and the boat
    ctx.save(); ctx.fillStyle = t.violet; ctx.globalAlpha = 0.16; ctx.beginPath(); ctx.moveTo(12, top + bandH * 0.55);
    for (var x = 12; x <= s.w - 12; x += 8) ctx.lineTo(x, top + bandH * (0.18 + 0.2 * Math.sin(x / 61) + 0.1 * Math.sin(x / 23 + 1)));
    ctx.lineTo(s.w - 12, top + bandH * 0.6); ctx.lineTo(12, top + bandH * 0.6); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.save(); ctx.fillStyle = t.accent; ctx.globalAlpha = 0.14; C.rrect(ctx, 12, top + bandH * 0.58, s.w - 24, bandH * 0.42, 10); ctx.fill(); ctx.restore();
    var n = ROUND, x0 = 40, x1 = s.w - 40, wy = top + bandH * 0.79;
    for (var k = 0; k <= n; k++) { var bx = x0 + (x1 - x0) * k / n; C.disc(ctx, bx, wy, k === n ? 6 : 4, k === n ? t.warn : t.ink3, k < pos ? 0.35 : 0.9); }
    shown += (Math.min(pos, n) - shown) * 0.08; if (Math.abs(shown - pos) < 0.002) shown = Math.min(pos, n);
    // a small sailing boat that rocks gently on the water and sails on one buoy per right answer
    var bob = C.motion() ? Math.sin(s.time * 2.2) * 1.6 : 0, dx = x0 + (x1 - x0) * shown / n, by = wy - 9 + bob;
    ctx.save(); ctx.translate(dx, by); ctx.rotate(C.motion() ? Math.sin(s.time * 1.7) * 0.05 : 0);
    ctx.fillStyle = t.ink; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.lineTo(9, 7); ctx.lineTo(-9, 7); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = t.ink; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -24); ctx.stroke();
    ctx.fillStyle = t.accent; ctx.beginPath(); ctx.moveTo(1.5, -23); ctx.lineTo(1.5, -3); ctx.lineTo(14, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = t.violet; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(-1.5, -20); ctx.lineTo(-1.5, -3); ctx.lineTo(-11, -3); ctx.closePath(); ctx.fill();
    ctx.restore();
    var y = top + bandH + 22;
    if (!card) {
      C.text(ctx, ended ? 'Run over: ' + score + ' points, ' + pos + ' of ' + ROUND + ' buoys' : 'Fjord Run', cx, y + 8, { size: 22, weight: 800, color: t.accent });
      C.wrap(ctx, ended ? (missedTypes.length ? 'The kinds you missed came back with new numbers. Every run deals new questions: try another one tomorrow, and the formulas will stay with you.' : 'A clean run. Every run deals new numbers: come back tomorrow and beat your best.') : ROUND + ' quick calculations with fresh numbers every time, ' + TIME + ' seconds each. Each right answer sails you on to the next buoy. Press Start a run.', cx - W / 2, y + 28, W, { size: 13, color: t.ink2, align: 'left' });
      return;
    }
    var frac2 = picked === -1 ? Math.max(0, 1 - (performance.now() - cardAt) / 1000 / TIME) : 0;
    ctx.save(); ctx.fillStyle = t.grid; ctx.fillRect(20, y - 10, s.w - 40, 6); ctx.fillStyle = frac2 < 0.3 ? t.warn : t.accent; ctx.fillRect(20, y - 10, (s.w - 40) * frac2, 6); ctx.restore();
    y += 8;
    if (card[0]) y += C.wrap(ctx, card[0], cx - W / 2, y, W, { size: s.w < 520 ? 14 : 16, weight: 650, color: t.ink, align: 'left' }) + 6;
    y += C.wrap(ctx, card[1], cx - W / 2, y, W, { size: 15, weight: 800, color: t.accent, align: 'left' }) + 10;
    if (picked !== -1) {
      var right = picked >= 0 && order[picked] === 0;
      C.text(ctx, right ? 'Correct!' : (picked === -2 ? 'Time’s up: ' : 'It’s ') + card[2][0], cx - W / 2, y + 6, { size: 15, weight: 800, color: right ? t.ok : t.pos, align: 'left' });
      C.wrap(ctx, card[3], cx - W / 2, y + 20, W, { size: 12.5, color: t.ink2 });
    } else C.text(ctx, 'Pick below, or press 1, 2, 3', cx - W / 2, y + 6, { size: 12, weight: 600, color: t.ink3, align: 'left' });
  });
}, { unitsWide: 10, aspect: 0.62, minHeight: 380, maxHeight: 480, hint: '' });
