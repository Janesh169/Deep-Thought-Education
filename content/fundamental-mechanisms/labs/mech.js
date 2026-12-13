/* ═══════════════════════════ Lessons 3–10: the mechanism player ═══════════════════════════
   <lab sim="fm-mech-lab" data-mech="imine">, or several names separated by commas (a menu appears). Each step is a
   picture plus the curved arrows that lead to the next one. With "Guess first" on, the arrows stay hidden until you
   have had a go: the caption asks a question, "Show arrows" reveals the push, "Push ▶" moves the atoms.

   Steps are written in a small text notation, each step changing the one before it:
     at  'id=Label@x,y[,align] …'   atoms (y down; align l|r|c; Label '.' keeps the old label; 'id=-' removes the atom)
     bo  'a-b a=b a#b a~b a/b'      single, double, triple, partial (dashed) bonds; a/b removes a bond
     lp  'id:deg,deg …'              lone pairs (90 = up; 'id:' clears)            (kept from step to step)
     q   'id:+@deg …'                charges, halo 'id:nu|el|lg'                   (fresh each step)
     ar  'from>to@bend …'            arrows to the next step; from/to an atom id or a bond 'a-b'           */
Sim.register('fm-mech-lab', function (stage) {
  'use strict';
  /* six ring atoms p1…p6 for a benzene ring centred at (cx, cy), p1 at angle a0 (degrees, 0 = right) */
  function hexAt(pre, cx, cy, r, a0) {
    var s = [];
    for (var i = 0; i < 6; i++) { var a = (a0 + 60 * i) * Math.PI / 180; s.push(pre + (i + 1) + '=@' + Math.round(cx + r * Math.cos(a)) + ',' + Math.round(cy - r * Math.sin(a))); }
    return s.join(' ');
  }
  var MECH = {
    imine: { title: 'Ethanal + hydroxylamine → oxime', steps: [
      { at: 'c=C@0,0 o=O@70,0 a=H3C@-44,-46,r b=H@-44,46 n=N@0,-112 h1=H@-46,-128 h2=H@46,-128 z=OH@0,-168,l', bo: 'c=o c-a c-b n-h1 n-h2 n-z', lp: 'o:60,-60 n:-90 z:180',
        q: 'c:δ+@250 o:δ−@90', halo: 'n:nu c:el', eng: 'Engine 1 · attack',
        ask: 'Hydroxylamine, NH₂OH, meets ethanal. Which atom attacks, and where?',
        cap: 'Step 1 · Nitrogen’s lone pair attacks the δ+ carbonyl carbon; the π electrons move onto oxygen.', ar: 'n>c@-0.3 c-o>o@0.8' },
      { at: 'o=O@58,32 a=.@-62,-8,r b=.@-28,60 n=N@0,-70 h1=H@-46,-92 h2=H@46,-92 z=.@0,-126,l', bo: 'c-o c-n', lp: 'o:100,-10,-110 n:', q: 'n:+@-35 o:−@45', eng: 'Proton transfer',
        ask: 'A zwitterion: N⁺ and O⁻ in one molecule. Where does the spare proton on nitrogen go?',
        cap: 'Step 2 · A proton moves from N⁺ to O⁻ (the solvent ferries it across). Both charges vanish.', ar: 'o>h2@0.3 h2-n>n@0.5' },
      { at: 'h2=H@104,50 hp=H^+@130,-32', bo: 'n/h2 o-h2', lp: 'o:65,-115 n:10', halo: 'hp:el', eng: 'Acid catalyst',
        ask: 'A carbinolamine: –OH and –NH– on one carbon. OH⁻ is a poor leaving group. What does the acid catalyst do?',
        cap: 'Step 3 · The acid protonates the –OH. Now it can leave as a neutral water molecule.', ar: 'o>hp@-0.3' },
      { at: 'hp=H@92,-6', bo: 'o-hp', lp: 'o:-100', q: 'o:+@-55', halo: 'o:lg', eng: 'Engine 1 · the fork',
        ask: 'There is a good leaving group on carbon now, and nitrogen still has a lone pair. Can you see the push?',
        cap: 'Step 4 · Nitrogen’s lone pair swings in to make C=N, and water leaves. This time there is a leaving group, so it goes.', ar: 'n>c-n@0.6 c-o>o@0.4' },
      { at: 'n=N@0,-70 a=.@-58,30,r b=.@58,30 h1=H@-46,-98 z=.@48,-100,l o=O@150,64 h2=H@190,42 hp=H@176,100', bo: 'c=n c/o', lp: 'o:150,230 n:', q: 'n:+@185', eng: 'Proton transfer',
        ask: 'An iminium ion, C=N⁺. What turns it into a neutral product?',
        cap: 'Step 5 · A water molecule (acting as a base) takes the proton off nitrogen. The N–H electrons stay behind as a lone pair.', ar: 'h1-n>n@0.5' },
      { at: 'h1=H^+@-112,-128', bo: 'n/h1', lp: 'n:150', eng: 'Product',
        cap: 'Done: ethanal oxime, CH₃CH=N–OH, plus water, and the H⁺ is back (a catalyst). Overall C=O became C=N: addition, then loss of water. Hydrazine, phenylhydrazine, 2,4-DNP and semicarbazide all react the same way.' },
    ] },
    aldol: { title: 'Aldol: ethanal + OH⁻ → but-2-enal', steps: [
      { at: 'c1=C@-170,0 o1=O@-170,-62 hc=H@-222,30 ca=CH@-116,30 ha=H@-84,76 hb=H@-150,76 b1=OH@-40,128,l c2=C@64,0 o2=O@132,0 a2=H3C@20,-46,r h2=H@20,46',
        bo: 'c1=o1 c1-hc c1-ca ca-ha ca-hb c2=o2 c2-a2 c2-h2', lp: 'o1:30,150 o2:60,-60 b1:180,90,-90', q: 'b1:−@50', halo: 'b1:nu ha:el', eng: 'Engine 2 · enolate',
        ask: 'Hydroxide meets ethanal. Attack the C=O carbon, or grab a proton? Which hydrogen is acidic, and why?',
        cap: 'Step 1 · OH⁻ takes an α-hydrogen. The C–H electrons stay on the α-carbon, where the C=O can share them (Engine 2).', ar: 'b1>ha@0.3 ha-ca>ca@0.5' },
      { at: 'ha=H@-74,150', bo: 'ca/ha b1-ha', lp: 'ca:-10 b1:90,-90', q: 'ca:−@40', halo: 'ca:nu c2:el', eng: 'Engine 1 · attack',
        ask: 'An enolate (drawn as its carbanion form). It is a strong attacker. What will it attack?',
        cap: 'Step 2 · The α-carbon attacks the carbonyl carbon of a second ethanal molecule: a new C–C bond.', ar: 'ca>c2@-0.25 c2-o2>o2@0.8' },
      { at: 'c2=C@-62,0 o2=O@-62,-62 a2=CH3@-8,30,l h2=H@-62,58 b1=OH@26,-120,l ha=H@-12,-96', bo: 'c2-o2 ca-c2', lp: 'ca: o2:0,90,180 b1:90,-60', q: 'o2:−@135', eng: 'Proton transfer',
        ask: 'An alkoxide, O⁻, and a water molecule right beside it…',
        cap: 'Step 3 · O⁻ takes a proton from water, which becomes OH⁻ again.', ar: 'o2>ha@0.3 ha-b1>b1@0.5' },
      { at: 'ha=H@-28,-92 b1=OH@-214,130,l', bo: 'b1/ha o2-ha', lp: 'o2:150,-25 b1:180,90,-90', q: 'b1:−@50', halo: 'b1:nu hb:el', eng: 'Engine 2 · on heating',
        ask: 'That is the aldol, 3-hydroxybutanal. Now heat it. It still has an α-hydrogen, and there is OH⁻ about. What next?',
        cap: 'Step 4 · On heating, OH⁻ takes another α-hydrogen from the carbon between the two functional groups.', ar: 'b1>hb@-0.3 hb-ca>ca@-0.5' },
      { at: 'hb=H@-238,94', bo: 'ca/hb b1-hb', lp: 'ca:-120 b1:-90', q: 'ca:−@-160', halo: 'o2:lg', eng: 'Elimination (E1cB)',
        ask: 'A carbanion right next to a carbon that carries –OH. Can you see a leaving group?',
        cap: 'Step 5 · The lone pair forms C=C and pushes out OH⁻ from the next carbon (E1cB). It works because the C=O stabilises the anion first.', ar: 'ca>ca-c2@0.6 c2-o2>o2@0.5' },
      { at: 'o2=O@-30,-126 ha=H@8,-150', bo: 'c2/o2 ca=c2', lp: 'ca: o2:90,180,-90', q: 'o2:−@135', eng: 'Product',
        cap: 'Done: but-2-enal (crotonaldehyde), CH₃CH=CH–CHO, with its C=C conjugated to the C=O. Aldol condensation = aldol addition + loss of water.' },
    ] },
    cannizzaro: { title: 'Cannizzaro: 2 HCHO + OH⁻', steps: [
      { at: 'c1=C@-120,0 o1=O@-120,-62 h1=H@-172,30 hh=H@-68,30 oh=O@-120,126 ho=H@-80,150 c2=C@124,0 o2=O@124,-62 h2=H@72,30 h3=H@176,30',
        bo: 'c1=o1 c1-h1 c1-hh oh-ho c2=o2 c2-h2 c2-h3', lp: 'o1:30,150 o2:30,150 oh:90,180,-90', q: 'oh:−@40', halo: 'oh:nu c1:el', eng: 'Engine 1 · attack',
        ask: 'Methanal has no α-hydrogen, so hydroxide cannot make an enolate. What can it do instead?',
        cap: 'Step 1 · OH⁻ attacks a carbonyl carbon (Engine 1), giving a tetrahedral anion.', ar: 'oh>c1@0.3 c1-o1>o1@-0.8' },
      { at: 'o1=O@-158,-50 h1=H@-182,12 hh=H@-56,0 oh=O@-120,64 ho=H@-84,96', bo: 'c1-o1 c1-oh', lp: 'o1:90,180,30 oh:180,-90', q: 'o1:−@135', halo: 'hh:nu c2:el', eng: 'Hydride transfer (slow)',
        ask: 'The O⁻ could push back down, but –OH and H⁻ are both poor leaving groups… unless something can catch the H⁻.',
        cap: 'Step 2 · The slow step. As C=O re-forms, a hydride, H⁻, jumps straight to the carbonyl carbon of a second methanal. A carbonyl is the only thing that can catch it.', ar: 'o1>c1-o1@0.5 c1-hh>c2@-0.3 c2-o2>o2@0.8' },
      { at: 'c2=C@64,62 o2=O@8,94 hh=H@64,4 h2=H@114,38 h3=H@104,108', bo: 'c1=o1 c1/hh c2-hh c2-o2', lp: 'o1:90,200 o2:180,-90,90', q: 'o2:−@135', eng: 'Acid–base',
        ask: 'Formic acid on one side, methoxide (a strong base) on the other…',
        cap: 'Step 3 · Acid–base: methoxide takes the acid’s proton. As in saponification, this locks the products in.', ar: 'o2>ho@0.3 ho-oh>oh@0.5' },
      { at: 'ho=H@-30,112', bo: 'oh/ho o2-ho', lp: 'oh:180,-90,-150 o2:180,-90', q: 'oh:−@-120', eng: 'Products',
        cap: 'Done: one methanal is oxidised to formate (HCOO⁻), the other reduced to methanol: a disproportionation. In a crossed Cannizzaro, methanal is always the one oxidised, so the other aldehyde becomes the alcohol.' },
    ] },
    decarbox: { title: 'Losing CO₂: 3-oxobutanoic acid → acetone', steps: [
      { at: 'ck=C@-52,-30 ca=CH2@0,-62 cc=C@52,-30 oc2=O@52,30 h=H@0,62 ok=O@-52,30 me=H3C@-104,-62,r oc1=O@104,-62',
        bo: 'ck=ok ck-ca ca-cc cc=oc1 cc-oc2 oc2-h ok~h ck-me', lp: 'ok:180,-120 oc1:30,120 oc2:-30', eng: 'Six-membered ring',
        ask: 'A β-keto acid, curled up so its acidic H sits next to the ketone’s oxygen. Heat it. Can you see a ring of six atoms that electrons could flow round?',
        cap: 'Step 1 · Three arrows move together round the ring: the O–H bond becomes the second C=O of CO₂, the C–C bond becomes C=C, and the ketone’s C=O takes the proton.', ar: 'oc2-h>oc2-cc@0.5 cc-ca>ca-ck@0.5 ck-ok>ok-h@0.5' },
      { at: 'cc=C@150,4 oc1=O@150,-56 oc2=O@150,64 h=H@-14,78', bo: 'ca/cc oc2/h ok/h ok-h ck-ok ca=ck cc=oc2', lp: 'ok:180,-110 oc1:0,180 oc2:0,180', eng: 'Enol + CO₂',
        ask: 'An enol, and a molecule of CO₂ drifting away. Is the enol the end of the story?',
        cap: 'Step 2 · Enols rarely last: the O–H proton moves to carbon and C=O re-forms (keto–enol tautomerism, Lesson 5).', ar: '' },
      { at: 'ca=CH3@0,-62 h=-', bo: 'ck=ok ck-ca', lp: 'ok:-60,-120', eng: 'Product',
        cap: 'Done: acetone + CO₂. A –COOH falls off on gentle heating only if the carbon it is attached to also carries another C=O (β-keto acids, malonic acids). Ordinary acids such as CH₃COOH need soda lime instead.' },
    ] },
    haloform: { title: 'Iodoform: CH₃COCH₃ + I₂ / NaOH', steps: [
      { at: 'c=C@0,0 o=O@0,-62 me=H3C@-56,32,r ca=CH2@60,32 ha=H@104,72 b1=OH@150,140,l', bo: 'c=o c-me c-ca ca-ha', lp: 'o:30,150 b1:180,90,-90', q: 'b1:−@50', halo: 'b1:nu ha:el', eng: 'Engine 2 · enolate',
        ask: 'Acetone in iodine and NaOH. The first event is acid–base. Which hydrogen goes?',
        cap: 'Step 1 · OH⁻ removes an α-hydrogen, making an enolate.', ar: 'b1>ha@-0.3 ha-ca>ca@-0.5' },
      { at: 'ha=H@168,170 i1=I@150,-14 i2=I@206,-14', bo: 'ca/ha b1-ha i1-i2', lp: 'ca:20 b1:90', q: 'ca:−@-40', halo: 'ca:nu i1:el', eng: 'Enolate attacks I₂',
        ask: 'Iodine, I–I, is easily polarised. Which end gets attacked?',
        cap: 'Step 2 · The enolate carbon attacks iodine and kicks out I⁻: CH₃COCH₂I.', ar: 'ca>i1@-0.3 i1-i2>i2@0.5' },
      { at: 'i1=I@104,72 i2=I^−@236,40 b1=- ha=-', bo: 'ca-i1 i1/i2', lp: 'ca:', eng: 'Twice more',
        ask: 'Two α-hydrogens are left on that carbon, and the iodine pulls electrons from it. Which hydrogens go next?',
        cap: 'Step 3 · Twice more: deprotonate, iodinate. Each iodine makes the remaining H more acidic, so the same carbon ends up as –CI₃.', ar: '' },
      { at: 'ca=C@60,32 i1=I@112,4 i3=I@112,66 i4=I@60,94 i2=- oh=O@-40,118 ho=H@-84,140', bo: 'ca-i3 ca-i4 oh-ho', lp: 'oh:90,0,-90', q: 'oh:−@40', halo: 'oh:nu c:el', eng: 'Engine 1 · attack',
        ask: 'The carbonyl carbon now carries a –CI₃ group. Hydroxide is back. What does it attack this time?',
        cap: 'Step 4 · OH⁻ attacks the carbonyl carbon (Engine 1) and O⁻ forms. The fork: is there a leaving group?', ar: 'oh>c@0.3 c-o>o@0.8' },
      { at: 'o=O@0,-64 me=.@-62,-4,r oh=O@-30,62 ho=H@-74,86', bo: 'c-o c-oh', lp: 'o:0,90,180 oh:-90,0', q: 'o:−@135', halo: 'ca:lg', eng: 'Engine 1 · the fork',
        ask: '⁻CI₃ would be a carbanion, normally hopeless as a leaving group. But three iodines pull its charge away (Engine 4)…',
        cap: 'Step 5 · C=O re-forms and kicks out ⁻CI₃. Acyl substitution with a carbon leaving group: possible only because three iodines stabilise the charge.', ar: 'o>c-o@0.5 c-ca>ca@0.4' },
      { at: 'o=O@-20,-60 me=.@-74,0,r oh=O@20,52 ho=H@60,86 ca=C@150,40 i1=I@200,10 i3=I@204,70 i4=I@150,104', bo: 'c=o c/ca', lp: 'o:30,150 oh:-120,180 ca:180', q: 'ca:−@135', halo: 'ca:nu ho:el', eng: 'Acid–base',
        ask: 'A carboxylic acid next to ⁻CI₃, a base…',
        cap: 'Step 6 · Acid–base: ⁻CI₃ takes the acid’s proton.', ar: 'ca>ho@0.3 ho-oh>oh@0.5' },
      { at: 'ho=H@104,40', bo: 'oh/ho ca-ho', lp: 'oh:-120,180,-60 ca:', q: 'oh:−@-90', eng: 'Products',
        cap: 'Done: iodoform, CHI₃, a yellow precipitate with a medicinal smell, plus ethanoate. Any CH₃CO– group gives the test, and so does CH₃CH(OH)–, which I₂/NaOH first oxidises to CH₃CO–.' },
    ] },
    hofmann: { title: 'Hofmann bromamide: CH₃CONH₂ → CH₃NH₂', steps: [
      { at: 'c=C@0,0 o=O@0,-62 r=H3C@-56,32,r n=N@60,32 hn=H@60,92 br=Br@116,4 b1=OH@-10,140,l', bo: 'c=o c-r c-n n-hn n-br', lp: 'o:30,150 n:-30 b1:180,90,-90', q: 'b1:−@50', halo: 'b1:nu hn:el', eng: 'Acid–base',
        ask: 'Br₂ and NaOH first swap one N–H of ethanamide for N–Br. This N–H is acidic (the C=O and the Br both steady the anion). What does the base do?',
        cap: 'Step 1 · OH⁻ removes the N–H proton, leaving an N-anion.', ar: 'b1>hn@0.3 hn-n>n@0.5' },
      { at: 'hn=H@20,170', bo: 'n/hn b1-hn', lp: 'n:-50,-130 b1:90', q: 'n:−@-90', halo: 'r:nu br:lg', eng: 'Rearrangement',
        ask: 'Bromide is about to leave from nitrogen, but something else moves at the very same moment. What?',
        cap: 'Step 2 · The CH₃ group shifts from carbon to nitrogen, taking its bonding pair, as Br⁻ leaves and the N lone pair makes C=N.', ar: 'c-r>n@-0.5 n-br>br@0.4 n>c-n@0.5' },
      { at: 'r=CH3@60,96 o=O@-56,-32 br=Br^−@176,-20 b1=- hn=-', bo: 'c/r n-r n/br c=n', lp: 'n:30 o:120,-60', eng: 'Isocyanate',
        ask: 'An isocyanate, CH₃–N=C=O. Its central carbon is bonded to N and to O. Electron-rich or electron-poor?',
        cap: 'Step 3 · Very electron-poor. Water adds across the C=N (Engine 1), giving a carbamic acid, CH₃NH–COOH.', ar: '' },
      { at: 'w=HO@-30,64,r hn=H@100,20 br=-', bo: 'c-w c-n n-hn', lp: 'n:-150 o:120,-60', eng: 'Carbamic acid',
        ask: 'A –COOH stuck onto nitrogen. Think about the decarboxylation rule…',
        cap: 'Step 4 · Carbamic acids fall apart at once, losing CO₂ and leaving the amine.', ar: '' },
      { at: 'c=C@-100,-40 o=O@-156,-60 w=O@-44,-20 n=N@60,32 r=.@60,96 hn=H@104,8 hn2=H@20,8', bo: 'c/n c=w n-hn2', lp: 'n:-150 o:90,-90 w:90,-90', eng: 'Products',
        cap: 'Done: methanamine, CH₃NH₂, one carbon fewer than the amide. Overall: RCONH₂ + Br₂ + 4 NaOH → RNH₂ + Na₂CO₃ + 2 NaBr + 2 H₂O.' },
    ] },
    carbylamine: { title: 'Carbylamine: CH₃NH₂ + CHCl₃ + KOH', steps: [
      { at: 'c=C@0,0 h=H@-56,0 x1=Cl@40,-50 x2=Cl@40,50 x3=Cl@68,0 b1=HO@-150,0,r me=H3C@-250,-110,r n=N@-196,-110 hn1=H@-196,-158 hn2=H@-196,-62',
        bo: 'c-h c-x1 c-x2 c-x3 me-n n-hn1 n-hn2', lp: 'b1:10,100,-80 n:0', q: 'b1:−@52', halo: 'b1:nu h:el', eng: 'Acid–base',
        ask: 'Chloroform and hydroxide. Which hydrogen is acidic here?',
        cap: 'Step 1 · OH⁻ takes chloroform’s H: three chlorines pull hard enough to make it acidic.', ar: 'b1>h@0.3 h-c>c@0.5' },
      { at: 'h=H@-110,24', bo: 'c/h b1-h', lp: 'c:180 b1:90,-80', q: 'c:−@140', halo: 'x3:lg', eng: 'α-Elimination',
        ask: 'The trichloromethyl anion has a lone pair and three chlorines. What falls off?',
        cap: 'Step 2 · A chloride ion leaves (α-elimination): dichlorocarbene, :CCl₂, a carbon with only six electrons.', ar: 'c-x3>x3@0.4' },
      { at: 'x3=Cl^−@140,40 b1=- h=- me=.@-164,0,r n=N@-110,0 hn1=H@-110,-46 hn2=H@-110,46', bo: 'c/x3', lp: 'c:0 n:0', halo: 'n:nu c:el', eng: 'Engine 3 · attack',
        ask: 'A carbene is neutral, but its carbon has an empty orbital. Here comes the amine.',
        cap: 'Step 3 · The amine’s lone pair attacks the electron-poor carbene carbon.', ar: 'n>c@0.3' },
      { at: 'c=C@-46,0 x1=Cl@-6,-50 x2=Cl@-6,50 b2=OH@-150,128,l', bo: 'n-c', lp: 'n: b2:180,90,0', q: 'n:+@120 c:−@-10 b2:−@-60', halo: 'b2:nu hn2:el', eng: 'Lose HCl',
        ask: 'N⁺ next to C⁻, with a base about. Two HCl still have to go. Which proton, and which chloride?',
        cap: 'Step 4 · The base takes an N–H proton. Those electrons make a second N–C bond, and a chloride leaves from carbon.', ar: 'b2>hn2@0.3 hn2-n>n-c@0.5 c-x2>x2@0.4' },
      { at: 'hn2=H@-180,150 x2=Cl^−@40,110 x3=- b3=OH@-150,-128,l', bo: 'n/hn2 b2-hn2 c/x2 n=c', lp: 'b2:90 b3:180,-90,0', q: 'n:+@-150 c:−@-30 b3:−@60', halo: 'b3:nu hn1:el', eng: 'Lose HCl again',
        ask: 'One N–H and one C–Cl left. Same again?',
        cap: 'Step 5 · Same again: a base takes the last N–H, a third N–C bond forms, and the last chloride leaves.', ar: 'b3>hn1@-0.3 hn1-n>n-c@-0.5 c-x1>x1@-0.4' },
      { at: 'hn1=H@-180,-150 x1=Cl^−@40,-110 x2=- b2=- hn2=-', bo: 'n/hn1 b3-hn1 c/x1 n#c', lp: 'c:0 b3:-90', q: 'n:+@90 c:−@60', eng: 'Product',
        cap: 'Done: methyl isocyanide, CH₃–N⁺≡C⁻, famous for its foul smell. Losing two HCl needs two N–H bonds, so only primary amines give it. That is the test.' },
    ] },
    azo: { title: 'Azo coupling: C₆H₅N₂⁺ + phenoxide', steps: [
      { at: hexAt('p', 44, 0, 56, 0) + ' o=O@158,0 hp=H@-66,0 ar=C6H5@-176,-74,r na=N@-122,-74 nb=N@-68,-74', bo: 'p1=p2 p2-p3 p3=p4 p4-p5 p5=p6 p6-p1 p1-o p4-hp ar-na na#nb',
        lp: 'o:90,0,-90 nb:0', q: 'o:−@45 na:+@90', halo: 'o:nu nb:el', eng: 'Ring attacks N',
        ask: 'Benzenediazonium, a weak electrophile, meets phenoxide, a very electron-rich ring. Which ring carbon is richest in electrons?',
        cap: 'Step 1 · O⁻ pushes electrons into the ring, and the para carbon attacks the end nitrogen of the diazonium ion.', ar: 'o>o-p1@0.5 p1-p2>p2-p3@0.5 p3-p4>nb@-0.2 nb-na>na@0.5' },
      { at: 'hp=H@-36,52 nb=N@-50,-46 na=N@-106,-46 ar=.@-152,-84,r b1=OH@-110,120,l', bo: 'p1/o p1=o p1/p2 p1-p2 p2/p3 p2=p3 p3/p4 p3-p4 p4-nb na/nb na=nb', lp: 'o:60,-60 nb: na:90 b1:180,90,0', q: 'b1:−@-60', halo: 'b1:nu hp:el', eng: 'Restore the ring',
        ask: 'The ring has lost its aromaticity, and its para carbon carries an extra H. What restores the ring?',
        cap: 'Step 2 · A base removes that H. The electrons flow back round the ring and onto oxygen, and the ring is aromatic again.', ar: 'b1>hp@0.3 hp-p4>p3-p4@0.5 p2-p3>p1-p2@0.5 p1-o>o@0.5' },
      { at: 'hp=H@-150,142', bo: 'p4/hp b1-hp p3/p4 p3=p4 p2/p3 p2-p3 p1/p2 p1=p2 p1/o p1-o', lp: 'o:90,0,-90 b1:90', q: 'o:−@45', eng: 'Product',
        cap: 'Done: 4-hydroxyazobenzene (as its phenoxide), an orange dye. The long conjugated Ar–N=N–Ar system absorbs visible light. Every azo dye, methyl orange included, is made this way.' },
    ] },
  };

  /* ── the notation → full pictures ── */
  function parse(steps) {
    var out = [], prev = null;
    steps.forEach(function (d) {
      var at = {}, bo = {}, lp = {};
      if (prev) { Object.keys(prev.at).forEach(function (k) { at[k] = prev.at[k].slice(); }); Object.assign(bo, prev.boMap); Object.keys(prev.lp).forEach(function (k) { lp[k] = prev.lp[k]; }); }
      (d.at || '').trim().split(/\s+/).filter(Boolean).forEach(function (tok) {
        var m = tok.match(/^(\w+)=(.*)$/), id = m[1], rest = m[2];
        if (rest === '-') { delete at[id]; delete lp[id]; Object.keys(bo).forEach(function (k) { if (k.split('|').indexOf(id) >= 0) delete bo[k]; }); return; }
        var i = rest.lastIndexOf('@'), lab = rest.slice(0, i), xy = rest.slice(i + 1).split(',');
        at[id] = [lab === '.' ? (at[id] ? at[id][0] : '') : lab, +xy[0], +xy[1], xy[2] || (lab === '.' && at[id] ? at[id][3] : 'c')];
      });
      (d.bo || '').trim().split(/\s+/).filter(Boolean).forEach(function (tok) {
        var m = tok.match(/^(\w+)([-=#~\/])(\w+)$/), k = [m[1], m[3]].sort().join('|');
        if (m[2] === '/') delete bo[k]; else bo[k] = { '-': 1, '=': 2, '#': 3, '~': 'p' }[m[2]];
      });
      (d.lp || '').trim().split(/\s+/).filter(Boolean).forEach(function (tok) { var m = tok.split(':'); lp[m[0]] = m[1] ? m[1].split(',').map(Number) : []; });
      var q = {}, halo = {};
      (d.q || '').trim().split(/\s+/).filter(Boolean).forEach(function (tok) { var m = tok.match(/^(\w+):([^@]+)(?:@(-?\d+))?$/); q[m[1]] = m[3] != null ? [m[2], +m[3]] : m[2]; });
      (d.halo || '').trim().split(/\s+/).filter(Boolean).forEach(function (tok) { var m = tok.split(':'); halo[m[0]] = m[1]; });
      var ar = (d.ar || '').trim().split(/\s+/).filter(Boolean).map(function (tok) { var m = tok.split('@'), ft = m[0].split('>'); return [ft[0], ft[1], m[1] != null ? +m[1] : 0.35]; });
      var S = { at: at, boMap: bo, bo: Object.keys(bo).map(function (k) { var ab = k.split('|'); return [ab[0], ab[1], bo[k]]; }), lp: lp, q: q, halo: halo, ar: ar, ask: d.ask, cap: d.cap, eng: d.eng || '' };
      out.push(S); prev = S;
    });
    return out;
  }
  var host = stage.host.closest('[data-sim]'), names = ((host && host.dataset.mech) || 'imine').split(',').map(function (x) { return x.trim(); }).filter(function (x) { return MECH[x]; });
  if (!names.length) names = ['imine'];
  var cache = {};
  function steps(name) { return cache[name] || (cache[name] = parse(MECH[name].steps)); }
  var mech = names[0], i = 0, shown = false, guess = true, from = -1, t0 = 0, DUR = 1500;
  var outM = stage.readout('Mechanism'), outS = stage.readout('Step'), outE = stage.readout('What happens');
  if (names.length > 1) FM.select(stage, 'Mechanism', names.map(function (n) { return [n, MECH[n].title]; }), mech, function (v) { mech = v; restart(); });
  var back = stage.button({ label: '◀ Back', onClick: function () { go(-1); } });
  var main = stage.button({ label: 'Show arrows', onClick: function () { act(); } });
  stage.button({ label: '↺ Restart', onClick: function () { restart(); } });
  stage.toggle({ label: 'Guess first', value: true, onChange: function (v) { guess = v; stage.invalidate(); } });
  function restart() { i = 0; shown = false; from = -1; t0 = 0; stage.invalidate(); }
  function act() {
    var S = steps(mech);
    if (i >= S.length - 1) return;
    if (guess && !shown && S[i].ar.length) { shown = true; FM.fx('select'); stage.invalidate(); return; }
    go(1);
  }
  function go(d) {
    var S = steps(mech), j = i + d;
    if (j < 0 || j >= S.length) return;
    from = d > 0 ? i : -1; i = j; shown = false;
    if (d > 0 && FM.motion()) { t0 = performance.now(); stage.setAnimating(true); setTimeout(function () { stage.setAnimating(false); stage.invalidate(); }, DUR + 150); }
    else t0 = 0;
    FM.fx(d > 0 ? (i === S.length - 1 ? 'complete' : 'tap') : 'select');
    stage.invalidate();
  }
  stage.canvas.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); act(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });

  stage.draw(function (ctx, st) {
    var t = st.theme, c = FM.colors(stage), S = steps(mech), T = S[i];
    var now = performance.now(), raw = t0 && from >= 0 && FM.motion() ? Math.min(1, (now - t0) / DUR) : 1, moving = raw < 1 && from >= 0;
    var F = moving ? S[from] : null, show = moving && raw < 0.38, k = moving ? FM.ease((raw - 0.38) / 0.62) : 1, kk = show ? 0 : k;
    var last = i === S.length - 1, hid = guess && !shown && T.ar.length && !last;
    var text = moving && show ? F.cap : hid ? (T.ask || T.cap) : T.cap;
    var top = FM.caption(ctx, st, text, t, { color: hid && !moving ? t.ink2 : t.ink });
    if (hid && !moving) { ctx.save(); ctx.font = '700 11px ' + FM.FONT; ctx.fillStyle = t.accent; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText('YOUR GUESS FIRST', st.w - 22, top - 6); ctx.restore(); }
    var fitR = FM.fit(S, 12, 10, st.w - 24, top - 18, st.w < 520 ? 1.0 : 1.3), size = Math.max(12, Math.min(18, 14.5 * fitR.scale));
    // atoms: those in both pictures glide; new ones fade in, gone ones fade out
    var ids = {}, P = {}, AT = {};
    Object.keys(T.at).forEach(function (id) { ids[id] = 1; }); if (F) Object.keys(F.at).forEach(function (id) { ids[id] = 1; });
    Object.keys(ids).forEach(function (id) {
      var a = F && F.at[id], b = T.at[id];
      if (a && b) { P[id] = fitR.map(FM.lerp(a[1], b[1], kk), FM.lerp(a[2], b[2], kk)); AT[id] = kk < 0.5 ? a : b; }
      else if (b) { P[id] = fitR.map(b[1], b[2]); AT[id] = b; }
      else { P[id] = fitR.map(a[1], a[2]); AT[id] = a; }
    });
    var src = F && kk < 0.5 ? F : T;
    var Md = { at: AT, bo: [], lp: src.lp, q: src.q, halo: src.halo };
    var key = function (b) { return [b[0], b[1]].sort().join('|') + ':' + b[2]; }, nowB = {}, wasB = {};
    T.bo.forEach(function (b) { nowB[key(b)] = b; }); if (F) F.bo.forEach(function (b) { wasB[key(b)] = b; });
    var allB = Object.assign({}, wasB, nowB); Md.bo = Object.keys(allB).map(function (x) { return allB[x]; });
    FM.mol(ctx, Md, { P: P, size: size, t: t, c: c,
      bondAlpha: function (b) { var x = key(b); if (!F) return 1; return nowB[x] && wasB[x] ? 1 : nowB[x] ? kk : 1 - kk; },
      atomAlpha: function (id) { if (!F) return 1; return F.at[id] && T.at[id] ? 1 : T.at[id] ? kk : 1 - kk; } });
    if (show) FM.arrows(ctx, F, P, F.ar, { size: size, color: t.accent });
    else if (!moving && !hid && !last) FM.arrows(ctx, T, P, T.ar, { size: size, color: t.accent });
    outM(MECH[mech].title, names.length > 1 ? names.length + ' mechanisms in this lab' : '');
    outS((i + 1) + ' / ' + S.length, last ? 'complete' : hid ? 'make your guess' : 'press Push ▶');
    outE(T.eng || '—', '');
    back.disabled = i === 0;
    main.disabled = last;
    main.textContent = last ? 'Done ✓' : hid ? 'Show arrows' : 'Push ▶';
  });
}, { unitsWide: 10, aspect: 0.64, minHeight: 380, maxHeight: 520, hint: '' });
