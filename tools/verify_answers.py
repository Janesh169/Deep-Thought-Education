#!/usr/bin/env python3
"""
Re-derive the answers to the numerical questions of the physics, physical-chemistry and mathematics chapters written
as source folders, and compare them with the answer keys stored in the lessons.

    python3 tools/verify_answers.py

Every number below is computed from scratch (no copying from the solutions). For a numeric or integer question the
computed value must fall inside the question's own tolerance; for a single-correct question the keyed option must
contain the computed value (as text); for questions whose answer is a fact or a shape, there is a short note instead.
Electromagnetic Induction is checked by tools/verify_emi.py, which simulates rods, falling magnets and LR circuits and reads
the numbers (with units) out of every option so that only the keyed one may match. Vector Algebra is checked more strictly, by tools/verify_vectors.py: every option of a single-correct question is
read from its LaTeX and only the keyed one may equal the computed value, and multi-correct keys are worked out too.
Indefinite Integration is checked by tools/verify_integrals.py: every option is read from its LaTeX as a function and
differentiated numerically, and only the keyed antiderivative may have the integrand as its derivative.
Fundamental Mechanisms is checked by tools/verify_mechanisms.py (needs RDKit): reactants are pushed through the chapter's
own engines as reaction rules, every option's structure and printed formula are compared, orders come from pKa and pKb
tables, and only the keyed option may match.
Exit code 1 on any mismatch, or if a question has no check at all.
"""
import math
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import verify_vectors as vv  # noqa: E402
import verify_integrals as vi  # noqa: E402
import verify_emi as ve  # noqa: E402
import verify_mechanisms as vm  # noqa: E402

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pi, sqrt, log10, sin, cos, asin, exp = math.pi, math.sqrt, math.log10, math.sin, math.cos, math.asin, math.exp


def fmt(v, d):
    return ('%.' + str(d) + 'f') % v


# ── Oscillations & SHM ──
g = 9.8
S = {
    '1.1': ('fact', 'pendulum, spring and needle oscillate; Moon and clock hand only repeat'),
    '1.2': ('opt', '2'),                                            # LCM of 1 s and 2/3 s
    '1.3': ('fact', 'x = 1/2 − cos(2ωt)/2 → a = −4ω²(x − 1/2): SHM about 1/2, period π/ω'),
    '1.4': ('fact', 'only −9x and −9(x − 2) are linear restoring'),
    '1.5': ('num', 0.05 * 2 * pi * 2),                              # Aω
    '2.1': ('fact', 'a = −ω²x0 cos(ωt − π/4) = x0ω² cos(ωt + 3π/4)'),
    '2.2': ('fact', 'a²T² + 4π²v² = 4π²ω²A² and aT/x = −4π²/T are both constant'),
    '2.3': ('fact', 'sinφ = −1/2 with cosφ > 0 → φ = −π/6'),
    '2.4': ('num', 2.4 * (90 - 30) / 360),
    '2.5': ('fact', 'A(1 − c) = a, 2A(1 − c²) = 3a → c = 1/2 → T = 6τ, A = 2a'),
    '2.6': ('opt', '7A/3' if abs(sqrt(4 / 9 + 9 * (1 - 4 / 9)) - 7 / 3) < 1e-12 else 'x'),
    '2.7': ('opt', '%d cm and 2/3 s' % round(5 * sqrt(1 + 3))),
    '2.8': ('fact', '2A sin(δ/2) = A → δ = π/3'),
    '3.1': ('opt', '16/9' if abs((5 / 3) ** 2 - 1 - 16 / 9) < 1e-12 else 'x'),
    '3.2': ('num', 2 * pi * sqrt(0.025 / 10)),
    '3.3': ('fact', 'k_eff = 2k'),
    '3.4': ('fact', 'k_eff ×4 → f ×2'),
    '3.5': ('fact', 'piece constant nk → T/√n'),
    '3.6': ('num', 2 * pi * sqrt((1 * 2 / 3) / 300)),
    '3.7': ('opt', fmt(0.108 / 6.02e23 * (2 * pi * 1e12) ** 2, 1)),
    '4.1': ('fact', 'KE max at x = 0'),
    '4.2': ('num', sqrt(1 / 4)),                                    # E = 4U → x = A/2
    '4.3': ('fact', 'K = E cos²ωt from the mean position'),
    '4.4': ('opt', '1/6' if abs(math.acos(sqrt(0.75)) / (2 * pi / 2) - 1 / 6) < 1e-12 else 'x'),
    '4.5': ('fact', 'U″(0) = U0α² → ω = α√(U0/m)'),
    '4.6': ('fact', 'A2 = Mv/√(k(M + m)), A1 = v√(M/k) → A1/A2 = √((M + m)/M)'),
    '4.7': ('num', 1 / sqrt(2)),
    '5.1': ('fact', 'g_eff = 3g/2 → T√(2/3)'),
    '5.2': ('fact', 'g_eff = √2 g → T/2^(1/4)'),
    '5.3': ('fact', 'g_eff = 15g/16 → T·4/√15'),
    '5.4': ('fact', 'centre of mass rises → L and T fall'),
    '5.5': ('fact', 'centre of mass falls, then rises again'),
    '5.6': ('num', 86400 * 0.5 * 2e-5 * 20),
    '5.7': ('fact', '(T_M/T)² = 1 + Mg/(AY)'),
    '5.8': ('num', 2 * pi * sqrt(2 * 1.5 / (3 * 10))),
    '6.1': ('num', 2 * pi * sqrt(0.5 / (2 * 10))),
    '6.2': ('fact', 'ω² = ρg/(l d)'),
    '6.3': ('fact', 'k_eff = k + Aσg'),
    '6.4': ('opt', '%d min' % round(2 * pi * sqrt(6.371e6 / 9.8) / 60 / 4)),
    '6.5': ('fact', 'adiabatic: ω² = γP0A²/(MV0)'),
    '6.6': ('num', sqrt(3 ** 2 + 4 ** 2)),
    '6.7': ('fact', 'R² = 2A²(1 + cos 120°) = A²'),
    '6.8': ('fact', 'x² + y² = 4'),
    '7.1': ('opt', fmt(0.9 ** 3, 3)),
    '7.2': ('fact', 'amplitude ∝ e^(−bt/2) → τ = 2/b'),
    '7.3': ('num', 60 * math.log(16 / 2, 2)),
    '7.4': ('fact', 'x = F0/(m(ω0² − ω²))'),
    '7.5': ('fact', 'steady state follows the drive; 90° lag at resonance'),
    '8.1': ('fact', '½kx² = ¼kA² → x = A/√2'),
    '8.2': ('num', cos(pi * 210 / 90) ** 2 / sin(pi * 210 / 90) ** 2),
    '8.3': ('num', 0.5 / (0.5 / 12)),
    '8.4': ('fact', 'platform accelerates down at ω²A at the top; contact lost when ω²A > g'),
    '8.5': ('num', 2 / sqrt(100 / 1) * 100),
    '8.6': ('num', sqrt(9 + 16) * 2),
}

# ── Waves & Sound ──
W = {
    '1.1': ('fact', 'fluids carry only longitudinal waves in their bulk; S-waves stop at the liquid core'),
    '1.2': ('num', 340 / 512),
    '1.3': ('fact', 'f fixed by the source; v and λ rise together'),
    '1.4': ('num', 340 / 100e3 * 1000),
    '2.1': ('fact', '(√a x + √b t)² → moves to −x at √(b/a)'),
    '2.2': ('opt', fmt(100 / 20, 0) + ' m/s'),
    '2.3': ('opt', '%d\\pi' % round(2 * pi / 0.08 / pi)),
    '2.4': ('opt', 'towards $-x$ with speed %d m/s' % round(50 / 2)),
    '2.5': ('num', 360 * 0.12 / (360 / 500)),
    '2.6': ('fact', 'v_p = −v ∂y/∂x < 0 on an upward slope'),
    '2.7': ('num', 0.02 * 2 * pi / 0.5),
    '3.1': ('opt', fmt(0.04 * (0.50 / 0.04) ** 2, 2) + ' N'),
    '3.2': ('opt', fmt((0.006 / 0.6) * 90 ** 2 * 0.6 / (1e-6 * 16e11) * 1000, 2) + ' mm'),
    '3.3': ('opt', 'g/%d' % round(1 / sqrt(((60.5 / 60) ** 2) ** 2 - 1))),
    '3.4': ('fact', 't = 2√(L/g) = 2√2 s'),
    '3.5': ('opt', '%d m/s' % round(460 * sqrt(1.67 / 1.4 * 32 / 4))),          # γ(He) = 1.67 as in the official solution (5/3 gives 1420)
    '3.6': ('num', 4 * 273 - 273),
    '3.7': ('num', 10 * log10(20)),
    '4.1': ('num', ((1 + 2) / (2 - 1)) ** 2),
    '4.2': ('fact', 'path difference 1.25 m = 2.5λ → destructive'),
    '4.3': ('opt', '\\sqrt3' if abs(sqrt(2 + 2 * cos(pi / 3)) - sqrt(3)) < 1e-12 else 'x'),
    '4.4': ('fact', 'node at x = 0 needs −a sin(ωt + kx)'),
    '4.5': ('fact', 'reflection inverted, transmission upright and slower, frequency kept'),
    '5.1': ('opt', '%d m/s' % round(200 * pi / (5 * pi / 4))),
    '5.2': ('opt', '%d Hz' % (420 - 315)),
    '5.3': ('opt', fmt(sqrt(2.2e11 * 0.01 / 7.7e3) / (2 * 1.5), 1) + ' Hz'),
    '5.4': ('num', sqrt(8 / 0.005) / 100 / 2 * 100),
    '5.5': ('fact', 'even modes have a node at the midpoint'),
    '5.6': ('fact', 'v ∝ 1/r → p : q = λ_B : λ_A = 1 : 2'),
    '5.7': ('opt', '%d kHz' % round(sqrt(9.27e10 / 2.7e3) / (2 * 0.6) / 1000)),
    '6.1': ('num', sum(1 for n in range(1, 100, 2) if n * 340 / (4 * 0.85) < 1250)),
    '6.2': ('fact', 'closed pipe of length L/2 → v/2L'),
    '6.3': ('num', sum(1 for n in range(1, 100, 2) if n * 1.5 <= 20) - 1),
    '6.4': ('num', 300 / sqrt(2) / 2),
    '6.5': ('num', 340 / (2 * (0.5 + 2 * 0.6 * 0.02))),
    '6.6': ('fact', 'summer: v up → lengths up; l2 > 3l1'),
    '6.7': ('num', 2 * 512 * (0.48 - 0.15)),
    '7.1': ('opt', '%d Hz' % (256 - 5)),
    '7.2': ('opt', '%d Hz' % (200 - 4)),
    '7.3': ('num', 2),                                              # |1 + 2cos 2πt| peaks at t = 0 and t = ½ each second
    '7.4': ('opt', '%d Hz' % (425 - 5)),
    '7.5': ('num', 19 * 4),
    '8.1': ('opt', '%d%%' % round((1.2 - 1) * 100)),
    '8.2': ('opt', '%d%%' % round((1000 * 320 / 300 - 1000 * 320 / 340) / (1000 * 320 / 300) * 100)),
    '8.3': ('opt', '%d Hz' % round(100 * 330 / (330 - 19.4 * cos(pi / 3)))),
    '8.4': ('num', 400 * (340 + 20) / (340 - 20)),
    '8.5': ('opt', '%d m' % round((0.06 * 330) ** 2 / (2 * 2))),
    '8.6': ('num', math.degrees(asin(1 / 2))),
    '9.1': ('opt', '%d m/s, %d Hz' % (round(240 * 2 * 2.0 / 3), 240 / 3)),
    '9.2': ('num', 0.6 / 4 * 100),
    '9.3': ('num', 340 * 345 / 340 - 340 * 335 / 340),
    '9.4': ('num', 2 * 15 / 4),
}


# ── Chemical Thermodynamics ──
Rg = 8.314
ln = math.log


def m(v, d):
    """A number as the lessons print it: true minus sign, d decimals."""
    s = fmt(abs(v), d)
    return ('−' if v < 0 and float(s) != 0 else '') + s


def near(a, b, tol, what):
    """Guard for questions whose key was set by the exam with rounded data: our own value must be close."""
    if abs(a - b) > tol:
        raise SystemExit('%s: computed %.4f is not within %s of the keyed %s' % (what, a, tol, b))
    return b


_ch_dU = 5 - 8                                                       # 2.4: A → B with q = +5 J, work done BY the gas 8 J
_ch_lam = 6.62e-34 * 3e8 / ((620 - 6 * 360 / 4) * 1000 / 6.02e23) * 1e9   # 7.6: nm
_ch_dH_vh = 2.303 * Rg * math.log10(100 / 10) / (1 / 298 - 1 / 373) / 1000
_ch_ice = 334 / 273 + 4.2 * 2.303 * (2.572 - 2.436) + 2491 / 373 + 2.0 * 2.303 * (2.583 - 2.572)
_ch_T1, _ch_T2 = 300.0, 500.0                                        # 9.5: check the formula on numbers
_ch_blocks = ln(((_ch_T1 + _ch_T2) / 2) / _ch_T1) + ln(((_ch_T1 + _ch_T2) / 2) / _ch_T2)
T = {
    '1.1': ('opt', 'a closed system'),                              # sealed (no matter) but heat flows
    '1.2': ('opt', '(ii) and (iii)'),                               # q + w = ΔU and H − TS = G are state functions
    '1.3': ('fact', 'intensive: molar volume, density, boiling point'),
    '1.4': ('opt', 'adiabatic'),
    '1.5': ('fact', 'T is a state function; heat added depends on the path'),
    '2.1': ('num', 500 + (-200)),
    '2.2': ('opt', 'adiabatic work'),
    '2.3': ('opt', 'Adiabatic process'),                            # q = 0 → ΔU = +w, not −w
    '2.4': ('opt', '%d J of work will be done by the surroundings' % ((-_ch_dU) - (-3))),
    '2.5': ('opt', 'zero'),
    '3.1': ('opt', 'zero'),
    '3.2': ('opt', m(-1 * (10 - 1) * 100 / 1000, 1)),               # 1 L bar = 100 J
    '3.3': ('opt', '$q = +%d$ J, $w = -%d$ J' % (near(0.04 * Rg * 310 * 2.01, 208, 1.5, '3.3'), 208)),
    '3.4': ('num', 2.303 * 5 * 8.3 * 300 * 0.3010),
    '3.5': ('num', -(-5 * (20 - 60))),                              # q = −w
    '3.6': ('fact', 'reversible gives the largest |w|; ΔU = 0 always; q = 0 into a vacuum'),
    '4.1': ('opt', r'\Delta H < \Delta U' if (2 - 4) < 0 else 'x'),
    '4.2': ('opt', '$%dRT$' % (7 - 11)),
    '4.3': ('num', round(8.31 * 373 / 100)),
    '4.4': ('opt', r'$\Delta U = %d$ kJ; $\Delta(pV) = %d$ kJ' % (5 * 28 * 100 / 1000, 5 * 8 * 100 / 1000)),
    '4.5': ('num', 5000 / (4 * (500 - 300))),
    '4.6': ('num', 300 / 2 ** (2 / 3)),
    '5.1': ('opt', m(-1364.47 + (2 - 3) * Rg * 298 / 1000, 2)),
    '5.2': ('opt', m(-3263.9 + (6 - 7.5) * Rg * 298 / 1000, 1)),
    '5.3': ('num', round(abs(-601.70 - (-0.5) * 8.3 * 300 / 1000))),
    '5.4': ('num', -(100 * 4.18 * 6.8) / 0.050 / 1000),
    '5.5': ('opt', m(-(75.3 * 5 + 6000 + 36.8 * 5) / 1000, 2)),
    '5.6': ('opt', m(-111 + 2 * (-54), 0)),
    '6.1': ('num', -1675 - 3 * (-635)),
    '6.2': ('opt', 'nature of the intermediate reaction steps'),
    '6.3': ('opt', '$x = y + z$'),
    '6.4': ('opt', m(-393.5 - (-283), 1)),
    '6.5': ('num', -393.5 + 2 * (-285.8) + 890.3),
    '6.6': ('num', round(abs(3 * (-393.5) + 4 * (-285.8) - (-2220.0)))),
    '7.1': ('num', round(248 / 12)),
    '7.2': ('num', (611 + 242) - (347 + 2 * 339)),
    '7.3': ('opt', '%d kJ' % (200 / (1 - 0.5 - 0.25))),            # ½a + ½(0.5a) − a = −200
    '7.4': ('opt', '+%.1f' % near(62.76 / 2 + 151.0 / 2 + 242.3 / 2 - 211.3, 16.8, 0.1, '7.4')),
    '7.5': ('opt', '+%d' % ((712 / 2 + 1.5 * 436 + 46) / 3)),
    '7.6': ('opt', '%.2f × 10³ nm' % (_ch_lam / 1000)),
    '8.1': ('num', -(495.8 - 325.0 - 728.4) * 10),
    '8.2': ('num', 788 + (-784)),
    '8.3': ('num', min(0.6, 0.25) * 57.1),
    '8.4': ('num', 57.32 - 51.34),
    '8.5': ('opt', m(240 / 2 - 349 - 381, 0)),
    '8.6': ('opt', m(57.32 - 286.20, 2)),
    '9.1': ('fact', 'S rises: sublimation, dissolving, CaCO₃ → CaO + CO₂'),
    '9.2': ('opt', 'isolated system, the change in entropy is positive'),
    '9.3': ('opt', fmt(2 * Rg * ln(100 / 10), 1)),
    '9.4': ('opt', 'synthesis of ammonia'),
    '9.5': ('opt', '(T_1 + T_2)^2}{4T_1T_2}' if abs(_ch_blocks - ln((_ch_T1 + _ch_T2) ** 2 / (4 * _ch_T1 * _ch_T2))) < 1e-12 else 'x'),
    '9.6': ('opt', 'Both $\\Delta S$ and $S$ are functions of temperature'),
    '10.1': ('opt', fmt(491.1e3 / 198.0, 1) + ' K'),
    '10.2': ('opt', '$T > T_e$'),
    '10.3': ('opt', 'Endothermic if $A > 0$'),
    '10.4': ('opt', '−ve, &gt; 1, +ve'),
    '10.5': ('opt', 'X if $T$ = 315 K' if 120 - 3 / 8 * 315 > 0 else 'Y'),
    '10.6': ('opt', r'0.5[2 \times 86\,600 - R(298)\ln(1.6 \times 10^{12})]'),
    '10.7': ('opt', '%s, %s, %s' % (fmt(_ch_dH_vh, 1), m(near(-Rg * 298 * ln(10) / 1000, -5.71, 0.01, '10.7'), 2), m(near(-Rg * 373 * ln(100) / 1000, -14.29, 0.02, '10.7'), 2))),
    '11.1': ('opt', '%d kJ' % round(3 * (23 * 700 + 0.005 * (1000 ** 2 - 300 ** 2)) / 1000)),
    '11.2': ('num', 0),
    '11.3': ('num', 6 * (-393.5) + 3 * (-286.0) - (-3267.0)),
    '11.4': ('opt', fmt(near(_ch_ice, 9.26, 0.02, '11.4'), 2)),
    '11.5': ('opt', r'\ln K = \dfrac{\Delta H^\circ - T\Delta S^\circ}{RT}'),
    '11.6': ('num', round(abs(-57.8 - 298 * (-0.176)))),
    '11.7': ('num', 55000 - 298 * 175.0),
    '11.8': ('opt', m(1487.0 + 3 * (-514.4), 1)),
}


def questions(cid):
    out = {}
    d = os.path.join(REPO, 'content', cid, 'lessons')
    for f in sorted(os.listdir(d)):
        n = int(f[:2])
        src = open(os.path.join(d, f), encoding='utf-8').read()
        for k, m in enumerate(re.finditer(r'<q\b([^>]*)>(.*?)</q>', src, re.S), 1):
            a = dict(re.findall(r'([\w-]+)="([^"]*)"', m.group(1)))
            out['%d.%d' % (n, k)] = (a, re.findall(r'<opt>(.*?)</opt>', m.group(2), re.S))
    return out


def main():
    bad, n = [], 0
    chapters = (('simple-harmonic-motion', S), ('waves-and-sound', W), ('chemical-thermodynamics', T), ('vector-algebra', vv.table()),
                ('indefinite-integration', vi.table()), ('emi', ve.table()), ('fundamental-mechanisms', vm.table()))
    for cid, table in chapters:
        qs = questions(cid)
        for qid, (a, opts) in qs.items():
            n += 1
            where = '%s %s' % (cid, qid)
            if qid not in table:
                bad.append(where + ': no check written'); continue
            if callable(table[qid]):  # Indefinite Integration, Fundamental Mechanisms: the check reads and tests the options itself
                err = table[qid](a, opts)
                if err:
                    bad.append('%s: %s' % (where, err))
                continue
            kind, val = table[qid]
            if kind == 'num':
                if a.get('type') not in ('numeric', 'integer'):
                    bad.append(where + ': expected a numeric question'); continue
                tol = float(a.get('tol', '0')) or 0.5e-9
                if abs(float(a['answer']) - val) > tol + 1e-9:
                    bad.append('%s: key %s, computed %.4f (tolerance %s)' % (where, a['answer'], val, a.get('tol', '0')))
            elif kind == 'val':
                if a.get('type') != 'single':
                    bad.append(where + ': expected a single-correct question'); continue
                parsed = [vv.value(o) for o in opts]
                want = val if isinstance(val, list) else [val]
                hits = [i for i, p in enumerate(parsed) if p is not None and any(vv.close(p, w) for w in want)]
                if None in parsed:
                    bad.append('%s: option %s could not be read as a value' % (where, ', '.join(chr(65 + i) for i, p in enumerate(parsed) if p is None)))
                elif hits != [ord(a['answer']) - 65]:
                    bad.append('%s: computed %r matches option(s) %s, key is %s' % (where, val, ''.join(chr(65 + i) for i in hits) or 'none', a['answer']))
            elif kind == 'key':
                if a.get('answer') != val:
                    bad.append('%s: key %s, worked out %s' % (where, a.get('answer'), val))
            elif kind == 'multi':
                if set(a.get('answer', '').split(',')) != set(val):
                    bad.append('%s: key %s, worked out %s' % (where, a.get('answer'), ','.join(sorted(val))))
            elif kind in ('unum', 'sym', 'dims'):                     # Electromagnetic Induction: see tools/verify_emi.py
                err = ve.check(kind, val, a, opts)
                if err:
                    bad.append(where + ': ' + err)
            elif kind == 'opt':
                keyed = opts[ord(a['answer']) - 65] if a.get('type') == 'single' else ''
                plain = re.sub(r'\\[a-z]+\{|[{}$\\]|\\,', '', keyed).replace('\\ ', ' ')
                if val.replace('$', '') not in keyed and val.replace('$', '').replace('\\', '') not in plain:
                    bad.append('%s: keyed option %r does not contain the computed %r' % (where, keyed, val))
        for qid in table:
            if qid not in qs:
                bad.append('%s %s: check for a question that does not exist' % (cid, qid))
    print('%d questions checked across %d chapters.' % (n, len(chapters)))
    if bad:
        print('\n'.join(bad))
        return 1
    print('Every computed answer matches its key.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
