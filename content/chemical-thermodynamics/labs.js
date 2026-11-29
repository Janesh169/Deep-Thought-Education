/**
 * Labs for Chemical Thermodynamics. Shared drawing helpers first (CTH), then eleven labs:
 *   cth-split-lab        (Lesson 1)  cut a system in half: which properties shrink, which stay the same
 *   cth-paths-lab        (Lesson 2)  three roads from A to B on a p–V diagram: ΔU fixed, q and w not
 *   cth-piston-lab       (Lesson 3)  a gas expands (or is squeezed) in one step, a few steps or reversibly
 *   cth-heat-lab         (Lesson 4)  the same heat into a gas at constant volume and at constant pressure
 *   cth-calorimeter-lab  (Lesson 5)  coffee-cup and bomb calorimeters: read ΔT, get ΔH or ΔU
 *   cth-hess-lab         (Lesson 6)  Hess’s law puzzles: scale and add equations to reach a target
 *   cth-bonds-lab        (Lesson 7)  break every bond, then make the new ones: ΔH from bond enthalpies
 *   cth-bornhaber-lab    (Lesson 8)  the Born–Haber cycle, one step at a time, for four salts
 *   cth-entropy-lab      (Lesson 9)  remove a partition and watch a gas spread; the odds of it un-spreading
 *   cth-gibbs-lab        (Lesson 10) ΔG = ΔH − TΔS against temperature, with real reactions and K
 *   cth-rush-lab         (Lesson 11) Thermo Rush, a quick-fire game (shared engine: content/shared/rush.js)
 * Everything is drawn from the page's CSS colours, so the labs follow light/dark mode and the chapter tone.
 */
var CTH = (function () {
  'use strict';
  var FONT = 'Inter Variable, Roboto, system-ui, sans-serif', MATH = 'KaTeX_Math, "Times New Roman", serif';
  var R = 8.314;
  function motion() { return !window.FX || window.FX.motionOK(); }
  function fx(n, a) { if (window.FX) window.FX.play(n, a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  /** A simulation clock: seconds since the last frame (0 while paused). */
  function clock() {
    var last = 0;
    return function (s, run) { var dt = last ? s.time - last : 0; last = s.time; if (dt < 0 || dt > 0.1) dt = 1 / 60; return run ? dt : 0; };
  }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
  function line(ctx, x1, y1, x2, y2, color, lw, dash, alpha) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw || 1; ctx.lineCap = 'round'; if (dash) ctx.setLineDash(dash); if (alpha != null) ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
  }
  function dot(ctx, x, y, r, color, alpha) { ctx.save(); ctx.fillStyle = color; if (alpha != null) ctx.globalAlpha = alpha; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  function text(ctx, str, x, y, o) {
    o = o || {}; ctx.save();
    ctx.font = (o.italic ? 'italic ' : '') + (o.weight || 600) + ' ' + (o.size || 12) + 'px ' + (o.math ? MATH : FONT);
    ctx.fillStyle = o.color || '#fff'; ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle';
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ctx.fillText(str, x, y); ctx.restore();
  }
  function width(ctx, str, size, weight) { ctx.save(); ctx.font = (weight || 600) + ' ' + size + 'px ' + FONT; var w = ctx.measureText(str).width; ctx.restore(); return w; }
  /** Word-wrapped text; returns the height used. */
  function wrap(ctx, str, x, y, maxW, o) {
    o = o || {};
    var size = o.size || 12.5, lh = o.lh || size * 1.36, words = String(str).split(' '), cur = '', lines = [];
    ctx.save(); ctx.font = (o.weight || 560) + ' ' + size + 'px ' + FONT;
    words.forEach(function (wd) { var t = cur ? cur + ' ' + wd : wd; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = t; });
    if (cur) lines.push(cur);
    ctx.fillStyle = o.color || '#fff'; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'top';
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
    ctx.restore();
    return lines.length * lh;
  }
  /** Formula runs: digits after a letter or ')' are subscripts; '^' starts a superscript of digits and signs. */
  function runs(s) {
    var out = [], i = 0, prev = '', c, j;
    while (i < s.length) {
      c = s[i];
      if (c === '^') { j = i + 1; while (j < s.length && /[0-9+−-]/.test(s[j])) j++; out.push({ t: s.slice(i + 1, j), k: 'sup' }); prev = s[j - 1]; i = j; continue; }
      if (/[0-9]/.test(c) && /[A-Za-z)\]]/.test(prev)) { j = i; while (j < s.length && /[0-9]/.test(s[j])) j++; out.push({ t: s.slice(i, j), k: 'sub' }); prev = s[j - 1]; i = j; continue; }
      if (out.length && out[out.length - 1].k === 'n') out[out.length - 1].t += c; else out.push({ t: c, k: 'n' });
      prev = c; i++;
    }
    return out;
  }
  /** Draw a formula (or a whole equation) centred on y; returns its width. o.measure: only measure. */
  function chem(ctx, s, x, y, o) {
    o = o || {};
    var size = o.size || 14, rs = runs(String(s)), w = 0, wt = o.weight || 560;
    var fN = wt + ' ' + size + 'px ' + FONT, fS = wt + ' ' + (size * 0.7).toFixed(1) + 'px ' + FONT;
    ctx.save(); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    rs.forEach(function (r) { ctx.font = r.k === 'n' ? fN : fS; r.w = ctx.measureText(r.t).width; w += r.w; });
    if (!o.measure) {
      var x0 = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2, base = y + size * 0.36;
      ctx.fillStyle = o.color || '#fff'; if (o.alpha != null) ctx.globalAlpha = o.alpha;
      rs.forEach(function (r) { ctx.font = r.k === 'n' ? fN : fS; ctx.fillText(r.t, x0, base + (r.k === 'sub' ? size * 0.26 : r.k === 'sup' ? -size * 0.42 : 0)); x0 += r.w; });
    }
    ctx.restore();
    return w;
  }
  /** Largest font size (≤ max) at which a formula fits in maxW. */
  function fit(ctx, s, maxW, max, min) { var size = max; while (size > (min || 9) && chem(ctx, s, 0, 0, { size: size, measure: true }) > maxW) size -= 0.5; return size; }
  /** Numbers with a true minus sign. */
  function num(v, d) { var s = Math.abs(v).toFixed(d == null ? 1 : d); return (v < 0 && +s !== 0 ? '−' : '') + s; }
  function signed(v, d) { var s = Math.abs(v).toFixed(d == null ? 1 : d); return (+s === 0 ? '' : v < 0 ? '−' : '+') + s; }
  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
  function sup(n) { return String(n).split('').map(function (c) { return SUP[c] || c; }).join(''); }
  /** 10^lg written as a × 10ⁿ (works far beyond the range of doubles). */
  function sciLog(lg, digits) {
    if (!isFinite(lg)) return lg > 0 ? '∞' : '0';
    if (lg > -3 && lg < 4) { var v = Math.pow(10, lg); return v >= 100 ? v.toFixed(0) : v >= 1 ? v.toPrecision(3) : v.toPrecision(2); }
    var e = Math.floor(lg), m = Math.pow(10, lg - e);
    if (+m.toFixed(digits || 1) >= 10) { m /= 10; e += 1; }
    return m.toFixed(digits || 1) + ' × 10' + sup(e);
  }
  function sci(v, digits) { return v === 0 ? '0' : (v < 0 ? '−' : '') + sciLog(Math.log10(Math.abs(v)), digits); }
  /** A button that cycles through a list: label "Prefix: item". */
  function cycler(stage, prefix, items, onPick, start) {
    var i = start || 0, b;
    b = stage.button({ label: prefix + items[i], onClick: function () { i = (i + 1) % items.length; b.textContent = prefix + items[i]; onPick(i); } });
    return { el: b, set: function (k) { i = k; b.textContent = prefix + items[i]; } };
  }
  function store(key, val) {
    try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, String(val)); } catch (e) { /* memory only */ }
    return null;
  }
  /** Axes with tick labels. g: { x0, y0, w, h, xmax, ymax, xstep, ystep, xl, yl, ymin } */
  function axes(ctx, g, t) {
    var ymin = g.ymin || 0, X = function (v) { return g.x0 + v / g.xmax * g.w; }, Y = function (p) { return g.y0 - (p - ymin) / (g.ymax - ymin) * g.h; }, v;
    for (v = g.xstep; v <= g.xmax + 1e-9; v += g.xstep) line(ctx, X(v), g.y0, X(v), g.y0 - g.h, t.grid, 1);
    for (v = Math.ceil(ymin / g.ystep) * g.ystep; v <= g.ymax + 1e-9; v += g.ystep) if (Math.abs(v - ymin) > 1e-9) line(ctx, g.x0, Y(v), g.x0 + g.w, Y(v), t.grid, 1);
    line(ctx, g.x0, Y(ymin), g.x0 + g.w + 6, Y(ymin), t.ink3, 1.4); line(ctx, g.x0, g.y0, g.x0, g.y0 - g.h - 6, t.ink3, 1.4);
    for (v = 0; v <= g.xmax + 1e-9; v += g.xstep * (g.xlab || 1)) text(ctx, String(+v.toFixed(2)), X(v), g.y0 + 11, { size: 10, color: t.ink3, weight: 600 });
    for (v = Math.ceil(ymin / g.ystep) * g.ystep; v <= g.ymax + 1e-9; v += g.ystep * (g.ylab || 1)) text(ctx, num(+v.toFixed(2), g.ydp || 0), g.x0 - 6, Y(v), { size: 10, color: t.ink3, weight: 600, align: 'right' });
    if (g.xl) text(ctx, g.xl, g.x0 + g.w, g.y0 + 24, { size: 11, color: t.ink2, weight: 650, align: 'right' });
    if (g.yl) text(ctx, g.yl, g.x0 + 4, g.y0 - g.h - 12, { size: 11, color: t.ink2, weight: 650, align: 'left' });
    return { X: X, Y: Y };
  }
  /** A small arrowhead in the middle of a segment, pointing from (x1,y1) to (x2,y2). */
  function midArrow(ctx, x1, y1, x2, y2, color) {
    var L = Math.hypot(x2 - x1, y2 - y1); if (L < 18) return;
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, ux = (x2 - x1) / L, uy = (y2 - y1) / L, s = 6;
    ctx.save(); ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(mx + ux * s, my + uy * s); ctx.lineTo(mx - ux * s - uy * s * 0.8, my - uy * s + ux * s * 0.8); ctx.lineTo(mx - ux * s + uy * s * 0.8, my - uy * s - ux * s * 0.8);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  /** A liquid-in-glass thermometer; frac 0…1 of the column filled. */
  function thermometer(ctx, x, y, h, frac, t, label) {
    var bw = 7, br = 9;
    rrect(ctx, x - bw / 2, y, bw, h, bw / 2); ctx.save(); ctx.strokeStyle = t.ink2; ctx.lineWidth = 1.3; ctx.stroke(); ctx.restore();
    var top = y + 3 + (h - 6) * (1 - clamp(frac, 0, 1));
    ctx.save(); ctx.fillStyle = t.pos; ctx.fillRect(x - 1.7, top, 3.4, y + h - top + 2); ctx.restore();
    dot(ctx, x, y + h + br - 3, br, t.pos); ctx.save(); ctx.strokeStyle = t.ink2; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(x, y + h + br - 3, br, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    if (label) text(ctx, label, x, y - 10, { size: 11, weight: 700, color: t.ink });
  }
  /** A small flame under something; s = 0…1 strength. */
  function flame(ctx, x, y, s, t, time) {
    if (s <= 0) return;
    for (var k = 0; k < 3; k++) {
      var fl = 1 + 0.12 * Math.sin(time * 9 + k * 2.1), fh = (14 + k * 2) * s * fl, fx2 = x + (k - 1) * 9;
      ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = k === 1 ? t.warn : t.violet; ctx.beginPath();
      ctx.moveTo(fx2 - 5, y); ctx.quadraticCurveTo(fx2 - 5, y - fh * 0.5, fx2, y - fh); ctx.quadraticCurveTo(fx2 + 5, y - fh * 0.5, fx2 + 5, y); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
  return { FONT: FONT, MATH: MATH, R: R, motion: motion, fx: fx, clamp: clamp, lerp: lerp, ease: ease, clock: clock, rrect: rrect, line: line, dot: dot,
    text: text, width: width, wrap: wrap, chem: chem, fit: fit, num: num, signed: signed, sup: sup, sci: sci, sciLog: sciLog, cycler: cycler, store: store,
    axes: axes, midArrow: midArrow, thermometer: thermometer, flame: flame };
})();

/* ═══════════════════════════ Lesson 1: cut the system in half ═══════════════════════════ */
Sim.register('cth-split-lab', function (stage) {
  'use strict';
  var C = CTH, f = 0.5, mixed = false, H = stage.handle({ x: 0, y: 0, radius: 13 }), placed = false;
  var outL = stage.readout('Left piece'), outW = stage.readout('Whole system');
  var mixBtn = stage.button({ label: 'Pour in a cup of cold water', onClick: function () { mixed = !mixed; mixBtn.textContent = mixed ? 'Take the cold water out again' : 'Pour in a cup of cold water'; C.fx(mixed ? 'reveal' : 'tick'); } });
  stage.setAnimating(true);
  // pseudo-random but fixed molecule positions
  var P = []; for (var i = 0; i < 90; i++) P.push([(0.5 + i * 0.7548777) % 1, (0.5 + i * 0.5698403) % 1, (i * 1.7) % 6.28]);
  stage.draw(function (ctx, s) {
    var t = s.theme, m = mixed ? 500 : 250, T = mixed ? 45 : 70, rho = mixed ? 0.990 : 0.978, cs = 4.18;
    var tx = 22, tw = s.w - 44, ty = 34, th = Math.min(120, s.h * 0.28);
    // tank, liquid and molecules
    C.rrect(ctx, tx, ty, tw, th, [0, 0, 14, 14]); ctx.save(); ctx.fillStyle = t.violet; ctx.globalAlpha = mixed ? 0.13 : 0.22; ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = t.ink2; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(tx, ty - 10); ctx.lineTo(tx, ty + th - 14); ctx.quadraticCurveTo(tx, ty + th, tx + 14, ty + th); ctx.lineTo(tx + tw - 14, ty + th); ctx.quadraticCurveTo(tx + tw, ty + th, tx + tw, ty + th - 14); ctx.lineTo(tx + tw, ty - 10); ctx.stroke(); ctx.restore();
    var amp = (mixed ? 2.2 : 3.2) * (C.motion() ? 1 : 0);
    P.forEach(function (p, k) { var x = tx + 8 + p[0] * (tw - 16) + Math.sin(s.time * 2.3 + p[2]) * amp, y = ty + 8 + p[1] * (th - 16) + Math.cos(s.time * 2.9 + p[2] * 1.3) * amp; C.dot(ctx, x, y, 2.2, mixed ? t.accent : t.violet, 0.75); });
    C.text(ctx, mixed ? m + ' g of water at ' + T + ' °C (after mixing)' : m + ' g of hot water at ' + T + ' °C', tx + tw / 2, ty - 18, { size: 12, weight: 700, color: t.ink2 });
    // the divider
    if (!placed) { var w0 = s.toWorld(tx + f * tw, ty - 2); H.x = w0[0]; H.y = w0[1]; placed = true; }
    var hp = s.toScreen(H.x, H.y); f = C.clamp((hp[0] - tx) / tw, 0.1, 0.9);
    var dx = tx + f * tw, back = s.toWorld(dx, ty - 2); H.x = back[0]; H.y = back[1];
    C.line(ctx, dx, ty - 4, dx, ty + th + 6, t.accent, 2.4, [6, 5]);
    C.dot(ctx, dx, ty - 2, H.active ? 12 : 10, t.accent); C.text(ctx, '⇔', dx, ty - 2.5, { size: 11, weight: 800, color: t.light ? '#fff' : '#150f3b' });
    if (s.focused(H)) { ctx.save(); ctx.strokeStyle = t.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(dx, ty - 2, 15, 0, 7); ctx.stroke(); ctx.restore(); }
    C.text(ctx, 'left piece: ' + Math.round(f * 100) + '%', (tx + dx) / 2, ty + th + 14, { size: 11, weight: 700, color: t.accent });
    // the table
    var mL = m * f, rows = [
      ['Mass', mL.toFixed(0) + ' g', m.toFixed(0) + ' g', 1], ['Volume', (mL / rho).toFixed(0) + ' mL', (m / rho).toFixed(0) + ' mL', 1],
      ['Amount of water', (mL / 18.02).toFixed(1) + ' mol', (m / 18.02).toFixed(1) + ' mol', 1], ['Heat capacity', (mL * cs).toFixed(0) + ' J/K', (m * cs).toFixed(0) + ' J/K', 1],
      ['Temperature', T + ' °C', T + ' °C', 0], ['Density', rho.toFixed(3) + ' g/mL', rho.toFixed(3) + ' g/mL', 0],
      ['Specific heat', '4.18 J/(g·K)', '4.18 J/(g·K)', 0], ['Molar heat capacity', '75.3 J/(mol·K)', '75.3 J/(mol·K)', 0],
    ];
    var narrow = s.w < 520, fs = narrow ? 11 : 12.5, top = ty + th + 34, rh = Math.min(22, (s.h - top - 34) / (rows.length + 1));
    var c1 = narrow ? 14 : 30, c2 = s.w * (narrow ? 0.56 : 0.55), c3 = s.w * (narrow ? 0.84 : 0.8);
    C.text(ctx, 'Property', c1, top, { size: fs, weight: 800, color: t.ink2, align: 'left' });
    C.text(ctx, 'Left piece', c2, top, { size: fs, weight: 800, color: t.accent }); C.text(ctx, 'Whole', c3, top, { size: fs, weight: 800, color: t.ink2 });
    rows.forEach(function (r, k) {
      var y = top + rh * (k + 1), ext = r[3];
      if (k === 4) C.line(ctx, c1, y - rh / 2, s.w - c1, y - rh / 2, t.ink3, 1, [3, 4], 0.6);
      C.text(ctx, r[0], c1, y, { size: fs, weight: 650, color: t.ink, align: 'left' });
      C.text(ctx, r[1], c2, y, { size: fs, weight: 700, color: ext ? t.violet : t.ok });
      C.text(ctx, r[2], c3, y, { size: fs, weight: 600, color: t.ink2 });
    });
    if (!narrow) { C.text(ctx, 'extensive ↑', s.w - 10, top + rh * 2.5, { size: 10.5, weight: 800, color: t.violet, align: 'right' }); C.text(ctx, 'intensive ↓', s.w - 10, top + rh * 6.5, { size: 10.5, weight: 800, color: t.ok, align: 'right' }); }
    C.wrap(ctx, mixed ? 'Masses add: 250 g + 250 g = 500 g. Temperatures don’t: 70 °C water and 20 °C water make 45 °C, not 90 °C.' : 'Extensive properties (orange) shrink with the piece. Intensive ones (green) stay the same however you cut it.',
      c1, top + rh * (rows.length + 0.75), s.w - 2 * c1, { size: narrow ? 11 : 12, color: t.ink2 });
    outL(mL.toFixed(0) + ' g at ' + T + ' °C', (f * 100).toFixed(0) + '% of the water'); outW(m + ' g at ' + T + ' °C', mixed ? 'hot + cold, mixed' : 'the hot water alone');
  });
}, { unitsWide: 10, aspect: 0.62, minHeight: 440, maxHeight: 470, hint: 'Drag the divider' });

/* ═══════════════════════════ Lesson 2: three roads from A to B ═══════════════════════════ */
Sim.register('cth-paths-lab', function (stage) {
  'use strict';
  var C = CTH, A = { V: 6, p: 4 }, B = { V: 20, p: 1.5 }, path = 0, cycle = false, placed = false;
  var NAMES = ['first at constant p, then constant V', 'first at constant V, then constant p', 'a straight line'];
  var HB = stage.handle({ x: 0, y: 0, radius: 12 }), moved = false;
  HB.onDrag = function () { moved = true; };
  var outU = stage.readout('ΔU'), outW = stage.readout('w (work done on gas)'), outQ = stage.readout('q (heat into gas)');
  var cyc = C.cycler(stage, 'Road: ', ['1 (p, then V)', '2 (V, then p)', '3 (straight)'], function (i) { path = i; C.fx('tick'); });
  stage.toggle({ label: 'Come back to A (a cycle)', value: false, onChange: function (on) { cycle = on; } });
  function pts(i, a, b) { return i === 0 ? [a, { V: b.V, p: a.p }, b] : i === 1 ? [a, { V: a.V, p: b.p }, b] : [a, b]; }
  function work(P) { var w = 0; for (var k = 1; k < P.length; k++) w -= (P[k].p + P[k - 1].p) / 2 * (P[k].V - P[k - 1].V); return w * 100; } // J on the gas (1 L·bar = 100 J)
  function dU(a, b) { return 1.5 * (b.p * b.V - a.p * a.V) * 100; } // 1 mol of a monatomic ideal gas: U = (3/2) pV
  function Tof(st) { return st.p * st.V / 0.08314; }
  stage.draw(function (ctx, s) {
    var t = s.theme, narrow = s.w < 520, tabH = narrow ? 104 : 92;
    var g = { x0: 44, y0: s.h - tabH - 30, w: s.w - 44 - 22, h: s.h - tabH - 30 - 34, xmax: 30, ymax: 6, xstep: 5, ystep: 1, xl: 'V / L', yl: 'p / bar' };
    var ax = C.axes(ctx, g, t), X = ax.X, Y = ax.Y;
    // the handle on B
    if (!placed) { var w0 = s.toWorld(X(B.V), Y(B.p)); HB.x = w0[0]; HB.y = w0[1]; placed = true; }
    var hp = s.toScreen(HB.x, HB.y);
    B = { V: C.clamp((hp[0] - g.x0) / g.w * g.xmax, 1.5, 28.5), p: C.clamp((g.y0 - hp[1]) / g.h * g.ymax, 0.4, 5.6) };
    var back = s.toWorld(X(B.V), Y(B.p)); HB.x = back[0]; HB.y = back[1];
    // isotherms through A and B
    [A, B].forEach(function (st, k) {
      var c = st.p * st.V; ctx.save(); ctx.strokeStyle = t.ink3; ctx.globalAlpha = 0.6; ctx.setLineDash([3, 5]); ctx.lineWidth = 1.2; ctx.beginPath();
      for (var V = c / g.ymax; V <= g.xmax; V += 0.2) { var px = X(V), py = Y(c / V); if (V === c / g.ymax) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.stroke(); ctx.restore();
      var lv = Math.min(g.xmax - 1.5, c / 0.75); C.text(ctx, Math.round(Tof(st)) + ' K', X(lv), Y(c / lv) - 9, { size: 10, color: t.ink3, weight: 650 });
    });
    var out = pts(path, A, B), j = (path + 1) % 3, ret = pts(j, A, B).slice().reverse();
    // shaded area: under the road, or inside the cycle
    ctx.save(); ctx.fillStyle = cycle ? t.violet : t.accent; ctx.globalAlpha = 0.18; ctx.beginPath();
    out.forEach(function (q, k) { if (k) ctx.lineTo(X(q.V), Y(q.p)); else ctx.moveTo(X(q.V), Y(q.p)); });
    if (cycle) ret.forEach(function (q) { ctx.lineTo(X(q.V), Y(q.p)); }); else { ctx.lineTo(X(B.V), Y(0)); ctx.lineTo(X(A.V), Y(0)); }
    ctx.closePath(); ctx.fill(); ctx.restore();
    // the other roads, faint; then the chosen ones
    for (var i = 0; i < 3; i++) if (i !== path && !(cycle && i === j)) { var o = pts(i, A, B); for (var k = 1; k < o.length; k++) C.line(ctx, X(o[k - 1].V), Y(o[k - 1].p), X(o[k].V), Y(o[k].p), t.ink3, 1.2, [2, 4], 0.5); }
    function road(P, col) { for (var k = 1; k < P.length; k++) { C.line(ctx, X(P[k - 1].V), Y(P[k - 1].p), X(P[k].V), Y(P[k].p), col, 2.6); C.midArrow(ctx, X(P[k - 1].V), Y(P[k - 1].p), X(P[k].V), Y(P[k].p), col); } }
    road(out, t.accent); if (cycle) road(ret, t.violet);
    [[A, 'A'], [B, 'B']].forEach(function (z) { C.dot(ctx, X(z[0].V), Y(z[0].p), z[1] === 'B' && HB.active ? 9 : 7, z[1] === 'B' ? t.warn : t.ink); C.text(ctx, z[1], X(z[0].V) + 12, Y(z[0].p) - 12, { size: 13, weight: 800, color: t.ink }); });
    if (s.focused(HB)) { ctx.save(); ctx.strokeStyle = t.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(B.V), Y(B.p), 13, 0, 7); ctx.stroke(); ctx.restore(); }
    if (!moved) C.text(ctx, 'drag me', X(B.V) + 12, Y(B.p) + 14, { size: 10.5, weight: 700, color: t.warn, align: 'left' });
    // numbers
    var U = dU(A, B), wo = work(out), wr = work(ret), wn = cycle ? wo + wr : wo, Un = cycle ? 0 : U, qn = Un - wn;
    outU(C.signed(Un / 1000, 2) + ' kJ', cycle ? 'back where it started' : 'depends only on A and B');
    outW(C.signed(wn / 1000, 2) + ' kJ', cycle ? '− (area inside the loop)' : '− (area under the road)');
    outQ(C.signed(qn / 1000, 2) + ' kJ', 'q = ΔU − w');
    // table: all three roads side by side
    var ty = s.h - tabH + 4, fs = narrow ? 10.5 : 11.5, cols = narrow ? [12, s.w * 0.43, s.w * 0.64, s.w * 0.86] : [20, s.w * 0.5, s.w * 0.67, s.w * 0.84];
    if (cycle) {
      C.text(ctx, 'Out by road ' + (path + 1) + ', back by road ' + (j + 1) + ' (the orange line):', cols[0], ty, { size: fs, weight: 750, color: t.violet, align: 'left' });
      C.text(ctx, 'ΔU = 0     w = ' + C.signed(wn / 1000, 2) + ' kJ     q = ' + C.signed(qn / 1000, 2) + ' kJ', cols[0], ty + 19, { size: fs + 0.5, weight: 800, color: t.ink, align: 'left' });
      C.wrap(ctx, 'Round a cycle the gas ends where it began, so ΔU = 0. The work is not zero: it is the area inside the loop.', cols[0], ty + 33, s.w - 2 * cols[0], { size: fs, color: t.ink2 });
    } else C.text(ctx, '1 mol of a monatomic ideal gas, A → B (values in kJ)', cols[0], ty, { size: fs, weight: 750, color: t.ink2, align: 'left' });
    [['ΔU', 1], ['w', 2], ['q', 3]].forEach(function (h) { if (!cycle) C.text(ctx, h[0], cols[h[1]], ty + 17, { size: fs + 1, weight: 800, color: t.ink2, math: true, italic: h[0] !== 'ΔU' }); });
    if (!cycle) for (var r = 0; r < 3; r++) {
      var P = pts(r, A, B), wr2 = work(P), y = ty + 17 * (r + 2), on = r === path, col = on ? t.accent : t.ink3;
      C.text(ctx, 'Road ' + (r + 1) + (narrow ? '' : ': ' + NAMES[r]), cols[0], y, { size: fs, weight: on ? 750 : 600, color: on ? t.ink : t.ink3, align: 'left' });
      C.text(ctx, C.signed(U / 1000, 2), cols[1], y, { size: fs, weight: 700, color: t.ok });
      C.text(ctx, C.signed(wr2 / 1000, 2), cols[2], y, { size: fs, weight: 700, color: col });
      C.text(ctx, C.signed((U - wr2) / 1000, 2), cols[3], y, { size: fs, weight: 700, color: col });
    }
  });
}, { unitsWide: 10, aspect: 0.72, minHeight: 430, maxHeight: 560, hint: '' });

/* ═══════════════════════════ Lesson 3: the piston and the sand ═══════════════════════════ */
Sim.register('cth-piston-lab', function (stage) {
  'use strict';
  var C = CTH, NRT = 10, V1 = 1, V2 = 10, comp = false, mode = 1, prog = 1, run = 0, timer = 0, DUR = 4200;
  var MODES = [{ n: 0, name: 'into a vacuum' }, { n: 1, name: 'in one step' }, { n: 2, name: 'in two steps' }, { n: 4, name: 'in four steps' }, { n: 60, name: 'reversibly' }];
  var outW = stage.readout('Work done by the gas'), outQ = stage.readout('Heat absorbed q'), outU = stage.readout('ΔU'), outR = stage.readout('Compared with reversible');
  var mb = stage.button({ label: '', onClick: function () { mode = (mode + 1) % MODES.length; if (comp && mode === 0) mode = 1; prog = 1; relabel(); C.fx('tick'); } });
  stage.button({ label: 'Run it', onClick: function () { start(); } });
  stage.toggle({ label: 'Compress instead', value: false, onChange: function (on) { comp = on; if (comp && mode === 0) mode = 1; relabel(); prog = 1; } });
  function relabel() { mb.textContent = (comp ? 'Compress ' : 'Expand ') + MODES[mode].name; }
  relabel();
  function start() {
    run = performance.now(); prog = 0; clearInterval(timer); C.fx('reveal');
    if (!C.motion()) { prog = 1; run = 0; stage.invalidate(); return; }
    timer = setInterval(function () { prog = Math.min(1, (performance.now() - run) / DUR); stage.invalidate(); if (prog >= 1) { clearInterval(timer); timer = 0; C.fx('complete'); } }, 30);
  }
  /** The process as a list of steps {a, b, pe}: the volume goes from a to b against a fixed outside pressure pe. */
  function steps() {
    var n = MODES[mode].n, out = [], k, Vk;
    if (n === 0) return [{ a: V1, b: V2, pe: 0 }];
    var Vs = []; for (k = 0; k <= n; k++) { Vk = V1 * Math.pow(V2 / V1, k / n); Vs.push(Vk); }
    if (!comp) for (k = 1; k <= n; k++) out.push({ a: Vs[k - 1], b: Vs[k], pe: NRT / Vs[k] });
    else for (k = n; k >= 1; k--) out.push({ a: Vs[k], b: Vs[k - 1], pe: NRT / Vs[k - 1] });
    return out;
  }
  function workBy(st) { // L·bar done BY the gas
    if (MODES[mode].n === 60) return (comp ? -1 : 1) * NRT * Math.log(V2 / V1);
    return st.reduce(function (a, z) { return a + z.pe * (z.b - z.a); }, 0);
  }
  /** Where the process is at fraction u: current volume, outside pressure, and how much of each step is done. */
  function at(st, u) {
    var n = st.length, k = Math.min(n - 1, Math.floor(u * n)), f = u * n - k;
    if (u >= 1) { k = n - 1; f = 1; }
    var move = MODES[mode].n === 60 ? f : C.ease(Math.min(1, f / 0.7));
    return { k: k, V: C.lerp(st[k].a, st[k].b, move), pe: st[k].pe, move: move };
  }
  stage.draw(function (ctx, s) {
    var t = s.theme, st = steps(), u = C.clamp(prog, 0, 1), cur = at(st, u), narrow = s.w < 560;
    var Vi = comp ? V2 : V1, pStart = NRT / Vi;
    var shown = u <= 0 ? { V: Vi, pe: pStart } : cur;
    // ── the cylinder (left) ──
    var cw = narrow ? Math.max(92, s.w * 0.3) : Math.min(170, s.w * 0.3), cx = 16, top = 46, bot = s.h - 50, ch = bot - top - 70;
    var gasTop = bot - 8 - (shown.V / 11) * ch;
    C.rrect(ctx, cx, gasTop, cw, bot - gasTop, [0, 0, 10, 10]); ctx.save(); ctx.fillStyle = t.accent; ctx.globalAlpha = 0.16; ctx.fill(); ctx.restore();
    for (var d = 0; d < 26; d++) { var gx = cx + 8 + ((0.5 + d * 0.7548777) % 1) * (cw - 16), gy = gasTop + 10 + ((0.5 + d * 0.5698403) % 1) * Math.max(4, bot - gasTop - 20); C.dot(ctx, gx, gy, 2, t.accent, 0.8); }
    ctx.save(); ctx.strokeStyle = t.ink2; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, top - 20); ctx.lineTo(cx, bot - 10); ctx.quadraticCurveTo(cx, bot, cx + 10, bot); ctx.lineTo(cx + cw - 10, bot); ctx.quadraticCurveTo(cx + cw, bot, cx + cw, bot - 10); ctx.lineTo(cx + cw, top - 20); ctx.stroke(); ctx.restore();
    C.rrect(ctx, cx + 2, gasTop - 12, cw - 4, 12, 3); ctx.save(); ctx.fillStyle = t.ink3; ctx.fill(); ctx.restore();
    // sand on the piston: its weight is the outside pressure
    var pileH = (shown.pe / 10) * Math.min(64, ch * 0.45);
    if (pileH > 0.5) {
      ctx.save(); ctx.fillStyle = t.warn; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(cx + 6, gasTop - 12);
      ctx.quadraticCurveTo(cx + cw / 2, gasTop - 12 - pileH * 2, cx + cw - 6, gasTop - 12); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    C.text(ctx, 'V = ' + shown.V.toFixed(2) + ' L', cx + cw / 2, bot + 13, { size: 11, weight: 750, color: t.accent });
    C.text(ctx, 'p(out) = ' + shown.pe.toFixed(2) + ' bar', cx + cw / 2, bot + 27, { size: 11, weight: 750, color: t.warn });
    C.text(ctx, '300 K water bath', cx + cw / 2, bot + 41, { size: 10, weight: 600, color: t.ink3 });
    // ── the p–V diagram (right) ──
    var g = { x0: cx + cw + (narrow ? 40 : 56), y0: s.h - 40, w: 0, h: s.h - 40 - 40, xmax: 11, ymax: 11, xstep: 1, ystep: 1, xlab: 2, ylab: 2, xl: 'V / L', yl: 'p / bar' };
    g.w = s.w - g.x0 - 16;
    var ax = C.axes(ctx, g, t), X = ax.X, Y = ax.Y;
    // the isotherm
    ctx.save(); ctx.strokeStyle = t.ink3; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4; ctx.beginPath();
    for (var V = 0.95; V <= 10.6; V += 0.05) { if (V === 0.95) ctx.moveTo(X(V), Y(NRT / V)); else ctx.lineTo(X(V), Y(NRT / V)); } ctx.stroke(); ctx.restore();
    C.text(ctx, 'pV = nRT', X(6.4), Y(NRT / 6.4) - 12, { size: 10.5, color: t.ink3, weight: 650 });
    // the outside pressure, step by step, and the work as the area under it
    var shadeTo = function (z, k) { return k < cur.k || u >= 1 ? z.b : k === cur.k && u > 0 ? C.lerp(z.a, z.b, cur.move) : z.a; };
    ctx.save(); ctx.fillStyle = comp ? t.violet : t.accent; ctx.globalAlpha = 0.24;
    st.forEach(function (z, k) { var e = shadeTo(z, k); if (z.pe > 0 && e !== z.a) ctx.fillRect(Math.min(X(z.a), X(e)), Y(z.pe), Math.abs(X(e) - X(z.a)), Y(0) - Y(z.pe)); });
    ctx.restore();
    var col = comp ? t.violet : t.accent;
    st.forEach(function (z, k) {
      var pBefore = NRT / z.a;
      if (MODES[mode].n !== 60) C.line(ctx, X(z.a), Y(pBefore), X(z.a), Y(z.pe), t.warn, 1.6, [3, 3], 0.9);
      C.line(ctx, X(z.a), Y(z.pe), X(z.b), Y(z.pe), col, MODES[mode].n === 60 ? 2.2 : 2.4, null, k <= cur.k || u >= 1 ? 1 : 0.35);
    });
    if (u > 0 && u < 1) C.dot(ctx, X(cur.V), Y(cur.pe), 6, t.warn);
    C.dot(ctx, X(V1), Y(NRT / V1), 4.5, t.ink); C.dot(ctx, X(V2), Y(NRT / V2), 4.5, t.ink);
    var wb = workBy(st), wr = NRT * Math.log(V2 / V1);
    var done = u >= 1;
    outW(C.signed(wb * 100 / 1000, 2) + ' kJ', comp ? 'negative: the surroundings do work on the gas' : MODES[mode].n === 0 ? 'nothing to push against' : 'the shaded area');
    outQ(C.signed(wb * 100 / 1000, 2) + ' kJ', 'ΔU = 0, so q = −w');
    outU('0', 'isothermal ideal gas');
    outR((Math.abs(wb) / wr * 100).toFixed(0) + '%', comp ? 'of the least possible (reversible)' : 'of the most possible (reversible)');
    if (!done && u <= 0) C.text(ctx, 'Press “Run it”', g.x0 + g.w / 2, 18, { size: 11.5, weight: 700, color: t.ink3 });
    else C.text(ctx, (comp ? 'Work done ON the gas: ' : 'Work done BY the gas: ') + Math.abs(wb * 100).toFixed(0) + ' J', g.x0 + g.w / 2, 18, { size: 12, weight: 800, color: col });
  });
}, { unitsWide: 10, aspect: 0.66, minHeight: 400, maxHeight: 520, hint: '' });

/* ═══════════════════════════ Lesson 4: the same heat, two ways ═══════════════════════════ */
Sim.register('cth-heat-lab', function (stage) {
  'use strict';
  var C = CTH, GASES = [{ name: 'monatomic (He, Ar)', cv: 1.5 }, { name: 'diatomic (N₂, O₂)', cv: 2.5 }, { name: 'nonlinear, no vibrations (≈ NH₃)', cv: 3 }];
  var gi = 0, q = 1000, prog = 0, run = 0, timer = 0, DUR = 2600;
  var outV = stage.readout('ΔT at constant V'), outP = stage.readout('ΔT at constant p'), outG = stage.readout('Ratio Cₚ / Cᵥ'), outW = stage.readout('Work done by the gas (right)');
  stage.slider({ label: 'Heat supplied q', min: 200, max: 2000, step: 100, value: q, format: function (v) { return v + ' J'; }, onInput: function (v) { q = v; } });
  C.cycler(stage, 'Gas: ', GASES.map(function (g) { return g.name; }), function (i) { gi = i; C.fx('tick'); });
  stage.button({ label: 'Heat both', onClick: function () { start(); } });
  stage.button({ label: 'Reset', onClick: function () { prog = 0; clearInterval(timer); timer = 0; } });
  function start() {
    run = performance.now(); prog = 0; clearInterval(timer); C.fx('reveal');
    if (!C.motion()) { prog = 1; stage.invalidate(); return; }
    timer = setInterval(function () { prog = Math.min(1, (performance.now() - run) / DUR); stage.invalidate(); if (prog >= 1) { clearInterval(timer); timer = 0; } }, 30);
  }
  stage.draw(function (ctx, s) {
    var t = s.theme, R = C.R, gs = GASES[gi], Cv = gs.cv * R, Cp = Cv + R, dTv = q / Cv, dTp = q / Cp, u = C.ease(prog), narrow = s.w < 540;
    var gap = narrow ? 10 : 22, pw = (s.w - 3 * gap) / 2, top = 52, bot = s.h - (narrow ? 96 : 84), ch = bot - top;
    [0, 1].forEach(function (k) {
      var px = gap + k * (pw + gap), cw = Math.min(110, pw * 0.48), cx = px + pw * 0.38 - cw / 2, base = bot - 26;
      var dT = (k ? dTp : dTv) * u, h0 = ch * 0.42, h = k ? h0 * (1 + 0.08314 * dTp * u / 24.94) : h0;
      C.text(ctx, k ? 'Free piston: constant p' : 'Lid clamped: constant V', px + pw / 2, top - 30, { size: narrow ? 11 : 12.5, weight: 800, color: k ? t.violet : t.accent });
      // gas
      C.rrect(ctx, cx, base - h, cw, h, [0, 0, 8, 8]); ctx.save(); ctx.fillStyle = t.pos; ctx.globalAlpha = 0.08 + 0.22 * Math.min(1, dT / 160); ctx.fill(); ctx.restore();
      ctx.save(); ctx.fillStyle = t.accent; ctx.globalAlpha = 0.14; ctx.fill(); ctx.restore();
      var jig = C.motion() ? (1 + dT / 60) * 1.6 : 0;
      for (var d = 0; d < 22; d++) { var gx = cx + 6 + ((0.5 + d * 0.7548777) % 1) * (cw - 12) + Math.sin(s.time * (3 + dT / 40) + d) * jig, gy = base - 6 - ((0.5 + d * 0.5698403) % 1) * (h - 12) + Math.cos(s.time * (3.4 + dT / 40) + d * 1.7) * jig; C.dot(ctx, gx, gy, 2, t.accent, 0.85); }
      // walls, piston or lid
      ctx.save(); ctx.strokeStyle = t.ink2; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, base - ch * 0.62); ctx.lineTo(cx, base - 8); ctx.quadraticCurveTo(cx, base, cx + 8, base); ctx.lineTo(cx + cw - 8, base); ctx.quadraticCurveTo(cx + cw, base, cx + cw, base - 8); ctx.lineTo(cx + cw, base - ch * 0.62); ctx.stroke(); ctx.restore();
      C.rrect(ctx, cx + 1.5, base - h - 10, cw - 3, 10, 3); ctx.save(); ctx.fillStyle = t.ink3; ctx.fill(); ctx.restore();
      if (!k) { [cx - 7, cx + cw + 1].forEach(function (bx) { C.rrect(ctx, bx, base - h - 14, 6, 18, 2); ctx.save(); ctx.fillStyle = t.warn; ctx.fill(); ctx.restore(); }); C.text(ctx, 'bolted', cx + cw / 2, base - h - 20, { size: 10, weight: 700, color: t.warn }); }
      else { C.rrect(ctx, cx + cw * 0.3, base - h - 26, cw * 0.4, 16, 3); ctx.save(); ctx.fillStyle = t.violet; ctx.globalAlpha = 0.8; ctx.fill(); ctx.restore(); C.text(ctx, '1 bar', cx + cw / 2, base - h - 18, { size: 9.5, weight: 800, color: t.light ? '#fff' : '#2a1206' }); }
      C.flame(ctx, cx + cw / 2, base + 22, prog > 0 && prog < 1 ? 1 : prog >= 1 ? 0 : 0, t, s.time);
      // thermometer
      var Tn = 300 + dT; C.thermometer(ctx, px + pw * 0.85, top + 6, ch - 54, (Tn - 290) / 200, t, Tn.toFixed(0) + ' K');
      // where the heat went
      var by = bot + 8, bw = pw - 8, uFrac = k ? Cv / Cp : 1;
      C.rrect(ctx, px + 4, by, bw * uFrac * u, 12, 4); ctx.save(); ctx.fillStyle = t.accent; ctx.globalAlpha = 0.85; ctx.fill(); ctx.restore();
      if (k) { C.rrect(ctx, px + 4 + bw * uFrac * u, by, bw * (1 - uFrac) * u, 12, 4); ctx.save(); ctx.fillStyle = t.violet; ctx.globalAlpha = 0.85; ctx.fill(); ctx.restore(); }
      ctx.save(); ctx.strokeStyle = t.ink3; ctx.lineWidth = 1; C.rrect(ctx, px + 4, by, bw, 12, 4); ctx.stroke(); ctx.restore();
      var lab = k ? 'ΔU ' + (q * Cv / Cp).toFixed(0) + ' J  +  work ' + (q * R / Cp).toFixed(0) + ' J' : 'all ' + q + ' J goes into ΔU';
      C.text(ctx, lab, px + pw / 2, by + 26, { size: narrow ? 10.5 : 11.5, weight: 700, color: t.ink2 });
    });
    C.text(ctx, (narrow ? '1 mol at 300 K, 1 bar; Cᵥ = ' : '1 mol of a ' + gs.name.replace(/ \(.*\)/, '') + ' ideal gas at 300 K and 1 bar; Cᵥ = ') + (gs.cv === 1.5 ? '3/2' : gs.cv === 2.5 ? '5/2' : '3') + ' R', s.w / 2, s.h - 14, { size: narrow ? 10 : 11, weight: 650, color: t.ink3 });
    outV('+' + dTv.toFixed(1) + ' K', 'q / Cᵥ'); outP('+' + dTp.toFixed(1) + ' K', 'q / Cₚ, with Cₚ = Cᵥ + R');
    outG((Cp / Cv).toFixed(3), 'γ = ' + (gs.cv === 1.5 ? '5/3' : gs.cv === 2.5 ? '7/5' : '4/3')); outW((R * dTp).toFixed(0) + ' J', 'p ΔV = R ΔT for 1 mol');
  });
}, { unitsWide: 10, aspect: 0.62, minHeight: 400, maxHeight: 500, hint: '' });

/* ═══════════════════════════ Lesson 5: two calorimeters ═══════════════════════════ */
Sim.register('cth-calorimeter-lab', function (stage) {
  'use strict';
  var C = CTH;
  var EXP = [
    { kind: 'cup', name: 'Neutralise HCl with NaOH', sub: '50 mL of 1.0 M HCl + 50 mL of 1.0 M NaOH', m: 100, n: 0.050, dH: -57.1, per: 'per mol of water formed', what: 'ΔH of neutralisation' },
    { kind: 'cup', name: 'Dissolve NH₄NO₃ (a cold pack)', sub: '8.0 g of NH₄NO₃ stirred into 100 g of water', m: 108, n: 8.0 / 80.04, dH: 25.7, per: 'per mol of NH₄NO₃', what: 'ΔH of solution' },
    { kind: 'cup', name: 'Dissolve CaCl₂ (a hot pack)', sub: '5.55 g of anhydrous CaCl₂ stirred into 100 g of water', m: 105.55, n: 5.55 / 110.98, dH: -81.3, per: 'per mol of CaCl₂', what: 'ΔH of solution' },
    { kind: 'bomb', name: 'Calibrate: burn benzoic acid', sub: '1.000 g of benzoic acid, which is known to release 26.43 kJ/g', mass: 1, qkJ: 26.43, Ccal: 10.0, calib: true },
    { kind: 'bomb', name: 'Burn naphthalene', sub: '0.500 g of naphthalene, C₁₀H₈ (M = 128.2 g/mol)', mass: 0.5, M: 128.17, dU: -5152, dng: -2, Ccal: 10.0 },
    { kind: 'bomb', name: 'Burn sucrose', sub: '1.000 g of sucrose, C₁₂H₂₂O₁₁ (M = 342.3 g/mol)', mass: 1, M: 342.30, dU: -5640, dng: 0, Ccal: 10.0 },
  ];
  var ei = 0, prog = 0, run = 0, timer = 0, DUR = 5200, T0 = 25.0, START = 20, END = 140;
  var outT = stage.readout('Thermometer'), outD = stage.readout('ΔT'), outQ = stage.readout('Heat q'), outRes = stage.readout('Result');
  C.cycler(stage, '', EXP.map(function (e) { return e.name; }), function (i) { ei = i; prog = 0; clearInterval(timer); timer = 0; C.fx('tick'); });
  stage.button({ label: 'Start (mix or ignite)', onClick: function () { start(); } });
  function start() {
    run = performance.now(); prog = 0; clearInterval(timer); C.fx('reveal');
    if (!C.motion()) { prog = 1; stage.invalidate(); return; }
    timer = setInterval(function () { prog = Math.min(1, (performance.now() - run) / DUR); stage.invalidate(); if (prog >= 1) { clearInterval(timer); timer = 0; C.fx('complete'); } }, 30);
  }
  function deltaT(e) {
    if (e.kind === 'cup') return -e.n * e.dH * 1000 / (e.m * 4.18);
    if (e.calib) return e.qkJ / e.Ccal;
    return (e.mass / e.M) * -e.dU / e.Ccal;
  }
  function Tat(e, time) { var tau = e.kind === 'cup' ? 9 : 16; return time < START ? T0 : T0 + deltaT(e) * (1 - Math.exp(-(time - START) / tau)); }
  stage.draw(function (ctx, s) {
    var t = s.theme, e = EXP[ei], dT = deltaT(e), simT = prog * END, Tn = prog > 0 ? Tat(e, simT) : T0, narrow = s.w < 560, done = prog >= 1;
    C.wrap(ctx, e.sub, 16, 10, s.w - 32, { size: narrow ? 11 : 12, weight: 650, color: t.ink2 });
    // ── the apparatus (left) ──
    var aw = narrow ? s.w * 0.38 : Math.min(230, s.w * 0.34), ax = 12, top = 58, bot = s.h - (narrow ? 112 : 96), cxm = ax + aw / 2;
    var hot = C.clamp((Tn - T0) / 10, -1, 1);
    if (e.kind === 'cup') {
      var cw = aw * 0.62, ch2 = (bot - top) * 0.6, cy = bot - ch2;
      [[0, t.ink3], [6, t.ink2]].forEach(function (z) {
        var o = z[0]; ctx.save(); ctx.strokeStyle = z[1]; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(cxm - cw / 2 - 8 + o, cy + o); ctx.lineTo(cxm - cw / 2 + 4 + o, bot - o); ctx.lineTo(cxm + cw / 2 - 4 - o, bot - o); ctx.lineTo(cxm + cw / 2 + 8 - o, cy + o); ctx.stroke(); ctx.restore();
      });
      ctx.save(); ctx.fillStyle = hot >= 0 ? t.pos : t.neg; ctx.globalAlpha = 0.12 + 0.2 * Math.abs(hot); ctx.beginPath(); ctx.moveTo(cxm - cw / 2 + 1, cy + 22); ctx.lineTo(cxm - cw / 2 + 11, bot - 7); ctx.lineTo(cxm + cw / 2 - 11, bot - 7); ctx.lineTo(cxm + cw / 2 - 1, cy + 22); ctx.closePath(); ctx.fill(); ctx.restore();
      C.line(ctx, cxm - cw / 2 - 12, cy - 2, cxm + cw / 2 + 12, cy - 2, t.ink2, 4);
      C.text(ctx, 'two nested foam cups', cxm, bot + 12, { size: 10, weight: 650, color: t.ink3 });
      var st = C.motion() && prog > 0 && !done ? Math.sin(s.time * 6) * 5 : 0; C.line(ctx, cxm + cw * 0.22 + st, cy - 26, cxm + cw * 0.22 + st, bot - 16, t.ink3, 2.2); C.text(ctx, 'stirrer', cxm + cw * 0.22, cy - 34, { size: 9.5, color: t.ink3, weight: 650 });
      C.thermometer(ctx, cxm - cw * 0.1, cy - 52, bot - cy + 10, (Tn - 15) / 22, t, '');
    } else {
      var bw = aw * 0.84, bh = (bot - top) * 0.72, by = bot - bh;
      C.rrect(ctx, cxm - bw / 2, by, bw, bh, [4, 4, 12, 12]); ctx.save(); ctx.fillStyle = t.accent; ctx.globalAlpha = 0.12 + 0.12 * Math.max(0, hot); ctx.fill(); ctx.strokeStyle = t.ink2; ctx.lineWidth = 1.8; ctx.globalAlpha = 1; ctx.stroke(); ctx.restore();
      var kw = bw * 0.42, kh = bh * 0.5, kx = cxm - kw / 2 + bw * 0.08, ky = by + bh * 0.35;
      C.rrect(ctx, kx, ky, kw, kh, 10); ctx.save(); ctx.fillStyle = t.ink3; ctx.globalAlpha = 0.5; ctx.fill(); ctx.strokeStyle = t.ink; ctx.lineWidth = 2; ctx.globalAlpha = 1; ctx.stroke(); ctx.restore();
      C.text(ctx, 'steel bomb', kx + kw / 2, ky + kh + 12, { size: 9.5, color: t.ink3, weight: 650 });
      C.line(ctx, kx + kw * 0.3, ky, kx + kw * 0.3, by - 22, t.warn, 1.5); C.line(ctx, kx + kw * 0.7, ky, kx + kw * 0.7, by - 22, t.warn, 1.5);
      var burning = prog > 0 && simT > START && simT < START + 6;
      if (burning || (prog > 0 && simT >= START && simT < START + 10)) { var fl = C.clamp(1 - (simT - START) / 10, 0, 1); C.flame(ctx, kx + kw / 2, ky + kh - 10, fl, t, s.time); }
      C.thermometer(ctx, cxm - bw * 0.32, by - 40, bh * 0.8, (Tn - 22) / 8, t, '');
      C.text(ctx, 'water bath', cxm, bot + 14, { size: 10, weight: 650, color: t.ink3 });
    }
    C.text(ctx, Tn.toFixed(2) + ' °C', cxm, top - 4, { size: 15, weight: 800, color: hot > 0.05 ? t.pos : hot < -0.05 ? t.neg : t.ink });
    // ── temperature against time (right) ──
    var Tlo = Math.min(T0, T0 + dT) - 1, Thi = Math.max(T0, T0 + dT) + 1;
    var g = { x0: ax + aw + (narrow ? 34 : 46), y0: bot, w: 0, h: bot - top - 6, xmax: END, ymax: Thi, ymin: Tlo, xstep: 20, ystep: (Thi - Tlo) > 8 ? 2 : 1, xlab: 2, ylab: (Thi - Tlo) > 8 ? 2 : 1, xl: 't / s', yl: 'T / °C' };
    g.w = s.w - g.x0 - 14;
    var A = C.axes(ctx, g, t);
    ctx.save(); ctx.strokeStyle = hot >= 0 ? t.pos : t.neg; ctx.lineWidth = 2.4; ctx.beginPath();
    var tmax = prog > 0 ? simT : 0; for (var tt = 0; tt <= tmax; tt += 0.5) { var py = A.Y(Tat(e, tt)); if (tt === 0) ctx.moveTo(A.X(tt), py); else ctx.lineTo(A.X(tt), py); } ctx.stroke(); ctx.restore();
    if (prog <= 0) C.dot(ctx, A.X(0), A.Y(T0), 4, t.ink);
    if (done) { C.line(ctx, A.X(START), A.Y(T0), A.X(END), A.Y(T0), t.ink3, 1, [3, 4]); C.line(ctx, A.X(END - 8), A.Y(T0), A.X(END - 8), A.Y(T0 + dT), t.warn, 2); C.text(ctx, 'ΔT', A.X(END - 8) - 14, A.Y(T0 + dT / 2), { size: 12, weight: 800, color: t.warn }); }
    C.text(ctx, START + ' s: ' + (e.kind === 'cup' ? 'mix' : 'ignite'), A.X(START) + 4, g.y0 - g.h + 10, { size: 10, color: t.ink3, weight: 650, align: 'left' });
    // ── the sum ──
    var line1, line2, res, sub;
    if (e.kind === 'cup') {
      var qs = e.m * 4.18 * dT, dH = -qs / e.n / 1000;
      line1 = 'q(solution) = m c ΔT = ' + e.m.toFixed(0) + ' g × 4.18 J/(g·K) × ' + C.signed(dT, 2) + ' K = ' + C.signed(qs, 0) + ' J';
      line2 = e.what + ' = −q / n = ' + C.signed(-qs, 0) + ' J ÷ ' + e.n.toFixed(4) + ' mol = ' + C.signed(dH, 1) + ' kJ/mol';
      res = C.signed(dH, 1) + ' kJ/mol'; sub = e.what + ', ' + e.per;
    } else if (e.calib) {
      line1 = 'The burn releases 26.43 kJ; the bath warms by ' + dT.toFixed(3) + ' K.';
      line2 = 'Calorimeter constant C = q / ΔT = 26.43 kJ ÷ ' + dT.toFixed(3) + ' K = ' + (26.43 / dT).toFixed(2) + ' kJ/K';
      res = (26.43 / dT).toFixed(2) + ' kJ/K'; sub = 'heat capacity of bomb + water';
    } else {
      var qb = e.Ccal * dT, n = e.mass / e.M, dU = -qb / n, dHc = dU + e.dng * C.R * 298 / 1000;
      line1 = 'q = C ΔT = ' + e.Ccal.toFixed(2) + ' kJ/K × ' + dT.toFixed(3) + ' K = ' + qb.toFixed(2) + ' kJ;   ΔcU = −q / n = ' + C.signed(dU, 0) + ' kJ/mol';
      line2 = 'ΔcH = ΔcU + Δn(gas)RT = ' + C.signed(dU, 0) + ' + (' + C.signed(e.dng, 0) + ')(8.314 × 298 / 1000) = ' + C.signed(dHc, 0) + ' kJ/mol';
      res = C.signed(dU, 0) + ' kJ/mol'; sub = 'ΔcU (constant volume)';
    }
    if (done) { var y1 = s.h - (narrow ? 66 : 54); y1 += C.wrap(ctx, line1, 16, y1, s.w - 32, { size: narrow ? 10.5 : 11.5, weight: 650, color: t.ink2 }); C.wrap(ctx, line2, 16, y1 + 2, s.w - 32, { size: narrow ? 10.5 : 11.5, weight: 750, color: t.accent }); }
    else C.text(ctx, prog > 0 ? 'Watch the thermometer…' : 'Press “Start” to ' + (e.kind === 'cup' ? 'mix the solutions' : 'fire the bomb'), s.w / 2, s.h - 40, { size: 12, weight: 700, color: t.ink3 });
    outT(Tn.toFixed(2) + ' °C', e.kind === 'cup' ? 'open to the air: constant p' : 'sealed: constant V');
    outD(prog > 0 ? C.signed(Tn - T0, 2) + ' K' : '—', done ? (dT > 0 ? 'heat released into the water' : 'heat taken from the water') : '');
    outQ(done ? (e.kind === 'cup' ? C.signed(e.m * 4.18 * dT, 0) + ' J' : (e.Ccal * dT).toFixed(2) + ' kJ') : '—', e.kind === 'cup' ? 'gained by the solution' : 'released by the burn');
    outRes(done ? res : '—', done ? sub : (e.kind === 'cup' ? 'q(p) = ΔH' : 'q(V) = ΔU'));
  });
}, { unitsWide: 10, aspect: 0.7, minHeight: 470, maxHeight: 560, hint: '' });

/* ═══════════════════════════ Lesson 6: Hess’s law puzzles ═══════════════════════════ */
Sim.register('cth-hess-lab', function (stage) {
  'use strict';
  var C = CTH, MULT = [0, 1, 2, 0.5, -0.5, -1, -2];
  function E(l, r, dH) { return { l: l, r: r, dH: dH }; }
  var PUZ = [
    { name: 'Carbon monoxide', target: E([[1, 'C(gr)'], [0.5, 'O2(g)']], [[1, 'CO(g)']]), given: [E([[1, 'C(gr)'], [1, 'O2(g)']], [[1, 'CO2(g)']], -393.5), E([[1, 'CO(g)'], [0.5, 'O2(g)']], [[1, 'CO2(g)']], -283.0)], ans: [1, -1] },
    { name: 'Methane', target: E([[1, 'C(gr)'], [2, 'H2(g)']], [[1, 'CH4(g)']]), given: [E([[1, 'C(gr)'], [1, 'O2(g)']], [[1, 'CO2(g)']], -393.5), E([[1, 'H2(g)'], [0.5, 'O2(g)']], [[1, 'H2O(l)']], -285.8), E([[1, 'CH4(g)'], [2, 'O2(g)']], [[1, 'CO2(g)'], [2, 'H2O(l)']], -890.3)], ans: [1, 2, -1] },
    { name: 'Graphite → diamond', target: E([[1, 'C(gr)']], [[1, 'C(dia)']]), given: [E([[1, 'C(gr)'], [1, 'O2(g)']], [[1, 'CO2(g)']], -393.5), E([[1, 'C(dia)'], [1, 'O2(g)']], [[1, 'CO2(g)']], -395.4)], ans: [1, -1] },
    { name: 'Sulfur trioxide', target: E([[1, 'S(s)'], [1.5, 'O2(g)']], [[1, 'SO3(g)']]), given: [E([[1, 'S(s)'], [1, 'O2(g)']], [[1, 'SO2(g)']], -296.8), E([[2, 'SO2(g)'], [1, 'O2(g)']], [[2, 'SO3(g)']], -197.8)], ans: [1, 0.5] },
    { name: 'Acetylene', target: E([[2, 'C(gr)'], [1, 'H2(g)']], [[1, 'C2H2(g)']]), given: [E([[1, 'C(gr)'], [1, 'O2(g)']], [[1, 'CO2(g)']], -393.5), E([[1, 'H2(g)'], [0.5, 'O2(g)']], [[1, 'H2O(l)']], -285.8), E([[1, 'C2H2(g)'], [2.5, 'O2(g)']], [[2, 'CO2(g)'], [1, 'H2O(l)']], -1299.6)], ans: [2, 1, -1] },
  ];
  var pi = 0, m = [0, 0, 0], solved = false;
  var outS = stage.readout('Your sum'), outT = stage.readout('Target');
  C.cycler(stage, 'Puzzle: ', PUZ.map(function (p) { return p.name; }), function (i) { pi = i; m = [0, 0, 0]; solved = false; sync(); C.fx('tick'); });
  var btns = [0, 1, 2].map(function (k) {
    return stage.button({ label: '', onClick: function () { var j = (MULT.indexOf(m[k]) + 1) % MULT.length; m[k] = MULT[j]; sync(); C.fx('tick'); } });
  });
  stage.button({ label: 'Show me', onClick: function () { var a = PUZ[pi].ans; m = [a[0] || 0, a[1] || 0, a[2] || 0]; sync(); } });
  stage.button({ label: 'Clear', onClick: function () { m = [0, 0, 0]; solved = false; sync(); } });
  function cf(c) {
    c = Math.abs(c);
    if (Math.abs(c - 1) < 1e-9) return '';
    if (Math.abs(c - Math.round(c)) < 1e-9) return String(Math.round(c));
    var h = Math.round(c * 2); if (Math.abs(c * 2 - h) < 1e-9) return h === 1 ? '½ ' : h + '/2 ';
    var q = Math.round(c * 4); if (Math.abs(c * 4 - q) < 1e-9) return q === 1 ? '¼ ' : q + '/4 ';
    return c.toFixed(2) + ' ';
  }
  function mlab(x) { return x === 0 ? '× 0' : (x < 0 ? '× −' : '× ') + (Math.abs(x) === 0.5 ? '½' : Math.abs(x)); }
  function side(list) { return list.map(function (z) { return cf(z[0]) + z[1]; }).join(' + '); }
  function str(eq) { return side(eq.l) + ' → ' + side(eq.r); }
  function scaled(eq, k) {
    var f = Math.abs(k), sc = function (list) { return list.map(function (z) { return [z[0] * f, z[1]]; }); };
    return k < 0 ? E(sc(eq.r), sc(eq.l), -eq.dH * f) : E(sc(eq.l), sc(eq.r), eq.dH * f);
  }
  function net(eqs, ks) {
    var tot = {}, order = [], dH = 0;
    eqs.forEach(function (eq, i) {
      var k = ks[i] || 0; if (!k) return; dH += eq.dH * k;
      eq.l.forEach(function (z) { if (!(z[1] in tot)) { tot[z[1]] = 0; order.push(z[1]); } tot[z[1]] -= z[0] * k; });
      eq.r.forEach(function (z) { if (!(z[1] in tot)) { tot[z[1]] = 0; order.push(z[1]); } tot[z[1]] += z[0] * k; });
    });
    var l = [], r = [];
    order.forEach(function (sp) { var v = tot[sp]; if (Math.abs(v) < 1e-9) return; (v < 0 ? l : r).push([Math.abs(v), sp]); });
    return { l: l, r: r, dH: dH, map: tot };
  }
  function same(a, target) {
    var want = {}; target.l.forEach(function (z) { want[z[1]] = (want[z[1]] || 0) - z[0]; }); target.r.forEach(function (z) { want[z[1]] = (want[z[1]] || 0) + z[0]; });
    var keys = Object.keys(want).concat(Object.keys(a.map));
    return keys.every(function (k) { return Math.abs((want[k] || 0) - (a.map[k] || 0)) < 1e-9; });
  }
  function sync() {
    var P = PUZ[pi];
    btns.forEach(function (b, k) { b.hidden = k >= P.given.length; b.textContent = '(' + 'i ii iii'.split(' ')[k] + ') ' + mlab(m[k]); b.setAttribute('aria-pressed', String(m[k] !== 0)); });
    stage.invalidate();
  }
  sync();
  stage.draw(function (ctx, s) {
    var t = s.theme, P = PUZ[pi], narrow = s.w < 560, x0 = 16, W = s.w - 32, y = 22, fsMax = narrow ? 13 : 15;
    var sum = net(P.given, m), ok = (m[0] || m[1] || m[2]) && same(sum, P.target);
    C.text(ctx, 'Target: find ΔH for', x0, y, { size: 11.5, weight: 800, color: t.ink3, align: 'left' }); y += 20;
    var ts = str(P.target), tfs = C.fit(ctx, ts, W, fsMax + 2);
    C.chem(ctx, ts, x0, y, { size: tfs, weight: 700, color: t.ink, align: 'left' }); y += 30;
    C.text(ctx, narrow ? 'Given (use the buttons below):' : 'Given (use the buttons below to reverse or scale each one):', x0, y, { size: 11, weight: 700, color: t.ink3, align: 'left' }); y += 20;
    P.given.forEach(function (eq, k) {
      var on = m[k] !== 0, e2 = on ? scaled(eq, m[k]) : eq, es = str(e2), lab = '(' + 'i ii iii'.split(' ')[k] + ') ', dh = 'ΔH = ' + C.signed(e2.dH, 1) + ' kJ';
      var dw = C.width(ctx, dh, 12, 700) + 14, fs = C.fit(ctx, lab + es, W - dw, fsMax);
      C.chem(ctx, lab + es, x0, y, { size: fs, weight: on ? 650 : 520, color: on ? t.ink : t.ink3, alpha: on ? 1 : 0.65, align: 'left' });
      C.text(ctx, dh, x0 + W, y, { size: 12, weight: 700, color: on ? (m[k] < 0 ? t.violet : t.accent) : t.ink3, align: 'right' });
      C.text(ctx, on ? mlab(m[k]) + (m[k] < 0 ? '  (reversed, so the sign of ΔH flips)' : '') : '× 0: not used yet', x0 + 18, y + 16, { size: 10, weight: 650, color: on ? t.ink3 : t.ink3, align: 'left', alpha: 0.9 });
      y += 40;
    });
    C.line(ctx, x0, y - 8, x0 + W, y - 8, t.ink3, 1.2, null, 0.7);
    var nstr = sum.l.length || sum.r.length ? side(sum.l) + ' → ' + side(sum.r) : '(nothing yet)';
    var nfs = C.fit(ctx, 'Sum: ' + nstr, W, fsMax + 1);
    C.chem(ctx, 'Sum: ' + nstr, x0, y + 8, { size: nfs, weight: 750, color: ok ? t.ok : t.ink, align: 'left' });
    C.text(ctx, 'ΔH = ' + C.signed(sum.dH, 1) + ' kJ', x0 + W, y + 34, { size: 14, weight: 800, color: ok ? t.ok : t.accent, align: 'right' });
    if (ok) C.text(ctx, '✓ Matches the target. Species on both sides cancelled, exactly like algebra.', x0, y + 34, { size: narrow ? 10.5 : 11.5, weight: 750, color: t.ok, align: 'left' });
    else if (sum.l.length || sum.r.length) C.text(ctx, 'Not the target yet: compare it with the line at the top.', x0, y + 34, { size: narrow ? 10.5 : 11.5, weight: 650, color: t.ink3, align: 'left' });
    if (ok && !solved) { solved = true; C.fx('complete'); }
    if (!ok) solved = false;
    outS(sum.l.length || sum.r.length ? C.signed(sum.dH, 1) + ' kJ' : '—', ok ? 'solved' : 'ΣΔH of the scaled equations');
    outT(ok ? C.signed(sum.dH, 1) + ' kJ' : '?', P.name);
  });
}, { unitsWide: 10, aspect: 0.4, minHeight: 300, maxHeight: 330, hint: '' });

/* ═══════════════════════════ Lesson 7: break, then make ═══════════════════════════ */
Sim.register('cth-bonds-lab', function (stage) {
  'use strict';
  var C = CTH;
  var RX = [
    { eq: 'H2(g) + Cl2(g) → 2HCl(g)', atoms: '2H + 2Cl', br: [[1, 'H–H', 436], [1, 'Cl–Cl', 242]], mk: [[2, 'H–Cl', 431]], real: -184.6 },
    { eq: '2H2(g) + O2(g) → 2H2O(g)', atoms: '4H + 2O', br: [[2, 'H–H', 436], [1, 'O=O', 498]], mk: [[4, 'O–H', 464]], real: -483.6 },
    { eq: 'CH4(g) + 2O2(g) → CO2(g) + 2H2O(g)', atoms: 'C + 4H + 4O', br: [[4, 'C–H', 414], [2, 'O=O', 498]], mk: [[2, 'C=O', 804], [4, 'O–H', 464]], real: -802.3 },
    { eq: 'C2H4(g) + H2(g) → C2H6(g)', atoms: '2C + 6H', br: [[1, 'C=C', 611], [4, 'C–H', 414], [1, 'H–H', 436]], mk: [[1, 'C–C', 347], [6, 'C–H', 414]], real: -136.9 },
    { eq: 'N2(g) + 3H2(g) → 2NH3(g)', atoms: '2N + 6H', br: [[1, 'N≡N', 946], [3, 'H–H', 436]], mk: [[6, 'N–H', 389]], real: -92.2 },
  ];
  var ri = 0, prog = 1, run = 0, timer = 0, DUR = 3400;
  var outB = stage.readout('Energy in: bonds broken'), outM = stage.readout('Energy out: bonds made'), outE = stage.readout('ΔH estimate'), outR = stage.readout('Measured ΔH');
  C.cycler(stage, '', RX.map(function (r) { return r.eq.replace(/\(g\)/g, '').replace(/([A-Za-z)])(\d)/g, function (a, b, c) { return b + '₀₁₂₃₄₅₆₇₈₉'[+c]; }); }), function (i) { ri = i; prog = 1; C.fx('tick'); });
  stage.button({ label: 'Play: break, then make', onClick: function () { start(); } });
  function start() {
    run = performance.now(); prog = 0; clearInterval(timer); C.fx('reveal');
    if (!C.motion()) { prog = 1; stage.invalidate(); return; }
    timer = setInterval(function () { prog = Math.min(1, (performance.now() - run) / DUR); stage.invalidate(); if (prog >= 1) { clearInterval(timer); timer = 0; C.fx('complete'); } }, 30);
  }
  function total(list) { return list.reduce(function (a, z) { return a + z[0] * z[2]; }, 0); }
  stage.draw(function (ctx, s) {
    var t = s.theme, r = RX[ri], B = total(r.br), M = total(r.mk), dH = B - M, narrow = s.w < 560;
    var up = C.ease(C.clamp(prog / 0.45, 0, 1)), down = C.ease(C.clamp((prog - 0.5) / 0.45, 0, 1));
    var top = 40, bot = s.h - (narrow ? 128 : 104), lo = Math.min(0, dH), hi = B, Y = function (E) { return bot - (E - lo) / (hi - lo) * (bot - top); };
    var xr = s.w * 0.06, xa = s.w * 0.36, xb = s.w * 0.64, xp = s.w * 0.94;
    // levels
    C.line(ctx, xr, Y(0), xa + 10, Y(0), t.ink, 2.4); C.line(ctx, xa - 10, Y(B), xb + 10, Y(B), t.ink, 2.4, null, up > 0.98 ? 1 : 0.25); C.line(ctx, xb - 10, Y(dH), xp, Y(dH), t.ink, 2.4, null, down > 0.98 ? 1 : 0.25);
    var lhs = r.eq.split(' → ')[0], rhs = r.eq.split(' → ')[1];
    C.chem(ctx, lhs, (xr + xa) / 2, Y(0) + 14, { size: C.fit(ctx, lhs, xa - xr, 13), weight: 650, color: t.ink2 });
    C.chem(ctx, r.atoms + '  (separate gaseous atoms)', (xa + xb) / 2, Y(B) - 14, { size: narrow ? 11 : 12.5, weight: 700, color: up > 0.98 ? t.ink : t.ink3 });
    C.chem(ctx, rhs, (xb + xp) / 2, Y(dH) + 14, { size: C.fit(ctx, rhs, xp - xb, 13), weight: 650, color: down > 0.98 ? t.ink2 : t.ink3 });
    // arrows
    if (up > 0) { Sim.arrow(ctx, xa, Y(0), xa, Y(0) + (Y(B) - Y(0)) * up, { color: t.violet, width: 3, head: 10 }); C.text(ctx, '+' + Math.round(B * up) + ' kJ', xa - 8, Y(B * up / 2), { size: 12, weight: 800, color: t.violet, align: 'right' }); C.text(ctx, 'break', xa - 8, Y(B * up / 2) + 15, { size: 10.5, weight: 650, color: t.violet, align: 'right' }); }
    if (down > 0) { Sim.arrow(ctx, xb, Y(B), xb, Y(B) + (Y(dH) - Y(B)) * down, { color: t.accent, width: 3, head: 10 }); C.text(ctx, '−' + Math.round(M * down) + ' kJ', xb + 8, Y(B - M * down / 2), { size: 12, weight: 800, color: t.accent, align: 'left' }); C.text(ctx, 'make', xb + 8, Y(B - M * down / 2) + 15, { size: 10.5, weight: 650, color: t.accent, align: 'left' }); }
    if (down > 0.98) { C.line(ctx, (xb + xp) / 2, Y(0), xp, Y(0), t.ink3, 1, [3, 4]); Sim.arrow(ctx, xp - 8, Y(0), xp - 8, Y(dH), { color: t.ok, width: 2.4, head: 8 }); C.text(ctx, 'ΔH ≈ ' + C.signed(dH, 0), xp - 14, (Y(0) + Y(dH)) / 2, { size: 12, weight: 800, color: t.ok, align: 'right' }); }
    // the bookkeeping
    var y = s.h - (narrow ? 92 : 74), fs = narrow ? 10.5 : 11.5;
    var bl = 'Broken: ' + r.br.map(function (z) { return z[0] + ' × ' + z[1] + ' (' + z[2] + ')'; }).join(' + ') + ' = ' + B + ' kJ';
    var ml = 'Made: ' + r.mk.map(function (z) { return z[0] + ' × ' + z[1] + ' (' + z[2] + ')'; }).join(' + ') + ' = ' + M + ' kJ';
    y += C.wrap(ctx, bl, 16, y, s.w - 32, { size: fs, weight: 650, color: t.violet });
    y += C.wrap(ctx, ml, 16, y + 2, s.w - 32, { size: fs, weight: 650, color: t.accent }) + 2;
    C.wrap(ctx, 'ΔH ≈ (bonds broken) − (bonds made) = ' + B + ' − ' + M + ' = ' + C.signed(dH, 0) + ' kJ; from enthalpies of formation it is ' + C.signed(r.real, 1) + ' kJ.', 16, y + 2, s.w - 32, { size: fs, weight: 750, color: t.ink });
    outB('+' + B + ' kJ', 'always endothermic'); outM('−' + M + ' kJ', 'always exothermic');
    outE(C.signed(dH, 0) + ' kJ', 'from mean bond enthalpies'); outR(C.signed(r.real, 1) + ' kJ', 'from ΔfH° values');
  });
}, { unitsWide: 10, aspect: 0.62, minHeight: 420, maxHeight: 520, hint: '' });

/* ═══════════════════════════ Lesson 8: the Born–Haber cycle ═══════════════════════════ */
Sim.register('cth-bornhaber-lab', function (stage) {
  'use strict';
  var C = CTH;
  var SALTS = [
    { name: 'NaCl', el: 'Na(s) + ½Cl2(g)', solid: 'NaCl(s)', fH: -411.2, ions: 'Na^+(g) + Cl^−(g)', U: 788, steps: [
      ['Na(s) → Na(g)', 'sublimation of sodium', 108.4], ['Na(g) → Na^+(g) + e^−', 'ionisation enthalpy of Na', 496],
      ['½Cl2(g) → Cl(g)', 'half the bond enthalpy of Cl₂', 121], ['Cl(g) + e^− → Cl^−(g)', 'electron gain enthalpy of Cl', -348.6]] },
    { name: 'KCl', el: 'K(s) + ½Cl2(g)', solid: 'KCl(s)', fH: -437, ions: 'K^+(g) + Cl^−(g)', U: 717, steps: [
      ['K(s) → K(g)', 'sublimation of potassium', 89], ['K(g) → K^+(g) + e^−', 'ionisation enthalpy of K', 419],
      ['½Cl2(g) → Cl(g)', 'half the bond enthalpy of Cl₂', 121], ['Cl(g) + e^− → Cl^−(g)', 'electron gain enthalpy of Cl', -349]] },
    { name: 'LiF', el: 'Li(s) + ½F2(g)', solid: 'LiF(s)', fH: -616, ions: 'Li^+(g) + F^−(g)', U: 1046, steps: [
      ['Li(s) → Li(g)', 'sublimation of lithium', 159], ['Li(g) → Li^+(g) + e^−', 'ionisation enthalpy of Li', 520],
      ['½F2(g) → F(g)', 'half the bond enthalpy of F₂', 79], ['F(g) + e^− → F^−(g)', 'electron gain enthalpy of F', -328]] },
    { name: 'MgO', el: 'Mg(s) + ½O2(g)', solid: 'MgO(s)', fH: -602, ions: 'Mg^2+(g) + O^2−(g)', U: 3845, steps: [
      ['Mg(s) → Mg(g)', 'sublimation of magnesium', 148], ['Mg(g) → Mg^+(g) + e^−', 'first ionisation enthalpy', 738],
      ['Mg^+(g) → Mg^2+(g) + e^−', 'second ionisation enthalpy', 1451], ['½O2(g) → O(g)', 'half the bond enthalpy of O₂', 249],
      ['O(g) + e^− → O^−(g)', 'first electron gain enthalpy', -141], ['O^−(g) + e^− → O^2−(g)', 'second electron gain (uphill!)', 798]] },
  ];
  var si = 0, shown = 99, solve = false;
  var outF = stage.readout('Formation enthalpy'), outU = stage.readout('Lattice enthalpy'), outS = stage.readout('Step');
  C.cycler(stage, 'Salt: ', SALTS.map(function (x) { return x.name; }), function (i) { si = i; shown = 99; C.fx('tick'); });
  stage.button({ label: 'Step by step', onClick: function () { var n = SALTS[si].steps.length + 1; shown = shown >= n ? 0 : shown + 1; C.fx(shown >= n ? 'complete' : 'tick'); } });
  stage.toggle({ label: 'Hide the lattice step (solve for it)', value: false, onChange: function (on) { solve = on; } });
  stage.draw(function (ctx, s) {
    var t = s.theme, S = SALTS[si], n = S.steps.length, k = Math.min(shown, n + 1), narrow = s.w < 560;
    var L = [0]; S.steps.forEach(function (z, i) { L.push(L[i] + z[2]); });
    var Ltop = L[n], lo = Math.min(S.fH, 0) - 40, hi = Math.max.apply(null, L) + 60, top = 30, bot = s.h - (narrow ? 86 : 72);
    var Y = function (E) { return bot - (E - lo) / (hi - lo) * (bot - top); };
    var x0 = 22, x1 = s.w - 18, dx = (x1 - x0) / (n + 2.2), X = function (i) { return x0 + dx * (i + 1); };
    // zero line: the elements
    C.line(ctx, x0, Y(0), X(1) + dx * 0.35, Y(0), t.ink, 2.2);
    C.chem(ctx, S.el, x0 + 14, Y(0) - 11, { size: narrow ? 10.5 : 12, weight: 700, color: t.ink2, align: 'left' });
    for (var i = 1; i <= n; i++) {
      if (i > k) break;
      var z = S.steps[i - 1], xa = X(i), up = z[2] > 0, col = up ? t.violet : t.accent;
      Sim.arrow(ctx, xa, Y(L[i - 1]), xa, Y(L[i]), { color: col, width: 2.6, head: 9 });
      C.line(ctx, xa - dx * 0.35, Y(L[i]), xa + dx * 0.95, Y(L[i]), t.ink2, 1.8);
      C.text(ctx, C.signed(z[2], z[2] % 1 ? 1 : 0), xa + 5, (Y(L[i - 1]) + Y(L[i])) / 2, { size: narrow ? 10 : 11.5, weight: 800, color: col, align: 'left' });
    }
    // the lattice step: gaseous ions → solid
    var xl = X(n + 1);
    if (k > n) {
      if (solve) { Sim.arrow(ctx, xl, Y(Ltop), xl, Y(S.fH), { color: t.warn, width: 2.6, head: 9, dash: [5, 4] }); C.text(ctx, '?', xl - 8, (Y(Ltop) + Y(S.fH)) / 2, { size: 16, weight: 800, color: t.warn, align: 'right' }); }
      else { Sim.arrow(ctx, xl, Y(Ltop), xl, Y(S.fH), { color: t.warn, width: 3, head: 10 }); C.text(ctx, '−' + S.U, xl - 7, (Y(Ltop) + Y(S.fH)) / 2, { size: narrow ? 10.5 : 12, weight: 800, color: t.warn, align: 'right' }); }
      C.chem(ctx, S.ions, xl - 4, Y(Ltop) - 12, { size: narrow ? 10.5 : 12, weight: 700, color: t.ink, align: 'right' });
    }
    // the direct route: the enthalpy of formation
    C.line(ctx, x0, Y(S.fH), x1, Y(S.fH), t.ok, 2.2, null, k > n ? 1 : 0.35);
    C.chem(ctx, S.solid, x1, Y(S.fH) + 13, { size: narrow ? 11 : 12.5, weight: 800, color: t.ok, align: 'right' });
    Sim.arrow(ctx, x0 + 6, Y(0), x0 + 6, Y(S.fH), { color: t.ok, width: 2, head: 8, dash: [4, 4] });
    C.text(ctx, 'ΔfH° = ' + C.signed(S.fH, S.fH % 1 ? 1 : 0), x0 + 12, Y(S.fH) - 11, { size: narrow ? 10.5 : 11.5, weight: 800, color: t.ok, align: 'left' });
    // the caption for the current step
    var cy = s.h - (narrow ? 70 : 56), cap, eq;
    if (k === 0) { eq = S.el; cap = 'Start with the elements in their standard states. Press “Step by step”.'; }
    else if (k <= n) { eq = S.steps[k - 1][0]; cap = 'Step ' + k + ': ' + S.steps[k - 1][1] + ', ' + C.signed(S.steps[k - 1][2], S.steps[k - 1][2] % 1 ? 1 : 0) + ' kJ/mol.'; }
    else { eq = S.ions + ' → ' + S.solid; cap = solve ? 'Going round the cycle must give the same total as the direct route: Σ(steps) − U = ΔfH°, so U = ' + C.num(Ltop, 1) + ' − (' + C.num(S.fH, 1) + ') = ' + Math.round(Ltop - S.fH) + ' kJ/mol.' : 'The gaseous ions snap into a crystal and release the lattice enthalpy, ' + S.U + ' kJ/mol.'; }
    C.chem(ctx, eq, s.w / 2, cy, { size: C.fit(ctx, eq, s.w - 30, 14), weight: 700, color: t.ink });
    C.wrap(ctx, cap, 16, cy + 14, s.w - 32, { size: narrow ? 10.5 : 11.5, weight: 650, color: t.ink2 });
    outF(C.signed(S.fH, S.fH % 1 ? 1 : 0) + ' kJ/mol', 'ΔfH°, the direct route (measured)'); outU(solve && k <= n ? '?' : '+' + Math.round(Ltop - S.fH) + ' kJ/mol', 'to pull 1 mol of solid apart into gaseous ions');
    outS(k > n ? 'cycle complete' : k + ' of ' + (n + 1), 'Σ steps = ' + C.signed(Ltop, Ltop % 1 ? 1 : 0) + ' kJ');
  });
}, { unitsWide: 10, aspect: 0.66, minHeight: 440, maxHeight: 540, hint: '' });

/* ═══════════════════════════ Lesson 9: let the gas go ═══════════════════════════ */
Sim.register('cth-entropy-lab', function (stage) {
  'use strict';
  var C = CTH, NS = [4, 10, 40, 200], ni = 1, N = NS[ni], P = [], open = false, hits = 0, wasAll = true, hist = [], tick = C.clock(), lastSample = 0;
  var outL = stage.readout('On the left now'), outW = stage.readout('Ways W for this split'), outP = stage.readout('Chance all are on the left'), outT = stage.readout('Wait to see that once');
  C.cycler(stage, 'Molecules: ', NS.map(String), function (i) { ni = i; N = NS[i]; reset(); C.fx('tick'); }, 1);
  var ob = stage.button({ label: 'Remove the partition', onClick: function () { if (open) reset(); else release(); } });
  function reset() {
    P = []; for (var i = 0; i < N; i++) { var a = Math.random() * Math.PI * 2, v = 0.25 + Math.random() * 0.3; P.push({ x: 0.03 + Math.random() * 0.44, y: 0.05 + Math.random() * 0.9, vx: Math.cos(a) * v, vy: Math.sin(a) * v }); }
    open = false; hits = 0; wasAll = true; hist = []; ob.textContent = 'Remove the partition'; stage.setAnimating(true); stage.invalidate();
  }
  function release() {
    open = true; ob.textContent = 'Put it back and start again'; C.fx('reveal');
    if (!C.motion()) P.forEach(function (p) { p.x = 0.02 + Math.random() * 0.96; });
  }
  function log10C(n, k) { var s = 0; for (var i = 1; i <= k; i++) s += Math.log10((n - k + i) / i); return s; }
  function wait(lgSec) {
    if (lgSec < Math.log10(60)) return Math.pow(10, lgSec).toPrecision(2) + ' s';
    if (lgSec < Math.log10(3600)) return (Math.pow(10, lgSec) / 60).toPrecision(2) + ' min';
    if (lgSec < Math.log10(86400)) return (Math.pow(10, lgSec) / 3600).toPrecision(2) + ' h';
    var lgYr = lgSec - Math.log10(3.156e7);
    if (lgYr < 0) return (Math.pow(10, lgSec) / 86400).toPrecision(2) + ' days';
    if (lgYr < 10.14) return C.sciLog(lgYr, 1) + ' years';
    return C.sciLog(lgYr - Math.log10(1.38e10), 1) + ' × the age of the Universe';
  }
  reset();
  stage.draw(function (ctx, s) {
    var t = s.theme, dt = tick(s, C.motion()), narrow = s.w < 560;
    var bx = 16, by = 26, bw = s.w - 32, bh = Math.max(120, (s.h - 40) * 0.5), r = N > 100 ? 2.4 : N > 20 ? 3.4 : 5.5;
    // move
    var steps = dt > 0 ? 3 : 0;
    for (var it = 0; it < steps; it++) P.forEach(function (p) {
      p.x += p.vx * dt / steps; p.y += p.vy * dt / steps * bw / bh * 0.5;
      var right = open ? 0.99 : 0.49;
      if (p.x < 0.01) { p.x = 0.01; p.vx = Math.abs(p.vx); } if (p.x > right) { p.x = right; p.vx = -Math.abs(p.vx); }
      if (p.y < 0.02) { p.y = 0.02; p.vy = Math.abs(p.vy); } if (p.y > 0.98) { p.y = 0.98; p.vy = -Math.abs(p.vy); }
    });
    var nL = P.filter(function (p) { return p.x < 0.5; }).length;
    if (open) { var all = nL === N; if (all && !wasAll) hits++; wasAll = all; if (s.time - lastSample > 0.05) { hist.push(nL / N); if (hist.length > 240) hist.shift(); lastSample = s.time; } }
    // draw the box
    C.rrect(ctx, bx, by, bw, bh, 10); ctx.save(); ctx.fillStyle = t.accent; ctx.globalAlpha = 0.06; ctx.fill(); ctx.strokeStyle = t.ink2; ctx.lineWidth = 2; ctx.globalAlpha = 1; ctx.stroke(); ctx.restore();
    if (!open) { C.line(ctx, bx + bw / 2, by, bx + bw / 2, by + bh, t.warn, 3); C.text(ctx, 'vacuum', bx + bw * 0.75, by + bh / 2, { size: 13, weight: 700, color: t.ink3 }); }
    else C.line(ctx, bx + bw / 2, by + 4, bx + bw / 2, by + bh - 4, t.ink3, 1, [3, 5], 0.6);
    P.forEach(function (p) { C.dot(ctx, bx + p.x * bw, by + p.y * bh, r, p.x < 0.5 ? t.violet : t.accent, 0.9); });
    C.text(ctx, 'left: ' + nL, bx + bw * 0.25, by + bh + 14, { size: 11.5, weight: 750, color: t.violet }); C.text(ctx, 'right: ' + (N - nL), bx + bw * 0.75, by + bh + 14, { size: 11.5, weight: 750, color: t.accent });
    // the history of the fraction on the left
    var gy = by + bh + 34, gh = s.h - gy - 26, gx = bx + 30, gw = bw - 34;
    if (gh > 40) {
      C.line(ctx, gx, gy, gx, gy + gh, t.ink3, 1.2); C.line(ctx, gx, gy + gh, gx + gw, gy + gh, t.ink3, 1.2);
      C.line(ctx, gx, gy + gh / 2, gx + gw, gy + gh / 2, t.ink3, 1, [3, 4], 0.7);
      C.text(ctx, '1', gx - 6, gy, { size: 10, color: t.ink3, align: 'right' }); C.text(ctx, '½', gx - 6, gy + gh / 2, { size: 10, color: t.ink3, align: 'right' }); C.text(ctx, '0', gx - 6, gy + gh, { size: 10, color: t.ink3, align: 'right' });
      C.text(ctx, 'fraction of molecules on the left, over time', gx + gw, gy - 8, { size: 10.5, color: t.ink3, align: 'right', weight: 650 });
      if (hist.length > 1) { ctx.save(); ctx.strokeStyle = t.violet; ctx.lineWidth = 2; ctx.beginPath(); hist.forEach(function (h, i) { var x = gx + gw * i / 239, y = gy + gh * (1 - h); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); ctx.restore(); }
      else C.text(ctx, open ? '' : 'All ' + N + ' molecules start on the left.', gx + gw / 2, gy + gh * 0.3, { size: 12, weight: 650, color: t.ink3 });
    }
    var lgW = log10C(N, nL), lgP = -N * Math.log10(2);
    outL(nL + ' of ' + N, open ? (hits ? 'all back on the left ' + hits + (hits === 1 ? ' time' : ' times') : 'free to wander') : 'held by the partition');
    outW(lgW < 6 ? String(Math.round(Math.pow(10, lgW))) : C.sciLog(lgW, 2), 'most ways when the split is even');
    outP('1 in ' + C.sciLog(-lgP, 2), '(½)^N');
    outT(wait(-lgP - 3), 'looking 1000 times a second');
  });
}, { unitsWide: 10, aspect: 0.66, minHeight: 400, maxHeight: 520, hint: '' });

/* ═══════════════════════════ Lesson 10: ΔG against temperature ═══════════════════════════ */
Sim.register('cth-gibbs-lab', function (stage) {
  'use strict';
  var C = CTH;
  var PRE = [
    { name: 'Ice melting', eq: 'H2O(s) → H2O(l)', dH: 6.01, dS: 22.0, Tmax: 400 },
    { name: 'Water boiling', eq: 'H2O(l) → H2O(g)', dH: 40.7, dS: 109.1, Tmax: 600 },
    { name: 'Limestone in a kiln', eq: 'CaCO3(s) → CaO(s) + CO2(g)', dH: 178.3, dS: 160.2, Tmax: 2000 },
    { name: 'Making ammonia', eq: 'N2(g) + 3H2(g) → 2NH3(g)', dH: -92.2, dS: -198.7, Tmax: 1000 },
    { name: 'N₂O₄ splitting', eq: 'N2O4(g) → 2NO2(g)', dH: 57.2, dS: 175.8, Tmax: 700 },
    { name: 'MgO + C (a PYQ)', eq: 'MgO(s) + C(s) → Mg(s) + CO(g)', dH: 491.1, dS: 198.0, Tmax: 3500 },
    { name: 'Burning hydrogen', eq: '2H2(g) + O2(g) → 2H2O(g)', dH: -483.6, dS: -88.9, Tmax: 3500 },
  ];
  var pi = 0, dH = PRE[0].dH, dS = PRE[0].dS, Tmax = PRE[0].Tmax, edited = false, H = stage.handle({ x: 0, y: 0, radius: 12 }), T = 300, placed = false;
  var outT = stage.readout('Temperature'), outG = stage.readout('ΔG° = ΔH° − TΔS°'), outK = stage.readout('Equilibrium constant'), outV = stage.readout('Verdict');
  var sH, sS;
  C.cycler(stage, 'Reaction: ', PRE.map(function (p) { return p.name; }), function (i) { pi = i; dH = PRE[i].dH; dS = PRE[i].dS; Tmax = PRE[i].Tmax; edited = false; sH.set(dH); sS.set(dS); T = Math.min(Tmax * 0.98, 298); placed = false; C.fx('tick'); });
  sH = stage.slider({ label: 'ΔH°', min: -600, max: 600, step: 0.1, value: dH, format: function (v) { return C.signed(v, 1) + ' kJ'; }, onInput: function (v) { dH = v; edited = true; } });
  sS = stage.slider({ label: 'ΔS°', min: -400, max: 400, step: 0.1, value: dS, format: function (v) { return C.signed(v, 1) + ' J/K'; }, onInput: function (v) { dS = v; edited = true; } });
  function nice(x) { var e = Math.pow(10, Math.floor(Math.log10(x))), m = x / e; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e; }
  stage.draw(function (ctx, s) {
    var t = s.theme, narrow = s.w < 560, G0 = dH, G1 = dH - Tmax * dS / 1000;
    var lo = Math.min(0, G0, G1), hi = Math.max(0, G0, G1), pad = Math.max(2, (hi - lo) * 0.12); lo -= pad; hi += pad;
    var ystep = nice((hi - lo) / 5), xstep = nice(Tmax / 6);
    lo = Math.floor(lo / ystep) * ystep; hi = Math.ceil(hi / ystep) * ystep;
    var g = { x0: narrow ? 50 : 60, y0: s.h - 54, w: 0, h: s.h - 54 - (narrow ? 84 : 66), xmax: Tmax, ymax: hi, ymin: lo, xstep: xstep, ystep: ystep, xl: 'T / K', yl: 'ΔG° / kJ' };
    g.w = s.w - g.x0 - 18;
    var A = C.axes(ctx, g, t);
    // regions
    ctx.save(); ctx.fillStyle = t.ok; ctx.globalAlpha = 0.08; ctx.fillRect(g.x0, A.Y(0), g.w, A.Y(lo) - A.Y(0)); ctx.fillStyle = t.pos; ctx.globalAlpha = 0.06; ctx.fillRect(g.x0, A.Y(hi), g.w, A.Y(0) - A.Y(hi)); ctx.restore();
    C.line(ctx, g.x0, A.Y(0), g.x0 + g.w, A.Y(0), t.ink2, 1.4);
    if (A.Y(lo) - A.Y(0) > 26) C.text(ctx, 'ΔG° < 0: products favoured (K > 1)', g.x0 + 8, A.Y(lo) - 10, { size: 10.5, weight: 700, color: t.ok, align: 'left' });
    if (A.Y(0) - A.Y(hi) > 26) C.text(ctx, 'ΔG° > 0: reactants favoured (K < 1)', g.x0 + 8, A.Y(hi) + 10, { size: 10.5, weight: 700, color: t.pos, align: 'left' });
    // the line
    C.line(ctx, A.X(0), A.Y(G0), A.X(Tmax), A.Y(G1), t.accent, 3);
    // crossover
    var Ts = dS !== 0 ? dH * 1000 / dS : NaN;
    if (Ts > 0 && Ts < Tmax) { C.line(ctx, A.X(Ts), A.Y(lo), A.X(Ts), A.Y(hi), t.warn, 1.4, [4, 4]); C.text(ctx, 'T* = ' + Ts.toFixed(0) + ' K', A.X(Ts) + 5, A.Y(hi) + 26, { size: 11, weight: 800, color: t.warn, align: 'left' }); }
    // the temperature marker
    if (!placed) { var w0 = s.toWorld(A.X(T), A.Y(lo)); H.x = w0[0]; H.y = w0[1]; placed = true; }
    var hp = s.toScreen(H.x, H.y); T = C.clamp((hp[0] - g.x0) / g.w * Tmax, Tmax * 0.01, Tmax);
    var bk = s.toWorld(A.X(T), A.Y(lo)); H.x = bk[0]; H.y = bk[1];
    var G = dH - T * dS / 1000;
    C.line(ctx, A.X(T), A.Y(lo), A.X(T), A.Y(G), t.ink2, 1.2, [2, 3]);
    C.dot(ctx, A.X(T), A.Y(G), 6, G < 0 ? t.ok : t.pos);
    C.dot(ctx, A.X(T), A.Y(lo), H.active ? 10 : 8, t.warn); if (s.focused(H)) { ctx.save(); ctx.strokeStyle = t.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(A.X(T), A.Y(lo), 13, 0, 7); ctx.stroke(); ctx.restore(); }
    // the reaction and its sign case
    var P = PRE[pi], eq = edited ? 'Your own reaction' : P.eq;
    C.chem(ctx, eq, 14, 16, { size: C.fit(ctx, eq, s.w - 28, 14), weight: 700, color: t.ink, align: 'left' });
    var cs = dH < 0 && dS > 0 ? 'ΔH < 0 and ΔS > 0: spontaneous at every temperature' : dH > 0 && dS < 0 ? 'ΔH > 0 and ΔS < 0: spontaneous at no temperature'
      : dH > 0 ? 'ΔH > 0, ΔS > 0: spontaneous only above T* = ΔH/ΔS' + (isFinite(Ts) ? ' = ' + Ts.toFixed(0) + ' K' : '') : dH < 0 ? 'ΔH < 0, ΔS < 0: spontaneous only below T* = ΔH/ΔS' + (isFinite(Ts) ? ' = ' + Ts.toFixed(0) + ' K' : '') : 'ΔH = 0: entropy alone decides';
    C.wrap(ctx, cs, 14, 27, s.w - 28, { size: narrow ? 10.5 : 11.5, weight: 700, color: t.ink2 });
    C.text(ctx, narrow ? 'Treats ΔH° and ΔS° as constant with T.' : 'Assumes ΔH° and ΔS° stay constant with temperature (a good first estimate).', s.w / 2, s.h - 14, { size: narrow ? 9.5 : 10.5, weight: 600, color: t.ink3 });
    var lgK = -G * 1000 / (2.303 * C.R * T);
    outT(T.toFixed(0) + ' K', (T - 273.15).toFixed(0) + ' °C'); outG(C.signed(G, 1) + ' kJ', 'drag the orange dot along the T axis');
    outK('K = ' + C.sciLog(lgK, 1), 'K = e^(−ΔG°/RT)'); outV(Math.abs(G) < 0.005 * Math.max(1, Math.abs(dH)) ? 'at equilibrium' : G < 0 ? 'spontaneous' : 'not spontaneous', 'under standard conditions');
  });
}, { unitsWide: 10, aspect: 0.62, minHeight: 420, maxHeight: 520, hint: '' });

/* ═══════════════════════════ Lesson 11: Thermo Rush ═══════════════════════════ */
/* include: shared/rush.js */
Sim.register('cth-rush-lab', function (stage) {
  'use strict';
  DTRush(stage, [
    ['A thermos flask of hot tea with its lid screwed on.', 'What kind of system is it (ideally)?', ['isolated', 'closed', 'open'], 'Neither matter nor energy can cross its walls.'],
    ['Temperature, density, volume, heat capacity.', 'Which one is extensive?', ['volume', 'temperature', 'density'], 'Halve the sample and the volume halves; the other two stay the same. (Heat capacity is extensive too.)'],
    ['q, w, ΔU and ΔH.', 'Which two depend on the path?', ['q and w', 'ΔU and ΔH', 'ΔU and q'], 'Heat and work are path functions; their sum ΔU is not.'],
    ['IUPAC sign convention.', 'Work done BY a gas on its surroundings is…', ['negative', 'positive', 'always zero'], 'Energy leaving the system counts as negative: w = −p(ext)ΔV.'],
    ['A gas absorbs 300 J of heat and does 100 J of work.', 'ΔU?', ['+200 J', '+400 J', '−200 J'], 'ΔU = q + w = 300 + (−100).'],
    ['An ideal gas expands into a vacuum.', 'Work done?', ['zero', '−pΔV', 'nRT ln(V₂/V₁)'], 'Nothing outside to push against: p(ext) = 0.'],
    ['Isothermal expansion of an ideal gas.', 'ΔU and q?', ['ΔU = 0, q = −w', 'q = 0, ΔU = w', 'ΔU = q, w = 0'], 'U of an ideal gas depends only on T.'],
    ['Adiabatic process.', 'Which is true?', ['ΔU = w', 'ΔU = q', 'ΔU = 0'], 'No heat crosses, so q = 0.'],
    ['Isochoric (constant volume) heating.', 'The heat absorbed equals…', ['ΔU', 'ΔH', 'w'], 'No volume change, no p–V work: q(V) = ΔU.'],
    ['Constant-pressure heating.', 'The heat absorbed equals…', ['ΔH', 'ΔU', 'TΔS'], 'That is why chemists invented enthalpy.'],
    ['N₂(g) + 3H₂(g) → 2NH₃(g).', 'ΔH − ΔU = ?', ['−2RT', '+2RT', '−4RT'], 'Δn(gas) = 2 − 4 = −2.'],
    ['C(s) + O₂(g) → CO₂(g).', 'ΔH compared with ΔU?', ['equal', 'ΔH > ΔU', 'ΔH < ΔU'], 'Δn(gas) = 1 − 1 = 0.'],
    ['For one mole of an ideal gas…', 'Cₚ − Cᵥ = ?', ['R', 'γ', '0'], 'At constant p, part of the heat goes into pushing back the surroundings.'],
    ['A bomb calorimeter works at constant volume.', 'It measures…', ['ΔU', 'ΔH', 'ΔG'], 'q(V) = ΔU; then ΔH = ΔU + Δn(gas)RT.'],
    ['Standard enthalpy of formation of O₂(g) at 298 K.', 'Its value?', ['0', '+498 kJ/mol', '−249 kJ/mol'], 'Elements in their reference state score zero.'],
    ['Which element form has ΔfH° = 0?', 'Carbon…', ['graphite', 'diamond', 'C(g)'], 'Graphite is carbon’s reference state; diamond is +1.9 kJ/mol.'],
    ['An equation is reversed.', 'Its ΔH…', ['changes sign', 'stays the same', 'doubles'], 'Hess’s law: equations behave like algebra.'],
    ['An equation is multiplied by 2.', 'Its ΔH…', ['doubles', 'stays the same', 'is squared'], 'Enthalpy is extensive.'],
    ['ΔH from bond enthalpies.', 'Which formula?', ['Σ broken − Σ formed', 'Σ formed − Σ broken', 'Σ products − Σ reactants'], 'Breaking costs energy; making releases it.'],
    ['Strong acid + strong base, per mole of water.', 'ΔH of neutralisation is about…', ['−57 kJ', '−12 kJ', '+57 kJ'], 'Every strong pair does the same thing: H⁺ + OH⁻ → H₂O.'],
    ['Weak acid + strong base.', 'Heat of neutralisation is…', ['less than 57 kJ/mol', 'more than 57 kJ/mol', 'exactly 57 kJ/mol'], 'Some heat is spent ionising the weak acid.'],
    ['Enthalpy of solution of an ionic solid.', 'It equals…', ['lattice + hydration', 'lattice − hydration', 'hydration only'], 'Pull the lattice apart (+), then hydrate the ions (−).'],
    ['Water freezes at 273 K and 1 bar.', 'ΔS of the water?', ['negative', 'positive', 'zero'], 'Liquid → solid is a drop in disorder.'],
    ['Any spontaneous process.', 'ΔS(total) is…', ['positive', 'negative', 'zero'], 'The second law. Zero only at equilibrium.'],
    ['Heat q leaves a system at temperature T, at constant pressure.', 'ΔS(surroundings) = ?', ['+q/T', '−q/T', '0'], 'Heat absorbed by the surroundings raises their entropy.'],
    ['ΔH > 0 and ΔS > 0.', 'Spontaneous when…', ['T > ΔH/ΔS', 'T < ΔH/ΔS', 'never'], 'High temperature lets TΔS win.'],
    ['ΔH < 0 and ΔS > 0.', 'Spontaneous when…', ['always', 'never', 'only at low T'], 'Both terms push ΔG down.'],
    ['ΔG° is negative.', 'K is…', ['greater than 1', 'less than 1', 'exactly 1'], 'ΔG° = −RT ln K.'],
    ['A system is at equilibrium (constant T and p).', 'ΔG = ?', ['0', 'ΔG°', '−RT ln K'], 'At equilibrium Q = K, so ΔG = ΔG° + RT ln K = 0.'],
    ['A perfect crystal at 0 K.', 'Its entropy?', ['zero', 'infinite', 'equal to ΔH/T'], 'The third law: only one way to arrange it.'],
  ], { key: 'cth-rush', title: 'Thermo Rush', round: 12, time: 15 });
}, { unitsWide: 10, aspect: 0.58, minHeight: 320, maxHeight: 440, hint: '' });
