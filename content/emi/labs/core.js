/**
 * Labs for Electromagnetic Induction. Shared helpers first (EMI: drawing, plots, circuit symbols, current dots, a
 * small sample-player for sound), then twelve labs, one file each in content/emi/labs/:
 *   emi-faraday-lab    (Lesson 1)  Faraday's bench: a magnet and a coil, or two coils on an iron ring and a switch
 *   emi-slope-lab      (Lesson 2)  drag a flux–time graph and watch the emf graph (its negative slope) and the charge
 *   emi-pickup-lab     (Lesson 2)  an electric-guitar pickup: pluck a string, see and hear the induced emf
 *   emi-lenz-lab       (Lesson 3)  Which way? Lenz's law, one situation at a time, with the four-step reasoning
 *   emi-rails-lab      (Lessons 4–5)  a rod on rails: drag it, kick it, or pull it with a steady force
 *   emi-loop-lab       (Lesson 5)  a loop of any shape crossing a strip of field: flux, emf and force graphs
 *   emi-generator-lab  (Lesson 6)  a coil spinning between two poles: flux, emf, a bulb, slip rings or commutator
 *   emi-eddy-lab       (Lesson 7)  magnets dropped down three tubes, and a metal plate swinging through a magnet
 *   emi-neon-lab       (Lesson 8)  a 1.5 V cell, a big coil and a neon lamp: the back-emf spike when you let go
 *   emi-coupling-lab   (Lesson 9)  two coils sharing flux, and a transformer with its turns ratio and losses
 *   emi-lr-lab         (Lesson 10) an LR circuit on an oscilloscope; and the two-bulb demonstration
 *   emi-scope-lab      (Lesson 11) Scope Match: watch a situation, pick its graph
 * Colours come from the page's CSS, so the labs follow light/dark mode and the chapter tone (copper wire, cyan
 * fields). Sound plays only on a button press, for a few seconds, and only while the app's sound switch is on.
 */
var EMI = (function () {
  'use strict';
  var FONT = 'Inter Variable, Roboto, system-ui, sans-serif', MATH = 'KaTeX_Math, "Times New Roman", serif', TAU = Math.PI * 2;
  function motion() { return !window.FX || window.FX.motionOK(); }
  function fx(n, a) { if (window.FX) window.FX.play(n, a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  /** A simulation clock: seconds since the last frame (0 while paused or with Motion off). */
  function clock() { var last = 0; return function (s, run) { var dt = last ? s.time - last : 0; last = s.time; if (dt < 0 || dt > 0.1) dt = 1 / 60; return run ? dt : 0; }; }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
  function line(ctx, x1, y1, x2, y2, color, lw, dash, alpha) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw || 1; ctx.lineCap = 'round'; if (dash) ctx.setLineDash(dash); if (alpha != null) ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
  }
  function poly(ctx, pts, color, lw, o) {
    o = o || {}; if (pts.length < 2) return;
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw || 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (o.dash) ctx.setLineDash(o.dash); if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    if (o.close) ctx.closePath();
    if (o.fill) { ctx.fillStyle = o.fill; ctx.globalAlpha = o.fillAlpha == null ? 0.18 : o.fillAlpha; ctx.fill(); ctx.globalAlpha = o.alpha == null ? 1 : o.alpha; }
    ctx.stroke(); ctx.restore();
  }
  function dot(ctx, x, y, r, color, alpha) { ctx.save(); ctx.fillStyle = color; if (alpha != null) ctx.globalAlpha = alpha; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore(); }
  function ring(ctx, x, y, r, color, lw, alpha, dash) { if (r <= 0) return; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw || 1; if (alpha != null) ctx.globalAlpha = alpha; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.restore(); }
  function text(ctx, str, x, y, o) {
    o = o || {}; ctx.save();
    ctx.font = (o.italic ? 'italic ' : '') + (o.weight || 600) + ' ' + (o.size || 12) + 'px ' + (o.math ? MATH : FONT);
    ctx.fillStyle = o.color || '#fff'; ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle'; if (o.alpha != null) ctx.globalAlpha = o.alpha;
    if (o.plate) {
      var w = ctx.measureText(str).width + 12, h = (o.size || 12) + 8, al = ctx.textAlign;
      var px = al === 'center' ? x - w / 2 : al === 'right' ? x - w + 6 : x - 6;
      ctx.save(); ctx.fillStyle = o.plate; rrect(ctx, px, y - h / 2, w, h, h / 2); ctx.fill(); ctx.restore();
    }
    ctx.fillText(str, x, y); ctx.restore();
  }
  function wrap(ctx, str, x, y, maxW, o) {
    o = o || {};
    var size = o.size || 13, lh = o.lh || size * 1.38, words = String(str).split(' '), cur = '', lines = [];
    ctx.save(); ctx.font = (o.weight || 560) + ' ' + size + 'px ' + FONT;
    words.forEach(function (wd) { var tt = cur ? cur + ' ' + wd : wd; if (ctx.measureText(tt).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = tt; });
    if (cur) lines.push(cur);
    ctx.fillStyle = o.color || '#fff'; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'top'; if (o.alpha != null) ctx.globalAlpha = o.alpha;
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
    ctx.restore(); return lines.length * lh;
  }
  function arrow(ctx, x1, y1, x2, y2, color, width, head) { Sim.arrow(ctx, x1, y1, x2, y2, { color: color, width: width || 2.2, head: head || 9 }); }
  function num(v, d) { d = d == null ? 2 : d; var s = Math.abs(v).toFixed(d); return (v < 0 && +s !== 0 ? '−' : '') + s; }
  function signed(v, d) { d = d == null ? 2 : d; var s = Math.abs(v).toFixed(d); return (+s === 0 ? '' : v < 0 ? '−' : '+') + s; }
  function radio(stage, items, value, onPick) {
    var btns = items.map(function (it) { return stage.toggle({ label: it[1], value: it[0] === value, onChange: function () { set(it[0]); onPick(it[0]); } }); });
    function set(v) { btns.forEach(function (b, i) { b.setAttribute('aria-pressed', String(items[i][0] === v)); }); }
    return { set: set, btns: btns };
  }
  function store(key, v) { try { if (v === undefined) return localStorage.getItem(key); localStorage.setItem(key, String(v)); } catch (e) { /* storage blocked */ } return null; }
  function dataset(stage) { var host = stage.host.closest('[data-sim]'); return (host && host.dataset) || {}; }
  /** A drag handle drawn as a soft ring; bigger while held or focused from the keyboard. */
  function grip(ctx, s, h, x, y, color) {
    var on = h.active || s.focused(h);
    dot(ctx, x, y, on ? 7 : 5.5, color || s.theme.accent);
    ring(ctx, x, y, on ? 14 : 11, color || s.theme.accent, 1.6, on ? 0.9 : 0.45);
  }

  /* ── field marks, magnets, coils ── */
  /** Crosses (into the page) or dots (out of the page) filling a rectangle; alpha can pulse with field strength. */
  function field(ctx, x, y, w, h, kind, color, o) {
    o = o || {}; var step = o.step || 30, a = o.alpha == null ? 0.5 : o.alpha, r = o.r || 4.2;
    if (o.region !== false) { ctx.save(); ctx.fillStyle = color; ctx.globalAlpha = 0.06; rrect(ctx, x, y, w, h, 8); ctx.fill(); ctx.restore(); }
    var nx = Math.max(1, Math.floor(w / step)), ny = Math.max(1, Math.floor(h / step)), gx = w / nx, gy = h / ny;
    ctx.save(); ctx.strokeStyle = ctx.fillStyle = color; ctx.globalAlpha = a; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) {
      var cx = x + gx * (i + 0.5), cy = y + gy * (j + 0.5);
      if (o.skip && o.skip(cx, cy)) continue;
      if (kind === 'out') { ctx.beginPath(); ctx.arc(cx, cy, r * 0.55, 0, TAU); ctx.fill(); }
      else { var d = r * 0.75; ctx.beginPath(); ctx.moveTo(cx - d, cy - d); ctx.lineTo(cx + d, cy + d); ctx.moveTo(cx - d, cy + d); ctx.lineTo(cx + d, cy - d); ctx.stroke(); }
    }
    ctx.restore();
  }
  /** One field mark at (x, y). */
  function mark(ctx, x, y, kind, color, r, alpha) {
    r = r || 7; ctx.save(); ctx.strokeStyle = ctx.fillStyle = color; ctx.globalAlpha = alpha == null ? 1 : alpha; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    if (kind === 'out') { ctx.beginPath(); ctx.arc(x, y, r * 0.3, 0, TAU); ctx.fill(); }
    else { var d = r * 0.55; ctx.beginPath(); ctx.moveTo(x - d, y - d); ctx.lineTo(x + d, y + d); ctx.moveTo(x - d, y + d); ctx.lineTo(x + d, y - d); ctx.stroke(); }
    ctx.restore();
  }
  /** A bar magnet centred on (cx, cy), along angle ang (radians, screen), N pole at the +ang end when nFirst is false. */
  function magnet(ctx, t, cx, cy, len, wid, ang, nAhead) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang || 0);
    var nCol = t.pos, sCol = t.neg;
    ctx.fillStyle = nAhead ? sCol : nCol; rrect(ctx, -len / 2, -wid / 2, len / 2, wid, 4); ctx.fill();
    ctx.fillStyle = nAhead ? nCol : sCol; rrect(ctx, 0, -wid / 2, len / 2, wid, 4); ctx.fill();
    ctx.globalAlpha = 0.25; ctx.fillStyle = '#fff'; ctx.fillRect(-len / 2 + 3, -wid / 2 + 3, len - 6, 3); ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff'; ctx.font = '800 ' + Math.round(wid * 0.55) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save(); ctx.translate(-len / 4, 0); ctx.rotate(-(ang || 0)); ctx.fillText(nAhead ? 'S' : 'N', 0, 1); ctx.restore();
    ctx.save(); ctx.translate(len / 4, 0); ctx.rotate(-(ang || 0)); ctx.fillText(nAhead ? 'N' : 'S', 0, 1); ctx.restore();
    ctx.restore();
  }
  /** A helical coil seen from the side. part: 'back' | 'front' | undefined (both), so a magnet can be drawn in between. */
  function coil(ctx, cx, cy, len, rad, turns, horiz, color, part, o) {
    o = o || {}; var ry = rad * (o.tilt || 0.32), lw = o.lw || 2.6;
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
    for (var i = 0; i < turns; i++) {
      var u = (i + 0.5) / turns;
      if (horiz) {
        var x = cx - len / 2 + len * u;
        if (part !== 'front') { ctx.globalAlpha = 0.38; ctx.beginPath(); ctx.ellipse(x, cy, ry, rad, 0, Math.PI / 2, Math.PI * 1.5); ctx.stroke(); }
        if (part !== 'back') { ctx.globalAlpha = 1; ctx.beginPath(); ctx.ellipse(x + len / turns * 0.5, cy, ry, rad, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke(); }
      } else {
        var y = cy - len / 2 + len * u;
        if (part !== 'front') { ctx.globalAlpha = 0.38; ctx.beginPath(); ctx.ellipse(cx, y, rad, ry, 0, Math.PI, TAU); ctx.stroke(); }
        if (part !== 'back') { ctx.globalAlpha = 1; ctx.beginPath(); ctx.ellipse(cx, y + len / turns * 0.5, rad, ry, 0, 0, Math.PI); ctx.stroke(); }
      }
    }
    ctx.restore();
  }
  /** A centre-zero galvanometer: value in [-1, 1] swings the needle ±55°. */
  function gauge(ctx, t, cx, cy, r, value, label) {
    ctx.save();
    ctx.fillStyle = t.plate; rrect(ctx, cx - r - 12, cy - r - 16, 2 * r + 24, r + 30, 12); ctx.fill();
    ctx.strokeStyle = t.ink3; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2 - 0.96, -Math.PI / 2 + 0.96); ctx.stroke();
    for (var k = -5; k <= 5; k++) {
      var a = -Math.PI / 2 + k * 0.192, r0 = r - (k === 0 ? 8 : 4);
      line(ctx, cx + r0 * Math.cos(a), cy + r0 * Math.sin(a), cx + r * Math.cos(a), cy + r * Math.sin(a), t.ink3, k === 0 ? 1.6 : 1);
    }
    var na = -Math.PI / 2 + clamp(value, -1.15, 1.15) * 0.96;
    line(ctx, cx, cy, cx + (r - 3) * Math.cos(na), cy + (r - 3) * Math.sin(na), t.accent, 2.6);
    dot(ctx, cx, cy, 4, t.ink);
    text(ctx, label || 'G', cx, cy + 9, { size: 10, color: t.ink3, weight: 700 });
    ctx.restore();
  }
  /** A light bulb: brightness b in [0, 1] lights the glass and throws a glow. */
  function bulb(ctx, t, cx, cy, r, b) {
    b = clamp(b, 0, 1);
    if (b > 0.01) {
      ctx.save(); var g = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * (2.2 + 2 * b));
      g.addColorStop(0, t.warn); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.25 + 0.6 * b; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * (2.2 + 2 * b), 0, TAU); ctx.fill(); ctx.restore();
      dot(ctx, cx, cy, r, t.warn, 0.15 + 0.75 * b);
    }
    ring(ctx, cx, cy, r, t.ink2, 1.8);
    ctx.save(); ctx.strokeStyle = b > 0.05 ? t.warn : t.ink3; ctx.lineWidth = 1.6; ctx.beginPath();
    ctx.moveTo(cx - r * 0.5, cy + r * 0.55); ctx.lineTo(cx - r * 0.3, cy - r * 0.15); ctx.lineTo(cx - r * 0.1, cy + r * 0.1); ctx.lineTo(cx + r * 0.1, cy - r * 0.15); ctx.lineTo(cx + r * 0.3, cy + r * 0.1); ctx.lineTo(cx + r * 0.5, cy + r * 0.55); ctx.stroke(); ctx.restore();
  }

  /* ── circuit symbols between two points ── */
  function placed(ctx, x1, y1, x2, y2, body) {
    var L = Math.hypot(x2 - x1, y2 - y1); ctx.save(); ctx.translate(x1, y1); ctx.rotate(Math.atan2(y2 - y1, x2 - x1)); body(L); ctx.restore();
  }
  function resistor(ctx, x1, y1, x2, y2, color, size) {
    placed(ctx, x1, y1, x2, y2, function (L) {
      var sz = Math.min(size || 40, L - 8), a = (L - sz) / 2; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(a, 0); for (var i = 0; i < 6; i++) ctx.lineTo(a + sz * (i + 0.5) / 6, i % 2 ? 6 : -6); ctx.lineTo(a + sz, 0); ctx.lineTo(L, 0); ctx.stroke();
    });
  }
  function inductor(ctx, x1, y1, x2, y2, color, n, r) {
    placed(ctx, x1, y1, x2, y2, function (L) {
      n = n || 4; r = r || 7; var w = 2 * r * n, a = (L - w) / 2; ctx.strokeStyle = color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(a, 0); for (var i = 0; i < n; i++) ctx.arc(a + r + 2 * r * i, 0, r, Math.PI, 0); ctx.lineTo(L, 0); ctx.stroke();
    });
  }
  function cell(ctx, x1, y1, x2, y2, color, plusFirst) {
    placed(ctx, x1, y1, x2, y2, function (L) {
      var m = L / 2, lx = plusFirst ? m - 4 : m + 4, sx = plusFirst ? m + 4 : m - 4; ctx.strokeStyle = color;
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(m - 4, 0); ctx.moveTo(m + 4, 0); ctx.lineTo(L, 0); ctx.moveTo(lx, -13); ctx.lineTo(lx, 13); ctx.stroke();
      ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(sx, -7); ctx.lineTo(sx, 7); ctx.stroke();
    });
  }
  function switchSym(ctx, x1, y1, x2, y2, color, closed) {
    placed(ctx, x1, y1, x2, y2, function (L) {
      var a = L / 2 - 16, b = L / 2 + 16; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(a, 0); ctx.moveTo(b, 0); ctx.lineTo(L, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(a, 0); if (closed) ctx.lineTo(b, 0); else ctx.lineTo(b - 4, -15); ctx.stroke();
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(a, 0, 3, 0, TAU); ctx.arc(b, 0, 3, 0, TAU); ctx.fill();
    });
  }
  /** Points along a polyline, cumulative lengths. */
  function measure(pts, closed) {
    var P = closed ? pts.concat([pts[0]]) : pts, cum = [0];
    for (var i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { P: P, cum: cum, L: cum[cum.length - 1] };
  }
  function along(m, d) {
    d = ((d % m.L) + m.L) % m.L;
    for (var i = 1; i < m.cum.length; i++) if (m.cum[i] >= d) { var u = (d - m.cum[i - 1]) / ((m.cum[i] - m.cum[i - 1]) || 1); return [lerp(m.P[i - 1][0], m.P[i][0], u), lerp(m.P[i - 1][1], m.P[i][1], u)]; }
    return m.P[m.P.length - 1];
  }
  /** Moving charge dots along a wire. phase grows with the current; its sign sets the direction. */
  function dots(ctx, pts, phase, color, o) {
    o = o || {}; var m = measure(pts, o.closed), gap = o.gap || 22, n = Math.floor(m.L / gap);
    if (n < 1) return;
    ctx.save(); ctx.fillStyle = color; ctx.globalAlpha = o.alpha == null ? 0.95 : o.alpha;
    for (var k = 0; k < n; k++) { var p = along(m, k * m.L / n + phase); ctx.beginPath(); ctx.arc(p[0], p[1], o.r || 2.6, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  /** Small arrowheads along a closed loop showing a sense of circulation (+1 = the order of pts, −1 = reverse). */
  function loopArrows(ctx, pts, sense, color, n, closed) {
    var m = measure(pts, closed !== false); n = n || 4;
    for (var k = 0; k < n; k++) {
      var d = (k + 0.5) * m.L / n, a = along(m, d - 6 * sense), b = along(m, d + 6 * sense);
      Sim.arrow(ctx, a[0], a[1], b[0], b[1], { color: color, width: 2.4, head: 10 });
    }
  }
  /** A curved arrow round a circle: sense +1 = anticlockwise on screen, −1 = clockwise. */
  function circArrow(ctx, cx, cy, r, sense, color, from, sweep) {
    from = from == null ? -2.2 : from; sweep = sweep || 4.4;
    var a0 = from, a1 = from - sense * sweep;   // screen angles: anticlockwise on screen = decreasing angle
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1, sense > 0); ctx.stroke(); ctx.restore();
    var ex = cx + r * Math.cos(a1), ey = cy + r * Math.sin(a1), tx = sense > 0 ? Math.sin(a1) : -Math.sin(a1), ty = sense > 0 ? -Math.cos(a1) : Math.cos(a1);
    Sim.arrow(ctx, ex - tx * 8, ey - ty * 8, ex + tx * 2, ey + ty * 2, { color: color, width: 2.4, head: 11 });
  }

  /* ── plots ── */
  /** A framed plot. o: { label, xlabel, t (theme), ymin, ymax, zero (bool) }. Returns a mapper {X(x), Y(y), box}. */
  function plot(ctx, box, t, o) {
    o = o || {};
    ctx.save(); ctx.fillStyle = t.grid; ctx.globalAlpha = 0.45; rrect(ctx, box.x - 6, box.y - 4, box.w + 12, box.h + 8, 8); ctx.fill(); ctx.restore();
    var ymin = o.ymin == null ? -1 : o.ymin, ymax = o.ymax == null ? 1 : o.ymax, xmin = o.xmin || 0, xmax = o.xmax == null ? 1 : o.xmax;
    var M = { box: box, X: function (x) { return box.x + (x - xmin) / (xmax - xmin) * box.w; }, Y: function (y) { return box.y + box.h - (y - ymin) / (ymax - ymin) * box.h; } };
    var y0 = clamp(M.Y(0), box.y, box.y + box.h);
    line(ctx, box.x, y0, box.x + box.w, y0, t.ink3, 1, null, 0.7);
    line(ctx, box.x, box.y, box.x, box.y + box.h, t.ink3, 1, null, 0.7);
    if (o.label) text(ctx, o.label, box.x + 6, box.y + 9, { size: 12, color: o.color || t.ink2, align: 'left', weight: 700, math: o.math, italic: o.math });
    if (o.xlabel) text(ctx, o.xlabel, box.x + box.w - 2, y0 + 11, { size: 11, color: t.ink3, align: 'right', italic: true, math: true });
    return M;
  }
  function curve(ctx, M, xs, ys, color, lw, o) {
    var pts = []; for (var i = 0; i < xs.length; i++) if (isFinite(ys[i])) pts.push([M.X(xs[i]), clamp(M.Y(ys[i]), M.box.y - 2, M.box.y + M.box.h + 2)]);
    poly(ctx, pts, color, lw || 2.2, o);
  }

  /* ── sound: play a computed waveform once ── */
  var Sound = (function () {
    var ac = null, bus = null, cur = null;
    function ctx() {
      if (window.FX && window.FX.soundOn && !window.FX.soundOn()) return null;
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      if (!ac) {
        try { ac = new AC(); bus = ac.createGain(); bus.gain.value = 0.5; var comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; bus.connect(comp); comp.connect(ac.destination); }
        catch (e) { ac = null; return null; }
      }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    }
    function stop() { if (cur) { try { cur.stop(); } catch (e) { /* already stopped */ } cur = null; } }
    /** fill(sampleRate, n) → Float32Array of samples in [-1, 1]. Returns false (with a toast) if sound is off. */
    function play(seconds, fill) {
      var c = ctx();
      if (!c) { if (window.FX) window.FX.toast('<span><b>Sound is off.</b> Turn on sound effects (speaker button) to hear this.</span>', 3600); return false; }
      stop();
      var n = Math.round(c.sampleRate * seconds), buf = c.createBuffer(1, n, c.sampleRate);
      buf.getChannelData(0).set(fill(c.sampleRate, n));
      var src = c.createBufferSource(); src.buffer = buf; src.connect(bus); src.start(c.currentTime + 0.03); cur = src;
      return true;
    }
    return { play: play, stop: stop };
  })();

  return { FONT: FONT, MATH: MATH, TAU: TAU, motion: motion, fx: fx, clamp: clamp, lerp: lerp, ease: ease, clock: clock, rrect: rrect, line: line,
    poly: poly, dot: dot, ring: ring, text: text, wrap: wrap, arrow: arrow, num: num, signed: signed, radio: radio, store: store, dataset: dataset,
    grip: grip, field: field, mark: mark, magnet: magnet, coil: coil, gauge: gauge, bulb: bulb, resistor: resistor, inductor: inductor, cell: cell,
    switchSym: switchSym, measure: measure, along: along, dots: dots, loopArrows: loopArrows, circArrow: circArrow, plot: plot, curve: curve, Sound: Sound };
})();
