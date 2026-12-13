/* ═══════════════════════════ Lessons 1 & 12: Attacker or target? ═══════════════════════════
   Two species side by side. Tap the attacker (the electron-rich atom that will give a pair), then its target (the
   electron-poor atom that takes it). Wrong taps get a reason, not just a buzz; right ones light up in the chapter's
   colours (coral = electron-rich, sky = electron-poor), and the curved arrow appears. data-set="basics" (Lesson 1)
   or "all" (default). */
Sim.register('fm-tag-lab', function (stage) {
  'use strict';
  // a carbonyl target, O to the right, two groups on the left (the attacker comes in between them)
  function carbonyl(A, B, ids) {
    ids = ids || {};
    var at = { c: ['C', 0, 0], o: ['O', 70, 0], ga: [A, -44, -46, /^H\d?C|^C6H5$|^H3CO$/.test(A) ? 'r' : 'c'], gb: [B, -44, 46, /^H\d?C|^C6H5$|^H3CO$/.test(B) ? 'r' : B.length > 2 ? 'l' : 'c'] };
    return { at: at, bo: [['c', 'o', 2], ['c', 'ga'], ['c', 'gb']], lp: { o: [60, -60] }, dq: { c: ['δ+', 250], o: ['δ−', 90] } };
  }
  function join(a, b) {
    var M = { at: {}, bo: [], lp: {}, q: {}, dq: {} };
    [a, b].forEach(function (x) { ['at', 'lp', 'q', 'dq'].forEach(function (k) { Object.assign(M[k], x[k] || {}); }); M.bo = M.bo.concat(x.bo || []); });
    return M;
  }
  var NU_HINT = 'Look for spare electrons: a lone pair, a negative charge, or a carbon bonded to a metal (which makes that carbon δ−).';
  var EL_HINT = 'Look for an atom short of electrons: one made δ+ by a more electronegative neighbour (O, N, a halogen), or one with only six electrons and an empty orbital.';
  var P = [
    { set: 'basics', title: 'CH₃MgBr + HCHO', nu: ['c1'], el: ['c'], ar: [['mg-c1', 'c', 0.3], ['c-o', 'o', 0.8]],
      M: join({ at: { mg: ['BrMg', -250, 0, 'r'], c1: ['CH3', -186, 0, 'l'] }, bo: [['mg', 'c1']], dq: { c1: ['δ−', 90], mg: ['δ+', 90] } }, carbonyl('H', 'H')),
      trap: { mg: 'Magnesium is the electron-poor end of this bond. Carbon (2.5) is more electronegative than Mg (1.2), so the bonding pair sits on carbon.', o: 'Oxygen is electron-rich, but it is busy pulling electrons out of the C=O. It is not the atom the Grignard wants.' },
      why: 'Carbon is more electronegative than magnesium, so the C–Mg bond’s electrons sit on carbon: that CH₃ is a carbanion in disguise. It attacks the δ+ carbonyl carbon, and the π electrons move onto oxygen.' },
    { set: 'basics', title: 'NH₃ + CH₃COCl', nu: ['n'], el: ['c'], ar: [['n', 'c', 0.3], ['c-o', 'o', 0.8]],
      M: join({ at: { n: ['H3N', -190, 0, 'r'] }, lp: { n: [0] } }, carbonyl('H3C', 'Cl')),
      trap: { gb: 'Chlorine is rich in electrons, but here it is the leaving group. It is not the target, and it attacks nothing.' },
      why: 'Nitrogen’s lone pair is the attacker. The carbonyl carbon is extra δ+ because both O and Cl pull on it. (Chlorine will be kicked out later: that is acyl substitution, Lesson 4.)' },
    { set: 'basics', title: 'NaBH₄ + CH₃COCH₃', nu: ['h'], el: ['c'], ar: [['b-h', 'c', 0.3], ['c-o', 'o', 0.8]],
      M: join({ at: { b: ['H3B^−', -246, 0, 'r'], h: ['H', -186, 0] }, bo: [['b', 'h']], dq: { h: ['δ−', 90] } }, carbonyl('H3C', 'H3C')),
      trap: { b: 'Boron is the electron-poor end of B–H (B 2.0, H 2.1): it hands its hydrogen over as a hydride, H⁻.' },
      why: 'BH₄⁻ is a hydride donor: an H with a pair of electrons (H⁻) moves to the carbonyl carbon. Reduction is just Engine 1 with H⁻ as the attacker.' },
    { set: 'basics', title: 'Cyanide + C₆H₅CHO', nu: ['cc'], el: ['c'], ar: [['cc', 'c', 0.3], ['c-o', 'o', 0.8]],
      M: join({ at: { n: ['N', -250, 0], cc: ['C', -196, 0] }, bo: [['n', 'cc', 3]], lp: { n: [180], cc: [0] }, q: { cc: ['−', 70] } }, carbonyl('C6H5', 'H')),
      trap: { n: 'Nitrogen has a lone pair too, but the negative charge sits on carbon in :C≡N:⁻, and a new C–C bond is the bigger prize. Cyanide attacks through carbon.' },
      why: 'Cyanide attacks through carbon (it carries the negative charge). The product is a cyanohydrin with one extra carbon. Bitter almonds hold one: mandelonitrile, from benzaldehyde.' },
    { set: 'basics', title: 'CH₃OH + CH₃COCl', nu: ['o1'], el: ['c'], ar: [['o1', 'c', 0.3], ['c-o', 'o', 0.8]],
      M: join({ at: { me: ['H3C', -250, 0, 'r'], o1: ['O', -192, 0], h1: ['H', -192, -46] }, bo: [['me', 'o1'], ['o1', 'h1']], lp: { o1: [0, -90] } }, carbonyl('H3C', 'Cl')),
      trap: { h1: 'That hydrogen is slightly δ+. It could be taken by a base, but nothing here is a base. The oxygen’s lone pairs are the electron-rich part.' },
      why: 'An alcohol’s oxygen is a mild attacker, but an acyl chloride is the most reactive carbonyl there is. The result, after Cl⁻ leaves, is an ester.' },
    { set: 'basics', title: 'CH₃MgBr + CO₂', nu: ['c1'], el: ['c'], ar: [['mg-c1', 'c', 0.3], ['c-o', 'o', 0.7]],
      M: { at: { mg: ['BrMg', -250, 0, 'r'], c1: ['CH3', -186, 0, 'l'], c: ['C', 0, 0], o: ['O', 0, -62], o2: ['O', 0, 62] }, bo: [['mg', 'c1'], ['c', 'o', 2], ['c', 'o2', 2]],
        lp: { o: [30, 150], o2: [-30, -150] }, dq: { c1: ['δ−', 90], mg: ['δ+', 90], c: ['δ+', 20] } },
      trap: { o: 'Both oxygens pull electrons away from carbon. They make the carbon a target; they are not one.', o2: 'Both oxygens pull electrons away from carbon. They make the carbon a target; they are not one.' },
      why: 'CO₂ is just a carbonyl with two oxygens pulling on the carbon. The Grignard adds, and acid work-up gives a carboxylic acid with one more carbon.' },
    { set: 'basics', title: 'NH₃ + BF₃', nu: ['n'], el: ['b'], ar: [['n', 'b', 0.3]],
      M: { at: { n: ['H3N', -190, 0, 'r'], b: ['B', 0, 0], f1: ['F', 62, 0], f2: ['F', -32, -54], f3: ['F', -32, 54] }, bo: [['b', 'f1'], ['b', 'f2'], ['b', 'f3']],
        lp: { n: [0], f1: [0, 90, -90], f2: [90, 180, 135], f3: [-90, 180, 225] } },
      trap: { f1: 'Fluorine is electron-rich, but it is pulling electrons away from boron, which leaves boron even poorer.', f2: 'Fluorine is electron-rich, but it is pulling electrons away from boron, which leaves boron even poorer.', f3: 'Fluorine is electron-rich, but it is pulling electrons away from boron, which leaves boron even poorer.' },
      why: 'Boron has only six valence electrons and an empty p orbital: a Lewis acid. Nitrogen’s lone pair fills it. No carbon is involved, but it is the same Golden Rule.' },
    { set: 'basics', title: 'C₆H₅NH₂ + AlCl₃', nu: ['n'], el: ['al'], ar: [['n', 'al', 0.3]],
      M: { at: { ph: ['C6H5', -250, 0, 'r'], n: ['N', -196, 0], h1: ['H', -196, -46], h2: ['H', -196, 46], al: ['Al', 0, 0], c1: ['Cl', 64, 0], c2: ['Cl', -34, -56], c3: ['Cl', -34, 56] },
        bo: [['ph', 'n'], ['n', 'h1'], ['n', 'h2'], ['al', 'c1'], ['al', 'c2'], ['al', 'c3']], lp: { n: [0] } },
      trap: { ph: 'The ring is electron-rich, but nitrogen’s lone pair is far more available. AlCl₃ grabs nitrogen first.' },
      why: 'Aluminium has only six electrons: a Lewis acid. Aniline’s lone pair fills it, making a salt whose ⁺N drains the ring. That is why aniline fails in Friedel–Crafts reactions.' },
    { set: 'basics', title: 'H₃O⁺ + an ester', nu: ['o'], el: ['h1', 'h2', 'h3'], ar: [['o', 'h1', 0.3], ['h1-o3', 'o3', 0.5]],
      M: { at: { c: ['C', 0, 0], o: ['O', 70, 0], ga: ['H3C', -44, -46, 'r'], o2: ['O', -44, 46], me: ['CH3', -100, 76, 'r'], o3: ['O', 236, 0], h1: ['H', 180, 0], h2: ['H', 236, -56], h3: ['H', 236, 56] },
        bo: [['c', 'o', 2], ['c', 'ga'], ['c', 'o2'], ['o2', 'me'], ['o3', 'h1'], ['o3', 'h2'], ['o3', 'h3']], lp: { o: [60, -60], o2: [-90, 200], o3: [0] }, q: { o3: ['+', 45] } },
      trap: { o2: 'This oxygen’s lone pair is busy feeding the C=O (resonance), so it is less basic. The carbonyl oxygen is the one that takes the proton.', c: 'Here the carbonyl carbon is not under attack. Water is too weak an attacker until the acid has made that carbon more δ+.', o3: 'This oxygen already carries the positive charge. The electron-poor atoms are its hydrogens.' },
      why: 'A twist: the carbonyl oxygen is the attacker here. Its lone pair takes H⁺ from H₃O⁺, and the protonated C=O is now far more δ+. That is how acids speed up attacks on carbonyls.' },
    { set: 'basics', title: 'OH⁻ + CHCl₃', nu: ['o'], el: ['h'], ar: [['o', 'h', 0.3], ['h-c', 'c', 0.6]],
      M: { at: { o: ['HO', -200, 0, 'r'], c: ['C', 0, 0], h: ['H', -56, 0], c1: ['Cl', 40, -50], c2: ['Cl', 40, 50], c3: ['Cl', 66, 0] }, bo: [['c', 'h'], ['c', 'c1'], ['c', 'c2'], ['c', 'c3']],
        lp: { o: [10, 100, -80] }, q: { o: ['−', 52] }, dq: { h: ['δ+', 90] } },
      trap: { c: 'The carbon is δ+, but three Cl atoms crowd round it and a proton is far easier to reach. Acid–base first: OH⁻ takes the H.' },
      why: 'Three chlorines pull hard enough to make chloroform’s H acidic. OH⁻ takes it, giving ⁻CCl₃, which then sheds Cl⁻ to form dichlorocarbene, :CCl₂, the electrophile in the carbylamine test.' },
    { set: 'all', title: 'CH₃NH₂ + :CCl₂', nu: ['n'], el: ['c'], ar: [['n', 'c', 0.3]],
      M: { at: { me: ['H3C', -250, 0, 'r'], n: ['N', -196, 0], h1: ['H', -196, -46], h2: ['H', -196, 46], c: ['C', 0, 0], c1: ['Cl', 44, -52], c2: ['Cl', 44, 52] },
        bo: [['me', 'n'], ['n', 'h1'], ['n', 'h2'], ['c', 'c1'], ['c', 'c2']], lp: { n: [0], c: [0] } },
      trap: { c1: 'The chlorines are electron-rich, but carbon is the one with an empty orbital.', c2: 'The chlorines are electron-rich, but carbon is the one with an empty orbital.' },
      why: 'Dichlorocarbene is neutral, yet its carbon has only six electrons: an empty orbital, so it is an electrophile. The amine’s lone pair attacks it. This is step one of the carbylamine reaction.' },
    { set: 'all', title: '(C₂H₅)₂NH + C₆H₅SO₂Cl', nu: ['n'], el: ['s'], ar: [['n', 's', 0.3], ['s-cl', 'cl', 0.5]],
      M: { at: { e1: ['H5C2', -240, -34, 'r'], e2: ['H5C2', -240, 34, 'r'], n: ['N', -186, 0], h: ['H', -186, -50], s: ['S', 0, 0], o1: ['O', -34, -52], o2: ['O', -34, 52], ph: ['C6H5', 52, -40, 'l'], cl: ['Cl', 54, 40] },
        bo: [['e1', 'n'], ['e2', 'n'], ['n', 'h'], ['s', 'o1', 2], ['s', 'o2', 2], ['s', 'ph'], ['s', 'cl']], lp: { n: [0] }, dq: { s: ['δ+', 270] } },
      trap: { o1: 'The oxygens pull electrons off sulphur. They make it the target.', o2: 'The oxygens pull electrons off sulphur. They make it the target.', cl: 'Chlorine is the leaving group here, just as in an acyl chloride.' },
      why: 'Sulphur, bonded to two oxygens and a chlorine, is very δ+. The amine attacks and Cl⁻ leaves: acyl substitution, but at sulphur. This is the Hinsberg test.' },
    { set: 'all', title: 'HSO₃⁻ + CH₃CHO', nu: ['s'], el: ['c'], ar: [['s', 'c', 0.3], ['c-o', 'o', 0.8]],
      M: join({ at: { s: ['S', -196, 0], so1: ['O', -240, -44], so2: ['O', -240, 44], so3: ['OH', -196, -58] }, bo: [['s', 'so1', 2], ['s', 'so2'], ['s', 'so3']], lp: { s: [0] }, q: { so2: ['−', 200] } }, carbonyl('H3C', 'H')),
      trap: { so1: 'Oxygen has lone pairs too, but sulphur’s are bigger, softer and more available. Bisulphite attacks through S, making a C–S bond.', so2: 'Oxygen has lone pairs too, but sulphur’s are bigger, softer and more available. Bisulphite attacks through S, making a C–S bond.', so3: 'Oxygen has lone pairs too, but sulphur’s are bigger, softer and more available. Bisulphite attacks through S.' },
      why: 'Bisulphite attacks through sulphur’s lone pair. The addition product is a crystalline salt. It forms with aldehydes and with small, unhindered ketones such as methyl ketones.' },
    { set: 'all', title: 'Enolate + CH₃CHO (aldol)', nu: ['ca'], el: ['c'], ar: [['ca', 'c', 0.3], ['c-o', 'o', 0.8]],
      M: join({ at: { ca: ['CH2', -196, 0, 'l'], cb: ['C', -250, -34], eo: ['O', -250, -94], eh: ['H', -304, -10] }, bo: [['ca', 'cb'], ['cb', 'eo', 2], ['cb', 'eh']], lp: { ca: [0], eo: [30, 150] }, q: { ca: ['−', 70] } }, carbonyl('H3C', 'H')),
      trap: { eo: 'In the other resonance form the charge sits on this oxygen, but the enolate attacks through carbon. A new C–C bond is the whole point of an aldol.' },
      why: 'The enolate’s α-carbon is the attacker. That is how an aldol joins two carbonyl molecules with a new C–C bond (Lesson 6).' },
  ];
  var host = stage.host.closest('[data-sim]'), set = (host && host.dataset.set) || 'all';
  var LIST = P.filter(function (p) { return set === 'all' || p.set === set; });
  var cur = 0, step = 0, firstTry = true, score = 0, streak = 0, best = 0, msg = '', bad = false, flash = null, focus = -1, last = null, seen = 0;
  var outP = stage.readout('Puzzle'), outS = stage.readout('First-try score'), outK = stage.readout('Streak');
  stage.button({ label: '↺ Retry', onClick: function () { load(cur); } });
  var nextBtn = stage.button({ label: 'Next ▶', onClick: function () { load((cur + 1) % LIST.length); } });
  function load(i) { cur = i; step = 0; firstTry = true; msg = ''; bad = false; flash = null; focus = -1; stage.invalidate(); }
  function pick(id) {
    var p = LIST[cur]; if (step > 1 || !id) return;
    var want = step === 0 ? p.nu : p.el;
    if (want.indexOf(id) >= 0) {
      if (step === 0) { p.picked = id; step = 1; msg = 'Yes, that is the electron-rich atom. Now tap its target.'; bad = false; FM.fx('tap'); }
      else { p.target = id; step = 2; msg = ''; bad = false; seen++; if (firstTry) { score++; streak++; best = Math.max(best, streak); } FM.fx(firstTry ? 'correct' : 'select'); }
    } else {
      firstTry = false; streak = 0; bad = true; FM.fx('wrong');
      var other = step === 0 ? p.el : p.nu;
      msg = (p.trap && p.trap[id]) || (other.indexOf(id) >= 0 ? (step === 0 ? 'That is the target, the electron-poor end. Who attacks it?' : 'That is the attacker again. Now find where its electrons go.') : step === 0 ? NU_HINT : EL_HINT);
      flash = { id: id, t: performance.now() }; stage.setAnimating(true); setTimeout(function () { stage.setAnimating(false); stage.invalidate(); }, 700);
    }
    stage.invalidate();
  }
  stage.host._fm = { pick: pick, load: load, state: function () { return { cur: cur, step: step, list: LIST }; } }; // for scripted screenshots
  FM.tap(stage, function (x, y) { if (!last) return; pick(FM.hit(last.ctx, last.M, last.P, x, y, last.size)); });
  stage.canvas.addEventListener('keydown', function (e) {
    if (!last) return;
    var ids = Object.keys(last.M.at).filter(function (id) { return last.M.at[id][0]; }).sort(function (a, b) { return last.P[a][0] - last.P[b][0] || last.P[a][1] - last.P[b][1]; });
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { focus = (focus + 1) % ids.length; e.preventDefault(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { focus = (focus - 1 + ids.length) % ids.length; e.preventDefault(); }
    else if ((e.key === 'Enter' || e.key === ' ') && focus >= 0) { pick(ids[focus]); e.preventDefault(); }
    else if (e.key === 'n' && step === 2) load((cur + 1) % LIST.length);
    else return;
    last.focusId = ids[focus]; stage.invalidate();
  });

  stage.draw(function (ctx, st) {
    var t = st.theme, c = FM.colors(stage), p = LIST[cur];
    var text = msg || (step === 0 ? 'Tap the attacker: the electron-rich atom that will give away a pair of electrons.' : step === 1 ? 'Now tap its target: the electron-poor atom that receives the pair.' : p.why);
    if (step === 2 && msg === '') text = p.why;
    var top = FM.caption(ctx, st, text, t, { color: bad ? c.nu : step === 2 ? t.ink : msg ? t.ok : t.ink });
    var fitR = FM.fit([p.M], 12, 40, st.w - 24, top - 52, st.w < 520 ? 1.05 : 1.45), size = Math.max(13, Math.min(20, 15.5 * fitR.scale));
    var M = { at: p.M.at, bo: p.M.bo, lp: p.M.lp, q: Object.assign({}, p.M.q, step === 2 ? p.M.dq : {}), halo: {} };
    if (step >= 1) M.halo[p.picked] = 'nu';
    if (step === 2) M.halo[p.target] = 'el';
    var Ps = FM.mol(ctx, M, { map: fitR.map, size: size, t: t, c: c });
    if (step === 2) FM.arrows(ctx, M, Ps, p.ar, { size: size, color: t.accent });
    if (flash && M.at[flash.id]) { var k = (performance.now() - flash.t) / 700; if (k < 1) FM.ring(ctx, M.at[flash.id], Ps[flash.id], size, c.nu, { alpha: 1 - k, dash: false, width: 2.5 }); }
    if (last && last.focusId && document.activeElement === stage.canvas && M.at[last.focusId]) FM.ring(ctx, M.at[last.focusId], Ps[last.focusId], size, t.accent);
    // the prompt chip at the top: what to look for now
    var chip = step === 0 ? ['Find the ATTACKER', c.nu] : step === 1 ? ['Find the TARGET', c.el] : ['Electrons flow attacker → target', t.accent];
    ctx.save(); ctx.font = '700 12px ' + FM.FONT; var w = ctx.measureText(chip[0]).width + 26;
    ctx.globalAlpha = 0.16; ctx.fillStyle = chip[1]; FM.rrect(ctx, st.w / 2 - w / 2, 12, w, 26, 13); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = chip[1]; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(chip[0], st.w / 2, 25.5); ctx.restore();
    last = { ctx: ctx, M: M, P: Ps, size: size, focusId: last && last.focusId };
    outP(p.title, (cur + 1) + ' of ' + LIST.length);
    outS(score + ' / ' + seen, seen ? 'right on the first tap' : 'no puzzles finished yet');
    outK(String(streak), 'best ' + best);
    nextBtn.textContent = step === 2 ? 'Next ▶' : 'Skip ▶';
  });
}, { unitsWide: 10, aspect: 0.62, minHeight: 360, maxHeight: 500, hint: '' });
