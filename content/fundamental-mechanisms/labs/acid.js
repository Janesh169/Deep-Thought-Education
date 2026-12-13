/* ═══════════════════════════ Lesson 11: Acid Duel ═══════════════════════════
   Engine 4: an acid is as strong as its conjugate base is stable. Choose an acid and see its anion: the glow on the
   negative charge spreads out as groups pull electron density away (−I, resonance), and shrinks when groups push it
   back (+I). The pKa ladder places it among its family, with the NaHCO₃ line at 6.35 (carbonic acid): anything above
   the line fizzes with bicarbonate. Duel mode: two acids, you pick the stronger. pKa values as in NCERT. */
Sim.register('fm-acid-lab', function (stage) {
  'use strict';
  // spec: X groups on Cα (xs), the α-carbon label (ca); or chain position (pos); or ring substituents (ring)
  var SETS = {
    xch2: { name: 'X–CH₂COOH', range: [0, 7.5], ref: 'ch3', tag: 'ethanoic', acids: [
      { id: 'ch3', name: 'Ethanoic acid', f: 'CH₃COOH', pKa: 4.76, ca: 'CH3', xs: [], why: 'The reference: the charge is shared by two oxygens (resonance), with nothing extra to help.' },
      { id: 'et', name: 'Propanoic acid', f: 'CH₃CH₂COOH', pKa: 4.88, ca: 'CH2', xs: ['CH3'], plus: true, why: 'An alkyl group pushes electrons in (+I), crowding the charge: slightly weaker than ethanoic acid.' },
      { id: 'h', name: 'Methanoic acid', f: 'HCOOH', pKa: 3.75, ca: 'H', xs: [], why: 'No alkyl group at all to push electrons in: stronger than ethanoic acid.' },
      { id: 'ph', name: 'Phenylethanoic acid', f: 'C₆H₅CH₂COOH', pKa: 4.31, ca: 'CH2', xs: ['C6H5'], why: 'The sp² ring carbons are more electronegative than sp³ carbon: a weak −I pull.' },
      { id: 'bz', name: 'Benzoic acid', f: 'C₆H₅COOH', pKa: 4.19, ca: 'C6H5', xs: [], why: 'An sp² ring carbon right next to the carboxyl pulls slightly (−I): stronger than ethanoic acid, weaker than methanoic.' },
      { id: 'br', name: 'Bromoethanoic acid', f: 'BrCH₂COOH', pKa: 2.90, ca: 'CH2', xs: ['Br'], why: 'Bromine pulls (−I). Halogens: F > Cl > Br > I, following electronegativity.' },
      { id: 'cl', name: 'Chloroethanoic acid', f: 'ClCH₂COOH', pKa: 2.86, ca: 'CH2', xs: ['Cl'], why: 'Chlorine pulls (−I) and spreads the charge: about 80 times stronger than ethanoic acid.' },
      { id: 'f', name: 'Fluoroethanoic acid', f: 'FCH₂COOH', pKa: 2.66, ca: 'CH2', xs: ['F'], why: 'Fluorine is the most electronegative: the strongest pull of the halogens.' },
      { id: 'cn', name: 'Cyanoethanoic acid', f: 'NCCH₂COOH', pKa: 2.45, ca: 'CH2', xs: ['CN'], why: 'The cyano group, –C≡N, is a strong −I group.' },
      { id: 'no2', name: 'Nitroethanoic acid', f: 'O₂NCH₂COOH', pKa: 1.68, ca: 'CH2', xs: ['NO2'], why: '–NO₂ carries a positive nitrogen: one of the strongest −I groups.' },
      { id: 'cl2', name: 'Dichloroethanoic acid', f: 'Cl₂CHCOOH', pKa: 1.26, ca: 'CH', xs: ['Cl', 'Cl'], why: 'Two chlorines pull twice as hard.' },
      { id: 'cl3', name: 'Trichloroethanoic acid', f: 'Cl₃CCOOH', pKa: 0.64, ca: 'C', xs: ['Cl', 'Cl', 'Cl'], why: 'Three chlorines: over 10 000 times stronger than ethanoic acid.' },
      { id: 'f3', name: 'Trifluoroethanoic acid', f: 'F₃CCOOH', pKa: 0.23, ca: 'C', xs: ['F', 'F', 'F'], why: 'Three fluorines: the strongest acid on this list.' },
    ] },
    pos: { name: 'Where is the Cl?', range: [0, 7.5], ref: 'b0', tag: 'butanoic', acids: [
      { id: 'b0', name: 'Butanoic acid', f: 'CH₃CH₂CH₂COOH', pKa: 4.82, pos: 0, why: 'The reference: no chlorine.' },
      { id: 'b2', name: '2-Chlorobutanoic acid', f: 'CH₃CH₂CHClCOOH', pKa: 2.86, pos: 2, why: 'Chlorine on the carbon next to the carboxyl: the pull is felt at full strength.' },
      { id: 'b3', name: '3-Chlorobutanoic acid', f: 'CH₃CHClCH₂COOH', pKa: 4.05, pos: 3, why: 'One carbon further away: the inductive effect fades fast along a chain.' },
      { id: 'b4', name: '4-Chlorobutanoic acid', f: 'ClCH₂CH₂CH₂COOH', pKa: 4.52, pos: 4, why: 'Three bonds away: hardly any help left. The −I effect dies out after about three bonds.' },
    ] },
    phenol: { name: 'Phenols & alcohols', range: [0, 16.5], ref: 'phoh', tag: 'phenol', acids: [
      { id: 'etoh', name: 'Ethanol', f: 'C₂H₅OH', pKa: 15.9, ring: null, why: 'The ethoxide charge sits on one oxygen, with nowhere to spread. Far too weak to fizz.' },
      { id: 'phoh', name: 'Phenol', f: 'C₆H₅OH', pKa: 10.0, ring: {}, why: 'The phenoxide charge spreads into the ring (resonance): a million times more acidic than ethanol, yet still too weak for NaHCO₃.' },
      { id: 'pcr', name: '4-Methylphenol (p-cresol)', f: 'CH₃C₆H₄OH', pKa: 10.2, ring: { 4: 'CH3' }, plus: true, why: 'The methyl pushes electrons in (+I): slightly weaker than phenol.' },
      { id: 'mno', name: '3-Nitrophenol', f: 'm-O₂NC₆H₄OH', pKa: 8.3, ring: { 3: 'NO2' }, why: 'Meta: the nitro group can pull only inductively; the ring’s resonance never puts the charge on the meta carbon.' },
      { id: 'ono', name: '2-Nitrophenol', f: 'o-O₂NC₆H₄OH', pKa: 7.2, ring: { 2: 'NO2' }, res: [2], why: 'Ortho: resonance carries the charge right onto the nitro group.' },
      { id: 'pno', name: '4-Nitrophenol', f: 'p-O₂NC₆H₄OH', pKa: 7.1, ring: { 4: 'NO2' }, res: [4], why: 'Para: resonance puts the charge onto the nitro oxygens. Still just short of the NaHCO₃ line.' },
      { id: 'dno', name: '2,4-Dinitrophenol', f: '2,4-(O₂N)₂C₆H₃OH', pKa: 4.1, ring: { 2: 'NO2', 4: 'NO2' }, res: [2, 4], why: 'Two nitro groups at ortho and para: it fizzes with NaHCO₃, like a carboxylic acid.' },
      { id: 'pic', name: '2,4,6-Trinitrophenol (picric acid)', f: '2,4,6-(O₂N)₃C₆H₂OH', pKa: 0.4, ring: { 2: 'NO2', 4: 'NO2', 6: 'NO2' }, res: [2, 4, 6], approx: true, why: 'Three nitro groups at ortho, ortho and para: stronger than trichloroethanoic acid.' },
    ] },
  };
  var CO3 = 6.35;
  var mode = 'xch2', cur = SETS.xch2.acids[0], duel = null, score = 0, duels = 0, msg = '', tone = 'ink', last = null, sel;
  var outA = stage.readout('Acid'), outP = stage.readout('pKa'), outV = stage.readout('Strength');
  FM.radio(stage, [['xch2', 'X–CH₂COOH'], ['pos', 'Where is the Cl?'], ['phenol', 'Phenols']], 'xch2', function (v) { mode = v; cur = SETS[v].acids[0]; duel = null; msg = ''; rebuild(); stage.invalidate(); });
  var selWrap = document.createElement('div'); selWrap.style.display = 'contents'; stage.controls.append(selWrap);
  function rebuild() {
    selWrap.textContent = '';
    var tmp = { controls: selWrap, invalidate: function () { stage.invalidate(); } };
    sel = FM.select(tmp, 'Acid', SETS[mode].acids.map(function (a) { return [a.id, a.name]; }), cur.id, function (v) { cur = SETS[mode].acids.filter(function (a) { return a.id === v; })[0]; duel = null; msg = ''; FM.fx('select'); });
  }
  rebuild();
  stage.button({ label: '⚔ Duel', onClick: function () { startDuel(); } });
  var pickA = stage.button({ label: 'Left is stronger', onClick: function () { pick(0); } });
  var pickB = stage.button({ label: 'Right is stronger', onClick: function () { pick(1); } });
  function startDuel() {
    var L = FM.shuffle(SETS[mode].acids.slice()), a = L[0], b = L.find(function (x) { return Math.abs(x.pKa - a.pKa) > 0.02; });
    duel = { a: [a, b], picked: -1 }; msg = 'Which acid is stronger (lower pKa)? Think about its anion.'; tone = 'ink'; FM.fx('tap'); stage.invalidate();
  }
  function pick(k) {
    if (!duel || duel.picked >= 0) return;
    duel.picked = k; duels++;
    var w = duel.a[0].pKa < duel.a[1].pKa ? 0 : 1, ok = k === w;
    if (ok) score++;
    msg = (ok ? 'Right! ' : 'No: ') + duel.a[w].name + ' (pKa ' + fmt(duel.a[w]) + ') beats ' + duel.a[1 - w].name + ' (' + fmt(duel.a[1 - w]) + '). ' + duel.a[w].why;
    tone = ok ? 'ok' : 'bad'; FM.fx(ok ? 'correct' : 'wrong'); stage.invalidate();
  }
  /** 2 significant figures: 13 000×, 4 million× */
  function times(r) {
    if (r < 10) return r.toFixed(1) + '×';
    var e = Math.floor(Math.log10(r)), v = Math.round(r / Math.pow(10, e - 1)) * Math.pow(10, e - 1);
    return v >= 1e6 ? (v / 1e6).toLocaleString('en-GB', { maximumFractionDigits: 1 }) + ' million×' : v.toLocaleString('en-GB').replace(/,/g, ' ') + '×';
  }
  function fmt(a) { return (a.approx ? '≈ ' : '') + a.pKa.toFixed(a.pKa >= 10 ? 1 : 2); }
  stage.host._fm = { set: function (m, id) { mode = m; cur = SETS[m].acids.filter(function (a) { return a.id === id; })[0]; duel = null; msg = ''; rebuild(); }, duel: startDuel, pick: pick }; // for scripted screenshots

  /* ── the anion of one acid, drawn into box (x, y, w, h) ── */
  function anion(ctx, A, box, t, c) {
    var M = { at: {}, bo: [], lp: {}, q: {}, halo: {} }, pulls = [], res = [];
    if (A.ring === undefined) {
      M.at.c = ['C', 0, 0]; M.at.o1 = ['O', 44, -52]; M.at.o2 = ['O', 44, 52]; M.bo.push(['c', 'o1', 2], ['c', 'o2', 1]);
      M.lp.o1 = [60, 150]; M.lp.o2 = [-60, -150, 0]; M.q.o2 = ['−', 30];
      if (A.pos !== undefined) {
        var P = [[-62, -30], [-124, 0], [-186, -30]];
        P.forEach(function (p, j) { var idx = j + 2, h = idx === 4 ? 3 : 2; if (A.pos === idx) h--; M.at['k' + idx] = ['C' + 'H' + (h > 1 ? h : ''), p[0], p[1]]; M.bo.push([j ? 'k' + (idx - 1) : 'c', 'k' + idx, 1]); });
        if (A.pos) { var pp = P[A.pos - 2]; M.at.x1 = ['Cl', pp[0], pp[1] + (A.pos === 3 ? 56 : -56)]; M.bo.push(['k' + A.pos, 'x1', 1]); M.lp.x1 = A.pos === 3 ? [-90, 180, 0] : [90, 180, 0];
          // the pull fades along the chain: strongest on the C–Cl bond, then weaker each bond nearer the carboxyl
          var chain = ['x1', 'k' + A.pos]; for (var q = A.pos - 1; q >= 2; q--) chain.push('k' + q); chain.push('c');
          for (var s = 0; s < chain.length - 1; s++) pulls.push([chain[s + 1], chain[s], Math.pow(0.42, s)]); }
      } else {
        M.at.k = [A.ca, -66, 0, /C6H5/.test(A.ca) ? 'r' : 'c']; M.bo.push(['c', 'k', 1]);
        var XP = { 1: [[-136, 0]], 2: [[-112, -46], [-112, 46]], 3: [[-108, -52], [-140, 0], [-108, 52]] }[A.xs.length] || [];
        A.xs.forEach(function (x, j) { var id = 'x' + j; M.at[id] = [x, XP[j][0], XP[j][1], x === 'C6H5' || x === 'CH3' || x === 'NO2' || x === 'CN' ? 'r' : 'c']; M.bo.push(['k', id, 1]); pulls.push(A.plus ? [id, 'k', -0.7] : ['k', id, A.xs.length > 1 ? 0.8 : 1]); });
        if (A.xs.length) pulls.push(A.plus ? ['k', 'c', -0.4] : ['c', 'k', 0.45 * A.xs.length]);
      }
    } else if (A.ring === null) {
      M.at.o = ['O', 0, 0]; M.at.k1 = ['CH2', -64, 0]; M.at.k2 = ['H3C', -128, 0, 'r']; M.bo.push(['o', 'k1'], ['k1', 'k2']); M.lp.o = [90, -90, 0]; M.q.o = ['−', 40];
    } else {
      // phenoxide: ring with O⁻ on top (ring position 1), substituents round it
      var R0 = 52, cx = 0, cy = 70;
      for (var i = 0; i < 6; i++) { var ang = (90 - 60 * i) * Math.PI / 180; M.at['r' + (i + 1)] = ['', Math.round(cx + R0 * Math.cos(ang)), Math.round(cy - R0 * Math.sin(ang))]; }
      ['r1-r2:2', 'r2-r3:1', 'r3-r4:2', 'r4-r5:1', 'r5-r6:2', 'r6-r1:1'].forEach(function (b) { var m2 = b.split(':'), ab = m2[0].split('-'); M.bo.push([ab[0], ab[1], +m2[1]]); });
      M.at.o = ['O', 0, 70 - R0 - 54]; M.bo.push(['r1', 'o']); M.lp.o = [90, 180, 0]; M.q.o = ['−', 40];
      Object.keys(A.ring).forEach(function (pos) {
        var i2 = +pos - 1, ang = (90 - 60 * i2) * Math.PI / 180, x = cx + (R0 + 52) * Math.cos(ang), y = cy - (R0 + 52) * Math.sin(ang), lab = A.ring[pos];
        var al = x < -5 ? 'r' : x > 5 ? 'l' : 'c'; if (lab === 'NO2' && al === 'r') lab = 'O2N';
        M.at['s' + pos] = [lab, Math.round(x), Math.round(y), al]; M.bo.push(['r' + pos, 's' + pos]);
        pulls.push(A.plus ? ['s' + pos, 'r' + pos, -0.6] : ['r' + pos, 's' + pos, (A.res || []).indexOf(+pos) >= 0 ? 1 : 0.55]);
      });
      res = A.res || [];
    }
    var fitR = FM.fit([M], box[0], box[1], box[2], box[3], 1.25), size = Math.max(11, Math.min(17, 14 * fitR.scale)), Pm = {};
    Object.keys(M.at).forEach(function (id) { Pm[id] = fitR.map(M.at[id][1], M.at[id][2]); });
    // the charge cloud: more spread (bigger, fainter) when the anion is more stable
    var neg = M.at.o2 ? 'o2' : 'o', p0 = Pm[neg], spread = Math.max(0, Math.min(1, (16 - A.pKa) / 16)), sc = A.ring === undefined ? Math.max(0, Math.min(1, (5.2 - A.pKa) / 5)) : spread;
    FM.glow(ctx, p0[0], p0[1], size * (2.2 + 2.6 * sc), c.nu, 0.75 - 0.4 * sc);
    if (M.at.o1) FM.glow(ctx, Pm.o1[0], Pm.o1[1], size * (2.2 + 2.6 * sc), c.nu, 0.5 - 0.25 * sc);
    if (A.ring) for (var r1 = 0; r1 < 6; r1++) if (r1 % 2 === 0) { var pr = Pm['r' + (r1 + 1)]; FM.glow(ctx, pr[0], pr[1], size * 1.6, c.nu, 0.2); }
    res.forEach(function (pos) { var ps = Pm['s' + pos]; FM.glow(ctx, ps[0], ps[1], size * 2.4, c.nu, 0.45); });
    FM.mol(ctx, M, { P: Pm, size: size, t: t, c: c });
    // the pulls: arrows along bonds (−I: towards the group; +I: away from it)
    pulls.forEach(function (pl) {
      var a = Pm[pl[0]], b = Pm[pl[1]], s2 = pl[2], push = s2 < 0, w = Math.abs(s2), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      var off = 9, ox = -uy * off, oy = ux * off, len = Math.min(L * 0.32, 24) * (0.5 + 0.5 * w);
      Sim.arrow(ctx, mx + ox - ux * len / 2, my + oy - uy * len / 2, mx + ox + ux * len / 2, my + oy + uy * len / 2, { color: push ? t.warn : t.accent, width: 1.2 + 1.6 * w, head: 6 + 3 * w, alpha: 0.35 + 0.65 * w });
    });
    return { P: Pm, size: size };
  }
  function ladder(ctx, x, y, h, t, c, marks) {
    var S = SETS[mode], lo = S.range[0], hi = S.range[1], Y = function (v) { return y + (v - lo) / (hi - lo) * h; };
    ctx.save(); ctx.strokeStyle = t.ink3; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + h); ctx.stroke();
    ctx.font = '600 10px ' + FM.FONT; ctx.fillStyle = t.ink3; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    var step = hi - lo > 10 ? 2 : 1; for (var v = Math.ceil(lo); v <= hi; v += step) { ctx.fillText(String(v), x - 6, Y(v)); ctx.beginPath(); ctx.moveTo(x - 3, Y(v)); ctx.lineTo(x + 3, Y(v)); ctx.stroke(); }
    ctx.textAlign = 'center'; ctx.fillStyle = t.ink2; ctx.font = '700 10px ' + FM.FONT; ctx.fillText('stronger ↑', x, y - 12); ctx.fillText('weaker ↓', x, y + h + 12);
    // the bicarbonate line
    ctx.setLineDash([4, 4]); ctx.strokeStyle = c.el; ctx.beginPath(); ctx.moveTo(x - 26, Y(CO3)); ctx.lineTo(x + 52, Y(CO3)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = c.el; ctx.textAlign = 'left'; ctx.font = '700 9.5px ' + FM.FONT; ctx.fillText('NaHCO₃', x + 8, Y(CO3) - 8); ctx.fillText('line 6.35', x + 8, Y(CO3) + 7);
    // every acid of the family as a faint tick
    S.acids.forEach(function (a) { ctx.strokeStyle = t.ink3; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(x - 7, Y(a.pKa)); ctx.lineTo(x + 7, Y(a.pKa)); ctx.stroke(); ctx.globalAlpha = 1; });
    marks.forEach(function (mk) { var yy = Y(mk.v); ctx.fillStyle = mk.col; ctx.beginPath(); ctx.arc(x, yy, 6, 0, 7); ctx.fill(); ctx.textAlign = 'left'; ctx.font = '800 11px ' + FM.FONT; ctx.fillText(mk.label, x + 12, yy + (mk.dy || 0)); });
    ctx.restore();
  }
  function beaker(ctx, x, y, w, h, fizz, t, c, now) {
    ctx.save(); ctx.strokeStyle = t.ink2; ctx.lineWidth = 1.6; ctx.fillStyle = t.light ? 'rgba(80,140,200,.15)' : 'rgba(120,180,255,.12)';
    ctx.fillRect(x - w / 2, y - h * 0.15, w, h * 0.65); ctx.beginPath(); ctx.moveTo(x - w / 2, y - h / 2); ctx.lineTo(x - w / 2, y + h / 2); ctx.lineTo(x + w / 2, y + h / 2); ctx.lineTo(x + w / 2, y - h / 2); ctx.stroke();
    if (fizz) for (var b = 0; b < 10; b++) { var ph = ((now / 700) + b * 0.137) % 1, bx = x - w / 2 + 6 + ((b * 37) % (w - 12)), by = y + h / 2 - 4 - ph * h * 0.6; ctx.globalAlpha = 1 - ph * 0.6; ctx.beginPath(); ctx.arc(bx, by, 1.8 + (b % 3), 0, 7); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.restore();
    Sim.label(ctx, fizz ? 'fizz: CO₂!' : 'no fizz', x, y + h / 2 + 12, { size: 11, weight: 800, color: fizz ? t.ok : t.ink3 });
    Sim.label(ctx, 'NaHCO₃(aq)', x, y - h / 2 - 10, { size: 9.5, weight: 700, color: t.ink3 });
  }

  stage.draw(function (ctx, st) {
    var t = st.theme, c = FM.colors(stage), S = SETS[mode], now = performance.now(), narrow = st.w < 560;
    var showing = duel ? null : cur;
    var text = msg || (showing ? showing.why : '');
    var top = FM.caption(ctx, st, text, t, { color: tone === 'bad' ? c.nu : tone === 'ok' ? t.ok : t.ink });
    var lw = narrow ? 104 : 132, lx = st.w - lw + 34, area = [12, 26, st.w - lw - 20, top - 40];
    var marks = [], fizzing = false;
    if (duel) {
      var half = area[2] / 2, rev = duel.picked >= 0;
      duel.a.forEach(function (A, k) {
        anion(ctx, A, [area[0] + k * half, area[1] + 10, half - 10, area[3] - 30], t, c);
        Sim.label(ctx, (k ? 'Right: ' : 'Left: ') + A.f, area[0] + k * half + half / 2, area[1] + 4, { size: 12, weight: 700, color: t.ink });
        if (rev) marks.push({ v: A.pKa, col: k ? c.el : c.nu, label: (k ? 'R ' : 'L ') + fmt(A), dy: k ? 9 : -9 });
      });
      if (!rev) Sim.label(ctx, '?', lx, area[1] + area[3] / 2, { size: 30, weight: 800, color: t.ink3 });
    } else {
      anion(ctx, cur, [area[0], area[1], area[2], area[3] - 62], t, c);
      Sim.label(ctx, cur.f + '  →  its anion', area[0] + area[2] / 2, 14, { size: 12, weight: 700, color: t.ink2 });
      var ref = S.acids.filter(function (a) { return a.id === S.ref; })[0];
      if (ref !== cur) marks.push({ v: ref.pKa, col: t.ink3, label: S.tag, dy: ref.pKa > cur.pKa ? 9 : -9 });
      marks.push({ v: cur.pKa, col: c.nu, label: fmt(cur), dy: ref !== cur && ref.pKa <= cur.pKa ? 9 : -9 });
      fizzing = cur.pKa < CO3;
      beaker(ctx, area[0] + area[2] / 2, top - 44, 50, 36, fizzing, t, c, now);
    }
    ladder(ctx, lx, 40, top - 86, t, c, marks);
    stage.setAnimating(!!fizzing);
    pickA.disabled = pickB.disabled = !duel || duel.picked >= 0;
    var A0 = duel ? duel.a : null;
    outA(duel ? 'Duel' : cur.name, duel ? A0[0].f + ' vs ' + A0[1].f : cur.f);
    outP(duel ? (duel.picked >= 0 ? fmt(A0[0]) + ' vs ' + fmt(A0[1]) : '? vs ?') : fmt(cur), duel ? 'lower pKa = stronger acid' : cur.pKa < CO3 ? 'fizzes with NaHCO₃' : 'no fizz with NaHCO₃');
    var ref2 = S.acids.filter(function (a) { return a.id === S.ref; })[0], ratio = Math.pow(10, ref2.pKa - cur.pKa);
    outV(duel ? score + ' / ' + duels : ref2 === cur ? 'reference' : (ratio >= 1 ? times(ratio) + ' stronger' : times(1 / ratio) + ' weaker'), duel ? 'duels won' : 'than ' + ref2.name.toLowerCase());
  });
}, { unitsWide: 10, aspect: 0.62, minHeight: 380, maxHeight: 520, hint: '' });
