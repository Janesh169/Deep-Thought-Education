/**
 * Labs for Indefinite Integration. Shared helpers first (II), the step-through widget, then eight labs:
 *   ii-family-lab    (Lesson 1)  a slope field and the family of antiderivatives; drag a point to choose C
 *   ii-sub-lab       (Lesson 3)  find the inside: tap the part to call u and see whether du is really there
 *   ii-triangle-lab  (Lesson 5)  trigonometric substitution with its reference triangle, for the three square roots
 *   ii-quad-lab      (Lesson 6)  complete the square of ax² + bx + c and see which standard form you land on
 *   ii-di-lab        (Lesson 7)  the DI table for repeated integration by parts, row by row
 *   ii-pf-lab        (Lesson 9)  tune the partial fractions until their sum lies exactly on the curve
 *   ii-circle-lab    (Lesson 10) t = tan(x/2) on the unit circle: the world's sneakiest substitution, drawn
 *   ii-pairs-lab     (Lesson 11) Antiderivative Pairs: match each integrand with its antiderivative
 * Labs that show formulas read them, already typeset by KaTeX at build time, from a <template class="ii-data">
 * placed right after the lab in the lesson. Everything is drawn from the page's CSS colours, so the labs follow
 * light/dark mode and the chapter tone.
 */
var II = (function () {
  'use strict';
  var FONT = 'Inter Variable, Roboto, system-ui, sans-serif', MATH = 'KaTeX_Main, "Times New Roman", serif', MATHI = 'KaTeX_Math, "Times New Roman", serif';
  function fx(n, a) { if (window.FX) window.FX.play(n, a); }
  function motion() { return !window.FX || window.FX.motionOK(); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function round(v, d) { var k = Math.pow(10, d == null ? 2 : d), r = Math.round(v * k) / k; return Math.abs(r) < 1e-12 ? 0 : r; }
  /** 2.5 → "2.5", −3 → "−3" (true minus sign). */
  function num(v, d) { var r = round(v, d); return r < 0 ? '−' + String(-r) : String(r); }
  /** "+ 2.5" / "− 3" for writing after a term. */
  function signed(v, d) { var r = round(v, d); return (r < 0 ? '− ' : '+ ') + String(Math.abs(r)); }
  function line(ctx, x1, y1, x2, y2, color, lw, dash, alpha) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw || 1; ctx.lineCap = 'round'; if (dash) ctx.setLineDash(dash); if (alpha != null) ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
  }
  function disc(ctx, x, y, r, color, alpha) { ctx.save(); ctx.fillStyle = color; if (alpha != null) ctx.globalAlpha = alpha; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  function text(ctx, str, x, y, o) {
    o = o || {}; ctx.save();
    ctx.font = (o.italic ? 'italic ' : '') + (o.weight || 600) + ' ' + (o.size || 12) + 'px ' + (o.math ? (o.italic ? MATHI : MATH) : FONT);
    ctx.fillStyle = o.color || '#fff'; ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle';
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    if (o.plate) { var w = ctx.measureText(str).width + 14, h = (o.size || 12) + 10, px = o.align === 'left' ? x - 7 : o.align === 'right' ? x - w + 7 : x - w / 2; ctx.save(); ctx.fillStyle = o.plate; rrect(ctx, px, y - h / 2, w, h, h / 2); ctx.fill(); ctx.restore(); }
    ctx.fillText(str, x, y); ctx.restore();
  }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
  /** A draggable knob: soft halo, solid centre, a ring when focused from the keyboard. */
  function knob(ctx, s, h, color) {
    var p = s.toScreen(h.x, h.y);
    disc(ctx, p[0], p[1], h.active ? 14 : 11, color, 0.26); disc(ctx, p[0], p[1], h.active ? 7 : 6, color);
    if (s.focused(h)) { ctx.save(); ctx.strokeStyle = s.theme.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1], 17, 0, 7); ctx.stroke(); ctx.restore(); }
    return p;
  }
  /** Plot y = f(x) in world coordinates, breaking the line where f is undefined or jumps off the stage. */
  function plot(s, f, color, lw, o) {
    o = o || {};
    var ctx = s.ctx, b = s.bounds(), x0 = o.from == null ? b.xmin : Math.max(b.xmin, o.from), x1 = o.to == null ? b.xmax : Math.min(b.xmax, o.to);
    var n = Math.max(60, Math.round((x1 - x0) * s.scale / 2)), on = false, prev = null, span = b.ymax - b.ymin;
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw || 2; ctx.lineJoin = ctx.lineCap = 'round'; if (o.alpha != null) ctx.globalAlpha = o.alpha; if (o.dash) ctx.setLineDash(o.dash);
    ctx.beginPath();
    for (var i = 0; i <= n; i++) {
      var x = x0 + (x1 - x0) * i / n, y = f(x);
      if (!isFinite(y) || y < b.ymin - span || y > b.ymax + span || (prev != null && Math.abs(y - prev) > span * 0.9)) { on = false; prev = isFinite(y) ? y : null; continue; }
      var p = s.toScreen(x, y);
      if (on) ctx.lineTo(p[0], p[1]); else { ctx.moveTo(p[0], p[1]); on = true; }
      prev = y;
    }
    ctx.stroke(); ctx.restore();
  }
  /** Grid every `step` world units, with darker axes through the world origin shifted by (0, −oy). */
  function axes(s, step, oy) {
    s.grid(step || 1);
    var t = s.theme, o = s.toScreen(0, -(oy || 0));
    line(s.ctx, 0, o[1], s.w, o[1], t.ink3, 1.2, null, 0.7); line(s.ctx, o[0], 0, o[0], s.h, t.ink3, 1.2, null, 0.7);
  }
  /** Buttons that behave as a radio group. items: [[value, label]] */
  function radio(stage, items, value, onPick) {
    var btns = items.map(function (it) {
      return stage.toggle({ label: it[1], value: it[0] === value, onChange: function () { set(it[0]); onPick(it[0]); } });
    });
    function set(v) { btns.forEach(function (b, i) { b.setAttribute('aria-pressed', String(items[i][0] === v)); }); }
    return { set: set, btns: btns };
  }
  /** The typeset formulas for a lab: the <template class="ii-data"> right after it, as { key: html }. */
  function tex(stage) {
    var sec = stage.host.closest('.sim'), t = sec && sec.nextElementSibling, out = {};
    if (!t || t.tagName !== 'TEMPLATE' || !t.classList.contains('ii-data')) return out;
    t.content.querySelectorAll('[data-k]').forEach(function (n) { out[n.getAttribute('data-k')] = n.innerHTML; });
    return out;
  }
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  return { FONT: FONT, MATH: MATH, MATHI: MATHI, fx: fx, motion: motion, clamp: clamp, round: round, num: num, signed: signed, line: line, disc: disc, text: text,
    rrect: rrect, knob: knob, plot: plot, axes: axes, radio: radio, tex: tex, el: el, shuffle: shuffle };
})();

/* ═══════════════════════ Step-through: worked examples revealed one line at a time ═══════════════════════
   <div class="ii-steps" data-title="Worked example"> <p>problem</p> <ol><li>step</li>…</ol> </div>
   Lines not yet reached are blurred (not hidden), so the page never jumps. Wired up whenever a chapter's lessons
   are added to the page. */
(function () {
  'use strict';
  function update(box, n) {
    var items = box.querySelectorAll(':scope > ol > li'), all = items.length;
    n = Math.max(0, Math.min(all, n)); box.dataset.shown = n;
    items.forEach(function (li, i) { var on = i < n; if (on && !li.classList.contains('is-on')) { li.classList.add('is-new'); setTimeout(function () { li.classList.remove('is-new'); }, 600); } li.classList.toggle('is-on', on); });
    var bar = box.querySelector('.ii-steps__bar');
    bar.querySelector('[data-act="next"]').hidden = n >= all;
    bar.querySelector('[data-act="all"]').hidden = n >= all;
    bar.querySelector('[data-act="reset"]').hidden = n < all;
    bar.querySelector('.ii-steps__count').textContent = n >= all ? 'All ' + all + ' steps' : n ? 'Step ' + n + ' of ' + all + ' — predict the next one first' : all + ' steps: try each one before you reveal it';
  }
  function init(box) {
    if (box.dataset.ready) return; box.dataset.ready = '1';
    if (!box.querySelector(':scope > ol > li')) return;
    var bar = document.createElement('div'); bar.className = 'ii-steps__bar';
    bar.innerHTML = '<button type="button" class="btn btn--primary" data-act="next">Next step</button><button type="button" class="btn btn--ghost" data-act="all">Show all</button>' +
      '<button type="button" class="btn btn--ghost" data-act="reset" hidden>Start again</button><span class="ii-steps__count"></span>';
    box.appendChild(bar); box.classList.add('is-live'); update(box, 0);
  }
  function setup() { document.querySelectorAll('.ii-steps').forEach(init); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.ii-steps__bar [data-act]'); if (!b) return;
    var box = b.closest('.ii-steps'), n = +box.dataset.shown || 0, act = b.getAttribute('data-act');
    update(box, act === 'next' ? n + 1 : act === 'all' ? 1e9 : 0);
    if (window.FX) window.FX.play(act === 'reset' ? 'toggle' : 'tick');
  });
  window.addEventListener('deepthought:chapter', setup);
  if (document.readyState !== 'loading') setTimeout(setup, 0); else document.addEventListener('DOMContentLoaded', setup);
})();

/* ═══════════════════════ Lesson 1: the slope field and the family of antiderivatives ═══════════════════════ */
Sim.register('ii-family-lab', function (stage) {
  'use strict';
  var FN = {
    lin: { f: function (x) { return 2 * x; }, F: function (x) { return x * x; }, fs: 'f(x) = 2x', Fs: 'x²', oy: 2.2 },
    cub: { f: function (x) { return x * x - 1; }, F: function (x) { return x * x * x / 3 - x; }, fs: 'f(x) = x² − 1', Fs: 'x³/3 − x', oy: 0.4 },
    cos: { f: Math.cos, F: Math.sin, fs: 'f(x) = cos x', Fs: 'sin x', oy: 0.4 },
    rec: { f: function (x) { return 1 / x; }, F: function (x) { return Math.log(Math.abs(x)); }, fs: 'f(x) = 1/x', Fs: 'ln|x|', oy: 0.2, gap: true },
    atn: { f: function (x) { return 1 / (1 + x * x); }, F: Math.atan, fs: 'f(x) = 1/(1 + x²)', Fs: 'tan⁻¹ x', oy: 0.6 },
  };
  var key = 'lin', fam = false;
  // World coordinates are the stage's (origin at the centre); data y = world y + oy, so each function sits nicely.
  var P = stage.handle({ x: 1, y: 1, radius: 12 });
  var M = stage.handle({ x: -1.6, y: 0, radius: 11 });
  M.onDrag = function () { M.y = -FN[key].oy; };
  P.onDrag = function () { var d = FN[key]; if (d.gap && Math.abs(P.x) < 0.25) P.x = P.x < 0 ? -0.25 : 0.25; };
  var outC = stage.readout('Constant C'), outP = stage.readout('Curve through the point'), outS = stage.readout('Slope at the marker');
  II.radio(stage, [['lin', '2x'], ['cub', 'x² − 1'], ['cos', 'cos x'], ['rec', '1/x'], ['atn', '1/(1 + x²)']], key, function (v) {
    key = v; var d = FN[v]; P.x = v === 'rec' ? 1.2 : 1; P.y = d.F(P.x) + (v === 'lin' ? 1 : 0.5) - d.oy; M.y = -d.oy; stage.invalidate();
  });
  stage.toggle({ label: 'Show the family', value: false, onChange: function (on) { fam = on; } });
  P.y = FN.lin.F(1) + 1 - FN.lin.oy; M.y = -FN.lin.oy;
  stage.draw(function (ctx, s) {
    var t = s.theme, d = FN[key], oy = d.oy, b = s.bounds();
    var wy = function (y) { return y - oy; };            // data y → world y
    II.axes(s, 1, oy);
    // slope field: a short dash of slope f(x) at each grid point
    var step = s.w < 520 ? 0.7 : 0.55;
    for (var x = Math.ceil(b.xmin / step) * step; x <= b.xmax; x += step) {
      if (d.gap && Math.abs(x) < 0.05) continue;
      var m = d.f(x); if (!isFinite(m)) continue;
      for (var y = Math.ceil(b.ymin / step) * step; y <= b.ymax; y += step) {
        var p = s.toScreen(x, y), L = 7.5, ux = 1, uy = -m, n = Math.hypot(ux, uy);
        II.line(ctx, p[0] - L * ux / n, p[1] - L * uy / n, p[0] + L * ux / n, p[1] + L * uy / n, t.ink3, 1.3, null, 0.55);
      }
    }
    var side = d.gap ? (P.x < 0 ? -1 : 1) : 0;
    var C = (P.y + oy) - d.F(P.x);
    var dom = side < 0 ? { to: -0.02 } : side > 0 ? { from: 0.02 } : {};
    if (fam) for (var k = -5; k <= 5; k++) if (k) II.plot(s, function (x) { return wy(d.F(x) + C + k); }, t.violet, 1.4, Object.assign({ alpha: 0.45 }, dom));
    II.plot(s, function (x) { return wy(d.F(x) + C); }, t.accent, 3, dom);
    // marker on the x-axis: tangents of the family members there are all parallel (slope f(a))
    var a = M.x, ma = d.f(a), okA = isFinite(ma) && !(d.gap && (Math.abs(a) < 0.05 || (side && Math.sign(a) !== side)));
    if (okA) {
      var ks = fam ? [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5] : [0];
      ks.forEach(function (k) {
        var y0 = d.F(a) + C + k, p0 = s.toScreen(a, wy(y0)), h = 0.6;
        var p1 = s.toScreen(a - h, wy(y0 - ma * h)), p2 = s.toScreen(a + h, wy(y0 + ma * h));
        II.line(ctx, p1[0], p1[1], p2[0], p2[1], t.violet, k ? 1.6 : 2.6, null, k ? 0.8 : 1);
        II.disc(ctx, p0[0], p0[1], k ? 2.2 : 3.4, t.violet);
      });
      var pa = s.toScreen(a, wy(0)), pt = s.toScreen(a, wy(d.F(a) + C));
      II.line(ctx, pa[0], pa[1], pt[0], pt[1], t.violet, 1, [4, 4], 0.7);
    }
    II.knob(ctx, s, M, t.violet); II.knob(ctx, s, P, t.accent);
    var q = s.toScreen(P.x, P.y);
    II.text(ctx, 'y = ' + d.Fs + ' ' + II.signed(C, 2), II.clamp(q[0] + 14, 10, s.w - 160), II.clamp(q[1] - 20, 14, s.h - 14), { align: 'left', size: 13.5, color: t.accent, math: true, weight: 600, plate: t.plate });
    II.text(ctx, d.fs, 14, 18, { align: 'left', size: 13, color: t.ink2, weight: 650, plate: t.plate });
    outC('C = ' + II.num(C, 2), d.gap ? 'this side only (' + (side < 0 ? 'x < 0' : 'x > 0') + ')' : 'slide the point up or down');
    outP('(' + II.num(P.x, 2) + ', ' + II.num(P.y + oy, 2) + ')', 'y = ' + d.Fs + ' ' + II.signed(C, 2));
    outS(okA ? 'f(' + II.num(a, 2) + ') = ' + II.num(ma, 2) : '—', okA ? 'same for every curve in the family' : (d.gap ? 'move the marker to the point’s side' : ''));
  });
}, { unitsWide: 10, aspect: 0.6, minHeight: 320, hint: 'Drag the gold point · drag the turquoise marker' });

/* ═══════════════════════ Lesson 3: find the inside (substitution) ═══════════════════════
   Formulas come from the lesson's <template class="ii-data">: p<k> is the integrand, p<k>.<j> a candidate u and
   p<k>.<j>.r what happens with it. The canvas shows the area under the integrand in x and, for a working choice,
   the area under the new integrand in u: strip by strip, dx becomes du = g′(x) dx and the areas agree. */
Sim.register('ii-sub-lab', function (stage) {
  'use strict';
  var cos = Math.cos, sin = Math.sin, exp = Math.exp, log = Math.log, sqrt = Math.sqrt, pow = Math.pow;
  var PZ = [
    { f: function (x) { return 2 * x * cos(x * x); }, a: 0.15, b: 1.45, c: [
      { ok: 1, g: function (x) { return x * x; }, h: cos }, { ok: 0 }, { ok: 0 }] },
    { f: function (x) { return x * x * exp(x * x * x); }, a: 0.1, b: 1.05, c: [
      { ok: 1, g: function (x) { return x * x * x; }, h: function (u) { return exp(u) / 3; } },
      { ok: 1, g: function (x) { return exp(x * x * x); }, h: function () { return 1 / 3; } }, { ok: 0 }] },
    { f: function (x) { return log(x) / x; }, a: 1, b: 4.5, c: [
      { ok: 1, g: log, h: function (u) { return u; } }, { ok: 0 }, { ok: 0 }] },
    { f: function (x) { return pow(cos(x), 4) * sin(x); }, a: 0.15, b: 1.35, c: [
      { ok: 1, g: cos, h: function (u) { return -pow(u, 4); } }, { ok: 0 },
      { ok: 2, g: function (x) { return pow(cos(x), 4); }, h: function (u) { return -0.25 * pow(u, 0.25); } }] },
    { f: function (x) { return exp(x) / (1 + exp(2 * x)); }, a: -1.2, b: 1.2, c: [
      { ok: 1, g: exp, h: function (u) { return 1 / (1 + u * u); } }, { ok: 0 }, { ok: 0 }] },
    { f: function (x) { return x * sqrt(x + 1); }, a: 0, b: 2, c: [
      { ok: 1, g: function (x) { return x + 1; }, h: function (u) { return (u - 1) * sqrt(u); } },
      { ok: 1, g: function (x) { return sqrt(x + 1); }, h: function (u) { return 2 * u * u * (u * u - 1); } }, { ok: 0 }] },
  ];
  var T = II.tex(stage), k = 0, pick = -1;
  var top = II.el('div', 'ii-panel'), integ = II.el('div', 'ii-integrand'), row = II.el('div', 'ii-row'), res = II.el('div', 'ii-panel');
  top.append(integ, row); stage.host.insertBefore(top, stage.frame); stage.host.append(res);
  var outX = stage.readout('Area in x'), outU = stage.readout('Area in u');
  stage.button({ label: '← Previous integral', onClick: function () { show((k + PZ.length - 1) % PZ.length); } });
  stage.button({ label: 'Next integral →', onClick: function () { show((k + 1) % PZ.length); } });
  function show(n) {
    k = n; pick = -1; integ.innerHTML = T['p' + k] || '';
    row.innerHTML = '<span class="ii-label">Call u =</span>';
    PZ[k].c.forEach(function (c, j) {
      var b = II.el('button', 'ii-chip', (T['p' + k + '.' + j] || '').replace(/u\s*=\s*/, '')); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
      b.innerHTML = T['p' + k + '.' + j] || ('choice ' + (j + 1));
      b.addEventListener('click', function () { choose(j); });
      row.append(b);
    });
    res.innerHTML = '<span class="ii-label">Integral ' + (k + 1) + ' of ' + PZ.length + '</span> Pick a candidate for u above. Which one makes every x disappear?';
    stage.invalidate();
  }
  function choose(j) {
    pick = j; var c = PZ[k].c[j]; stage.tip.classList.add('is-gone');
    row.querySelectorAll('.ii-chip').forEach(function (b, i) {
      b.setAttribute('aria-pressed', String(i === j)); b.classList.toggle('is-right', i === j && c.ok === 1); b.classList.toggle('is-wrong', i === j && c.ok === 0);
    });
    var verdict = c.ok === 1 ? '<span class="ii-ok">Works.</span> ' : c.ok === 2 ? '<span class="ii-ok">Works, the long way round.</span> ' : '<span class="ii-no">Doesn’t work.</span> ';
    res.innerHTML = verdict + (T['p' + k + '.' + j + '.r'] || '');
    II.fx(c.ok ? 'correct' : 'wrong');
    stage.invalidate();
  }
  function simpson(f, a, b, n) { n = n || 400; var h = (b - a) / n, s = f(a) + f(b); for (var i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3; }
  /** One graph panel: y = f(t) on [lo, hi], shaded strips [[t0, t1, colour]], limits marked. */
  function panel(ctx, s, R, f, lo, hi, strips, name, lims) {
    var t = s.theme, pad = (hi - lo) * 0.12, t0 = lo - pad, t1 = hi + pad, ys = [0], i, v;
    for (i = 0; i <= 80; i++) { v = f(t0 + (t1 - t0) * i / 80); if (isFinite(v)) ys.push(v); }
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys); if (y1 - y0 < 1e-6) y1 = y0 + 1; var m = (y1 - y0) * 0.15; y0 -= m; y1 += m;
    var X = function (q) { return R.x + (q - t0) / (t1 - t0) * R.w; }, Y = function (q) { return R.y + R.h - (q - y0) / (y1 - y0) * R.h; };
    ctx.save(); ctx.beginPath(); ctx.rect(R.x, R.y, R.w, R.h); ctx.clip();
    strips.forEach(function (st) {
      ctx.beginPath(); ctx.moveTo(X(st[0]), Y(0));
      for (var q = 0; q <= 16; q++) { var tt = st[0] + (st[1] - st[0]) * q / 16; ctx.lineTo(X(tt), Y(f(tt))); }
      ctx.lineTo(X(st[1]), Y(0)); ctx.closePath(); ctx.fillStyle = st[2]; ctx.globalAlpha = 0.34; ctx.fill(); ctx.globalAlpha = 1;
    });
    II.line(ctx, R.x, Y(0), R.x + R.w, Y(0), t.ink3, 1.2, null, 0.8);
    ctx.beginPath(); for (i = 0; i <= 160; i++) { var tq = t0 + (t1 - t0) * i / 160, w = f(tq); if (i) ctx.lineTo(X(tq), Y(w)); else ctx.moveTo(X(tq), Y(w)); }
    ctx.strokeStyle = t.ink; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore();
    [lo, hi].forEach(function (q, i2) { II.line(ctx, X(q), R.y + 4, X(q), R.y + R.h, t.ink3, 1, [3, 4], 0.7); II.text(ctx, lims[i2], X(q), R.y + R.h + 12, { size: 11.5, color: t.ink2, math: true }); });
    II.text(ctx, name, R.x + 6, R.y + 10, { size: 12, color: t.ink2, align: 'left', weight: 650 });
  }
  stage.draw(function (ctx, s) {
    var t = s.theme, P = PZ[k], wide = s.w >= 560, gap = 26, m = 14;
    var RL = wide ? { x: m, y: 16, w: (s.w - 2 * m - gap) / 2, h: s.h - 44 } : { x: m, y: 14, w: s.w - 2 * m, h: (s.h - 72) / 2 };
    var RR = wide ? { x: m + RL.w + gap, y: 16, w: RL.w, h: RL.h } : { x: m, y: RL.y + RL.h + 30, w: RL.w, h: RL.h };
    var N = 6, cols = [t.accent, t.violet], c = pick >= 0 ? P.c[pick] : null, good = c && c.ok;
    var xs = []; for (var i = 0; i <= N; i++) xs.push(P.a + (P.b - P.a) * i / N);
    panel(ctx, s, RL, P.f, P.a, P.b, xs.slice(0, N).map(function (x, i2) { return [x, xs[i2 + 1], cols[i2 % 2]]; }), 'in x', ['a', 'b']);
    var ax = simpson(P.f, P.a, P.b);
    outX(II.num(ax, 4), 'area under the integrand from a to b');
    if (good) {
      var us = xs.map(c.g), lo = Math.min(us[0], us[N]), hi = Math.max(us[0], us[N]);
      panel(ctx, s, RR, c.h, lo, hi, us.slice(0, N).map(function (u, i2) { return [Math.min(u, us[i2 + 1]), Math.max(u, us[i2 + 1]), cols[i2 % 2]]; }), 'in u', us[0] <= us[N] ? ['g(a)', 'g(b)'] : ['g(b)', 'g(a)']);
      var au = simpson(c.h, us[0], us[N]);
      outU(II.num(au, 4), us[0] > us[N] ? 'from g(a) down to g(b): u decreases' : 'from g(a) to g(b) — the same');
      II.line(ctx, RL.x + RL.w + 4, s.h / 2, RR.x - 4, s.h / 2, t.ink3, 1, null, wide ? 0.6 : 0);
    } else {
      II.rrect(ctx, RR.x, RR.y, RR.w, RR.h, 14); ctx.save(); ctx.strokeStyle = t.ink3; ctx.globalAlpha = 0.5; ctx.setLineDash([5, 6]); ctx.stroke(); ctx.restore();
      II.text(ctx, pick < 0 ? 'Choose u to see the integral in u' : 'Not a function of u alone', RR.x + RR.w / 2, RR.y + RR.h / 2 - 8, { size: 13, color: t.ink2, weight: 650 });
      II.text(ctx, pick < 0 ? 'strips of width dx become strips of width du' : 'an x is left over, so nothing to draw', RR.x + RR.w / 2, RR.y + RR.h / 2 + 12, { size: 11.5, color: t.ink3 });
      outU('—', pick < 0 ? 'pick a u' : 'an x is left over');
    }
  });
  show(0);
}, { unitsWide: 10, aspect: 0.46, minHeight: 300, maxHeight: 420, hint: 'Tap a candidate for u above the picture' });

/* ═══════════════════════ Lesson 5: trigonometric substitution and its reference triangle ═══════════════════════ */
Sim.register('ii-triangle-lab', function (stage) {
  'use strict';
  var form = 'sin', a = 2, deg = 180 / Math.PI;
  var O = { sin: [-0.2, -1.9], tan: [-2.6, -1.9], sec: [-2.6, -1.9] };
  var P = stage.handle({ x: 0, y: 0, radius: 12 }), xv = 1.2;
  var panel = II.el('div', 'ii-panel'); stage.host.append(panel);
  var outX = stage.readout('x'), outT = stage.readout('θ'), outR = stage.readout('The root');
  function place() { // put the handle where the current x puts it
    var o = O[form];
    if (form === 'sin') { var th = Math.asin(II.clamp(xv / a, -0.98, 0.98)); P.x = o[0] + a * Math.sin(th); P.y = o[1] + a * Math.cos(th); }
    else if (form === 'tan') { P.x = o[0] + a; P.y = o[1] + xv; }
    else { P.x = o[0] + a; P.y = o[1] + Math.sqrt(Math.max(0, xv * xv - a * a)); }
  }
  P.onDrag = function () {
    var o = O[form];
    if (form === 'sin') { var th = II.clamp(Math.atan2(P.x - o[0], P.y - o[1]), -1.4, 1.4); xv = a * Math.sin(th); }
    else if (form === 'tan') { xv = II.clamp(P.y - o[1], -0.4, 3.6); }
    else { xv = Math.sqrt(a * a + Math.pow(II.clamp(P.y - o[1], 0, 3.6), 2)); }
    place();
  };
  II.radio(stage, [['sin', '√(a² − x²)'], ['tan', '√(a² + x²)'], ['sec', '√(x² − a²)']], form, function (v) {
    form = v; xv = v === 'sec' ? a * 1.4 : a * 0.6; place(); stage.invalidate();
  });
  stage.slider({ label: 'a', min: 1, max: 2.5, step: 0.5, value: a, format: function (v) { return String(v); }, onInput: function (v) {
    var r = xv / a; a = v; xv = r * a; place();
  } });
  place();
  stage.draw(function (ctx, s) {
    var t = s.theme, o = O[form], S = function (x, y) { return s.toScreen(o[0] + x, o[1] + y); }, th, root, A, B, C;
    s.grid(1);
    if (form === 'sin') {
      th = Math.asin(II.clamp(xv / a, -1, 1)); root = Math.sqrt(Math.max(0, a * a - xv * xv));
      ctx.save(); ctx.strokeStyle = t.ink3; ctx.lineWidth = 1.6; ctx.beginPath();
      for (var i = 0; i <= 90; i++) { var q = S(a * Math.cos(Math.PI * i / 90), a * Math.sin(Math.PI * i / 90)); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
      ctx.stroke(); ctx.restore();
      A = [0, 0]; B = [0, root]; C = [xv, root];                         // right angle at B; θ at A between AB (up) and AC
    } else if (form === 'tan') {
      th = Math.atan(xv / a); root = Math.sqrt(a * a + xv * xv); A = [0, 0]; B = [a, 0]; C = [a, xv];
    } else {
      th = Math.acos(II.clamp(a / xv, -1, 1)); root = Math.sqrt(Math.max(0, xv * xv - a * a)); A = [0, 0]; B = [a, 0]; C = [a, root];
    }
    var pA = S(A[0], A[1]), pB = S(B[0], B[1]), pC = S(C[0], C[1]);
    II.line(ctx, s.toScreen(-10, o[1])[0], pA[1], s.w, pA[1], t.ink3, 1, null, 0.5);
    ctx.save(); ctx.beginPath(); ctx.moveTo(pA[0], pA[1]); ctx.lineTo(pB[0], pB[1]); ctx.lineTo(pC[0], pC[1]); ctx.closePath();
    ctx.fillStyle = t.accent; ctx.globalAlpha = 0.12; ctx.fill(); ctx.restore();
    // sides: hypotenuse gold, the two legs in ink / turquoise for the side that is the root
    var legRoot = form === 'sin' ? [pA, pB] : form === 'sec' ? [pB, pC] : null, hypRoot = form === 'tan';
    II.line(ctx, pA[0], pA[1], pC[0], pC[1], hypRoot ? t.violet : t.accent, 3);
    II.line(ctx, pA[0], pA[1], pB[0], pB[1], legRoot && legRoot[1] === pB && legRoot[0] === pA ? t.violet : t.ink, 2.4);
    II.line(ctx, pB[0], pB[1], pC[0], pC[1], legRoot && legRoot[0] === pB ? t.violet : t.ink, 2.4);
    // right-angle mark at B, θ arc at A
    var ux = Math.sign(pA[0] - pB[0]) || 1, uy = Math.sign(pC[1] - pB[1]) || -1, m = 10;
    if (form === 'sin') { ux = Math.sign(pC[0] - pB[0]) || 1; uy = Math.sign(pA[1] - pB[1]) || 1; }
    ctx.save(); ctx.strokeStyle = t.ink2; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(pB[0] + ux * m, pB[1]); ctx.lineTo(pB[0] + ux * m, pB[1] + uy * m); ctx.lineTo(pB[0], pB[1] + uy * m); ctx.stroke(); ctx.restore();
    var r0 = 30, a0 = form === 'sin' ? -Math.PI / 2 : 0, a1 = form === 'sin' ? -Math.PI / 2 + th : -th;
    ctx.save(); ctx.strokeStyle = t.accent; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pA[0], pA[1], r0, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke(); ctx.restore();
    var am = (a0 + a1) / 2; II.text(ctx, 'θ', pA[0] + (r0 + 12) * Math.cos(am), pA[1] + (r0 + 12) * Math.sin(am), { math: true, italic: true, size: 16, color: t.accent });
    function mid(p, q, dx, dy, str, col) { II.text(ctx, str, (p[0] + q[0]) / 2 + dx, (p[1] + q[1]) / 2 + dy, { math: true, size: 14, color: col || t.ink, plate: t.plate }); }
    var rs = form === 'sin' ? '√(a² − x²)' : form === 'tan' ? '√(a² + x²)' : '√(x² − a²)';
    if (form === 'sin') { mid(pA, pC, 16, 10, 'a = ' + II.num(a, 2), t.accent); mid(pA, pB, -46, 0, rs, t.violet); mid(pB, pC, 0, -14, 'x = ' + II.num(xv, 2)); }
    else if (form === 'tan') { mid(pA, pB, 0, 18, 'a = ' + II.num(a, 2)); mid(pB, pC, 44, 0, 'x = ' + II.num(xv, 2)); mid(pA, pC, -40, -16, rs, t.violet); }
    else { mid(pA, pB, 0, 18, 'a = ' + II.num(a, 2)); mid(pB, pC, 52, 0, rs, t.violet); mid(pA, pC, -40, -16, 'x = ' + II.num(xv, 2), t.accent); }
    II.knob(ctx, s, P, t.accent);
    var sub = { sin: 'x = a sin θ', tan: 'x = a tan θ', sec: 'x = a sec θ' }[form];
    II.text(ctx, sub, 14, 18, { align: 'left', size: 14, color: t.accent, math: true, weight: 600, plate: t.plate });
    outX(II.num(xv, 2), 'x/a = ' + II.num(xv / a, 3));
    outT(II.num(th * deg, 1) + '°', II.num(th, 3) + ' rad');
    outR(rs + ' = ' + II.num(root, 3), { sin: '= a cos θ', tan: '= a sec θ', sec: '= a tan θ' }[form]);
    var R = { sin: ['a cos θ', 'a cos θ dθ', 'x/a', '√(a² − x²)/a', 'x/√(a² − x²)'],
              tan: ['a sec θ', 'a sec²θ dθ', 'x/√(a² + x²)', 'a/√(a² + x²)', 'x/a'],
              sec: ['a tan θ', 'a sec θ tan θ dθ', '√(x² − a²)/x', 'a/x', '√(x² − a²)/a'] }[form];
    var html = '<b>Substitute</b> ' + sub + ': the root ' + rs + ' becomes <b>' + R[0] + '</b>, and dx = ' + R[1] + '.<br>' +
      '<b>Back to x</b> (read off the triangle): sin θ = ' + R[2] + ', &nbsp;cos θ = ' + R[3] + ', &nbsp;tan θ = ' + R[4] + '.';
    if (panel.innerHTML !== html) panel.innerHTML = html;
  });
}, { unitsWide: 9, aspect: 0.56, minHeight: 300, hint: 'Drag the gold point' });

/* ═══════════════════════ Lesson 6: complete the square and find the standard form ═══════════════════════ */
Sim.register('ii-quad-lab', function (stage) {
  'use strict';
  var A = 1, B = 4, Cc = 13, kind = 'inv';
  var panel = II.el('div', 'ii-panel'); stage.host.append(panel);
  var outS = stage.readout('Completed square'), outF = stage.readout('Standard form');
  II.radio(stage, [['inv', '∫ dx / (ax² + bx + c)'], ['root', '∫ dx / √(ax² + bx + c)'], ['sq', '∫ √(ax² + bx + c) dx']], kind, function (v) { kind = v; });
  var fmt = function (v) { return II.num(v, 1); };
  stage.slider({ label: 'a', min: -2, max: 2, step: 0.5, value: A, format: function (v) { return v === 0 ? '(skips 0)' : fmt(v); }, onInput: function (v) { A = v === 0 ? (A > 0 ? -0.5 : 0.5) : v; } });
  stage.slider({ label: 'b', min: -6, max: 6, step: 1, value: B, format: fmt, onInput: function (v) { B = v; } });
  stage.slider({ label: 'c', min: -9, max: 15, step: 1, value: Cc, format: fmt, onInput: function (v) { Cc = v; } });
  /** A tidy number: whole numbers and halves as such, otherwise two decimals; √n for whole n that isn't a square. */
  function nice(v) { var r = Math.round(v * 2) / 2; return Math.abs(v - r) < 1e-9 ? II.num(r, 1) : II.num(v, 2); }
  function root(m2) { var m = Math.sqrt(m2), r = Math.round(m * 2) / 2; if (Math.abs(m - r) < 1e-9) return II.num(r, 1); var n = Math.round(m2); return Math.abs(m2 - n) < 1e-9 ? '√' + n : II.num(m, 2); }
  function shift(h) { return Math.abs(h) < 1e-9 ? 'x' : '(x ' + (h > 0 ? '− ' : '+ ') + nice(Math.abs(h)) + ')'; }
  stage.draw(function (ctx, s) {
    var t = s.theme, a = A, h = -B / (2 * a), k = Cc - B * B / (4 * a), q = k / a;   // ax² + bx + c = a[(x − h)² + q]
    var f = function (x) { return a * x * x + B * x + Cc; };
    // fit the view around the vertex
    var b = s.bounds(), ky = Math.max(4, Math.abs(k) * 1.3 + 2), sx = (b.xmax - b.xmin) / 2, sy = ky;
    var X = function (x) { return s.w / 2 + (x - h) / sx * (s.w / 2 - 20); }, Y = function (y) { return s.h / 2 - (y - k / 2) / sy * (s.h / 2 - 20); };
    var lo = h - sx, hi = h + sx;
    // shade where the integrand is defined (roots need a positive quadratic)
    ctx.save(); ctx.globalAlpha = 0.13; ctx.fillStyle = t.violet;
    var run = null, i;
    for (i = 0; i <= 400; i++) {                       // fill each stretch where the quadratic is positive in one go
      var xm = lo + (hi - lo) * i / 400, pos = i < 400 && kind !== 'inv' && f(xm) > 0;
      if (pos && run === null) run = xm; else if (!pos && run !== null) { ctx.fillRect(X(run), 0, X(xm) - X(run), s.h); run = null; }
    }
    ctx.restore();
    II.line(ctx, 0, Y(0), s.w, Y(0), t.ink3, 1.2, null, 0.8);
    if (lo < 0 && hi > 0) II.line(ctx, X(0), 0, X(0), s.h, t.ink3, 1.2, null, 0.8);
    ctx.save(); ctx.strokeStyle = t.accent; ctx.lineWidth = 2.6; ctx.beginPath();
    for (i = 0; i <= 200; i++) { var x = lo + (hi - lo) * i / 200, y = f(x); if (i) ctx.lineTo(X(x), Y(y)); else ctx.moveTo(X(x), Y(y)); }
    ctx.stroke(); ctx.restore();
    II.line(ctx, X(h), Y(0), X(h), Y(k), t.ink3, 1, [4, 4], 0.8);
    II.disc(ctx, X(h), Y(k), 5, t.accent);
    II.text(ctx, 'vertex (' + nice(h) + ', ' + nice(k) + ')', X(h) + 10, Y(k) + (a > 0 ? 16 : -16), { align: 'left', size: 12, color: t.ink2, plate: t.plate });
    var poly = (a === 1 ? '' : a === -1 ? '−' : nice(a)) + 'x² ' + (B < 0 ? '− ' : '+ ') + Math.abs(B) + 'x ' + (Cc < 0 ? '− ' : '+ ') + Math.abs(Cc);
    II.text(ctx, 'y = ' + poly, 14, 18, { align: 'left', size: 13, color: t.accent, weight: 650, plate: t.plate });
    // the completed square and the verdict
    var sq = a === 1 ? '' : (a === -1 ? '−' : nice(a)), inner, form, ans, note = '', T = shift(h);
    var m2 = Math.abs(q), m = root(m2), coef = function (c) { return Math.abs(c - 1) < 1e-9 ? '' : nice(c) + ' · '; };
    if (Math.abs(q) < 1e-9) inner = T + '²';
    else inner = T + '² ' + (q > 0 ? '+ ' : '− ') + m + '²';
    var whole = (a === 1 ? '' : sq + '[') + inner + (a === 1 ? '' : ']');
    if (kind === 'inv') {
      if (Math.abs(q) < 1e-9) { form = '1/t² (a perfect square)'; ans = coef(-1 / a) + '1/' + T + ' + C'; }
      else if (q > 0) { form = '1/(t² + m²) → tan⁻¹'; ans = coef(1 / (a * Math.sqrt(m2))) + 'tan⁻¹(' + T + '/' + m + ') + C'; }
      else { form = '1/(t² − m²) → log'; ans = coef(1 / (2 * a * Math.sqrt(m2))) + 'ln|(' + T + ' − ' + m + ')/(' + T + ' + ' + m + ')| + C'; }
    } else {
      var ra = Math.sqrt(Math.abs(a)), pre = Math.abs(ra - 1) < 1e-9 ? '' : '1/' + root(Math.abs(a)) + ' · ';
      if (a > 0) {
        if (Math.abs(q) < 1e-9) { form = kind === 'root' ? '1/|t| → log' : '|t|'; ans = kind === 'root' ? pre + 'ln|' + T + '| + C' : root(a) + ' · ' + T + '|' + T + '|/2 + C'; }
        else if (kind === 'root') { form = q > 0 ? '1/√(t² + m²) → log' : '1/√(t² − m²) → log'; ans = pre + 'ln|' + T + ' + √(' + T + '² ' + (q > 0 ? '+ ' : '− ') + m + '²)| + C'; }
        else { form = q > 0 ? '√(t² + m²)' : '√(t² − m²)'; ans = (Math.abs(ra - 1) < 1e-9 ? '' : root(a) + ' · ') + '[ (' + T + '/2)√(…) ' + (q > 0 ? '+ ' : '− ') + nice(m2 / 2) + ' ln|' + T + ' + √(…)| ] + C'; }
      } else if (q < 0) { // a < 0 and the bracket is m² − t²
        whole = (a === -1 ? '' : nice(-a) + '[') + m + '² − ' + T + '²' + (a === -1 ? '' : ']');
        if (kind === 'root') { form = '1/√(m² − t²) → sin⁻¹'; ans = pre + 'sin⁻¹(' + T + '/' + m + ') + C'; }
        else { form = '√(m² − t²)'; ans = (Math.abs(ra - 1) < 1e-9 ? '' : root(-a) + ' · ') + '[ (' + T + '/2)√(…) + ' + nice(m2 / 2) + ' sin⁻¹(' + T + '/' + m + ') ] + C'; }
      } else { form = 'never positive: no real root to take'; ans = '— (the quadratic is ≤ 0 everywhere)'; note = 'With a &lt; 0 and the vertex on or below the axis, there is no x where the square root is real.'; }
    }
    if (a < 0 && kind === 'inv') whole = sq + '[' + inner + ']';
    outS(whole, 'h = ' + nice(h) + ', vertex height k = ' + nice(k));
    outF(form, kind === 'inv' ? 'with t = x − h' : (a > 0 ? 'take √a out first' : 'take the minus out first'));
    var html = '<b>' + poly + ' = ' + whole + '</b><br>Answer: <b>' + ans + '</b>' + (note ? '<br>' + note : '');
    if (panel.innerHTML !== html) panel.innerHTML = html;
  });
}, { unitsWide: 10, aspect: 0.5, minHeight: 280, hint: 'Use the sliders below' });

/* ═══════════════════════ Lesson 7: the DI table for repeated integration by parts ═══════════════════════
   The table itself is HTML laid over the canvas (so its cells can hold typeset maths); the canvas draws the
   diagonal arrows between the cells, coloured by their sign, and the closing arrow when a table stops early. */
Sim.register('ii-di-lab', function (stage) {
  'use strict';
  var Q = [{ rows: 5, end: 'zero', name: 'x³e²ˣ' }, { rows: 5, end: 'zero', name: 'x³ sin x' }, { rows: 3, end: 'cycle', name: 'eˣ cos x' }, { rows: 2, end: 'stop', name: 'x² ln x' }];
  var T = II.tex(stage), k = 0, shown = 0;
  var top = II.el('div', 'ii-panel'), integ = II.el('div', 'ii-integrand'); top.append(integ); stage.host.insertBefore(top, stage.frame);
  var grid = II.el('div', 'ii-di'); stage.frame.append(grid);
  var res = II.el('div', 'ii-panel'); stage.host.append(res);
  var outR = stage.readout('Rows'), outN = stage.readout('How it ends');
  II.radio(stage, Q.map(function (q, i) { return [i, '∫ ' + q.name + ' dx']; }), 0, function (v) { k = v; build(); });
  stage.button({ label: 'Next row', onClick: function () { step(1); } });
  stage.button({ label: 'Show all', onClick: function () { step(99); } });
  stage.button({ label: 'Start again', onClick: function () { shown = 0; paint(); } });
  var cells = [];
  function build() {
    var q = Q[k]; shown = 0; integ.innerHTML = T['q' + k] || ''; grid.innerHTML = ''; cells = [];
    ['', 'D', 'I'].forEach(function (h) { grid.append(II.el('div', 'ii-di__h', h)); });
    for (var r = 0; r < q.rows; r++) {
      var sg = II.el('div', 'ii-di__s ' + (r % 2 ? 'm' : 'p'), r % 2 ? '−' : '+'), d = II.el('div', 'ii-di__d', T['q' + k + '.d' + r] || ''), i = II.el('div', 'ii-di__i', T['q' + k + '.i' + r] || '');
      grid.append(sg, d, i); cells.push([sg, d, i]);
    }
    paint();
  }
  function step(n) { shown = Math.min(Q[k].rows, shown + n); stage.tip.classList.add('is-gone'); II.fx('tick'); paint(); }
  function paint() {
    var q = Q[k];
    cells.forEach(function (c, r) { c.forEach(function (e) { e.classList.toggle('is-on', r < shown); }); });
    var done = shown >= q.rows;
    var how = { zero: 'the D column reached 0', cycle: 'the original integral came back', stop: 'the last row is easy to integrate directly' }[q.end];
    res.innerHTML = done ? '<span class="ii-ok">Done:</span> ' + how + '.<br>' + (T['q' + k + '.ans'] || '')
      : shown ? 'Each diagonal arrow adds a term: <b>(sign) × (D entry) × (the I entry one row below)</b>. Predict the next row before you reveal it.'
        : 'Press <b>Next row</b>. Row 1 is the first function (to differentiate) and the second function (to integrate).';
    stage.invalidate();
  }
  stage.draw(function (ctx, s) {
    var t = s.theme, q = Q[k], fr = s.frame.getBoundingClientRect();
    // the column rules and header line, so the table reads as a table even before any row is shown
    if (cells.length) {
      var h0 = grid.children[1].getBoundingClientRect(), x1 = cells[0][1].getBoundingClientRect().left - fr.left - 6, x2 = cells[0][2].getBoundingClientRect().left - fr.left - 6;
      II.line(ctx, 12, h0.bottom - fr.top + 3, s.w - 12, h0.bottom - fr.top + 3, t.ink3, 1.2, null, 0.7);
      II.line(ctx, x1, h0.top - fr.top, x1, s.h - 12, t.ink3, 1, [3, 5], 0.5);
      II.line(ctx, x2, h0.top - fr.top, x2, s.h - 12, t.ink3, 1, [3, 5], 0.5);
    }
    var R = function (e) { var b = e.getBoundingClientRect(); return { l: b.left - fr.left, r: b.right - fr.left, t: b.top - fr.top, b: b.bottom - fr.top, cy: (b.top + b.bottom) / 2 - fr.top }; };
    var last = q.end === 'zero' ? q.rows - 1 : q.rows;
    for (var r = 0; r + 1 < shown && r + 1 < last + (q.end === 'zero' ? 1 : 0) && r + 1 < q.rows; r++) {
      var d = cells[r][1].firstElementChild || cells[r][1], i = cells[r + 1][2].firstElementChild || cells[r + 1][2];
      var a = R(d), b = R(i), col = r % 2 ? t.pos : t.ok;
      Sim.arrow(ctx, a.r + 6, a.cy, b.l - 6, b.cy, { color: col, width: 2, head: 8 });
      II.text(ctx, r % 2 ? '−' : '+', (a.r + b.l) / 2, (a.cy + b.cy) / 2 - 10, { size: 15, weight: 800, color: col });
    }
    if (shown >= q.rows && q.end !== 'zero') {        // the last row: integrate its product directly (or recognise I)
      var lr = q.rows - 1, dd = R(cells[lr][1].firstElementChild || cells[lr][1]), ii = R(cells[lr][2].firstElementChild || cells[lr][2]), c2 = lr % 2 ? t.pos : t.ok;
      Sim.arrow(ctx, dd.r + 6, dd.cy, ii.l - 6, ii.cy, { color: c2, width: 2.4, head: 8 });
      II.text(ctx, (lr % 2 ? '−' : '+') + ' ∫', (dd.r + ii.l) / 2, dd.cy - 12, { size: 14, weight: 800, color: c2 });
    }
    outR(shown + ' of ' + q.rows, shown >= q.rows ? 'complete' : 'press Next row');
    outN(q.end === 'zero' ? 'D reaches 0' : q.end === 'cycle' ? 'the integral repeats' : 'stop early', q.end === 'zero' ? 'polynomial × eˣ or sin/cos' : q.end === 'cycle' ? 'eˣ with sin or cos' : 'a log turns into 1/x');
  });
  build();
}, { unitsWide: 10, aspect: 0.5, minHeight: 320, maxHeight: 380, hint: 'Press Next row' });

/* ═══════════════════════ Lesson 9: tune the partial fractions until the curves agree ═══════════════════════ */
Sim.register('ii-pf-lab', function (stage) {
  'use strict';
  var P = [
    { label: '(x + 5) / ((x − 1)(x + 2))  =  A/(x − 1) + B/(x + 2)', poles: [1, -2], names: ['A', 'B'], exact: [2, -1],
      f: function (x) { return (x + 5) / ((x - 1) * (x + 2)); },
      parts: [function (x, c) { return c[0] / (x - 1); }, function (x, c) { return c[1] / (x + 2); }] },
    { label: '(5x + 1) / ((x − 1)²(x + 2))  =  A/(x − 1) + B/(x − 1)² + C/(x + 2)', poles: [1, -2], names: ['A', 'B', 'C'], exact: [1, 2, -1],
      f: function (x) { return (5 * x + 1) / ((x - 1) * (x - 1) * (x + 2)); },
      parts: [function (x, c) { return c[0] / (x - 1); }, function (x, c) { return c[1] / ((x - 1) * (x - 1)); }, function (x, c) { return c[2] / (x + 2); }] },
    { label: '(3x² − x + 2) / ((x² + 1)(x − 1))  =  (Ax + B)/(x² + 1) + C/(x − 1)', poles: [1], names: ['A', 'B', 'C'], exact: [1, 0, 2],
      f: function (x) { return (3 * x * x - x + 2) / ((x * x + 1) * (x - 1)); },
      parts: [function (x, c) { return (c[0] * x + c[1]) / (x * x + 1); }, function (x, c) { return c[2] / (x - 1); }] },
  ];
  var k = 0, c = [0, 0, 0], won = false;
  var outG = stage.readout('Largest gap'), outV = stage.readout('Your constants');
  II.radio(stage, [[0, 'Two linear factors'], [1, 'A repeated factor'], [2, 'A quadratic factor']], 0, function (v) { k = v; reset(); });
  var sl = [0, 1, 2].map(function (i) {
    var api = stage.slider({ label: 'ABC'[i], min: -4, max: 4, step: 0.25, value: 0, format: function (v) { return II.num(v, 2); }, onInput: function (v) { c[i] = v; } });
    api.row = stage.controls.lastChild; return api;
  });
  stage.button({ label: 'Cover up (show the answer)', onClick: function () { P[k].exact.forEach(function (v, i) { c[i] = v; sl[i].set(v); }); } });
  stage.button({ label: 'Reset', onClick: function () { reset(); } });
  function reset() { c = [0, 0, 0]; won = false; sl.forEach(function (s, i) { s.set(0); s.row.hidden = i >= P[k].names.length; }); stage.invalidate(); }
  stage.draw(function (ctx, s) {
    var t = s.theme, p = P[k], sx = s.w / 10, sy = s.h / 12;
    var X = function (x) { return s.w / 2 + x * sx; }, Y = function (y) { return s.h / 2 - y * sy; };
    s.grid(1);
    II.line(ctx, 0, Y(0), s.w, Y(0), t.ink3, 1.2, null, 0.8); II.line(ctx, X(0), 0, X(0), s.h, t.ink3, 1.2, null, 0.8);
    p.poles.forEach(function (q) { II.line(ctx, X(q), 0, X(q), s.h, t.ink3, 1, [4, 5], 0.7); });
    function curve(fn, col, lw, alpha, dash) {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.globalAlpha = alpha; if (dash) ctx.setLineDash(dash); ctx.lineJoin = 'round'; ctx.beginPath();
      var on = false, prev = null;
      for (var i = 0; i <= 600; i++) {
        var x = -5 + 10 * i / 600, y = fn(x), near = p.poles.some(function (q) { return Math.abs(x - q) < 0.02; });
        if (!isFinite(y) || near || Math.abs(y) > 40 || (prev !== null && Math.abs(y - prev) > 20)) { on = false; prev = null; continue; }
        if (on) ctx.lineTo(X(x), Y(y)); else { ctx.moveTo(X(x), Y(y)); on = true; }
        prev = y;
      }
      ctx.stroke(); ctx.restore();
    }
    p.parts.forEach(function (fn) { curve(function (x) { return fn(x, c); }, t.violet, 1.5, 0.75, [5, 5]); });
    curve(p.f, t.ink, 4.5, 0.85);
    var sum = function (x) { return p.parts.reduce(function (a, fn) { return a + fn(x, c); }, 0); };
    curve(sum, t.accent, 2.2, 1);
    // how far apart are they, away from the poles?
    var gap = 0;
    for (var i = 0; i <= 200; i++) { var x = -4.5 + 9 * i / 200; if (p.poles.some(function (q) { return Math.abs(x - q) < 0.35; })) continue; gap = Math.max(gap, Math.abs(sum(x) - p.f(x))); }
    var exact = p.exact.every(function (v, i) { return Math.abs(v - c[i]) < 1e-9; });
    if (exact && !won) { won = true; II.fx('correct'); } if (!exact) won = false;
    II.text(ctx, p.label, 12, 18, { align: 'left', size: s.w < 520 ? 10.5 : 13, color: t.ink, weight: 650, plate: t.plate });
    II.text(ctx, exact ? 'They agree everywhere: these are the partial fractions' : '', s.w / 2, s.h - 18, { size: 13, color: t.ok, weight: 700, plate: exact ? t.plate : null });
    outG(exact ? '0 ✓' : II.num(gap, 2), exact ? 'the curves are identical' : 'between white and gold, away from the asymptotes');
    outV(p.names.map(function (n, i) { return n + ' = ' + II.num(c[i], 2); }).join(',  '), exact ? 'match' : 'keep tuning');
  });
  reset();
}, { unitsWide: 10, aspect: 0.58, minHeight: 320, hint: 'Use the sliders below' });

/* ═══════════════════════ Lesson 10: t = tan(x/2) on the unit circle ═══════════════════════ */
Sim.register('ii-circle-lab', function (stage) {
  'use strict';
  var R = 2.1, cx = -1.2, cy = 0, P = stage.handle({ x: cx + R * Math.cos(1), y: cy + R * Math.sin(1), radius: 12 });
  P.onDrag = function () { var a = Math.atan2(P.y - cy, P.x - cx); a = II.clamp(a, -2.95, 2.95); P.x = cx + R * Math.cos(a); P.y = cy + R * Math.sin(a); };
  var outX = stage.readout('Angle x'), outT = stage.readout('t = tan(x/2)'), outS = stage.readout('sin x  vs  2t/(1 + t²)'), outC = stage.readout('cos x  vs  (1 − t²)/(1 + t²)');
  stage.draw(function (ctx, s) {
    var t = s.theme, x = Math.atan2(P.y - cy, P.x - cx), tt = Math.tan(x / 2), O = s.toScreen(cx, cy), sc = s.scale, i;
    var W = function (u, v) { return s.toScreen(cx + R * u, cy + R * v); };   // unit-circle coordinates → screen
    s.grid(R / 2);
    II.line(ctx, W(-1.35, 0)[0], O[1], W(1.35, 0)[0], O[1], t.ink3, 1.2, null, 0.8);
    II.line(ctx, O[0], W(0, -1.45)[1], O[0], W(0, 1.45)[1], t.ink3, 1.2, null, 0.8);
    ctx.save(); ctx.strokeStyle = t.ink2; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(O[0], O[1], R * sc, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    var S = W(-1, 0), Pp = s.toScreen(P.x, P.y), T = W(0, tt);
    // radius and the angle x at the centre
    II.line(ctx, O[0], O[1], Pp[0], Pp[1], t.accent, 2.4);
    ctx.save(); ctx.strokeStyle = t.accent; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(O[0], O[1], 26, Math.min(0, -x), Math.max(0, -x)); ctx.stroke(); ctx.restore();
    II.text(ctx, 'x', O[0] + 38 * Math.cos(-x / 2), O[1] + 38 * Math.sin(-x / 2), { math: true, italic: true, size: 15, color: t.accent });
    // the line from (−1, 0) through P, extended to the y-axis, and the half angle at (−1, 0)
    var far = s.toScreen(cx + (P.x - cx + R) * 1.25 - R, cy + (P.y - cy) * 1.25);
    if (Math.abs(tt) < 1.45) II.line(ctx, S[0], S[1], T[0], T[1], t.violet, 2.4); else II.line(ctx, S[0], S[1], far[0], far[1], t.violet, 2.4);
    II.line(ctx, S[0], S[1], Pp[0], Pp[1], t.violet, 2.4);
    ctx.save(); ctx.strokeStyle = t.violet; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(S[0], S[1], 34, Math.min(0, -x / 2), Math.max(0, -x / 2)); ctx.stroke(); ctx.restore();
    II.text(ctx, 'x/2', S[0] + 54 * Math.cos(-x / 4), S[1] + 54 * Math.sin(-x / 4), { math: true, italic: true, size: 14, color: t.violet });
    if (Math.abs(tt) < 1.45) { II.disc(ctx, T[0], T[1], 5, t.violet); II.text(ctx, 't = ' + II.num(tt, 2), T[0] + 10, T[1] - 12, { align: 'left', size: 13, color: t.violet, weight: 700, plate: t.plate }); }
    // the coordinates of P: (cos x, sin x)
    var foot = W(Math.cos(x), 0);
    II.line(ctx, Pp[0], Pp[1], foot[0], foot[1], t.ink3, 1, [4, 4], 0.9);
    II.text(ctx, '(cos x, sin x)', Pp[0] + (Math.cos(x) > -0.2 ? 14 : -14), Pp[1] - 14, { align: Math.cos(x) > -0.2 ? 'left' : 'right', size: 12.5, color: t.ink2, plate: t.plate });
    II.disc(ctx, S[0], S[1], 4, t.ink2);
    II.knob(ctx, s, P, t.accent);
    // the formulas, checked
    var sx = 2 * tt / (1 + tt * tt), cxv = (1 - tt * tt) / (1 + tt * tt);
    var panelX = W(1.25, 0)[0] + 18;
    if (panelX < s.w - 170) {
      var lines = ['sin x = 2t/(1 + t²)', 'cos x = (1 − t²)/(1 + t²)', 'dx = 2 dt/(1 + t²)'];
      for (i = 0; i < 3; i++) II.text(ctx, lines[i], panelX, s.h / 2 - 30 + 26 * i, { align: 'left', size: 14, math: true, color: i === 2 ? t.accent : t.ink });
    }
    outX(II.num(x * 180 / Math.PI, 1) + '°', '−180° < x < 180°');
    outT(II.num(tt, 3), Math.abs(tt) > 20 ? 'heading off to infinity' : 'where the turquoise line meets the y-axis');
    outS(II.num(Math.sin(x), 3) + '  =  ' + II.num(sx, 3), 'always equal');
    outC(II.num(Math.cos(x), 3) + '  =  ' + II.num(cxv, 3), 'always equal');
  });
}, { unitsWide: 9, aspect: 0.56, minHeight: 320, hint: 'Drag the gold point around the circle' });

/* ═══════════════════════ Lesson 11: Antiderivative Pairs ═══════════════════════
   Six integrals and their six antiderivatives, shuffled into a grid of typeset cards laid over the canvas. Tap an
   integral, then its answer: a right pair fades and is linked on the canvas behind; a wrong pair shakes. The best
   time is kept in localStorage (memory only if that is blocked). */
Sim.register('ii-pairs-lab', function (stage) {
  'use strict';
  var T = II.tex(stage), KEY = 'jee-prep:ii-pairs-best', ROUND = 6, pool = [], n;
  for (n = 0; T['pa' + n + '.f'] != null; n++) pool.push(n);
  var board = II.el('div', 'ii-pairs'); stage.frame.append(board);
  var outP = stage.readout('Pairs'), outT = stage.readout('Time'), outB = stage.readout('Best time');
  var cards = [], sel = null, found = [], misses = 0, t0 = 0, tEnd = 0, timer = 0, best = 0;
  try { best = +(localStorage.getItem(KEY) || 0) || 0; } catch (e) { best = 0; }
  stage.button({ label: 'New round', onClick: function () { deal(); } });
  function secs() { return ((tEnd || performance.now()) - t0) / 1000; }
  function deal() {
    var pick = II.shuffle(pool.slice()).slice(0, ROUND), deck = [];
    pick.forEach(function (p) { deck.push({ p: p, side: 'f' }, { p: p, side: 'F' }); });
    II.shuffle(deck); board.innerHTML = ''; cards = []; sel = null; found = []; misses = 0; t0 = performance.now(); tEnd = 0;
    deck.forEach(function (c) {
      var b = II.el('button', 'ii-card is-' + c.side, T['pa' + c.p + '.' + c.side]); b.type = 'button';
      b.setAttribute('data-side', c.side === 'f' ? 'integral' : 'answer');
      b.addEventListener('click', function () { tap(c); });
      c.el = b; cards.push(c); board.append(b);
    });
    clearInterval(timer); timer = setInterval(function () { if (!tEnd) stage.invalidate(); }, 500);
    stage.tip.classList.add('is-gone'); stage.invalidate();
  }
  function tap(c) {
    if (tEnd || c.done) return;
    if (!sel) { sel = c; c.el.classList.add('is-sel'); II.fx('tick'); return; }
    if (sel === c) { c.el.classList.remove('is-sel'); sel = null; return; }
    if (sel.side === c.side) { sel.el.classList.remove('is-sel'); sel = c; c.el.classList.add('is-sel'); II.fx('tick'); return; }
    var a = sel; sel = null; a.el.classList.remove('is-sel');
    if (a.p === c.p) {
      a.done = c.done = true; a.el.classList.add('is-done'); c.el.classList.add('is-done'); found.push([a, c]);
      if (found.length === ROUND) {
        tEnd = performance.now(); clearInterval(timer); var s = secs();
        if (!best || s < best) { best = s; try { localStorage.setItem(KEY, String(Math.round(s * 10) / 10)); } catch (e) { /* memory only */ } }
        II.fx('complete');
      } else II.fx('correct', found.length);
    } else {
      misses++; II.fx('wrong');
      [a, c].forEach(function (x) { x.el.classList.remove('is-bad'); void x.el.offsetWidth; x.el.classList.add('is-bad'); });
    }
    stage.invalidate();
  }
  stage.draw(function (ctx, s) {
    var t = s.theme, fr = s.frame.getBoundingClientRect();
    II.rrect(ctx, 6, 6, s.w - 12, s.h - 12, 16); ctx.save(); ctx.fillStyle = t.violet; ctx.globalAlpha = 0.05; ctx.fill(); ctx.restore();
    found.forEach(function (pr) {   // link each matched pair on the canvas behind the cards
      var r1 = pr[0].el.getBoundingClientRect(), r2 = pr[1].el.getBoundingClientRect();
      II.line(ctx, (r1.left + r1.right) / 2 - fr.left, (r1.top + r1.bottom) / 2 - fr.top, (r2.left + r2.right) / 2 - fr.left, (r2.top + r2.bottom) / 2 - fr.top, t.violet, 3, null, 0.55);
    });
    outP(found.length + ' of ' + ROUND, misses ? misses + ' wrong ' + (misses === 1 ? 'try' : 'tries') : 'no mistakes yet');
    outT(II.num(secs(), 1) + ' s', tEnd ? (found.length === ROUND ? 'done — press New round for more' : '') : 'running');
    outB(best ? II.num(best, 1) + ' s' : '—', 'kept on this device');
  });
  deal();
}, { unitsWide: 10, aspect: 0.62, minHeight: 380, maxHeight: 560, hint: 'Tap an integral, then its answer' });
