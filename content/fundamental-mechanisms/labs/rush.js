/* ═══════════════════════════ Lesson 12: Engine Rush ═══════════════════════════
   A quick-fire round across all four engines (content/shared/rush.js): 12 cards, 15 seconds each. */
/* (content/shared/rush.js, DTRush, is pulled in by ../labs.js just before this file) */
Sim.register('fm-rush-lab', function (stage) {
  'use strict';
  DTRush(stage, [
    // the Golden Rule
    ['CH₃MgBr meets HCHO.', 'Which atom attacks?', ['the CH₃ carbon', 'magnesium', 'the carbonyl oxygen'], 'C (2.5) is more electronegative than Mg (1.2): the C–Mg electrons sit on carbon.'],
    ['NH₃ meets BF₃.', 'Which is the electrophile?', ['BF₃', 'NH₃', 'neither'], 'Boron has six electrons and an empty orbital.'],
    ['Cyanide adds to benzaldehyde.', 'Which atom of CN⁻ attacks?', ['carbon', 'nitrogen', 'either, equally'], 'The charge is on carbon, and a C–C bond is the prize. The product is a cyanohydrin.'],
    ['An ester in aqueous acid.', 'What does H⁺ attach to first?', ['the C=O oxygen', 'the C–O–C oxygen', 'the carbonyl carbon'], 'Protonating the C=O oxygen makes the carbon more δ+. The other O’s lone pair is busy in resonance.'],
    ['OH⁻ meets CHCl₃.', 'What does OH⁻ do first?', ['takes the H', 'attacks the carbon', 'takes a Cl'], 'Three Cl make that H acidic. Acid–base first, then ⁻CCl₃ loses Cl⁻ to give :CCl₂.'],
    // Engine 1
    ['The carbonyl carbon carries –H and –CH₃.', 'Addition or substitution?', ['addition', 'substitution', 'neither'], 'H⁻ and CH₃⁻ cannot leave: the O⁻ just picks up H⁺.'],
    ['The carbonyl carbon carries –Cl.', 'What happens after the attack?', ['C=O re-forms, Cl⁻ leaves', 'O⁻ takes H⁺ and stops', 'nothing'], 'Cl⁻ is a superb leaving group: acyl substitution.'],
    ['Acyl chloride, anhydride, ester, amide.', 'Most reactive?', ['acyl chloride', 'ester', 'amide'], 'Cl gives the C=O carbon the least back-donation and is the best leaving group.'],
    ['Ethyl ethanoate + excess CH₃MgBr, then H₃O⁺.', 'Product?', ['(CH₃)₃COH', 'CH₃COCH₃', 'CH₃CH₂OH'], 'First lap gives acetone, a better target than the ester, so a second Grignard adds.'],
    ['Methanal + CH₃MgBr, then H₃O⁺.', 'Product?', ['ethanol', 'propan-2-ol', 'methanol'], 'Methanal gives a 1° alcohol with one more carbon.'],
    ['CH₃COOH + CH₃MgBr.', 'What happens?', ['CH₄ forms; the Grignard is destroyed', 'a tertiary alcohol forms', 'acetone forms'], 'Acid–base beats any attack: the acidic O–H kills the Grignard.'],
    ['Saponification of an ester with NaOH.', 'Why does it go to completion?', ['the acid is deprotonated', 'the ester is reduced', 'water is removed'], 'The carboxylate formed can no longer be attacked: an acid–base lock.'],
    ['Ethanal + NH₂OH.', 'Overall change?', ['C=O becomes C=N', 'C=O becomes C–NH₂', 'C=O becomes CH₂'], 'Addition, then loss of water: an oxime.'],
    ['HCHO, CH₃CHO, CH₃COCH₃, C₆H₅COCH₃.', 'Least reactive to HCN?', ['C₆H₅COCH₃', 'CH₃CHO', 'HCHO'], 'Bulky groups and the ring’s electron donation make it the poorest target.'],
    ['Chloral, CCl₃CHO, in water.', 'Why is its hydrate stable?', ['three Cl make the C=O very δ+', 'it has no α-H', 'it forms a ring'], 'An electron-poor carbonyl happily keeps the added water as a gem-diol.'],
    // Engine 2
    ['Why is an α-H of acetone acidic (pKa ≈ 19–20)?', 'Because the anion…', ['spreads its charge onto O', 'is aromatic', 'has an empty orbital'], 'The enolate shares its charge between carbon and oxygen.'],
    ['Benzaldehyde + concentrated NaOH.', 'Which reaction?', ['Cannizzaro', 'aldol', 'none'], 'No α-H, so no enolate: a hydride transfer instead.'],
    ['Cannizzaro reaction.', 'Slowest step?', ['hydride transfer', 'OH⁻ attack', 'proton transfer'], 'The C–H bond breaks as H⁻ moves to the second aldehyde.'],
    ['HCHO + C₆H₅CHO + conc. NaOH.', 'Which one is oxidised?', ['HCHO', 'C₆H₅CHO', 'both equally'], 'Methanal is the most reactive target: OH⁻ attacks it, so it becomes formate.'],
    ['Ethanal + dilute NaOH, warm.', 'Final product after heating?', ['but-2-enal', 'ethanol', 'ethanoic acid'], 'Aldol addition, then loss of water.'],
    ['Hexane-2,5-dione + base.', 'Ring size formed?', ['5', '6', '3'], 'C1 attacks C5: five atoms in the ring. Product: 3-methylcyclopent-2-enone.'],
    ['Heptane-2,6-dione + base.', 'Ring size formed?', ['6', '5', '7'], 'C1 attacks C6: a six-membered ring, 3-methylcyclohex-2-enone.'],
    ['6-Oxoheptanal + base.', 'Which C=O is attacked?', ['the aldehyde', 'the ketone', 'both, equally'], 'Both closures give 5-rings; the aldehyde is the better target: 1-acetylcyclopentene.'],
    ['CH₃COCH₂COOH, warmed.', 'CO₂ lost?', ['1', '0', '2'], 'A β-keto acid: a six-membered ring lets CO₂ go, giving acetone.'],
    ['CH₃COCH₂CH₂COOH, warmed.', 'CO₂ lost?', ['0', '1', '2'], 'The C=O is too far away: no six-membered ring.'],
    ['HOOC–CH₂–COOH, heated.', 'Product?', ['CH₃COOH + CO₂', 'CH₄ + 2CO₂', 'no change'], 'One COOH leaves; the one left has no second C=O beside it.'],
    ['CH₃COCH₃ + I₂ + NaOH.', 'Yellow precipitate?', ['CHI₃', 'CH₃I', 'NaI'], 'Three iodinations, then ⁻CI₃ leaves: iodoform.'],
    // Engine 3
    ['Primary amine + CHCl₃ + alcoholic KOH.', 'Product?', ['an isocyanide', 'a nitrile', 'an amide'], 'The carbylamine test: two N–H bonds are needed.'],
    ['Secondary amine + C₆H₅SO₂Cl, then KOH.', 'Observation?', ['solid, insoluble in KOH', 'solid that dissolves', 'no reaction'], 'The sulphonamide has no N–H to lose.'],
    ['Aniline + NaNO₂/HCl at 0–5 °C, then β-naphthol.', 'Observation?', ['orange-red dye', 'N₂ bubbles', 'yellow oil'], 'The aromatic diazonium salt survives and couples.'],
    ['Ethylamine + NaNO₂/HCl, cold.', 'Observation?', ['N₂ bubbles', 'orange dye', 'yellow oil'], 'Aliphatic diazonium ions fall apart at once.'],
    ['Diethylamine + HNO₂.', 'Product?', ['a yellow N-nitrosamine', 'an alcohol + N₂', 'a diazonium salt'], 'One N–H is replaced: R₂N–N=O.'],
    ['Aniline + AlCl₃.', 'What forms?', ['a salt at nitrogen', 'a ring-alkylated product', 'nothing'], 'N’s lone pair fills Al’s empty orbital. The ring is shut down for Friedel–Crafts.'],
    ['Nitration of aniline (conc. HNO₃/H₂SO₄).', 'Why so much meta product?', ['anilinium ion forms', 'NH₂ is meta-directing', 'steric hindrance'], 'In strong acid, –NH₃⁺ is meta-directing (about 47% meta).'],
    ['Aniline, benzylamine, acetanilide, p-nitroaniline.', 'Most basic?', ['benzylamine', 'aniline', 'acetanilide'], 'Its lone pair is not shared with the ring (there is a CH₂ in between).'],
    ['Gabriel synthesis.', 'Can it make aniline?', ['no', 'yes', 'only with heat'], 'Aryl halides do not undergo nucleophilic substitution with the phthalimide anion.'],
    ['CH₃CONH₂ + Br₂ + NaOH.', 'Product?', ['CH₃NH₂', 'CH₃CH₂NH₂', 'CH₃CN'], 'Hofmann bromamide: one carbon fewer.'],
    ['Benzenediazonium chloride + H₃PO₂.', 'Product?', ['benzene', 'phenol', 'chlorobenzene'], 'H₃PO₂ replaces –N₂⁺ with H.'],
    // Engine 4
    ['ClCH₂COOH vs CH₃COOH.', 'Stronger acid?', ['ClCH₂COOH', 'CH₃COOH', 'equal'], 'Cl pulls (−I) and spreads the charge on the anion: pKa 2.86 vs 4.76.'],
    ['2-, 3- and 4-chlorobutanoic acid.', 'Strongest?', ['2-chloro', '3-chloro', '4-chloro'], 'The −I effect fades fast with distance.'],
    ['Phenol (pKa 10) and NaHCO₃.', 'Fizz?', ['no', 'yes', 'only when warm'], 'Only acids stronger than H₂CO₃ (pKa 6.35) release CO₂.'],
    ['Aqueous basicity of the methylamines.', 'Order?', ['2° > 1° > 3°', '3° > 2° > 1°', '1° > 2° > 3°'], 'Inductive push vs solvation of the ion: (CH₃)₂NH wins.'],
    ['CF₃COOH, CH₃COOH, HCOOH.', 'Order of acid strength?', ['CF₃COOH > HCOOH > CH₃COOH', 'HCOOH > CF₃COOH > CH₃COOH', 'CH₃COOH > HCOOH > CF₃COOH'], 'pKa 0.23, 3.75, 4.76.'],
    ['o-, m- and p-nitrobenzoic acid.', 'Strongest?', ['ortho', 'meta', 'para'], 'The ortho effect: o > p > m > benzoic.'],
  ], { key: 'fm-rush', title: 'Engine Rush', round: 12, time: 15 });
}, { unitsWide: 10, aspect: 0.58, minHeight: 320, maxHeight: 440, hint: '' });
