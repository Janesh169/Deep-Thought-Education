/* ═══════════════════════════ Lesson 6: Ring Closer (intramolecular aldol) ═══════════════════════════
   A dicarbonyl chain. Tap an α-carbon (it becomes the enolate), then tap a C=O carbon for it to attack. The ring
   that would close is shaded; 5- and 6-membered rings form, the rest do not. When two closures both give a good
   ring, the aldehyde is the better target. Products are given after heating (aldol, then loss of water). */
Sim.register('fm-ring-lab', function (stage) {
  'use strict';
  // chain: 'a' aldehyde CHO carbon, 'k' ketone carbon, 'c' plain carbon. Products are keyed 'alpha>target' (1-based).
  var MOLS = [
    { name: 'Hexane-2,5-dione', chain: 'ckcckc', best: ['1>5', '6>2'], prod: { '1>5': '3-methylcyclopent-2-en-1-one', '6>2': '3-methylcyclopent-2-en-1-one (the same, by symmetry)' } },
    { name: 'Heptane-2,6-dione', chain: 'ckccckc', best: ['1>6', '7>2'], prod: { '1>6': '3-methylcyclohex-2-en-1-one', '7>2': '3-methylcyclohex-2-en-1-one (the same, by symmetry)' } },
    { name: '6-Oxoheptanal', chain: 'acccckc', best: ['5>1'], prod: { '5>1': '1-acetylcyclopentene (cyclopent-1-enyl methyl ketone)', '2>6': '2-methylcyclopent-1-ene-1-carbaldehyde' },
      note: 'This is what ozonolysis of 1-methylcyclohexene gives; treat it with base and the 5-membered ring wins.' },
    { name: 'Hexanedial', chain: 'acccca', best: ['2>6', '5>1'], prod: { '2>6': 'cyclopent-1-ene-1-carbaldehyde', '5>1': 'cyclopent-1-ene-1-carbaldehyde (the same, by symmetry)' } },
    { name: 'Heptanedial', chain: 'accccca', best: ['2>7', '6>1'], prod: { '2>7': 'cyclohex-1-ene-1-carbaldehyde', '6>1': 'cyclohex-1-ene-1-carbaldehyde (the same, by symmetry)' } },
    { name: 'Octane-2,7-dione', chain: 'ckcccckc', best: ['3>7', '6>2'], prod: { '3>7': '1-acetyl-2-methylcyclopentene', '6>2': '1-acetyl-2-methylcyclopentene (the same, by symmetry)' } },
    { name: 'Nonane-2,8-dione', chain: 'ckccccckc', best: ['3>8', '7>2'], prod: { '3>8': '1-acetyl-2-methylcyclohexene', '7>2': '1-acetyl-2-methylcyclohexene (the same, by symmetry)' } },
    { name: 'Pentane-2,4-dione', chain: 'ckckc', best: [], prod: {}, note: 'No intramolecular aldol: every closure gives a 4-membered ring or none. (Its CH₂ is very acidic, though: two C=O groups share the charge.)' },
    { name: 'Butanedial', chain: 'acca', best: [], prod: {}, note: 'No ring: the only closures give 3-membered rings.' },
  ];
  var cur = 0, a = null, msg = '', tone = 'ink', tried = 0, found = 0, solved = {}, ringPick = null, flash = null, last = null, focus = -1;
  var outM = stage.readout('Molecule'), outR = stage.readout('Ring size'), outS = stage.readout('Best ring found');
  FM.select(stage, 'Molecule', MOLS.map(function (m, i) { return [String(i), m.name]; }), '0', function (v) { load(+v); });
  stage.button({ label: '↺ Reset', onClick: function () { load(cur); } });
  stage.button({ label: 'Show best', onClick: function () { showBest(); } });
  stage.button({ label: 'Next ▶', onClick: function () { load((cur + 1) % MOLS.length); var s = stage.controls.querySelector('select'); if (s) s.value = String(cur); } });
  function load(i) { cur = i; a = null; msg = ''; tone = 'ink'; ringPick = null; flash = null; stage.invalidate(); }
  function m() { return MOLS[cur]; }
  function isCO(i) { var ch = m().chain[i - 1]; return ch === 'a' || ch === 'k'; }
  function isAlpha(i) { var n = m().chain.length; return !isCO(i) && ((i > 1 && isCO(i - 1)) || (i < n && isCO(i + 1))); }
  function hs(i) { var ch = m().chain, n = ch.length, nb = (i > 1 ? 1 : 0) + (i < n ? 1 : 0); return ch[i - 1] === 'k' ? 0 : ch[i - 1] === 'a' ? 1 : 4 - nb; }
  function label(i) { var h = hs(i); return 'C' + (h ? 'H' + (h > 1 ? h : '') : ''); }
  function verdict(al, tg) {
    var n = Math.abs(al - tg) + 1, key = al + '>' + tg, M = m();
    if (n <= 2) return { n: n, kind: 'self', text: 'That C=O is right next to the enolate carbon: it is its own carbonyl. Pick a C=O further along the chain.' };
    if (n < 5) return { n: n, kind: 'bad', text: 'That would close a ' + n + '-membered ring: far too strained. Try another pair.' };
    if (n > 6) return { n: n, kind: 'bad', text: 'A ' + n + '-membered ring: possible on paper, but the two ends rarely meet. 5- and 6-membered rings form far faster.' };
    if (M.best.indexOf(key) >= 0) return { n: n, kind: 'best', text: 'A ' + n + '-membered ring, the favoured closure. After heating: ' + M.prod[key] + '.' + (M.note ? ' ' + M.note : '') };
    return { n: n, kind: 'ok', text: 'A ' + n + '-membered ring does form here, giving ' + (M.prod[key] || 'a ring') + ', but there is a better choice: when two closures give good rings, the aldehyde is the better target (more δ+, less crowded).' };
  }
  function pick(id) {
    if (!id) return;
    var i = +id.slice(1);
    if (!a) {
      if (isAlpha(i)) { a = i; ringPick = null; msg = 'Enolate made at C' + i + '. Now tap the C=O carbon it should attack.'; tone = 'ok'; FM.fx('tap'); }
      else { msg = isCO(i) ? 'That is a C=O carbon, a target. First choose the attacker: an α-carbon, next to a C=O, with an H to lose.' : 'C' + i + ' is not next to a C=O, so it cannot form an enolate. Pick an α-carbon.'; tone = 'bad'; flash = { id: id, t: performance.now() }; anim(); FM.fx('wrong'); }
    } else {
      if (i === a) { a = null; msg = ''; stage.invalidate(); return; }
      if (!isCO(i)) { msg = 'C' + i + ' is not a carbonyl carbon. Tap a C=O carbon (the one with the =O).'; tone = 'bad'; flash = { id: id, t: performance.now() }; anim(); FM.fx('wrong'); stage.invalidate(); return; }
      var v = verdict(a, i); tried++;
      ringPick = { a: a, t: i, v: v }; startCurl();
      msg = v.text; tone = v.kind === 'best' ? 'ok' : v.kind === 'ok' ? 'warn' : 'bad';
      if (v.kind === 'best') { if (!solved[cur]) { solved[cur] = 1; found++; } FM.fx('correct'); } else FM.fx(v.kind === 'ok' ? 'select' : 'wrong');
      a = null;
    }
    stage.invalidate();
  }
  function showBest() {
    var M = m();
    if (!M.best.length) { ringPick = null; a = null; msg = M.note; tone = 'warn'; stage.invalidate(); return; }
    var ab = M.best[0].split('>').map(Number); a = null; ringPick = { a: ab[0], t: ab[1], v: verdict(ab[0], ab[1]) }; startCurl(); msg = ringPick.v.text; tone = 'ok'; stage.invalidate();
  }
  function anim() { stage.setAnimating(true); setTimeout(function () { stage.setAnimating(false); stage.invalidate(); }, 700); }
  stage.host._fm = { pick: pick, load: load }; // for scripted screenshots
  FM.tap(stage, function (x, y) { if (last) pick(FM.hit(last.ctx, last.M, last.P, x, y, last.size, last.ids)); });
  stage.canvas.addEventListener('keydown', function (e) {
    if (!last) return; var ids = last.ids;
    if (e.key === 'ArrowRight') focus = (focus + 1) % ids.length; else if (e.key === 'ArrowLeft') focus = (focus - 1 + ids.length) % ids.length;
    else if ((e.key === 'Enter' || e.key === ' ') && focus >= 0) pick(ids[focus]); else return;
    e.preventDefault(); stage.invalidate();
  });

  /* ── layouts: the open zigzag chain, and the chain curled so that the chosen pair closes a ring ── */
  var B = 62;
  function zig() {
    var n = m().chain.length, L = {};
    for (var i = 1; i <= n; i++) { var up = i % 2 === 0; L['c' + i] = [(i - 1) * B, up ? -22 : 22]; if (isCO(i)) L['o' + i] = [(i - 1) * B, up ? -84 : 84]; }
    return L;
  }
  function curl(al, tg) {
    var n = m().chain.length, lo = Math.min(al, tg), hi = Math.max(al, tg), N = hi - lo + 1, L = {};
    var R = B / (2 * Math.sin(Math.PI / N)), cx = (lo + hi - 2) / 2 * B, cy = 26 + R * 0.35, a0 = Math.PI / 2 + Math.PI / N;
    // ring atoms round a regular polygon, lo and hi meeting at the top (the new bond)
    for (var r = 0; r < N; r++) { var ang = a0 + 2 * Math.PI * r / N; L['c' + (lo + r)] = [cx + R * Math.cos(ang) * -1, cy - R * Math.sin(ang) * -1]; }
    function out(id) { var p = L[id], dx = p[0] - cx, dy = p[1] - cy, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; }
    function rot(v, deg) { var a = deg * Math.PI / 180; return [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)]; }
    // chain atoms outside the ring trail away from the ring atom they hang on
    function trail(from, step, end, side) {
      var base = 'c' + from, d = out(base), k = 1;
      var hasO = isCO(from), dir0 = hasO ? rot(d, side * 32) : d;
      for (var j = from + step; step > 0 ? j <= end : j >= end; j += step, k++) {
        var prev = L['c' + (j - step)], wig = rot(dir0, (k % 2 ? 1 : -1) * 22 * side);
        L['c' + j] = [prev[0] + wig[0] * B, prev[1] + wig[1] * B];
      }
      return dir0;
    }
    var dLo = lo > 1 ? trail(lo, -1, 1, -1) : null, dHi = hi < n ? trail(hi, 1, n, 1) : null;
    for (var i = 1; i <= n; i++) {
      if (!isCO(i)) continue;
      var id = 'c' + i, p = L[id], dir;
      if (i >= lo && i <= hi) { dir = out(id); if ((i === lo && dLo) || (i === hi && dHi)) dir = rot(dir, (i === lo ? 1 : -1) * 32); }
      else { var nb = L['c' + (i < lo ? i + 1 : i - 1)], cd = [p[0] - nb[0], p[1] - nb[1]], cl = Math.hypot(cd[0], cd[1]) || 1; dir = rot([cd[0] / cl, cd[1] / cl], 70); }
      L['o' + i] = [p[0] + dir[0] * B, p[1] + dir[1] * B];
    }
    return L;
  }
  var animT = 0, ANIM = 950;
  function startCurl() { if (FM.motion()) { animT = performance.now(); stage.setAnimating(true); setTimeout(function () { stage.setAnimating(false); stage.invalidate(); }, ANIM + 100); } else animT = 0; }

  stage.draw(function (ctx, st) {
    var t = st.theme, c = FM.colors(stage), M = m(), n = M.chain.length;
    var text = msg || 'Tap an α-carbon to make the enolate (the attacker), then tap the C=O carbon it attacks. Which pair closes a happy ring?';
    var top = FM.caption(ctx, st, text, t, { color: tone === 'bad' ? c.nu : tone === 'ok' ? t.ok : tone === 'warn' ? t.warn : t.ink });
    var Z = zig(), curled = ringPick && ringPick.v.n >= 3, C = curled ? curl(ringPick.a, ringPick.t) : null;
    var k = curled ? (animT ? FM.ease((performance.now() - animT) / ANIM) : 1) : 0;
    // one scale per molecule: fit the open chain and every possible curl
    var fitSet = [{ at: {} }];
    Object.keys(Z).forEach(function (id) { fitSet[0].at[id] = ['x', Z[id][0], Z[id][1]]; });
    for (var x1 = 1; x1 <= n; x1++) for (var x2 = 1; x2 <= n; x2++) if (isAlpha(x1) && isCO(x2) && Math.abs(x1 - x2) >= 2) { var Lc = curl(x1, x2), F = { at: {} }; Object.keys(Lc).forEach(function (id) { F.at[id] = ['x', Lc[id][0], Lc[id][1]]; }); fitSet.push(F); }
    var fitR = FM.fit(fitSet, 12, 46, st.w - 24, top - 52, 1.35), size = Math.max(12, Math.min(18, 15 * fitR.scale));
    var Mo = { at: {}, bo: [], lp: {}, q: {}, halo: {} }, ids = [], P = {};
    var made = curled && (ringPick.v.kind === 'best' || ringPick.v.kind === 'ok');
    for (var i = 1; i <= n; i++) {
      var lab = label(i);
      if (made && k > 0.5 && i === ringPick.a) lab = 'C' + (hs(i) - 1 ? 'H' + (hs(i) - 1 > 1 ? hs(i) - 1 : '') : '');
      Mo.at['c' + i] = [lab, 0, 0, 'c']; ids.push('c' + i);
      if (i > 1) Mo.bo.push(['c' + (i - 1), 'c' + i, 1]);
      if (isCO(i)) {
        var aldol = made && k > 0.5 && i === ringPick.t;
        Mo.at['o' + i] = [aldol ? 'OH' : 'O', 0, 0, 'c']; Mo.bo.push(['c' + i, 'o' + i, aldol ? 1 : 2]);
        Mo.lp['o' + i] = aldol ? [] : (i % 2 === 0 && !curled ? [30, 150] : !curled ? [-30, -150] : []);
      }
    }
    Object.keys(Z).forEach(function (id) { var a = Z[id], b = C ? C[id] : a; P[id] = fitR.map(FM.lerp(a[0], b[0], k), FM.lerp(a[1], b[1], k)); });
    if (made && k > 0.5) Mo.bo.push(['c' + ringPick.a, 'c' + ringPick.t, 1]);
    // numbers beside the carbons
    ids.forEach(function (id, j) {
      var p = P[id], up = (j + 1) % 2 === 0, dy = (up ? -1 : 1) * size * (isCO(j + 1) ? -1.15 : 1.25);
      if (curled && k > 0.3) dy = isCO(j + 1) ? size * 1.2 : -size * 1.2;
      Sim.label(ctx, String(j + 1), p[0] + (curled && k > 0.3 ? size * 0.9 : 0), p[1] + dy * (curled && k > 0.3 ? 0.6 : 1), { size: 10.5, weight: 700, color: t.ink3 });
    });
    // the ring: shaded, with the new bond (dashed while it forms, or if it never would)
    if (curled) {
      var lo = Math.min(ringPick.a, ringPick.t), hi = Math.max(ringPick.a, ringPick.t), good = made;
      ctx.save(); ctx.beginPath();
      for (var r = lo; r <= hi; r++) { var pp = P['c' + r]; if (r === lo) ctx.moveTo(pp[0], pp[1]); else ctx.lineTo(pp[0], pp[1]); }
      ctx.closePath(); ctx.fillStyle = good ? t.ok : c.nu; ctx.globalAlpha = 0.14 * k; ctx.fill(); ctx.restore();
      if (!(made && k > 0.5)) { var pa = P['c' + ringPick.a], pt = P['c' + ringPick.t]; ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = good ? t.ok : c.nu; ctx.lineWidth = 2; ctx.globalAlpha = 0.4 + 0.6 * k; ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pt[0], pt[1]); ctx.stroke(); ctx.restore(); }
      var gx = 0, gy = 0; for (var r2 = lo; r2 <= hi; r2++) { gx += P['c' + r2][0]; gy += P['c' + r2][1]; }
      if (k > 0.6) Sim.label(ctx, ringPick.v.n + '-ring' + (good ? '' : ringPick.v.n < 5 ? ': strained' : ': too floppy'), gx / ringPick.v.n, gy / ringPick.v.n, { size: 12.5, weight: 800, color: good ? t.ok : c.nu, plate: t.plate });
    }
    if (a) Mo.halo['c' + a] = 'nu';
    if (ringPick) { Mo.halo['c' + ringPick.a] = 'nu'; Mo.halo['c' + ringPick.t] = 'el'; }
    FM.mol(ctx, Mo, { P: P, size: size, t: t, c: c });
    // α-carbons get a faint dashed ring until one is chosen
    if (!a && !ringPick) ids.forEach(function (id, j) { if (isAlpha(j + 1)) FM.ring(ctx, Mo.at[id], P[id], size, c.nu, { alpha: 0.35 }); });
    if (flash) { var kf = (performance.now() - flash.t) / 700; if (kf < 1 && Mo.at[flash.id]) FM.ring(ctx, Mo.at[flash.id], P[flash.id], size, c.nu, { alpha: 1 - kf, dash: false, width: 2.5 }); }
    if (focus >= 0 && document.activeElement === stage.canvas) FM.ring(ctx, Mo.at[ids[focus]], P[ids[focus]], size, t.accent);
    // the chip at the top
    var chip = a ? ['Now pick the TARGET C=O', c.el] : ringPick && made ? ['Aldol closes the ring; heat removes water', t.ok] : ['Pick an α-CARBON (the attacker)', c.nu];
    ctx.save(); ctx.font = '700 12px ' + FM.FONT; var w = ctx.measureText(chip[0]).width + 26;
    ctx.globalAlpha = 0.16; ctx.fillStyle = chip[1]; FM.rrect(ctx, st.w / 2 - w / 2, 12, w, 26, 13); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = chip[1]; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(chip[0], st.w / 2, 25.5); ctx.restore();
    last = { ctx: ctx, M: Mo, P: P, size: size, ids: ids };
    outM(M.name, n + ' carbons in the chain');
    outR(ringPick ? ringPick.v.n + '-membered' : '—', ringPick ? { best: 'favoured', ok: 'forms, but not the best', bad: 'will not form', self: 'not a ring' }[ringPick.v.kind] : 'pick a pair');
    outS(found + ' / ' + MOLS.filter(function (x) { return x.best.length; }).length, tried + ' closures tried');
  });
}, { unitsWide: 10, aspect: 0.56, minHeight: 340, maxHeight: 480, hint: '' });
