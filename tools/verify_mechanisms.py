#!/usr/bin/env python3
"""
Re-derive the answers to every question of Fundamental Mechanisms (content/fundamental-mechanisms) for
tools/verify_answers.py, which calls table() and runs each check against the lesson's own key and options.

    python3 tools/verify_mechanisms.py          # this chapter only

The chapter teaches that products can be worked out rather than remembered, so the checks work them out too:

  · Product questions. The reactants are written as SMILES and pushed through the chapter's engines, written here as
    RDKit reaction rules: Grignard, hydride and cyanide addition, condensation with H2N–Z, acetals, hydrolysis with
    the gem-diol collapse, acyl substitution (ester + Grignard, Fischer esterification with an 18O label, Kolbe and
    acetylation), aldol addition and condensation, the intramolecular aldol with the five/six-ring rule, haloform, HVZ,
    decarboxylation by the β-carbonyl rule, Cannizzaro, Hofmann, nitrile reduction, carbylamine, diazonium
    replacement and azo coupling. Every option is given as SMILES too; where the option prints a formula (its \\ce{}),
    that formula must have the same atoms as the SMILES, so a mistyped option can't hide. Exactly one option may match
    the computed product, and it must be the keyed one.
  · Counting questions (α-hydrogens, aldol steps, CO2 lost, nitrogens, Grignard equivalents, ring size, mass change)
    are counted on the molecule graph.
  · Order questions use the NCERT pKa and pKb tables (and a few standard literature values, marked); the keyed option
    must list the compounds in the computed order and no other option may.
  · Attacker / target questions classify species by formal charge, lone pairs, π bonds and empty orbitals, or by
    Pauling electronegativity balance.
  · Conceptual questions (why…, which statement…) carry the reason as a note, and the keyed option must contain the
    phrase that states that reason, so the key can't drift if the options are reordered or rewritten.
Needs RDKit (pip install rdkit). Exit code 1 on any mismatch.
"""
import html
import os
import re
import sys

from rdkit import Chem, RDLogger
from rdkit.Chem import AllChem

RDLogger.DisableLog('rdApp.*')
CID = 'fundamental-mechanisms'


# ───────────────────────────── molecules ─────────────────────────────

def mol(smi):
    m = Chem.MolFromSmiles(smi)
    if m is None:
        raise ValueError('bad SMILES ' + smi)
    return m


def key(smi):
    """Canonical key for a molecule or a mixture ('.'-separated), fragment order ignored."""
    if smi is None:
        return None
    frags = sorted(Chem.MolToSmiles(mol(f)) for f in smi.split('.'))
    return '.'.join(frags)


def counts(smi):
    """Element counts of a SMILES (implicit hydrogens included, isotopes and charges ignored)."""
    out = {}
    for f in smi.split('.'):
        m = Chem.AddHs(mol(f))
        for at in m.GetAtoms():
            out[at.GetSymbol()] = out.get(at.GetSymbol(), 0) + 1
    return out


TWO = {'Cl', 'Br', 'Na', 'Mg', 'Al', 'Li', 'Si', 'Ba', 'Sn', 'Cr', 'Cu', 'Pd'}
ABBR = (('Me', 'CH3'), ('Et', 'C2H5'), ('Ph', 'C6H5'))


def ce_counts(src):
    """Element counts of a condensed formula as printed in \\ce{} (CH3CH(OH)COOH, (CH3)2C=NOH, 4-CH3C6H4NC…)."""
    s = src
    s = re.sub(r'\^\{\d+\}', '', s)                      # isotope labels: ^{18}O
    s = re.sub(r'(^|\s)\d+-', r'\1', s)                  # locants: 4-CH3C6H4…
    for a, b in ABBR:
        s = s.replace(a, b)
    s = re.sub(r'\^\{?[+\-−]\}?', '', s)
    s = re.sub(r'[+\-−=#~\s]', '', s)                    # charges and bond signs
    pos = 0

    def group():
        nonlocal pos
        tot = {}
        while pos < len(s) and s[pos] != ')':
            if s[pos] == '(':
                pos += 1
                inner = group()
                pos += 1                                 # ')'
                n = num()
                for k, v in inner.items():
                    tot[k] = tot.get(k, 0) + v * n
            elif s[pos].isupper():
                sym = s[pos]
                if pos + 1 < len(s) and s[pos + 1].islower() and s[pos:pos + 2] in TWO:
                    sym = s[pos:pos + 2]
                pos += len(sym)
                tot[sym] = tot.get(sym, 0) + num()
            else:
                raise ValueError('cannot read %r in %r' % (s[pos], src))
        return tot

    def num():
        nonlocal pos
        m = re.match(r'\d+', s[pos:])
        if not m:
            return 1
        pos += len(m.group())
        return int(m.group())

    return group()


def ce_of(option):
    """All \\ce{} formulas printed in an option, added up (None if it prints none)."""
    blocks = re.findall(r'\\ce\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}', option)
    if not blocks:
        return None
    tot = {}
    for b in blocks:
        for k, v in ce_counts(b).items():
            tot[k] = tot.get(k, 0) + v
    return tot


# ───────────────────────────── engines (reaction rules) ─────────────────────────────

def run(smarts, *smis):
    """Every product (first product template) of a reaction rule, as canonical SMILES."""
    rxn = AllChem.ReactionFromSmarts(smarts)
    out = set()
    for ps in rxn.RunReactants(tuple(mol(s) for s in smis)):
        p = Chem.Mol(ps[0])
        try:
            Chem.SanitizeMol(p)
        except Exception:
            continue
        out.add(Chem.MolToSmiles(p))
    return out


def one(smarts, *smis):
    out = run(smarts, *smis)
    if len(out) != 1:
        raise ValueError('expected one product from %s on %s, got %r' % (smarts, smis, out))
    return out.pop()


CO = '[CX3;!$(C-[O,N,Cl,Br]):1]=[O:2]'                         # aldehyde / ketone / CO2 carbonyl: no leaving group
GRIGNARD = CO + '.[Mg]-[#6:3]>>[C:1](-[#6:3])-[O:2]'          # Engine 1, addition
HYDRIDE = CO + '>>[C:1]-[O:2]'
CYANIDE = CO + '>>[C:1](C#N)-[O:2]'
CONDENSE = CO + '.[NX3;H2;!$(N-C=O):3]>>[C:1]=[N:3]'           # H2N–Z: addition, then the push-back
ACETAL_MEOH = CO + '>>[C:1](OC)OC'
NITRILE_HYDROLYSIS = '[#6:1]-[C:2]#N>>[#6:1]-[C:2](=O)O'
NITRILE_REDUCTION = '[#6:1]-[C:2]#[N:3]>>[#6:1]-[C:2]-[N:3]'
CL_TO_OH = '[CX4:1]-Cl>>[C:1]-O'
ACYL_CL_TO_ACID = '[C:1](=[O:2])-Cl>>[C:1](=[O:2])-O'
GEM_DIOL = '[C:1](-[OH])-[OH]>>[C:1]=O'
ESTER_GRIGNARD_LAP1 = '[C:1](=[O:2])-[O:3]-[#6:4].[Mg]-[#6:5]>>[C:1](=[O:2])-[#6:5]'
FISCHER = '[C:1](=[O:2])-[OH].[OH:3]-[CX4:4]>>[C:1](=[O:2])-[O:3]-[C:4]'
KOLBE = '[OH:1]-[c:2]:[cH:3]>>[OH:1]-[c:2]:[c:3]-C(=O)O'      # phenoxide ring attacks CO2 at ortho
ACETYLATE_PHENOL = '[OH:1]-[c:2]>>CC(=O)-[O:1]-[c:2]'
ACETYLATE_N = '[NX3;!H0;!$(N-C=O):1]>>[N:1]-C(C)=O'
ACYL_SUB_AMINE = '[C:1](=[O:2])-Cl.[NX3;!H0;!$(N-C=O):3]>>[C:1](=[O:2])-[N:3]'
ALDOL = ('[CX4;!H0:1]-[CX3;!$(C-[O,N,Cl]):2]=[O:3].[CX3;!$(C-[O,N,Cl]):4]=[O:5]'
         '>>[C:4](-[O:5])-[C:1]-[C:2]=[O:3]')                  # Engine 2 attacker, Engine 1 target
DEHYDRATE = '[C:1](-[OH])-[C;!H0:2]-[C:3]=[O:4]>>[C:1]=[C:2]-[C:3]=[O:4]'
HALOFORM = '[CH3]-[C:1](=[O:2])-[#6:3]>>[O-]-[C:1](=[O:2])-[#6:3]'
HVZ = '[CX4;!H0:1]-[C:2](=[O:3])-[OH:4]>>Br-[C:1]-[C:2](=[O:3])-[O:4]'
DECARBOX = '[CX3:1](=O)-[CX4:2]-[CX3:3](=[O:4])-[OH:5]>>[C:1](=O)-[C:2]'    # a C=O next door soaks up the pair
SODA_LIME = '[#6:1]-C(=O)-[O-,OH]>>[#6:1]'
AMIDE_FROM_ACID = '[C:1](=[O:2])-[OH]>>[C:1](=[O:2])-N'
HOFMANN = '[#6:1]-C(=O)-[NH2]>>[#6:1]-N'
CARBYLAMINE = '[#6:1]-[NX3;H2;!$(N-C=O)]>>[#6:1]-[N+]#[C-]'
SN_CYANIDE = '[CX4:1]-Br>>[C:1]-C#N'
SN_AMMONIA = '[CX4:1]-Br>>[C:1]-N'
DIAZOTISE = '[c:1]-[NH2]>>[c:1]-[N+]#N'
REPLACE = {                                                    # what takes N2's place
    'CuCl/HCl': '[c:1]-[N+]#N>>[c:1]-Cl', 'Cu/HCl': '[c:1]-[N+]#N>>[c:1]-Cl', 'CuBr/HBr': '[c:1]-[N+]#N>>[c:1]-Br',
    'CuCN/KCN': '[c:1]-[N+]#N>>[c:1]-C#N', 'KI': '[c:1]-[N+]#N>>[c:1]-I', 'H2O': '[c:1]-[N+]#N>>[c:1]-O',
    'H3PO2': '[c:1]-[N+]#N>>[c:1]',
}
COUPLE = {                                                     # para to the activating group
    'phenol': '[c:1]-[N+]#N.[OH:2]-[c:3]1:[c:4]:[c:5]:[cH:6]:[c:7]:[c:8]:1>>[c:1]-N=N-[c:6]1:[c:5]:[c:4]:[c:3](-[OH:2]):[c:8]:[c:7]:1',
    'aniline': '[c:1]-[N+]#N.[NH2:2]-[c:3]1:[c:4]:[c:5]:[cH:6]:[c:7]:[c:8]:1>>[c:1]-N=N-[c:6]1:[c:5]:[c:4]:[c:3](-[NH2:2]):[c:8]:[c:7]:1',
}
BROMINE_WATER = '[NH2:1]-[c:2]1:[cH:3]:[c:4]:[cH:5]:[c:6]:[cH:7]:1>>[NH2:1]-[c:2]1:[c:3](Br):[c:4]:[c:5](Br):[c:6]:[c:7]:1Br'


def repeat(smarts, smi):
    """Apply a rule until it no longer matches; return (final, number of times)."""
    n = 0
    while True:
        out = run(smarts, smi)
        if not out:
            return smi, n
        smi = sorted(out)[0]
        n += 1


def hydrolyse(smi):
    """Aqueous KOH: every C–Cl becomes C–OH, then two –OH on one carbon collapse to C=O (Lesson 3)."""
    s = smi
    for rule in (ACYL_CL_TO_ACID, CL_TO_OH):
        s, _ = repeat(rule, s)
    s, _ = repeat(GEM_DIOL, s)
    return Chem.MolToSmiles(mol(s))


def aldol_products(a, b):
    return run(ALDOL, a, b)


def has_alpha_h(smi):
    return mol(smi).HasSubstructMatch(Chem.MolFromSmarts('[CX4;!H0]-[CX3;!$(C-[O,N,Cl])]=O'))


def alpha_h(smi):
    m = mol(smi)
    alpha = {t[0] for t in m.GetSubstructMatches(Chem.MolFromSmarts('[CX4;!H0]-[CX3]=O'))}
    return sum(m.GetAtomWithIdx(i).GetTotalNumHs() for i in alpha)


def intramolecular_aldol(smi):
    """Every (α-carbon → other carbonyl carbon) closure, with ring size; the winner by the 5/6 rule, aldehyde
    target as tie-breaker; and the condensed product (C=C between the attacking α-carbon and the old C=O carbon)."""
    m = mol(smi)
    carbonyls = [t[0] for t in m.GetSubstructMatches(Chem.MolFromSmarts('[CX3;!$(C-[O,N])]=O'))]
    options = []
    for c1 in carbonyls:
        for nb in m.GetAtomWithIdx(c1).GetNeighbors():
            if nb.GetSymbol() != 'C' or nb.GetHybridization() != Chem.HybridizationType.SP3 or nb.GetTotalNumHs() == 0:
                continue
            for c2 in carbonyls:
                if c2 == c1:
                    continue
                ring = len(Chem.GetShortestPath(m, nb.GetIdx(), c2))
                options.append((nb.GetIdx(), c2, ring, m.GetAtomWithIdx(c2).GetTotalNumHs() == 1))
    good = [o for o in options if o[2] in (5, 6)]
    if not good:
        return options, None, None
    good.sort(key=lambda o: (not o[3], o[2] != 6 and o[2] != 5))
    best = good[0] if len({o[3] for o in good}) > 1 or len(good) == 1 else sorted(good, key=lambda o: -o[3])[0]
    a, c, _, _ = best
    rw = Chem.RWMol(m)
    o = [n.GetIdx() for n in rw.GetAtomWithIdx(c).GetNeighbors() if n.GetSymbol() == 'O'][0]
    rw.AddBond(a, c, Chem.BondType.DOUBLE)
    rw.RemoveAtom(o)
    p = rw.GetMol()
    Chem.SanitizeMol(p)
    return options, best, Chem.MolToSmiles(p)


def gentle_co2(smi):
    return repeat(DECARBOX, smi)


def cannizzaro_ok(smi):
    """An aldehyde (an H on the C=O carbon to hand over) with no α-hydrogen."""
    m = mol(smi)
    ald = m.HasSubstructMatch(Chem.MolFromSmarts('[CX3;H1,H2;!$(C-[O,N])]=O'))
    return ald and not has_alpha_h(smi)


# ───────────────────────────── attacker / target ─────────────────────────────

EN = {'H': 2.20, 'B': 2.04, 'C': 2.55, 'N': 3.04, 'O': 3.44, 'F': 3.98, 'Na': 0.93, 'Mg': 1.31, 'Al': 1.61,
      'S': 2.58, 'Cl': 3.16, 'Br': 2.96, 'I': 2.66, 'Li': 0.98}


def richness(smi):
    """Pauling-electronegativity balance of each atom: Σ (EN(atom) − EN(neighbour)) × bond order. Positive = rich."""
    m = mol(smi)
    out = {}
    for at in m.GetAtoms():
        v = at.GetTotalNumHs() * (EN[at.GetSymbol()] - EN['H'])
        for b in at.GetBonds():
            nb = b.GetOtherAtom(at)
            v += (EN[at.GetSymbol()] - EN[nb.GetSymbol()]) * b.GetBondTypeAsDouble()
        out[at.GetIdx()] = v
    return m, out


def role(smi):
    """'target' for a positive charge or an empty orbital (three-coordinate B or Al); 'attacker' for a negative charge,
    a lone pair on neutral N, O, S or a halide, a C=C, or a C–metal bond."""
    m = mol(smi)
    for at in m.GetAtoms():
        if at.GetFormalCharge() > 0:
            return 'target'
        if at.GetSymbol() in ('B', 'Al') and at.GetDegree() == 3 and at.GetFormalCharge() == 0:
            return 'target'
    for at in m.GetAtoms():
        if at.GetFormalCharge() < 0:
            return 'attacker'
        if at.GetSymbol() in ('N', 'O', 'S') and at.GetFormalCharge() == 0:
            return 'attacker'
    if m.HasSubstructMatch(Chem.MolFromSmarts('C=C')) or m.HasSubstructMatch(Chem.MolFromSmarts('[#6]-[Mg,Li]')):
        return 'attacker'
    return None


# ───────────────────────────── data ─────────────────────────────

# pKa (water). NCERT Class 12 tables unless marked; [lit] = standard literature value.
PKA = {
    'CH3COOH': 4.76, 'CH3CH2COOH': 4.88, 'HCOOH': 3.75, 'ClCH2COOH': 2.86, 'FCH2COOH': 2.66,
    'BrCH2COOH': 2.90, 'Cl2CHCOOH': 1.26, 'Cl3CCOOH': 0.64, 'CF3COOH': 0.23,
    'CH3CH2CH(Cl)CO2H': 2.86, 'CH3CH(Cl)CH2COOH': 4.05, 'ClCH2CH2CH2COOH': 4.52, 'CH3CH2CH2COOH': 4.82,
    'Me2CHCOOH': 4.86,                                    # [lit] 2-methylpropanoic acid
    'MeOCH2COOH': 3.53,                                   # [lit] methoxyethanoic acid
    'C6H5COOH': 4.19, 'o-NO2C6H4COOH': 2.17, 'm-NO2C6H4COOH': 3.45, 'p-NO2C6H4COOH': 3.41,   # [lit] nitrobenzoic
    'phenol': 10.0, 'p-cresol': 10.2, 'o-nitrophenol': 7.2, 'm-nitrophenol': 8.3, 'p-nitrophenol': 7.1,
    '2,4-dinitrophenol': 4.1, 'picric acid': 0.4, 'ethanol': 15.9, 'water': 15.7, 'H2CO3': 6.35,
    'HCl': -7, 'NH3': 38,                                 # [lit] the leaving groups' acids (Lesson 4)
}
PKA_CH = {'CC': 50, 'CC(C)=O': 19.3, 'CC(=O)CC(C)=O': 9.0, 'CCOC(C)=O': 25}     # [lit] C–H acidity
# pKb (water). NCERT Class 12 Table 9.4 unless marked.
PKB = {
    'NH3': 4.75, 'CH3NH2': 3.38, '(CH3)2NH': 3.27, '(CH3)3N': 4.22, 'C2H5NH2': 3.29, '(C2H5)2NH': 3.00,
    '(C2H5)3N': 3.25, 'C6H5NH2': 9.38, 'C6H5CH2NH2': 4.70, 'cyclohexylamine': 3.36,      # [lit] cyclohexylamine
    'acetanilide': 13.6, 'p-nitroaniline': 13.0,                                           # [lit]
}
PKAH = {'aniline': 4.63, 'acetanilide': 0.4, 'phenol': -6.7, 'phenyl ethanoate': -6.0}     # [lit] conjugate acids


# ───────────────────────────── check helpers ─────────────────────────────

def letter(i):
    return chr(65 + i)


def structures(computed, specs, formula=True):
    """Single-correct structure check. specs[i] is option i's SMILES (None for 'no single structure'). The computed
    product must match exactly one option, the keyed one; printed formulas must agree with the SMILES."""
    want = key(computed)

    def check(a, opts):
        if len(specs) != len(opts):
            return 'check lists %d options, lesson has %d' % (len(specs), len(opts))
        for i, (s, o) in enumerate(zip(specs, opts)):
            if s is None or not formula:
                continue
            printed = ce_of(o)
            if printed is not None and printed != counts(s):
                return 'option %s prints %r but its structure is %r' % (letter(i), printed, counts(s))
        hits = [i for i, s in enumerate(specs) if s is not None and key(s) == want]
        if [letter(i) for i in hits] != [a.get('answer')]:
            return 'computed %s matches option(s) %s, key is %s' % (want, ''.join(letter(i) for i in hits) or 'none', a.get('answer'))
        return None
    return check


def which(flags, kind='single'):
    """flags[i] is True for each option the rule picks out."""
    def check(a, opts):
        if len(flags) != len(opts):
            return 'check lists %d options, lesson has %d' % (len(flags), len(opts))
        got = ','.join(letter(i) for i, f in enumerate(flags) if f)
        if kind == 'single' and got.count(',') != 0:
            return 'the rule picks %s, not a single option' % got
        if set(got.split(',')) != set(a.get('answer', '').split(',')):
            return 'worked out %s, key is %s' % (got or 'none', a.get('answer'))
        return None
    return check


def phrase(text, why):
    """Conceptual question: the keyed option (and only it) must contain `text`, which states the reason `why`."""
    def check(a, opts):
        hits = [i for i, o in enumerate(opts) if text in html.unescape(o)]
        if [letter(i) for i in hits] != [a.get('answer')]:
            return 'reason %r (%s) is in option(s) %s, key is %s' % (text, why, ''.join(letter(i) for i in hits) or 'none', a.get('answer'))
        return None
    return check


def number(val):
    def check(a, opts):
        if a.get('type') not in ('integer', 'numeric'):
            return 'expected a numeric question'
        if abs(float(a['answer']) - val) > float(a.get('tol', '0') or 0) + 1e-9:
            return 'key %s, worked out %s' % (a['answer'], val)
        return None
    return check


def reveal(text, why):
    """Self-marked question: its stated answer must contain the worked-out result."""
    def check(a, opts):
        if a.get('type') != 'reveal':
            return 'expected a reveal question'
        if text not in a.get('answer', ''):
            return 'answer %r does not state %r (%s)' % (a.get('answer'), text, why)
        return None
    return check


def order(values, names, rel):
    """Order question. `values` is the quantity the question ranks (reactivity, basic strength, acid strength…); names
    maps each option token to a key of `values`; each option is a chain joined by rel, read as written: 'a > b > c'
    means a has the most, 'a < b < c' the least. The keyed option must be the one chain that holds, and only it."""
    def check(a, opts):
        good = []
        for i, o in enumerate(opts):
            txt = re.sub(r'\\ce\{([^{}]*)\}', r'\1', html.unescape(o)).replace('$', '')
            toks = [t.strip() for t in txt.split(rel)]
            if any(t not in names for t in toks):
                return 'option %s: cannot read %r' % (letter(i), toks)
            vs = [values[names[t]] for t in toks]
            if all((x > y) if rel == '>' else (x < y) for x, y in zip(vs, vs[1:])):
                good.append(letter(i))
        if good != [a.get('answer')]:
            return 'computed order matches option(s) %s, key is %s' % (''.join(good) or 'none', a.get('answer'))
        return None
    return check


# ───────────────────────────── the questions ─────────────────────────────

def table():
    T = {}
    # ── Lesson 1 · the Golden Rule ──
    m, r = richness('C[Mg]Br')
    top = m.GetAtomWithIdx(max(r, key=r.get)).GetSymbol()
    T['1.1'] = phrase('carbon of the methyl' if top == 'C' else '??', 'C–Mg electrons sit on carbon (EN 2.55 vs 1.31)')
    T['1.2'] = phrase('starts at a pair of electrons', 'arrows track electron pairs')
    T['1.3'] = phrase('removes the proton of the –COOH', 'O–H pKa 4.76 ≪ C–H; proton transfer between O atoms is fastest')
    wet = one('[#6:1]-[Mg]>>[#6:1]', 'C[Mg]Br')                        # the carbon takes water's proton
    T['1.4'] = structures(wet, ['CO', 'CO[Mg]Br', 'CC', 'C'])
    T['1.5'] = which([role(s) == 'target' for s in ('[OH3+]', 'Cl[Al](Cl)Cl', 'CN', 'O=[N+]=O')], 'multi')
    T['1.6'] = number(sum(role(s) == 'attacker' for s in ('C[O-]', 'N', 'FB(F)F', 'O', '[CH3+]', 'CC=C', 'Cl[Al](Cl)Cl', '[I-]')))
    T['1.7'] = which([role(s) != 'attacker' for s in ('N', 'O', 'FB(F)F', '[C-]#N')])
    T['1.8'] = reveal('attacks boron' if (role('N'), role('FB(F)F')) == ('attacker', 'target') else '??', 'N lone pair → empty B orbital')

    # ── Lesson 2 · addition ──
    def hcn_rank(s):                                       # fewer groups and no aryl groups = faster (crowding, electron supply)
        mm = mol(s)
        c = mm.GetSubstructMatch(Chem.MolFromSmarts('[CX3]=O'))[0]
        nbs = [n for n in mm.GetAtomWithIdx(c).GetNeighbors() if n.GetSymbol() == 'C']
        return (sum(n.GetIsAromatic() for n in nbs), len(nbs))
    stem = {'A': 'C=O', 'B': 'CC(C)=O', 'C': 'CC(=O)c1ccccc1', 'D': 'O=C(c1ccccc1)c1ccccc1'}
    slow_to_fast = ' < '.join(sorted(stem, key=lambda k: hcn_rank(stem[k]), reverse=True))
    T['2.1'] = lambda a, o: None if html.unescape(o[ord(a['answer']) - 65]).strip() == slow_to_fast and \
        sum(html.unescape(x).strip() == slow_to_fast for x in o) == 1 else 'worked out %s' % slow_to_fast
    T['2.2'] = structures(one(GRIGNARD, 'CC(C)=O', 'CC[Mg]Br'), ['CCC(C)(C)O', 'CCC(O)CC', 'CCCC(C)O', 'CC(C)C(C)O'])

    def roads(target):
        mm = mol(target)
        c = mm.GetSubstructMatch(Chem.MolFromSmarts('[CX4]-[OH]'))[0]
        groups = set()
        for nb in mm.GetAtomWithIdx(c).GetNeighbors():
            if nb.GetSymbol() != 'C':
                continue
            rw = Chem.RWMol(mm)
            rw.RemoveBond(c, nb.GetIdx())
            frags = Chem.GetMolFrags(rw.GetMol(), asMols=False)
            frag = [f for f in frags if nb.GetIdx() in f][0]
            groups.add(Chem.MolFragmentToSmiles(mm, frag))
        return len(groups)
    T['2.3'] = number(roads('CCC(C)(C)O'))

    def degree(alcohol):
        mm = mol(alcohol)
        c = mm.GetSubstructMatch(Chem.MolFromSmarts('[CX4]-[OH]'))[0]
        return sum(n.GetSymbol() == 'C' for n in mm.GetAtomWithIdx(c).GetNeighbors())
    T['2.4'] = which([degree(one(GRIGNARD, s, 'CC[Mg]Br')) == 1 for s in ('C=O', 'CC=O', 'CC(C)=O', 'O=Cc1ccccc1')])
    T['2.5'] = structures(one(HYDRIDE, 'C=CC=O'), ['CCCO', 'C=CCO', 'CCC=O', 'OCCCO'])
    T['2.6'] = phrase('Sulphur, because its larger', 'S is less electronegative than O: its lone pair is more available')
    T['2.7'] = structures(one(NITRILE_HYDROLYSIS, one(CYANIDE, 'CC=O')), ['CCC(=O)O', 'CC(=O)O', 'CC(O)C(=O)O', 'OCCC(=O)O'])
    T['2.8'] = reveal('Propanal' if hcn_rank('CCC=O') < hcn_rank('O=Cc1ccccc1') else '??', 'an aryl group slows attack')

    # ── Lesson 3 · condensation, gem-diols, acetals ──
    T['3.1'] = which([key(hydrolyse(s)) == key('CC=O') for s in ('CC(=O)Cl', 'CCCl', 'ClCCCl', 'CC(Cl)Cl')])
    T['3.2'] = structures(one(CONDENSE, 'CC(C)=O', 'NO'), ['CC(C)(O)NO', 'CC(C)NO', 'CC(C)=N', 'CC(C)=NO'])
    T['3.3'] = phrase('protonates the nitrogen of hydroxylamine', 'no lone pair, no attack')
    T['3.4'] = structures(one(ACETAL_MEOH, 'CC=O'), ['CC(OC)OC', 'CC(O)OC', 'COC(C)=O', 'CCOC'])
    T['3.5'] = which([bool(run(CONDENSE, 'O=C1CCCCC1', s)) for s in ('NO', 'NNc1ccccc1', 'CN(C)C', 'NNC(N)=O')], 'multi')
    T['3.6'] = phrase('strongly electron-withdrawing', '–CCl3 makes the C=O carbon very electron-poor')
    T['3.7'] = number(counts(one(CONDENSE, 'CC(C)=O', 'NNc1ccc([N+](=O)[O-])cc1[N+](=O)[O-]'))['N'])
    T['3.8'] = reveal('NH₂ bonded to the other NH' if len(mol('NNC(N)=O').GetSubstructMatches(
        Chem.MolFromSmarts('[NX3;H2;!$(N-C=O)]'))) == 1 else '??', 'only the N not on the C=O has a free lone pair')

    # ── Lesson 4 · acyl substitution ──
    lg_acid = {'P': 'NH3', 'Q': 'HCl', 'R': 'ethanol', 'S': 'CH3COOH'}         # amide, acid chloride, ester, anhydride
    T['4.1'] = order({k: -PKA[v] for k, v in lg_acid.items()}, {k: k for k in lg_acid}, '>')
    T['4.2'] = which([bool(run(FISCHER, s, 'CCO')) for s in ('CO', 'C=O', 'CC(C)=O', 'CC(=O)O')])
    ketone = one(ESTER_GRIGNARD_LAP1, 'CCOC(C)=O', 'C[Mg]Br')
    T['4.3'] = structures(one(GRIGNARD, ketone, 'C[Mg]Br') + '.CCO', ['CC(C)=O.CCO', 'CCC(C)O.CO', 'CC(C)(C)O.CCO', 'CCC(C)(C)O'])
    T['4.4'] = structures(wet, ['CC', 'C', '[H][H]', 'O=C=O'])
    label = one(FISCHER, 'CC(=O)O', 'CC[18OH]')
    T['4.5'] = structures(label, ['CC(=O)[18O]CC', '[18OH2]', None, 'CC(=[18O])OCC'])
    salicylic = one(KOLBE, 'Oc1ccccc1')
    T['4.6'] = structures(one(ACETYLATE_PHENOL, salicylic), ['CC(=O)Oc1ccccc1', salicylic, 'CC(=O)Oc1ccccc1C(=O)O', 'COC(=O)c1ccccc1O'])

    def grignard_equivalents(s):
        mm = mol(s)
        acidic = len(mm.GetSubstructMatches(Chem.MolFromSmarts('[O,N;!H0]')))
        esters = len(mm.GetSubstructMatches(Chem.MolFromSmarts('[CX3](=O)-O-[#6]')))
        carbonyls = len(mm.GetSubstructMatches(Chem.MolFromSmarts('[CX3;!$(C-[O,N])]=O')))
        return acidic + 2 * esters + carbonyls
    T['4.7'] = number(grignard_equivalents('COC(=O)c1ccc(O)cc1'))
    reduces = {'NaBH4': {'aldehyde', 'ketone'}, 'LiAlH4': {'aldehyde', 'ketone', 'ester', 'acid', 'amide', 'nitrile'}}
    T['4.8'] = which([PKA['CH3COOH'] < PKA['ethanol'],             # the acid formed is a stronger acid than ethanol: locked as carboxylate
                      'ester' in reduces['NaBH4'], 'acid' in reduces['LiAlH4'],
                      PKA['NH3'] < PKA['ethanol']], 'multi')        # amide faster only if NH2⁻ left more easily than EtO⁻
    T['4.9'] = reveal('N-Methylbenzamide' if key(one(ACYL_SUB_AMINE, 'O=C(Cl)c1ccccc1', 'CN')) == key('CNC(=O)c1ccccc1') else '??',
                      'acyl substitution; the second amine takes the HCl')

    # ── Lesson 5 · α-hydrogens ──
    T['5.1'] = which([PKA_CH[s] == min(PKA_CH.values()) for s in ('CC', 'CC(C)=O', 'CC(=O)CC(C)=O', 'CCOC(C)=O')])
    iodoform = Chem.MolFromSmarts('[$([CH3]-[CX3;!$(C-[O,N])]=O),$([CH3]-[CX4;!H0]-[OH])]')
    T['5.2'] = which([mol(s).HasSubstructMatch(iodoform) for s in ('CCO', 'CO', 'CC(=O)c1ccccc1', 'CCC(=O)CC')], 'multi')
    T['5.3'] = structures(one(HALOFORM, 'CC(=O)c1ccccc1') + '.[Na+].IC(I)I',
                          ['O=C(CI)c1ccccc1.[Na+].[I-]', '[Na+].[O-]C(=O)c1ccccc1.IC(I)I', 'O=Cc1ccccc1.CI', 'Ic1ccccc1.CC(=O)[O-].[Na+]'])
    T['5.4'] = structures(one(HVZ, 'CCC(=O)O'), ['CC(Br)C(=O)O', 'BrCCC(=O)O', 'CCC(=O)Br', 'CCBr'])
    T['5.5'] = which([not run(HVZ, s) for s in ('CC(=O)O', 'CC(C)C(=O)O', 'OC(=O)Cc1ccccc1', 'CC(C)(C)C(=O)O')])
    T['5.6'] = number(alpha_h('CCC(C)=O'))
    T['5.7'] = reveal('All six' if alpha_h('CC(C)=O') == 6 else '??', 'every H of propanone is α')

    # ── Lesson 6 · aldol ──
    T['6.1'] = structures(one(ALDOL, 'CCC=O', 'CCC=O'),
                          ['CCCC(O)CC=O', 'CCC=C(C)C=O', 'CCC(=O)C(O)CC', 'CCC(O)C(C)C=O'])
    T['6.2'] = which([bool(aldol_products(s, s)) for s in ('C=O', 'O=Cc1ccccc1', 'CC(C)(C)C=O', 'CCCC=O')])
    T['6.3'] = number(len(set().union(*[aldol_products(x, y) for x in ('CC=O', 'CCC=O') for y in ('CC=O', 'CCC=O')])))
    _, _, ring5 = intramolecular_aldol('CC(=O)CCC(C)=O')
    T['6.4'] = structures(ring5, ['CC(=O)C1CC1(C)O', 'CC1=CC(=O)CC1', 'O=C1CCC(=O)CC1', 'CC1=CC(=O)C(C)=CC1=O'])
    _, best6, _ = intramolecular_aldol('CC(=O)CCCC(C)=O')
    T['6.5'] = number(best6[2])
    T['6.6'] = phrase('α to the C=O and therefore acidic', 'E1cB via the enolate; conjugated product')
    cross = [p for p in aldol_products('CC=O', 'O=Cc1ccccc1')]          # enolisable partner attacks the one with no α-H
    T['6.7'] = structures(one(DEHYDRATE, cross[0]), ['CC(O)c1ccccc1', 'CC=CC=O', 'O=CC=Cc1ccccc1', 'CCC(=O)c1ccccc1'])
    _, _, ring6 = intramolecular_aldol('CC(=O)CCCCC=O')
    T['6.8'] = reveal('1-Acetylcyclopentene' if key(ring6) == key('CC(=O)C1=CCCC1') else '??', '5→1 closure onto the aldehyde')

    # ── Lesson 7 · Cannizzaro, CO2 ──
    T['7.1'] = which([cannizzaro_ok(s) for s in ('Oc1ccccc1', 'O=Cc1ccccc1', 'CCCC=O', 'OC(=O)c1ccccc1')])
    T['7.2'] = phrase('transfer of hydride', 'moving H with its pair from C to C is the slow step')
    rank = sorted(['C=O', 'O=Cc1ccccc1'], key=hcn_rank)                  # the better target is attacked by OH⁻ and is oxidised
    oxidised, reduced = rank
    crossed = one('[CX3:1]=[O:2]>>[O-]-[C:1]=[O:2]', oxidised) + '.[Na+].' + one(HYDRIDE, reduced)
    T['7.3'] = structures(crossed, ['[O-]C=O.[Na+].OCc1ccccc1', 'CO.[O-]C(=O)c1ccccc1.[Na+]', None, 'O=CC=Cc1ccccc1'])
    s, n = 'CC=O', 0
    while has_alpha_h(s):
        s = sorted(aldol_products(s, 'C=O'))[0]
        n += 1
    assert cannizzaro_ok(s) and key(one(HYDRIDE, s)) == key('OCC(CO)(CO)CO')
    T['7.4'] = number(n)
    T['7.5'] = which([gentle_co2(s)[1] > 0 for s in ('CCC(=O)O', 'OC(=O)CCC(=O)O', 'OC(=O)CC(=O)O', 'OC(=O)c1ccccc1')])
    T['7.6'] = number(gentle_co2('OC(=O)CC(=O)CC(=O)O')[1])
    T['7.7'] = structures(one(SODA_LIME, 'CCC(=O)[O-]'), ['CCC', 'C=C', 'C', 'CC'])
    T['7.8'] = reveal('glycolate', 'one CHO oxidised, the other reduced, in the same molecule')

    # ── Lesson 8 · amines ──
    primary_amine = Chem.MolFromSmarts('[NX3;H2]-[CX4]')
    opts81 = ['(CH3)2NH', 'CH3NH2', '(CH3)3N', 'C6H5NH2']
    T['8.1'] = which([PKB[x] == min(PKB[y] for y in opts81) for x in opts81])
    opts82 = ['C6H5CH2NH2', 'C6H5NH2', 'acetanilide', 'p-nitroaniline']
    T['8.2'] = which([PKB[x] == min(PKB[y] for y in opts82) for x in opts82])
    T['8.3'] = order({k: -PKB[k] for k in PKB}, {k: k for k in ('(C2H5)3N', '(C2H5)2NH', 'C2H5NH2', 'NH3')}, '>')
    T['8.4'] = which([key(one(HOFMANN, one(AMIDE_FROM_ACID, s))) == key('CCN') for s in ('CC(=O)O', 'CCCC(=O)O', 'CC(C)C(=O)O', 'CCC(=O)O')])
    T['8.5'] = number(counts(one(HOFMANN, 'CCCCCC(N)=O'))['C'])
    T['8.6'] = structures(one(NITRILE_REDUCTION, one(SN_CYANIDE, 'CCBr')), ['CCN', 'CCCN', 'CCNC', 'CCC(N)=O'])
    # A route gives a pure primary amine if its nitrogen cannot pick up a second alkyl group: the N-alkylphthalimide has no
    # N–H left; Hofmann and nitrile reduction give RNH2 and nothing else; ammonolysis stops only if RNH2 were a weaker
    # nucleophile than NH3 (it is a stronger one, pKb 3.29 vs 4.75, so it grabs more halide).
    alkylated = one('[NX3;H1:1].[CX4:2]-Br>>[N:1]-[C:2]', 'O=C1NC(=O)c2ccccc12', 'CCBr')
    stops = not mol(alkylated).HasSubstructMatch(Chem.MolFromSmarts('[N;!H0]'))
    T['8.7'] = which([stops and key(one('[N:1](-[CX4:2])(C=O)C=O>>[N:1]-[C:2]', alkylated)) == key('CCN'),
                      mol(one(HOFMANN, 'CCC(N)=O')).HasSubstructMatch(primary_amine),
                      mol(one(NITRILE_REDUCTION, 'CC#N')).HasSubstructMatch(primary_amine),
                      PKB['C2H5NH2'] > PKB['NH3']], 'multi')
    T['8.8'] = reveal('Cyclohexylamine is the stronger' if PKB['cyclohexylamine'] < PKB['C6H5NH2'] else '??', 'ring steals aniline’s lone pair')

    # ── Lesson 9 · amine tests ──
    T['9.1'] = which([PKAH[x] > 2 for x in ('phenol', 'acetanilide', 'aniline', 'phenyl ethanoate')])
    T['9.2'] = phrase('Ethanoic anhydride; then', 'leash the lone pair before brominating')
    T['9.3'] = structures(one(CARBYLAMINE, 'CCN'), ['CCC#N', 'CC[N+]#[C-]', 'CCO', 'OCCO'], formula=False)
    T['9.4'] = structures(one(CARBYLAMINE, 'Cc1ccc(N)cc1'), ['Cc1ccc(C#N)cc1', 'Cc1ccc(NC(Cl)Cl)cc1', 'Cc1ccc(O)cc1', 'Cc1ccc([N+]#[C-])cc1'])
    secondary = Chem.MolFromSmarts('[NX3;H1;!$(N-C=O)]([#6])[#6]')
    T['9.5'] = which([mol(s).HasSubstructMatch(secondary) for s in ('CCCCN', 'CCNCC', 'CCN(C)C', 'CC(C)(C)N')])
    primary = Chem.MolFromSmarts('[NX3;H2;!$(N-C=[O,S,N])]-[#6]')
    T['9.6'] = number(sum(mol(s).HasSubstructMatch(primary) for s in
                          ('CN', 'Nc1ccccc1', 'CNC', 'NCc1ccccc1', 'CN(C)c1ccccc1', 'Cc1ccc(N)cc1', 'CC(=O)Nc1ccccc1', 'CCN(CC)CC')))
    T['9.7'] = phrase('lone pair bonds to', 'Lewis acid–base adduct deactivates the ring')
    T['9.8'] = reveal('spreads onto the two oxygens', 'charge on N delocalised into SO2')

    # ── Lesson 10 · diazonium ──
    def path(start, steps):
        s = start
        for st in steps:
            if st is None:
                return None
            out = run(st, s)
            if not out:
                return None
            s = sorted(out)[0]
        return s
    T['10.1'] = phrase('decomposes, losing', 'N2 leaves from a warm diazonium salt')
    routes = [[DIAZOTISE, REPLACE['H2O'], None], [DIAZOTISE, REPLACE['CuCN/KCN'], NITRILE_HYDROLYSIS],
              [DIAZOTISE, REPLACE['H3PO2'], None], [ACETYLATE_N, None]]
    T['10.2'] = which([key(path('Nc1ccccc1', r) or 'C') == key('OC(=O)c1ccccc1') for r in routes])
    T['10.3'] = structures(one(COUPLE['phenol'], '[N+](#N)c1ccccc1', 'Oc1ccccc1'),
                           ['Oc1ccc(N=Nc2ccccc2)cc1', 'c1ccc(Oc2ccccc2)cc1', 'Oc1ccc(-c2ccccc2)cc1', 'Clc1ccccc1.Oc1ccccc1'])
    T['10.4'] = which([key(one(REPLACE[r], '[N+](#N)c1ccccc1')) == key('Clc1ccccc1') for r in ('CuCl/HCl', 'Cu/HCl', 'H3PO2', 'H2O')], 'multi')
    T['10.5'] = phrase('spread into the ring by resonance', 'aryl diazonium charge delocalised; aryl cation unstable')
    T['10.6'] = which([r in REPLACE and key(one(REPLACE[r], '[N+](#N)c1ccccc1')) == key('Ic1ccccc1') for r in ('I2/FeI3', 'CuI/CuSO4', 'KI', 'HI/P')])
    T['10.7'] = number(counts(one(COUPLE['aniline'], '[N+](#N)c1ccccc1', 'Nc1ccccc1'))['N'])
    tribromo = path('Nc1ccccc1', [BROMINE_WATER, DIAZOTISE, REPLACE['H3PO2']])
    T['10.8'] = reveal('1,3,5-tribromobenzene' if key(tribromo) == key('Brc1cc(Br)cc(Br)c1') else '??', 'NH2 directs, then leaves')

    # ── Lesson 11 · charge stability ──
    T['11.1'] = phrase('shared equally between two electronegative oxygen', 'carboxylate vs phenoxide')
    opts112 = ['CH3COOH', 'HCOOH', 'CH3CH2CH(Cl)CO2H', 'ClCH2CH2CH2COOH']
    T['11.2'] = which([PKA[x] == min(PKA[y] for y in opts112) for x in opts112])
    T['11.3'] = order({k: -PKA[k] for k in PKA}, {k: k for k in ('CF3COOH', 'MeOCH2COOH', 'CH3COOH', 'Me2CHCOOH')}, '<')
    nb = {'a': 'C6H5COOH', 'b': 'o-NO2C6H4COOH', 'c': 'p-NO2C6H4COOH', 'd': 'm-NO2C6H4COOH'}
    T['11.4'] = order({k: -PKA[v] for k, v in nb.items()}, {k: k for k in nb}, '>')
    T['11.5'] = which([PKA[x] < PKA['H2CO3'] for x in ('picric acid', 'phenol', 'p-cresol', 'ethanol')])
    T['11.6'] = number(round(PKA['CH3COOH'] - PKA['ClCH2COOH']))
    T['11.7'] = which([PKA['FCH2COOH'] < PKA['ClCH2COOH'], PKA['HCOOH'] > PKA['CH3COOH'],
                       max(PKA['o-nitrophenol'], PKA['p-nitrophenol']) < PKA['m-nitrophenol'], PKA['phenol'] < PKA['H2CO3']], 'multi')
    T['11.8'] = reveal('onto the nitro oxygens', 'resonance reaches para, not meta')

    # ── Lesson 12 · all four engines ──
    T['12.1'] = reveal('2-Methylpropan-2-ol' if key(one(GRIGNARD, one(ESTER_GRIGNARD_LAP1, 'COC(C)=O', 'C[Mg]Br'), 'C[Mg]Br')) == key('CC(C)(C)O') else '??',
                       'substitution lap, then addition lap')
    pops = [gentle_co2(s)[1] for s in ('CC(=O)CC(=O)O', 'CC(=O)CCC(=O)O')]
    T['12.2'] = phrase('3-Oxobutanoic acid: its ketone' if pops == [1, 0] else '??', 'β-keto acid only')
    mass = {'C': 12, 'H': 1, 'N': 14, 'O': 16}
    mw = lambda s: sum(mass[k] * v for k, v in counts(s).items())
    T['12.3'] = number(mw(one(ACETYLATE_N, 'CNc1ccccc1')) - mw('CNc1ccccc1'))
    enone = one(DEHYDRATE, sorted(aldol_products('CC(C)=O', 'O=Cc1ccccc1'))[0])
    T['12.4'] = structures(one(HYDRIDE, enone), ['CC(=O)CCc1ccccc1', 'CC(O)CCc1ccccc1', 'CC(O)C=Cc1ccccc1', 'CC(=O)CC(O)c1ccccc1'])
    T['12.5'] = structures(one(SN_AMMONIA, one(HVZ, 'CC(=O)O')), ['CC(N)=O', 'CC(=O)[O-].[NH4+]', 'CN', 'NCC(=O)O'])
    tests = {'Fehling': lambda s: mol(s).HasSubstructMatch(Chem.MolFromSmarts('[CX3H1;!$(C-c)](=O)')),
             'Tollens': lambda s: mol(s).HasSubstructMatch(Chem.MolFromSmarts('[CX3H1](=O)')),
             '2,4-DNP': lambda s: mol(s).HasSubstructMatch(Chem.MolFromSmarts(CO.replace(':1', '').replace(':2', ''))),
             'NaHSO3': lambda s: mol(s).HasSubstructMatch(Chem.MolFromSmarts('[CX3H1](=O)'))}
    T['12.6'] = which([tests[t]('CC=O') != tests[t]('O=Cc1ccccc1') for t in ('Fehling', 'Tollens', '2,4-DNP', 'NaHSO3')])
    to_aldehyde = [one('[C:1](=[O:2])-Cl>>[C:1]=[O:2]', 'O=C(Cl)c1ccccc1'),        # Rosenmund
                   one('[#6:1]-[C:2]#N>>[#6:1]-[C:2]=O', 'CC#N'),                  # Stephen
                   one('[CH3:1]-[c:2]>>[C:1](=O)-[c:2]', 'Cc1ccccc1'),                     # Etard
                   one('[C:1]=O>>[C:1]', 'CC(C)=O')]                               # Clemmensen
    aldehyde = Chem.MolFromSmarts('[CX3H1](=O)')
    T['12.7'] = which([mol(s).HasSubstructMatch(aldehyde) for s in to_aldehyde], 'multi')
    T['12.8'] = phrase('hydrogen on the carbon next to the C=O', 'Engine 2: α-H or not')
    return T


def main():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import verify_answers as va
    qs, T, bad = va.questions(CID), table(), []
    for qid, (a, opts) in qs.items():
        if qid not in T:
            bad.append('%s: no check written' % qid)
            continue
        err = T[qid](a, opts)
        if err:
            bad.append('%s: %s' % (qid, err))
    for qid in T:
        if qid not in qs:
            bad.append('%s: check for a question that does not exist' % qid)
    print('%d questions of %s checked.' % (len(qs), CID))
    if bad:
        print('\n'.join(bad))
        return 1
    print('Every worked-out answer matches its key.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
