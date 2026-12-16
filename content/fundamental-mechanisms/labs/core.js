/**
 * Labs for Fundamental Mechanisms. One file per lab in content/fundamental-mechanisms/labs/, pasted together by
 * tools/add_chapter.py (see ../labs.js). This file holds the shared helpers (FM); the labs are:
 *   fm-tag-lab      (Lesson 1)       Attacker or target? Tap the electron-rich atom, then the electron-poor one
 *   fm-fork-lab     (Lessons 2–4)    The Fork: run the carbonyl engine and choose how the story ends
 *   fm-mech-lab     (Lessons 3–9)    Mechanism player: step through curved-arrow mechanisms, atoms gliding between steps
 *   fm-ring-lab     (Lesson 6)       Ring Closer: pick an α-carbon and a C=O in a dicarbonyl and see what ring forms
 *   fm-co2-lab      (Lesson 7)       CO₂ Popper: predict how many CO₂ a hot acid loses, then heat it
 *   fm-amine-lab    (Lesson 9)       Amine Detective: four unlabelled amines, three classic tests
 *   fm-acid-lab     (Lesson 11)      Acid Duel: build an acid, read its pKa, see whether it fizzes with NaHCO₃
 *   fm-rush-lab     (Lesson 12)      Engine Rush, a quick-fire game (content/shared/rush.js)
 * Also here, though not a lab: engines.js, the "4 engines" pocket card on the right edge of every lesson.
 * Everything is drawn from the page's CSS colours (and the chapter's --nu / --el for electron-rich / -poor), so the
 * labs follow light/dark mode and the chapter tone.
 */
var FM = (function () {
  'use strict';
  var FONT = 'Inter Variable, Roboto, system-ui, sans-serif', SERIF = 'KaTeX_Main, "Times New Roman", serif';
  /** Split a formula into runs: digits after a letter or ')' are subscripts; '^x' is a superscript. */
  function runs(s) {
    var out = [], prev = '', i = 0, c;
    s = String(s);
    while (i < s.length) {
      c = s[i];
      if (/[0-9]/.test(c) && /[A-Za-z)\]]/.test(prev)) {
        var j = i; while (j < s.length && /[0-9]/.test(s[j])) j++;
        out.push({ t: s.slice(i, j), k: 'sub' }); prev = s[j - 1]; i = j; continue;
      }
      if (c === '^' && i + 1 < s.length) { out.push({ t: s[i + 1], k: 'sup' }); prev = s[i + 1]; i += 2; continue; }
      if (out.length && out[out.length - 1].k === 'n') out[out.length - 1].t += c; else out.push({ t: c, k: 'n' });
      prev = c; i++;
    }
    return out;
  }
  function fontFor(o, small) { return (o.weight || 500) + ' ' + ((o.size || 14) * (small ? 0.72 : 1)).toFixed(1) + 'px ' + (o.serif === false ? FONT : SERIF); }
  function measure(ctx, s, o) {
    o = o || {}; var w = 0;
    runs(s).forEach(function (r) { ctx.font = fontFor(o, r.k !== 'n'); w += ctx.measureText(r.t).width; });
    return w;
  }
  /** Draw a formula with real subscripts. o: { size, color, align: 'center'|'left'|'right', weight, serif, plate, alpha } */
  function chem(ctx, s, x, y, o) {
    o = o || {};
    var size = o.size || 14, w = measure(ctx, s, o), x0 = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2;
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    if (o.plate) {
      ctx.fillStyle = o.plate; ctx.beginPath();
      var ph = size + 10;
      if (ctx.roundRect) ctx.roundRect(x0 - 7, y - ph / 2, w + 14, ph, ph / 2); else ctx.rect(x0 - 7, y - ph / 2, w + 14, ph);
      ctx.fill();
    }
    ctx.fillStyle = o.color || '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    runs(s).forEach(function (r) {
      ctx.font = fontFor(o, r.k !== 'n');
      var dy = r.k === 'sub' ? size * 0.3 : r.k === 'sup' ? -size * 0.36 : 0;
      ctx.fillText(r.t, x0, y + dy + 0.5); x0 += ctx.measureText(r.t).width;
    });
    ctx.restore();
    return w;
  }
  /** Plain text with wrapping; returns the height used. o: { size, lh, weight, color, align } */
  function wrap(ctx, text, x, y, maxW, o) {
    o = o || {};
    var size = o.size || 13, lh = o.lh || size * 1.35, words = String(text).split(' '), line = '', lines = [];
    ctx.save(); ctx.font = (o.weight || 500) + ' ' + size + 'px ' + FONT;
    words.forEach(function (wd) { var t = line ? line + ' ' + wd : wd; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = wd; } else line = t; });
    if (line) lines.push(line);
    ctx.fillStyle = o.color || '#fff'; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'top';
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
    ctx.restore();
    return lines.length * lh;
  }
  /** How many lines wrap() would use. */
  function lines(ctx, text, maxW, o) {
    o = o || {};
    var size = o.size || 13, words = String(text).split(' '), line = '', n = 0;
    ctx.save(); ctx.font = (o.weight || 500) + ' ' + size + 'px ' + FONT;
    words.forEach(function (wd) { var t = line ? line + ' ' + wd : wd; if (ctx.measureText(t).width > maxW && line) { n++; line = wd; } else line = t; });
    ctx.restore();
    return n + (line ? 1 : 0);
  }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
  function ease(t) { t = Math.max(0, Math.min(1, t)); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function glow(ctx, x, y, r, color, a) {
    ctx.save(); var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = a == null ? 1 : a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
  }
  /** Buttons that behave as a radio group. items: [[value, label]] */
  function radio(stage, items, value, onPick) {
    var btns = items.map(function (it) {
      return stage.toggle({ label: it[1], value: it[0] === value, onChange: function () { set(it[0]); onPick(it[0]); } });
    });
    function set(v) { btns.forEach(function (b, i) { b.setAttribute('aria-pressed', String(items[i][0] === v)); }); }
    return { set: set, btns: btns };
  }
  /** A <select> in the lab's controls row (for long lists). items: [[value, label]] */
  function select(stage, label, items, value, onPick) {
    var row = document.createElement('label'); row.className = 'slider fm-select';
    var name = document.createElement('span'); name.textContent = label;
    var sel = document.createElement('select');
    items.forEach(function (it) { var op = document.createElement('option'); op.value = it[0]; op.textContent = it[1]; if (it[0] === value) op.selected = true; sel.append(op); });
    sel.addEventListener('change', function () { onPick(sel.value); stage.invalidate(); fx('select'); });
    row.append(name, sel); stage.controls.append(row);
    return { set: function (v) { sel.value = v; }, el: sel };
  }
  function motion() { return !window.FX || window.FX.motionOK(); }
  function fx(n, a) { if (window.FX) window.FX.play(n, a); }
  /** The chapter's electron-rich / electron-poor colours. */
  function colors(stage) {
    var cs = getComputedStyle(stage.host), g = function (n, d) { return (cs.getPropertyValue(n) || '').trim() || d; };
    return { nu: g('--nu', '#ff7f6e'), el: g('--el', '#6cc6ff') };
  }
  function atomColor(lab, t) {
    var h = String(lab).replace(/^[(^+−-]+/, '');
    if (/^H\d?[A-Z]/.test(h)) h = h.replace(/^H\d?/, '');
    if (/^O/.test(h)) return t.pos;
    if (/^N(?!a)/.test(h)) return t.violet;
    if (/^(Cl|Br|I|F|Mg|Li|Na|Al|Zn|K|S)/.test(h)) return t.warn;
    return t.ink;
  }

  /* ── molecules on canvas ──
     M = { at: { id: [label, x, y, align] }, bo: [[a, b, order]], lp: { id: [deg…] }, q: { id: '+'|'−'|'δ+'|'δ−' },
           halo: { id: 'nu'|'el'|'lg' } }, in design units with y down (as in tools/orgfig.py). align: 'c' (default),
     'l' (first letter on the point, rest to the right) or 'r' (last letter on the point, rest to the left).
     order: 1, 2, 3, 'p' (partial: dashed). */
  function box(ctx, a, P, size) {
    var lab = a[0], p = P, al = a[3] || 'c';
    if (!lab) return [p[0] - 1, p[1] - 1, p[0] + 1, p[1] + 1];
    var w = measure(ctx, lab, { size: size }), hw = size * 0.36;
    var x0 = al === 'l' ? p[0] - hw : al === 'r' ? p[0] + hw - w : p[0] - w / 2;
    return [x0, p[1] - size * 0.55, x0 + w, p[1] + size * 0.55];
  }
  function trim(ctx, a, P, ux, uy, size) {
    if (!a[0]) return 0;
    var b = box(ctx, a, P, size), best = 1e9;
    if (ux > 1e-6) best = Math.min(best, (b[2] - P[0]) / ux);
    if (ux < -1e-6) best = Math.min(best, (b[0] - P[0]) / ux);
    if (uy > 1e-6) best = Math.min(best, (b[3] - P[1]) / uy);
    if (uy < -1e-6) best = Math.min(best, (b[1] - P[1]) / uy);
    return Math.max(0, best) + 3;
  }
  function keyR(a, ux, uy, size) {
    if (!a[0]) return 6;
    var hw = size * 0.42, hh = size * 0.6;
    return Math.min(Math.abs(ux) > 1e-6 ? hw / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-6 ? hh / Math.abs(uy) : 1e9) + 2;
  }
  function dir(deg) { var r = deg * Math.PI / 180; return [Math.cos(r), -Math.sin(r)]; }
  /** Fit a set of molecules (or mechanism steps) into a rectangle: returns map(x, y) → [px, py] and the scale. */
  function fit(list, x, y, w, h, maxScale) {
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    list.forEach(function (M) { Object.keys(M.at).forEach(function (id) { var a = M.at[id]; if (a[4] === 'hide') return; x0 = Math.min(x0, a[1]); x1 = Math.max(x1, a[1]); y0 = Math.min(y0, a[2]); y1 = Math.max(y1, a[2]); }); });
    var pad = 34, sc = Math.min(w / (x1 - x0 + 2 * pad), h / (y1 - y0 + 2 * pad), maxScale || 1.6);
    var ox = x + w / 2 - (x0 + x1) / 2 * sc, oy = y + h / 2 - (y0 + y1) / 2 * sc;
    return { map: function (px, py) { return [ox + px * sc, oy + py * sc]; }, scale: sc };
  }
  /** Draw a molecule. o: { map, size, t (stage theme), c (colors()), alpha, P (pre-computed positions), bondAlpha: fn(bond),
      atomAlpha: fn(id) (an atom fading in or out: its label, lone pairs, charge and halo) } */
  function mol(ctx, M, o) {
    var t = o.t, c = o.c, size = o.size || 17, P = o.P || {}, ga = o.alpha == null ? 1 : o.alpha;
    var aa = function (id) { return o.atomAlpha ? o.atomAlpha(id) : 1; };
    Object.keys(M.at).forEach(function (id) { if (!P[id]) P[id] = o.map(M.at[id][1], M.at[id][2]); });
    ctx.save(); if (o.alpha != null) ctx.globalAlpha = o.alpha;
    // halos
    Object.keys(M.halo || {}).forEach(function (id) {
      var k = M.halo[id], col = k === 'nu' ? c.nu : k === 'el' ? c.el : t.warn, p = P[id], a0 = aa(id);
      if (!p || a0 < 0.02) return;
      glow(ctx, p[0], p[1], size * 1.7, col, 0.55 * a0);
      ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha = ga * 0.75 * a0; ctx.lineWidth = 1.4;
      if (k === 'lg') ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.arc(p[0], p[1], size * 0.95, 0, 7); ctx.stroke(); ctx.restore();
    });
    // bonds
    (M.bo || []).forEach(function (b) {
      var A = M.at[b[0]], B = M.at[b[1]]; if (!A || !B) return;
      var p = P[b[0]], q = P[b[1]], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      var ta = trim(ctx, A, p, ux, uy, size), tb = trim(ctx, B, q, -ux, -uy, size);
      var x1 = p[0] + ux * ta, y1 = p[1] + uy * ta, x2 = q[0] - ux * tb, y2 = q[1] - uy * tb, px = -uy, py = ux;
      var order = b[2] == null ? 1 : b[2], ba = o.bondAlpha ? o.bondAlpha(b) : 1;
      if (ba <= 0.02) return;
      ctx.save(); ctx.strokeStyle = t.ink; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.globalAlpha *= ba;
      var offs = order === 2 ? [-3, 3] : order === 3 ? [-4.5, 0, 4.5] : [0];
      if (order === 'p') ctx.setLineDash([4, 4]);
      offs.forEach(function (of) { ctx.beginPath(); ctx.moveTo(x1 + px * of, y1 + py * of); ctx.lineTo(x2 + px * of, y2 + py * of); ctx.stroke(); });
      ctx.restore();
    });
    // labels
    Object.keys(M.at).forEach(function (id) {
      var a = M.at[id], p = P[id], a0 = aa(id); if (!a[0] || a[4] === 'hide' || a0 < 0.02) return;
      var al = a[3] || 'c', hw = size * 0.36;
      chem(ctx, a[0], al === 'l' ? p[0] - hw : al === 'r' ? p[0] + hw : p[0], p[1], { size: size, color: (M.color && M.color[id]) || atomColor(a[0], t), align: al === 'l' ? 'left' : al === 'r' ? 'right' : 'center', weight: 500, alpha: ga * a0 });
    });
    // lone pairs
    Object.keys(M.lp || {}).forEach(function (id) {
      var a = M.at[id], p = P[id], a0 = aa(id); if (!a || !p || a0 < 0.02) return;
      M.lp[id].forEach(function (d) {
        var u = dir(d), r = keyR(a, u[0], u[1], size), cx = p[0] + u[0] * r, cy = p[1] + u[1] * r;
        ctx.save(); ctx.fillStyle = t.ink; ctx.globalAlpha = ga * a0;
        ctx.beginPath(); ctx.arc(cx - u[1] * 3, cy + u[0] * 3, 1.9, 0, 7); ctx.arc(cx + u[1] * 3, cy - u[0] * 3, 1.9, 0, 7); ctx.fill(); ctx.restore();
      });
    });
    // charges
    Object.keys(M.q || {}).forEach(function (id) {
      var a = M.at[id], p = P[id], lab = M.q[id], ang = 60, a0 = aa(id);
      if (!a || !p || a0 < 0.02) return;
      if (Array.isArray(lab)) { ang = lab[1]; lab = lab[0]; }
      var u = dir(ang), r = keyR(a, u[0], u[1], size) + (lab.charAt(0) === 'δ' ? 7 : 5), x = p[0], y = p[1];
      if (a[0] && (a[3] === 'l') && u[0] > 0) { var bb = box(ctx, a, p, size); x = bb[2] - size * 0.3; }
      ctx.save(); ctx.globalAlpha = ga * a0;
      Sim.label(ctx, lab, x + u[0] * r, y + u[1] * r, { size: Math.round(size * 0.72), weight: 800, color: lab.indexOf('+') >= 0 ? c.el : c.nu });
      ctx.restore();
    });
    ctx.restore();
    return P;
  }
  /** A curved arrow from (x1, y1) to (x2, y2), bulging left of its direction for bend > 0, with a head and optional
      lone-pair dots at its tail. */
  function curly(ctx, x1, y1, x2, y2, bend, color, dots, alpha) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, off = bend * L;
    if (Math.abs(off) < 16) off = off < 0 ? -16 : 16;
    var cx = (x1 + x2) / 2 - dy / L * off, cy = (y1 + y2) / 2 + dx / L * off, tx = x2 - cx, ty = y2 - cy, tl = Math.hypot(tx, ty) || 1, head = 10;
    tx /= tl; ty /= tl;
    ctx.save(); ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; if (alpha != null) ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2 - tx * head * 0.8, y2 - ty * head * 0.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - tx * head - ty * head * 0.45, y2 - ty * head + tx * head * 0.45); ctx.lineTo(x2 - tx * head + ty * head * 0.45, y2 - ty * head - tx * head * 0.45); ctx.closePath(); ctx.fill();
    if (dots) { var px = -dy / L * 3, py = dx / L * 3; ctx.beginPath(); ctx.arc(x1 + px, y1 + py, 1.9, 0, 7); ctx.arc(x1 - px, y1 - py, 1.9, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  /** Curved arrows for a molecule drawn with mol(). arrows: [[from, to, bend]]; from/to an atom id (from: its lone
      pair facing the target) or 'a-b' (a bond's middle; as a destination, the place where a new bond forms). */
  function arrows(ctx, M, P, list, o) {
    var size = o.size || 17;
    (list || []).forEach(function (ar, j) {
      function pt(ref) {
        if (P[ref]) return [P[ref][0], P[ref][1], 'atom'];
        var ab = ref.split('-'), a = P[ab[0]], b = P[ab[1]]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 'bond'];
      }
      var s = pt(ar[0]), e = pt(ar[1]), dx = e[0] - s[0], dy = e[1] - s[1], L = Math.hypot(dx, dy) || 1, dots = false;
      var bend = ar[2] == null ? (j % 2 ? -0.35 : 0.35) : ar[2];
      if (s[2] === 'atom') {
        var lps = (M.lp && M.lp[ar[0]]) || [];
        if (lps.length) {
          var best = lps.reduce(function (m, d) { var u = dir(d), v = (u[0] * dx + u[1] * dy) / L; return v > m[0] ? [v, d] : m; }, [-2, lps[0]])[1];
          var u = dir(best), r = keyR(M.at[ar[0]], u[0], u[1], size) + 6; s = [s[0] + u[0] * r, s[1] + u[1] * r];
        } else { var r2 = keyR(M.at[ar[0]], dx / L, dy / L, size); s = [s[0] + dx / L * r2, s[1] + dy / L * r2]; dots = true; }
      }
      if (e[2] === 'atom') { dx = e[0] - s[0]; dy = e[1] - s[1]; L = Math.hypot(dx, dy) || 1; var r3 = keyR(M.at[ar[1]], -dx / L, -dy / L, size) + 5; e = [e[0] - dx / L * r3, e[1] - dy / L * r3]; }
      curly(ctx, s[0], s[1], e[0], e[1], bend, o.color, dots, o.alpha);
    });
  }
  /** A caption plate along the bottom of a stage; returns its top. */
  function caption(ctx, s, text, t, o) {
    o = o || {};
    var size = o.size || (s.w < 520 ? 12.5 : 13.5), n = lines(ctx, text, s.w - 44, { size: size, weight: 560 }), h = n * size * 1.35 + 20;
    ctx.save(); ctx.fillStyle = t.plate; rrect(ctx, 10, s.h - h - 10, s.w - 20, h, 12); ctx.fill(); ctx.restore();
    wrap(ctx, text, 22, s.h - h, s.w - 44, { size: size, color: o.color || t.ink, weight: 560 });
    return s.h - h - 10;
  }
  /** Taps on the canvas (a click also comes from a touch, and does not stop the page scrolling). fn(x, y) in CSS px. */
  function tap(stage, fn) { stage.canvas.addEventListener('click', function (e) { var p = stage._local(e); fn(p[0], p[1], e); }); }
  /** The labelled atom under (x, y) of a molecule drawn with mol(), or null. */
  function hit(ctx, M, P, x, y, size, ids) {
    var best = null, bd = 1e9;
    (ids || Object.keys(M.at)).forEach(function (id) {
      var a = M.at[id]; if (!a || !a[0] || a[4] === 'hide' || !P[id]) return;
      var b = box(ctx, a, P[id], size), pad = Math.max(10, size * 0.6);
      if (x < b[0] - pad || x > b[2] + pad || y < b[1] - pad || y > b[3] + pad) return;
      var d = Math.hypot(x - (b[0] + b[2]) / 2, y - (b[1] + b[3]) / 2);
      if (d < bd) { bd = d; best = id; }
    });
    return best;
  }
  /** A dashed ring round an atom label (keyboard focus, or a flash after a wrong tap). */
  function ring(ctx, a, p, size, color, o) {
    o = o || {}; var b = box(ctx, a, p, size), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, rx = (b[2] - b[0]) / 2 + 9, ry = size * 0.95;
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = o.width || 2; if (o.dash !== false) ctx.setLineDash([4, 4]); if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(rx, ry), ry, 0, 0, 7); ctx.stroke(); ctx.restore();
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  return { chem: chem, measure: measure, wrap: wrap, lines: lines, rrect: rrect, ease: ease, lerp: lerp, glow: glow, radio: radio, select: select, motion: motion, fx: fx,
    colors: colors, atomColor: atomColor, fit: fit, mol: mol, curly: curly, arrows: arrows, caption: caption, shuffle: shuffle, tap: tap, hit: hit, ring: ring, dir: dir, box: box, FONT: FONT };
})();
