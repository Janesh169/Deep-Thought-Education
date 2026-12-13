/* ═══════════════════════════ Lessons 2–4: The Fork — run the carbonyl engine ═══════════════════════════
   One reaction at a time. Up to three decisions, each made before the atoms move:
     1. What does the attacker do first?  attack the C=O carbon  |  grab an acidic H⁺ (an acid–base reaction)
     2. The fork (tetrahedral O⁻):         O⁻ takes H⁺ — addition  |  C=O comes back and a leaving group goes
     3. After a substitution:               stop here  |  a second attacker adds (ketones and aldehydes beat esters)
   The layout is generic: the carbonyl carbon at (0, 0), O to its right, groups A (up-left) and B (down-left), the
   attacker n1 (with its partner m1) arriving from above, a second attacker n2 for a second lap, H for the work-up. */
Sim.register('fm-fork-lab', function (stage) {
  'use strict';
  // nu: [label, align, partner label, partner align, partner dx, partner dy]
  var GRIG = ['CH3', 'c', 'MgBr', 'l', 54, 0], NABH4 = ['H', 'c', 'BH3^−', 'l', 40, 0], LAH = ['H', 'c', 'AlH3^−', 'l', 40, 0];
  var S = [
    { id: 'hcho-grig', grp: 'add', title: 'HCHO + CH₃MgBr', A: 'H', B: 'H', nu: GRIG, nuName: 'The CH₃ of the Grignard (δ− carbon)', lg: false,
      mid: '', end: 'Ethanol, CH₃CH₂OH — a 1° alcohol', engine: 'Nucleophilic addition',
      why2: 'H⁻ is a hopeless leaving group, so there is nothing to kick out: the O⁻ simply picks up H⁺ in the dilute-acid work-up.',
      fin: 'Methanal + any Grignard → a primary alcohol with one more carbon than the Grignard.' },
    { id: 'ald-grig', grp: 'add', title: 'CH₃CHO + CH₃MgBr', A: 'H3C', B: 'H', nu: GRIG, nuName: 'The CH₃ of the Grignard', lg: false,
      end: 'Propan-2-ol, (CH₃)₂CHOH — a 2° alcohol', engine: 'Nucleophilic addition',
      why2: 'Neither –H nor –CH₃ can leave (H⁻ and CH₃⁻ are far too unstable on their own), so the story ends with O⁻ taking H⁺.',
      fin: 'Any other aldehyde + Grignard → a secondary alcohol.' },
    { id: 'ket-grig', grp: 'add', title: 'CH₃COCH₃ + CH₃MgBr', A: 'H3C', B: 'H3C', nu: GRIG, nuName: 'The CH₃ of the Grignard', lg: false,
      end: '2-Methylpropan-2-ol, (CH₃)₃COH — a 3° alcohol', engine: 'Nucleophilic addition',
      why2: 'Two –CH₃ groups, neither a leaving group: addition. The O⁻ is protonated in the work-up.',
      fin: 'Ketone + Grignard → a tertiary alcohol.' },
    { id: 'co2-grig', grp: 'add', title: 'CO₂ + CH₃MgBr', A: '=O', B: '', nu: GRIG, nuName: 'The CH₃ of the Grignard', lg: false, co2: true,
      end: 'Ethanoic acid, CH₃COOH (one carbon more than the Grignard)', engine: 'Nucleophilic addition',
      why2: 'The other group on carbon is just another =O — it cannot leave. The O⁻ stays as a carboxylate (CH₃COO⁻ ⁺MgBr) until acid is added.',
      fin: 'Grignard + dry ice, then H₃O⁺ → a carboxylic acid with one extra carbon.' },
    { id: 'ald-hyd', grp: 'add', title: 'CH₃CHO + NaBH₄', A: 'H3C', B: 'H', nu: NABH4, nuName: 'A hydride, H⁻, delivered by BH₄⁻', lg: false, nuQ: 'δ−',
      end: 'Ethanol, CH₃CH₂OH', engine: 'Addition (reduction)',
      why2: 'After H⁻ adds, the carbon carries H, H and CH₃ — none can leave. The alkoxide takes H⁺ from the solvent.',
      fin: 'Hydride reduction is just Engine 1 with H⁻ as the attacker: aldehyde → 1° alcohol, ketone → 2° alcohol.' },
    { id: 'ket-cn', grp: 'add', title: 'CH₃COCH₃ + HCN', A: 'H3C', B: 'H3C', nu: ['C', 'c', 'N', 'c', -40, 0], nuName: 'Cyanide, :C≡N⁻ (attacks through carbon)', lg: false, nuQ: '−', cn: true,
      end: 'Acetone cyanohydrin, (CH₃)₂C(OH)CN', engine: 'Nucleophilic addition',
      why2: 'Two methyls: nothing to kick out. The O⁻ takes H⁺ from HCN, making another CN⁻ — which is why a trace of base gets this reaction going.',
      fin: 'Cyanohydrins add one carbon; hydrolysing the –CN later gives an α-hydroxy acid.' },
    { id: 'ald-hso3', grp: 'add', title: 'CH₃CHO + NaHSO₃', A: 'H3C', B: 'H', nu: ['SO3H^−', 'l', '', '', 0, 0], nuName: 'Bisulphite, attacking through its sulphur lone pair', lg: false, labs: { tet: ['SO3H', 'l'], end: ['SO3^−', 'l'] },
      end: 'The bisulphite addition product, CH₃CH(OH)SO₃⁻ Na⁺ — a white crystalline solid', engine: 'Nucleophilic addition',
      why2: 'H and CH₃ cannot leave. A proton moves from the –SO₃H to the O⁻, giving the hydroxy-sulphonate salt.',
      fin: 'The crystals can be filtered off and split back into the aldehyde with dilute acid or base — a way to purify aldehydes.' },
    { id: 'acl-anil', grp: 'acyl', title: 'CH₃COCl + C₆H₅NH₂', A: 'H3C', B: 'Cl', nu: ['NH2', 'l', 'C6H5', 'r', -64, 0], nuName: 'The lone pair on aniline’s nitrogen', lg: true, Bout: 'Cl^−', labs: { sub: ['H2N', 'r'], end: ['HN', 'r'] },
      mid: 'a protonated amide', end: 'Acetanilide, CH₃CONHC₆H₅ (+ HCl, mopped up by base)', engine: 'Acyl substitution',
      why2: 'Chlorine is a superb leaving group (Cl⁻ is a very weak base), so the O⁻ swings back down and kicks it out.',
      fin: 'One N–H swapped for COCH₃: molar mass up by 43 − 1 = 42.' },
    { id: 'anh-sal', grp: 'acyl', title: '(CH₃CO)₂O + salicylic acid', A: 'H3C', B: 'OCOCH3', nu: ['OH', 'l', 'Ar', 'r', -48, 0], nuName: 'The phenolic –OH of salicylic acid (Ar = 2-carboxyphenyl)', lg: true, Bout: 'CH3COO^−', labs: { sub: ['HO', 'r'], end: ['O', 'c'] },
      mid: 'a protonated ester', end: 'Aspirin, the acetyl ester ArOCOCH₃ (+ CH₃COOH)', engine: 'Acyl substitution',
      why2: 'Acetate, CH₃COO⁻, is a good leaving group (the conjugate base of a reasonably strong acid), so it is kicked out.',
      fin: 'Acetylating the phenolic –OH of salicylic acid gives acetylsalicylic acid: aspirin.' },
    { id: 'acid-meoh', grp: 'acyl', title: 'CH₃COOH + CH₃OH (H⁺)', A: 'H3C', B: 'OH', nu: ['OH', 'l', 'H3C', 'r', -52, 0], nuName: 'Methanol’s oxygen (H⁺ first makes the C=O carbon even more δ+)', lg: true, Bout: 'H2O', labs: { sub: ['HO', 'r'], end: ['O', 'c'] },
      mid: 'a protonated ester', end: 'Methyl ethanoate, CH₃COOCH₃ (+ H₂O); the H⁺ comes back — it is a catalyst', engine: 'Acyl substitution',
      why2: '–OH is a poor leaving group, but the acid catalyst moves a proton onto it: it leaves as a neutral water molecule.',
      fin: 'Fischer esterification is reversible: remove water, or use excess alcohol, to push it forward.' },
    { id: 'ester-grig', grp: 'acyl', title: 'CH₃COOCH₃ + excess CH₃MgBr', A: 'H3C', B: 'OCH3', nu: GRIG, nuName: 'The CH₃ of the Grignard', lg: true, Bout: 'CH3O^−', laps: 2,
      mid: 'acetone, CH₃COCH₃', end: '2-Methylpropan-2-ol, (CH₃)₃COH (+ CH₃OH)', engine: 'Substitution → addition',
      why2: 'Methoxide, CH₃O⁻, can leave, so C=O re-forms and kicks it out.',
      why3: 'The ketone is a better target than the ester it came from (no oxygen lone pair feeding its C=O), and there is more Grignard: it adds again.',
      fin: 'Esters swallow two Grignards and give a tertiary alcohol with two identical groups from the Grignard.' },
    { id: 'ester-lah', grp: 'acyl', title: 'CH₃COOC₂H₅ + LiAlH₄', A: 'H3C', B: 'OC2H5', nu: LAH, nuName: 'Hydride, H⁻, from AlH₄⁻', lg: true, Bout: 'C2H5O^−', laps: 2, nuQ: 'δ−',
      mid: 'ethanal, CH₃CHO', end: 'Ethanol, CH₃CH₂OH (+ C₂H₅OH from the leaving group)', engine: 'Substitution → addition',
      why2: 'Ethoxide, C₂H₅O⁻, can leave, so C=O re-forms and kicks it out.',
      why3: 'An aldehyde is a far better target than an ester, and LiAlH₄ is still there: a second hydride adds at once.',
      fin: 'LiAlH₄ takes an ester all the way to two alcohols. (A milder, bulkier hydride at −78 °C, DIBAL-H, can stop at the aldehyde.)' },
    { id: 'ester-oh', grp: 'acyl', title: 'CH₃COOC₂H₅ + NaOH (saponification)', A: 'H3C', B: 'OC2H5', nu: ['OH', 'l', '', '', 0, 0], nuName: 'Hydroxide, OH⁻', lg: true, Bout: 'C2H5O^−', nuQ: '−', lock: true, labs: { sub: ['HO', 'r'] },
      mid: 'ethanoic acid + ethoxide', end: 'Sodium ethanoate, CH₃COO⁻ Na⁺ (+ ethanol)', engine: 'Substitution → lock',
      why2: 'Ethoxide can leave, so it does: C=O re-forms.',
      fin: 'The acid at once gives its H⁺ to ethoxide (a much stronger base): the carboxylate can no longer be attacked, which is why saponification goes to completion.' },
    { id: 'acid-grig', grp: 'acyl', title: 'CH₃COOH + CH₃MgBr', A: 'H3C', B: 'OH', nu: ['H3C', 'r', 'MgBr', 'l', 55, 0], nuName: 'The CH₃ of the Grignard — a very strong base', lg: true, ab: true,
      end: 'Methane, CH₄ (+ CH₃COO⁻ ⁺MgBr) — the Grignard is destroyed', engine: 'Acid–base reaction',
      fin: 'Grignard reagents are destroyed by any acidic hydrogen: –COOH, –OH, –NH₂, ≡C–H and water. That is why they are made and used in dry ether.' },
  ];
  var host = stage.host.closest('[data-sim]'), set = (host && host.dataset.set) || 'all';
  var LIST = S.filter(function (s) { return set === 'all' || s.grp === set; });
  var cur = 0, phase = 'start', from = null, t0 = 0, DUR = 1500, q = 0, picked = -1, right = 0, asked = 0, msg = '', msgBad = false, done = false;
  var outS = stage.readout('Reaction'), outE = stage.readout('Engine'), outC = stage.readout('Predictions');
  FM.select(stage, 'Reaction', LIST.map(function (s, i) { return [String(i), s.title]; }), '0', function (v) { load(+v); });
  var choice = [stage.button({ label: '—', onClick: function () { answer(0); } }), stage.button({ label: '—', onClick: function () { answer(1); } })];
  var cont = stage.button({ label: 'Continue ▶', onClick: function () { advance(); } });
  stage.button({ label: '↺ Replay', onClick: function () { load(cur); } });
  var nextBtn = stage.button({ label: 'Next reaction ▶', onClick: function () { load((cur + 1) % LIST.length); sel(); } });
  function sel() { var s = stage.controls.querySelector('select'); if (s) s.value = String(cur); }

  /* ── the decisions on the correct path for this reaction ── */
  function path(s) {
    if (s.ab) return [{ q: 'first', ok: 1, next: 'ab' }];
    var p = [{ q: 'first', ok: 0, next: 'tet' }, { q: 'fork', ok: s.lg ? 1 : 0, next: s.lg ? 'sub' : 'add' }];
    if (s.lg && s.laps === 2) p.push({ q: 'lap', ok: 1, next: 'tet2' });
    return p;
  }
  var QS = {
    first: ['Attack the C=O carbon', 'Grab an acidic H⁺'],
    fork: ['O⁻ takes H⁺: addition', 'C=O re-forms, a group leaves'],
    lap: ['Stop at this product', 'A second attacker adds'],
  };
  function load(i) {
    cur = i; phase = 'start'; from = null; t0 = 0; q = 0; picked = -1; msg = ''; msgBad = false; done = false; ask();
  }
  function ask() {
    var s = LIST[cur], p = path(s);
    if (q < p.length) {
      choice.forEach(function (b, k) { b.textContent = QS[p[q].q][k]; b.disabled = false; b.setAttribute('aria-pressed', 'false'); });
      cont.disabled = true;
    } else { choice.forEach(function (b) { b.disabled = true; b.textContent = '—'; b.setAttribute('aria-pressed', 'false'); }); cont.disabled = true; }
    stage.invalidate();
  }
  function answer(k) {
    var s = LIST[cur], p = path(s);
    if (q >= p.length || picked !== -1) return;
    var d = p[q]; picked = k; asked++;
    choice.forEach(function (b, j) { b.disabled = true; b.setAttribute('aria-pressed', String(j === d.ok)); });
    if (k === d.ok) { right++; msgBad = false; msg = praise(s, d); FM.fx('correct'); setTimeout(function () { if (picked !== -1) advance(); }, 950); }
    else { msgBad = true; msg = why(s, d); FM.fx('wrong'); cont.disabled = false; }
    stage.invalidate();
  }
  function praise(s, d) {
    if (d.q === 'first') return d.ok ? 'Right — acid–base first. Proton transfers are faster than any attack on carbon.' : 'Right — the δ+ carbonyl carbon is the bullseye.';
    if (d.q === 'fork') return s.lg ? 'Right — ' + s.why2 : 'Right — ' + s.why2;
    return 'Right — ' + s.why3;
  }
  function why(s, d) {
    if (d.q === 'first') return d.ok ? 'Not here. This molecule has an acidic O–H, and the Grignard’s carbon is a ferocious base: it takes that proton long before it could attack the C=O.' :
      'There is no acidic hydrogen worth taking here, so the attacker goes for the electron-poor carbonyl carbon.';
    if (d.q === 'fork') return (s.lg ? 'Look at the groups on carbon again: ' : 'Can anything leave? ') + s.why2;
    return 'It does not stop: ' + s.why3;
  }
  function advance() {
    var s = LIST[cur], p = path(s);
    if (picked === -1 || q >= p.length) return;
    go(p[q].next); q++; picked = -1; msg = ''; ask();
  }
  function go(next) {
    from = phase; phase = next; t0 = performance.now(); FM.fx('tap');
    var s = LIST[cur];
    // the endings that need no decision: work-up of an addition, the N/O losing H⁺, the acid–base lock
    var after = { add: 'end', tet2: 'end2', sub: s.laps === 2 ? null : (s.lock || (s.labs && s.labs.end) ? 'end' : null) }[next];
    if (after) setTimeout(function () { if (phase === next && LIST[cur] === s) { from = phase; phase = after; t0 = performance.now(); done = true; FM.fx('complete'); stage.setAnimating(true); setTimeout(function () { stage.setAnimating(false); stage.invalidate(); }, DUR + 200); } }, DUR + 900);
    if (next === 'ab' || (next === 'sub' && !after && s.laps !== 2)) setTimeout(function () { done = true; FM.fx('complete'); stage.invalidate(); }, DUR);
    if (FM.motion()) { stage.setAnimating(true); setTimeout(function () { stage.setAnimating(false); stage.invalidate(); }, DUR + 200); }
    else t0 = 0;
  }

  /* ── layouts: atoms {id: [label, x, y, align, hide]}, bonds, lone pairs, charges, halos ──
     Every layout names the same atoms (c, o, a, b, n1, m1, n2, m2, h, hb), hiding the ones not in play, so that
     every atom can glide from one picture to the next. */
  function hydride(s) { return s.nu === NABH4 || s.nu === LAH; }
  function lab(s, ph) {
    var nu = s.nu, L = s.labs || {};
    if (L[ph]) return L[ph];
    if (ph === 'start') return [nu[0], nu[1]];
    if (ph === 'tet') return nu === GRIG ? ['CH3', 'c'] : [nu[0].replace('^−', ''), nu[1]];
    return nu === GRIG ? ['H3C', 'r'] : hydride(s) ? ['H', 'c'] : [nu[0].replace('^−', ''), 'r'];
  }
  function lay(s, ph) {
    var M = { at: {}, bo: [], lp: {}, q: {}, halo: {} }, nu = s.nu, side = nu[3] === 'r';
    function at(id, l, x, y, al) { M.at[id] = [l, x, y, al || 'c']; }
    function hide(id, x, y) { M.at[id] = ['', x, y, 'c', 'hide']; }
    function bond(a, b, o) { M.bo.push([a, b, o || 1]); }
    var al = function (l, dflt) { return /^H\d?C$/.test(l) ? 'r' : dflt; };
    var A = s.A, B = s.B, spent = hydride(s) ? nu[2].replace('^−', '') : '^+MgBr';
    hide('h', 128, 96); hide('n2', 40, -150); hide('m2', 94, -150); hide('hb', -96, 74);
    if (ph === 'start') {
      at('c', 'C', 0, 0); at('o', 'O', 72, 0); bond('c', 'o', 2); M.lp.o = [60, -60]; M.q.c = ['δ+', 250]; M.q.o = ['δ−', 90];
      if (s.co2) { at('a', 'O', -72, 0); bond('c', 'a', 2); hide('b', -44, 46); M.lp.a = [120, 240]; }
      else { at('a', A, -44, -46, al(A, 'c')); at('b', B, -44, 46, al(B, B.length > 1 ? 'r' : 'c')); bond('c', 'a'); bond('c', 'b'); }
      if (s.ab) {
        M.at.b = ['O', -44, 46, 'c']; at('hb', 'H', -96, 74); bond('b', 'hb'); M.lp.b = [0, 240];
        at('n1', 'H3C', -158, 132, 'r'); at('m1', 'MgBr', -104, 132, 'l'); bond('n1', 'm1');
        M.q.n1 = ['δ−', 90]; M.q.m1 = ['δ+', 90]; M.halo.n1 = 'nu'; M.halo.hb = 'el';
      } else {
        var L0 = lab(s, 'start'); at('n1', L0[0], -6, -128, L0[1]);
        if (nu[2]) { at('m1', nu[2], -6 + nu[4], -128 + nu[5], nu[3]); bond('n1', 'm1', s.cn ? 3 : 1); } else hide('m1', -6, -170);
        if (s.nuQ) M.q.n1 = s.nuQ; else if (nu === GRIG) M.q.n1 = 'δ−';
        if (nu === GRIG) M.q.m1 = 'δ+';
        M.lp.n1 = nu === GRIG || hydride(s) ? [] : [-90];
        if (s.cn) M.lp.m1 = [180];
        M.halo.n1 = 'nu'; M.halo.c = 'el';
      }
    } else if (ph === 'tet' || ph === 'add' || ph === 'end') {
      at('c', 'C', 0, 0); at('o', 'O', 56, 30); bond('c', 'o');
      if (s.co2) { at('a', 'O', -56, 30); bond('c', 'a', 2); hide('b', -26, 60); M.lp.a = [120, 230]; }
      else { at('a', A, -58, -12, al(A, 'c')); at('b', B, -26, 60, al(B, B.length > 1 ? 'r' : 'c')); bond('c', 'a'); bond('c', 'b'); }
      var L1 = lab(s, ph === 'end' && s.labs && s.labs.end ? 'end' : 'tet'); at('n1', L1[0], 0, -66, L1[1]); bond('c', 'n1');
      if (s.cn) { at('m1', 'N', 0, -110); bond('n1', 'm1', 3); M.lp.m1 = [90]; }
      else if (side) { at('m1', nu[2], nu[4], -66, 'r'); bond('n1', 'm1'); M.q.n1 = ['+', 60]; }
      else if (nu[2]) at('m1', spent, hydride(s) ? 96 : 118, hydride(s) ? -100 : -40, 'l');
      else hide('m1', 0, -110);
      if (ph === 'end') { at('h', 'H', 100, 58); bond('o', 'h'); M.lp.o = [60, -120]; }
      else {
        if (ph === 'add') { at('h', 'H^+', 128, 96); M.halo.h = 'el'; }
        M.lp.o = [100, -10, -110]; M.q.o = ['−', 45];
        if (ph === 'tet') { M.halo.o = 'nu'; if (s.lg) M.halo.b = 'lg'; }
      }
    } else if (ph === 'sub' || ph === 'sublock') {
      at('c', 'C', 0, 0); at('o', 'O', 72, 0); bond('c', 'o', 2); M.lp.o = [60, -60];
      at('a', A, -44, 46, al(A, 'c')); bond('c', 'a');
      var L2 = lab(s, ph === 'sublock' ? 'end' : 'sub'); at('n1', L2[0], -44, -46, L2[1]); bond('c', 'n1');
      if (side) { at('m1', nu[2], -44, -102, 'c'); bond('n1', 'm1'); if (ph === 'sub') M.q.n1 = ['+', 30]; }
      else if (nu === GRIG) at('m1', spent, -40, 134, 'l');
      else if (nu[2]) hide('m1', 96, -100);
      else hide('m1', -44, -100);
      at('b', s.Bout, -124, 108, 'c'); M.halo.b = 'lg';
      if (s.laps === 2) {
        at('n2', nu[0], 40, -112, nu[1]); M.q.n2 = 'δ−'; M.halo.n2 = 'nu'; M.halo.c = 'el';
        at('m2', nu[2], 40 + nu[4], -112, nu[3]); bond('n2', 'm2'); if (nu === GRIG) M.q.m2 = 'δ+';
      }
      if (ph === 'sublock') {
        M.halo = {}; M.q = {};
        if (s.lock) { M.at.n1 = ['O', -44, -46, 'c']; M.q.n1 = ['−', 150]; M.lp.n1 = [90, 200]; M.at.b = ['C2H5OH', -124, 108, 'c']; }
      }
    } else if (ph === 'tet2' || ph === 'end2') {
      at('c', 'C', 0, 0); at('o', 'O', 56, 30); bond('c', 'o');
      at('a', A, -26, 60, al(A, 'r')); bond('c', 'a');
      var L3 = lab(s, 'sub'); at('n1', L3[0], -58, -12, L3[1]); bond('c', 'n1');
      var L4 = lab(s, 'tet'); at('n2', L4[0], 0, -66, L4[1]); bond('c', 'n2');
      if (nu === GRIG) at('m1', spent, -40, 134, 'l'); else hide('m1', 96, -100);
      at('m2', spent, hydride(s) ? 96 : 118, hydride(s) ? -100 : -40, 'l');
      at('b', s.Bout, -124, 108, 'c');
      if (ph === 'end2') { at('h', 'H', 100, 58); bond('o', 'h'); M.lp.o = [60, -120]; }
      else { at('h', 'H^+', 128, 96); M.halo.h = 'el'; M.lp.o = [100, -10, -110]; M.q.o = ['−', 45]; }
    } else if (ph === 'ab') {
      at('c', 'C', 0, 0); at('o', 'O', 72, 0); bond('c', 'o', 2); M.lp.o = [60, -60];
      at('a', A, -44, -46, al(A, 'c')); at('b', 'O', -44, 46); bond('c', 'a'); bond('c', 'b'); M.q.b = ['−', 200]; M.lp.b = [-30, 250, 150];
      at('n1', 'CH4', -150, 104, 'c'); hide('hb', -128, 104); at('m1', '^+MgBr', -64, 132, 'l');
    }
    if (ph === 'end' && (s.labs && s.labs.end) && s.lg) return lay(s, 'sublock');
    if (ph === 'end' && s.lock) return lay(s, 'sublock');
    return M;
  }
  /* the curved arrows that turn one picture into the next, drawn on the earlier one */
  function arrowsFor(s, a, b) {
    if (a === 'start' && b === 'tet') return [[s.nu === GRIG || hydride(s) ? 'n1-m1' : 'n1', 'c', -0.3], ['c-o', 'o', 0.8]];
    if (a === 'start' && b === 'ab') return [['n1', 'hb', 0.3], ['hb-b', 'b', -0.4]];
    if ((a === 'add' && b === 'end') || (a === 'tet2' && b === 'end2')) return [['o', 'h', 0.3]];
    if (a === 'tet' && b === 'sub') return [['o', 'c-o', 0.6], ['c-b', 'b', 0.4]];
    if (a === 'sub' && b === 'tet2') return [['n2-m2', 'c', 0.3], ['c-o', 'o', 0.8]];
    if (a === 'sub' && b === 'end' && s.lock) return [['b', 'n1', -0.3]];
    return [];
  }
  var CAP = {
    start: function (s) { return s.ab ? 'Attacker: ' + s.nuName + '. But look at the acid’s O–H. What happens first?' : 'Attacker: ' + s.nuName + '. Target: the δ+ carbonyl carbon. What does the attacker do first?'; },
    tet: function (s) { return 'Step 1 · The attacker bonds to C; the π electrons move onto oxygen. A tetrahedral intermediate with O⁻. The fork: does this carbon carry a group that can leave?'; },
    add: function (s) { return 'Addition. ' + s.why2; },
    end: function (s) { return (s.lg && s.labs && s.labs.end ? 'Finally the ' + (s.labs.end[0] === 'HN' ? 'nitrogen' : 'oxygen') + ' passes its extra H⁺ to a base. ' : s.lock ? 'Acid–base lock: ' : '') + s.end + '. ' + s.fin; },
    sub: function (s) { return 'Acyl substitution. ' + s.why2 + (s.laps === 2 ? ' You have made ' + s.mid + '. Does the story stop here?' : ''); },
    tet2: function (s) { return 'Second lap: ' + s.why3; },
    end2: function (s) { return s.end + '. ' + s.fin; },
    ab: function (s) { return s.end + '. ' + s.fin; },
  };
  load(0);

  stage.canvas.addEventListener('keydown', function (e) { if (e.key === '1' || e.key === '2') { e.preventDefault(); answer(+e.key - 1); } else if (e.key === 'Enter' && !cont.disabled) { e.preventDefault(); advance(); } });
  stage.draw(function (ctx, st) {
    var t = st.theme, c = FM.colors(stage), s = LIST[cur];
    var now = performance.now(), raw = t0 && FM.motion() ? (now - t0) / DUR : 1, show = from && raw < 0.38, k = from ? FM.ease((raw - 0.38) / 0.62) : 1;
    var F = from ? lay(s, from) : null, T = lay(s, phase);
    // caption first, so the molecule fits above it
    var text = msg ? msg : CAP[phase] ? CAP[phase](s) : '';
    if (show && F && CAP[from]) text = CAP[from](s);
    var top = FM.caption(ctx, st, text, t, { color: msg ? (msgBad ? c.nu : t.ok) : t.ink });
    var all = [lay(s, 'start'), lay(s, 'tet'), T]; if (s.laps === 2) all.push(lay(s, 'tet2')); if (s.lg) all.push(lay(s, 'sub'));
    var fitR = FM.fit(all, 10, 8, st.w - 20, top - 16, st.w < 520 ? 1.05 : 1.35), size = Math.max(13, Math.min(19, 15 * fitR.scale));
    var P = {}, A = {};
    Object.keys(T.at).forEach(function (id) {
      var b = T.at[id], a = (F && F.at[id]) || b, kk = show ? 0 : k;
      P[id] = fitR.map(FM.lerp(a[1], b[1], kk), FM.lerp(a[2], b[2], kk));
      A[id] = kk < 0.5 && F && F.at[id] ? F.at[id] : b;
    });
    var Mdraw = { at: {}, bo: [], lp: {}, q: {}, halo: {} }, src = (show || k < 0.5) && F ? F : T;
    Object.keys(A).forEach(function (id) { Mdraw.at[id] = A[id]; });
    // bonds fade between the two phases
    function key(b) { return [b[0], b[1]].sort().join('|') + ':' + (b[2] || 1); }
    var nowB = {}, wasB = {}; T.bo.forEach(function (b) { nowB[key(b)] = b; }); (F ? F.bo : []).forEach(function (b) { wasB[key(b)] = b; });
    var allB = Object.assign({}, wasB, nowB); Mdraw.bo = Object.keys(allB).map(function (kk) { return allB[kk]; });
    var kb = show ? 0 : k;
    Mdraw.lp = src.lp; Mdraw.q = src.q; Mdraw.halo = src.halo;
    FM.mol(ctx, Mdraw, { P: P, size: size, t: t, c: c, bondAlpha: function (b) { var kk = key(b); if (!F) return nowB[kk] ? 1 : 0; return nowB[kk] && wasB[kk] ? 1 : nowB[kk] ? kb : 1 - kb; } });
    // the curved arrows leading out of the previous phase, shown just before the atoms move
    var pth = path(s), nextUp = picked !== -1 && q < pth.length && picked === pth[q].ok ? pth[q].next : null;
    if (show && F) FM.arrows(ctx, F, P, arrowsFor(s, from, phase), { size: size, color: t.accent });
    else if (nextUp && (!from || raw >= 1)) FM.arrows(ctx, T, P, arrowsFor(s, phase, nextUp), { size: size, color: t.accent });
    outS(s.title, (cur + 1) + ' of ' + LIST.length);
    outE(done || phase !== 'start' ? s.engine : '?', done ? 'complete' : 'in progress');
    outC(right + ' / ' + asked, asked ? Math.round(100 * right / asked) + '% right' : 'make your first call');
    nextBtn.disabled = false;
  });
}, { unitsWide: 10, aspect: 0.66, minHeight: 400, maxHeight: 540, hint: '' });
