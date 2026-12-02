"""
Independent checks for every question of Vector Algebra (content/vector-algebra), used by tools/verify_answers.py.

Nothing here is copied from the lesson solutions. Wherever possible a check *builds* vectors that satisfy the
question's conditions (and asserts that they do), then computes the asked quantity from scratch. Check kinds:

  ('num', value)      integer / numerical question: the key must equal value (within the question's tolerance)
  ('val', value)      single-correct question: every option is parsed from its LaTeX into a number, a vector or a
                      tuple, and the keyed option must be the ONLY one equal to value (so the distractors are checked too)
  ('key', letter)     single-correct question whose options can't be parsed (formulas, intervals, words): the letter
                      is worked out here from the conditions
  ('multi', letters)  one-or-more-correct question: the set of letters is worked out here
  ('fact', note)      a think-then-reveal question; any arithmetic in it is asserted here
"""
import math
import re
from fractions import Fraction as F

sqrt, pi, cos, sin, acos = math.sqrt, math.pi, math.cos, math.sin, math.acos
EPS = 1e-9


class Vec(tuple):
    """A 3-vector with the operations the chapter uses."""
    def __new__(cls, x=0, y=0, z=0):
        return tuple.__new__(cls, (x, y, z))

    def __add__(self, o):
        return Vec(*(a + b for a, b in zip(self, o)))

    def __sub__(self, o):
        return Vec(*(a - b for a, b in zip(self, o)))

    def __neg__(self):
        return Vec(*(-a for a in self))

    def __mul__(self, k):
        return Vec(*(a * k for a in self))

    __rmul__ = __mul__

    def __truediv__(self, k):
        return Vec(*(a / k for a in self))

    def __xor__(self, o):  # cross product, written a ^ b
        a, b = self, o
        return Vec(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])

    def __matmul__(self, o):  # dot product, written a @ b
        return sum(a * b for a, b in zip(self, o))

    def __abs__(self):
        return sqrt(self @ self)


I, J, K, O = Vec(1, 0, 0), Vec(0, 1, 0), Vec(0, 0, 1), Vec(0, 0, 0)


def box(a, b, c):
    return a @ (b ^ c)


def unit(v):
    return v / abs(v)


def close(x, y, tol=1e-7):
    if isinstance(x, tuple) or isinstance(y, tuple):
        return isinstance(x, tuple) and isinstance(y, tuple) and len(x) == len(y) and all(close(p, q, tol) for p, q in zip(x, y))
    return abs(float(x) - float(y)) <= tol * max(1, abs(float(x)), abs(float(y)))


def ok(cond, what):
    if not cond:
        raise AssertionError('construction failed: ' + what)


def letter(i):
    return chr(65 + i)


def solve2(a1, b1, c1, a2, b2, c2):
    """a1 x + b1 y = c1, a2 x + b2 y = c2 (exact with Fractions)."""
    d = F(a1) * b2 - F(b1) * a2
    return (F(c1) * b2 - F(b1) * c2) / d, (F(a1) * c2 - F(c1) * a2) / d


def solve3(M, r):
    """Cramer's rule for a 3×3 system M x = r (rows of M), in Fractions."""
    M = [[F(v) for v in row] for row in M]

    def det(A):
        return (A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0])
                + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]))
    D = det(M)
    out = []
    for k in range(3):
        A = [row[:] for row in M]
        for i in range(3):
            A[i][k] = F(r[i])
        out.append(det(A) / D)
    return out


def crossmat(a):
    """Rows of the matrix M with M b = a × b, so 'a × b = c' becomes three linear equations in b."""
    return [[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]


def solve_cross_dot(a, c, k):
    """b with a × b = c and a·b = k: two independent rows of the cross-product system plus the dot product."""
    M = crossmat(a)
    for i, j in ((0, 1), (0, 2), (1, 2)):
        try:
            x = solve3([M[i], M[j], list(a)], [c[i], c[j], k])
        except ZeroDivisionError:
            continue
        b = Vec(*map(float, x))
        if close(a ^ b, c) and close(a @ b, k):
            return b
    raise AssertionError('no solution of a × b = c, a·b = k')


def perp_unit(v):
    """Some unit vector perpendicular to v."""
    w = v ^ (I if abs(v ^ I) > 0.5 else J)
    return unit(w)


def bisect(f, lo, hi, n=200):
    for _ in range(n):
        mid = (lo + hi) / 2
        if (f(lo) < 0) == (f(mid) < 0):
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


# ═══════════════════════════════════ reading options written in LaTeX ═══════════════════════════════════

def value(tex):
    """'$\\tfrac13(2\\hat i - \\hat j + 2\\hat k)$' → Vec(2/3, -1/3, 2/3); '$\\sqrt{33}$' → 5.744…; '(3, 0, -1)' → tuple.
    Returns None when the option is not a pure number / vector / tuple (words, formulas with letters, intervals)."""
    s = tex.strip()
    if '$' in s.strip('$'):
        if re.sub(r'\$[^$]*\$', '', s).strip(' ,'):   # words outside the maths
            return None
    s = s.replace('$', '').replace('−', '-').replace('°', '').replace('^\\circ', '').replace('^{\\circ}', '')
    for junk in ('\\left', '\\right', '\\,', '\\!', '\\;', '\\ ', '\\displaystyle'):
        s = s.replace(junk, ' ')
    s = s.replace('\\hat i', ' I ').replace('\\hat j', ' J ').replace('\\hat k', ' K ').replace('\\vec 0', ' Z ')
    s = s.replace('\\pi', ' pi ')
    for _ in range(6):
        s = re.sub(r'\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}', r'((\1)/(\2))', s)
        s = re.sub(r'\\[dt]?frac\s*(\d)\s*(\d)', r'((\1)/(\2))', s)
        s = re.sub(r'\\sqrt\s*\{([^{}]*)\}', r'sqrt(\1)', s)
        s = re.sub(r'\\sqrt\s*(\d)', r'sqrt(\1)', s)
    if '\\' in s or re.search(r'[a-hl-oq-zA-HL-OQ-Y]', s.replace('sqrt', '').replace('pi', '')):
        return None
    s = re.sub(r'(\d|\))\s*(\(|I\b|J\b|K\b|sqrt|pi)', r'\1*\2', s)
    s = re.sub(r'(\bI|\bJ|\bK|pi)\s*(\(|sqrt|\d)', r'\1*\2', s)
    s = s.replace('{', '(').replace('}', ')')
    try:
        v = eval(s, {'__builtins__': {}}, {'I': I, 'J': J, 'K': K, 'Z': O, 'sqrt': sqrt, 'pi': pi})
    except Exception:
        return None
    if isinstance(v, tuple) and not isinstance(v, Vec):
        return tuple(float(x) for x in v)
    return v if isinstance(v, Vec) else float(v)


# ═══════════════════════════════════ the checks, lesson by lesson ═══════════════════════════════════
# Question ids are "lesson.k" (the k-th question of the lesson's source file), as in tools/verify_answers.py.

def rot_unit(th):
    return Vec(cos(th), sin(th), 0)


def key_of(opts, want):
    """The letter of the only option equal to `want` (vectors or numbers); fails unless exactly one matches."""
    hits = [i for i, v in enumerate(opts) if close(v, want)]
    ok(len(hits) == 1, 'exactly one option matches (%d did)' % len(hits))
    return letter(hits[0])


def L1():
    out = {}
    kinds = ['vector', 'scalar', 'vector', 'scalar', 'vector']   # velocity, KE, force, current, displacement
    out['1.1'] = ('multi', {letter(i) for i, k in enumerate(kinds) if k == 'vector'})
    A, B, C = Vec(0, 0, 0), Vec(4, 0, 0), Vec(5, 2, 0)
    D = A + (C - B)
    out['1.2'] = ('key', key_of([D - C, C - D, C - B, A - B], B - A))       # CD, DC, BC, BA
    A, B, C, D, E, Fp = [rot_unit(k * pi / 3) for k in range(6)]
    ok(close(C - Fp, 2 * (B - A)), 'FC = 2 AB')
    out['1.3'] = ('key', key_of([E - D, D - E, C - Fp, C - B], B - A))     # DE, ED, FC, BC
    ok(close(abs(I ^ (2 * I)), 0) and not close(I, 2 * I), '(B) refuted: i and 2i are collinear, not equal')
    ok(close(abs(I), abs(J)) and not close(I, J), '(D) refuted: |i| = |j| but i ≠ j')
    out['1.4'] = ('multi', {'A', 'C'})
    A, B, C = Vec(0, 0, 0), Vec(1, 0, 0), Vec(0.5, sqrt(3) / 2, 0)
    ang = math.degrees(acos(((B - A) @ (C - B)) / (abs(B - A) * abs(C - B))))
    out['1.5'] = ('key', key_of([60, 90, 120, 150], ang))
    out['1.6'] = ('fact', 'time intervals add as numbers: a scalar')
    return out


def L2():
    out = {}
    A, B, C, D = Vec(1, 2, 0), Vec(4, -1, 2), Vec(0, 5, 3), Vec(-2, 1, 7)
    out['2.1'] = ('key', key_of([D - A, A - D, C - A, O], (B - A) + (C - B) + (D - C)))
    out['2.2'] = ('num', abs(3 * I + 5 * rot_unit(pi / 3)))
    th = bisect(lambda t: abs(I + rot_unit(t)) - 1, 0.1, pi - 0.01)        # equal forces, equal resultant
    out['2.3'] = ('key', key_of([60, 90, 120, 150], math.degrees(th)))
    th = bisect(lambda t: (I + 2 * rot_unit(t)) @ I, 0.1, pi - 0.01)        # resultant ⟂ the smaller vector
    out['2.4'] = ('key', key_of([60, 90, 135, 120], math.degrees(th)))
    out['2.5'] = ('num', abs(6 * I + 3 * J - 2 * I))
    reach = lambda v: any(close(abs(3 * I + 4 * rot_unit(t)), v, 1e-3) for t in (k * pi / 20000 for k in range(20001)))
    out['2.6'] = ('key', letter([i for i, v in enumerate([1, 4, 7, 8]) if not reach(v)][0]))
    A, B, P = Vec(1, 1, 0), Vec(5, 3, 2), Vec(-3, 4, 1)
    Cm = (A + B) / 2
    out['2.7'] = ('key', key_of([Cm - P, 2 * (Cm - P), O, -2 * (Cm - P)], (A - P) + (B - P)))
    A, B, D = Vec(0, 0, 0), Vec(3, 1, 0), Vec(1, 4, 0)
    C = B + D - A
    p, q = C - A, D - B
    out['2.8'] = ('key', key_of([(p + q) / 2, p - q, (p - q) / 2, (q - p) / 2], B - A))
    A, B, C, D, E, Fp = [rot_unit(k * pi / 3) for k in range(6)]
    u, v = B - A, C - B
    ok(close(D - C, v - u) and close(A - Fp, u - v), 'the hexagon’s sides in terms of u and v')
    out['2.9'] = ('key', key_of([2 * u, 3 * u, 4 * u, O], (D - A) + (B - E) + (C - Fp)))
    AD = D - A
    out['2.10'] = ('key', key_of([3 * AD, 2 * AD, 4 * AD, O], (B - A) + (C - A) + (D - A) + (E - A) + (Fp - A)))
    return out


def L3():
    out = {}
    out['3.1'] = ('num', abs(Vec(2, -3, 6)))
    t = 2 / 1
    ok(close(6, t * 3), 'k-components agree')
    out['3.2'] = ('num', t * -3)
    x, y = solve2(1, 1, 4, 1, -1, 2)
    out['3.3'] = ('val', float(x + y) + (-6) / 2)
    v = Vec(2, -1, 2)
    out['3.4'] = ('val', unit(v))
    out['3.5'] = ('val', 9 * unit(v))
    r = 6 * unit(Vec(1, 1, 1))
    ok(close(acos(unit(r) @ I), acos(unit(r) @ J)) and acos(unit(r) @ K) < pi / 2, 'equal acute angles')
    out['3.6'] = ('val', r)
    out['3.7'] = ('val', acos(sqrt(1 - cos(pi / 4) ** 2 - cos(pi / 3) ** 2)))
    sets = [(45, 45, 45), (30, 45, 60), (45, 60, 120), (90, 90, 45)]
    good = [i for i, st in enumerate(sets) if close(sum(cos(math.radians(a)) ** 2 for a in st), 1)]
    ok(len(good) == 1, 'one valid set')
    ok(close(tuple(math.degrees(acos(c)) for c in unit(Vec(sqrt(2), 1, -1))), (45, 60, 120)), 'example direction')
    out['3.8'] = ('key', letter(good[0]))
    rr = Vec(3, -2, 7)
    ok(close(sum(1 - (c / abs(rr)) ** 2 for c in rr), 2), 'Σ sin² = 2')
    out['3.9'] = ('fact', 'Σ sin² = 2')
    return out


def L4():
    out = {}
    A, B = Vec(-1, 2, 0), Vec(3, -2, 0)
    P = (3 * B - 1 * A) / (3 - 1)
    ok(close(abs(P - A) / abs(P - B), 3), 'external ratio')
    out['4.1'] = ('val', (P[0], P[1]))
    k = F(2, 3)                      # x = (3k − 2)/(k + 1) = 0
    ok(3 * k - 2 == 0, 'k')
    out['4.2'] = ('opt', '%d : %d$ internally' % (k.numerator, k.denominator))
    AB, AC = Vec(3, 0, 4), Vec(5, -2, 4)
    out['4.3'] = ('val', abs((AB + AC) / 2))
    A, B, G = Vec(1, 2, 3), Vec(-1, 0, 4), Vec(1, 1, 1)
    C = 3 * G - A - B
    ok(close((A + B + C) / 3, G), 'centroid')
    out['4.4'] = ('val', tuple(C))
    u, v = Vec(2, -1, 1), Vec(1, -3, -5)
    ok(close(u + v, Vec(3, -4, -4)), 'sides close up')
    A, B, C = O, u, u + v
    G = (A + B + C) / 3
    out['4.5'] = ('num', 6 * sum(abs(G - X) ** 2 for X in (A, B, C)))
    A, B, C = Vec(0, 0, 0), Vec(4, 0, 0), Vec(0, 3, 0)
    a, b, c = abs(C - B), abs(A - C), abs(B - A)
    Ic = (a * A + b * B + c * C) / (a + b + c)
    ok(close(Ic[0], Ic[1]) and close(Ic[0], (3 + 4 - 5) / 2), 'incentre of a 3-4-5 triangle at (r, r)')
    out['4.6'] = ('val', (Ic[0], Ic[1]))
    IA = (-a * A + b * B + c * C) / (-a + b + c)
    dist_BC = abs((C - B) ^ (IA - B)) / abs(C - B)
    ok(close(IA[0], IA[1]) and close(dist_BC, IA[0]) and IA[0] > 4, 'excentre: as far from BC as from both axes, beyond B and C')
    out['4.7'] = ('val', (IA[0], IA[1]))
    A, B, C = Vec(1, 4, 2), Vec(-3, 0, 5), Vec(6, -2, 1)
    D, G = (B + C) / 2, (A + B + C) / 3
    M = (A + G) / 2
    ok(close(M, (2 * A + D) / 3) and close(abs(M - A), abs(G - M)) and close(abs(G - M), abs(D - G)), 'AM = MG = GD')
    out['4.8'] = ('fact', 'AM = MG = GD')
    return out


def L5():
    out = {}
    A, B = Vec(1, 2, 3), Vec(2, 4, 1)
    t = (8 - 2) / (B - A)[1]
    ok(close(-3 - 3, t * (B - A)[2]), 'k-components agree')
    out['5.1'] = ('num', 1 + t * (B - A)[0])
    A, B = Vec(60, 3, 0), Vec(40, -8, 0)
    t = (-52 - 3) / (B - A)[1]
    out['5.2'] = ('val', 60 + t * (B - A)[0])
    a, b, c = Vec(1, 2, 0), Vec(-1, 1, 3), Vec(2, 0, 1)
    ok(not close(box(a, b, c), 0), 'a basis')
    P, Q, R = a - 2 * b + 3 * c, 2 * a + 3 * b - 4 * c, -7 * b + 10 * c
    ok(close(abs((Q - P) ^ (R - P)), 0) and close(P, (Q + R) / 2), 'collinear, A the midpoint of BC')
    out['5.3'] = ('key', 'A')
    x, y = solve2(1, 2, 7, 1, -1, 1)
    out['5.4'] = ('key', letter([(3, 2), (2, 3), (5, 1), (1, 3)].index((x, y))))
    out['5.5'] = ('num', F(3 + 1, 2) + (-1 - 2))

    def rank(vs):
        M = [list(map(F, v)) for v in vs]
        r = 0
        for col in range(3):
            piv = next((i for i in range(r, len(M)) if M[i][col] != 0), None)
            if piv is None:
                continue
            M[r], M[piv] = M[piv], M[r]
            for i in range(len(M)):
                if i != r and M[i][col] != 0:
                    f = M[i][col] / M[r][col]
                    M[i] = [p - f * q for p, q in zip(M[i], M[r])]
            r += 1
        return r
    a = Vec(2, -1, 5)
    sets = [[a, 2 * a], [I, J], [I, J, I + J], [I, J, K]]
    out['5.6'] = ('multi', {letter(i) for i, st in enumerate(sets) if rank(st) < len(st)})
    ok(not close(box(I + J, J + K, K + I), 0), 'independent')
    out['5.7'] = ('fact', 'not coplanar')
    b, c = Vec(5, 1, 0), Vec(1, 4, 0)           # A at the origin
    D, E = (2 * b + c) / 3, c / 2
    ok(close(abs(D - b) / abs(c - D), 0.5) and close(abs(E), abs(c - E)), 'BD : DC = 1 : 2 and E the midpoint of CA')
    s_, t_ = solve2(D[0], -(E - b)[0], b[0], D[1], -(E - b)[1], b[1])      # s d = b + t (e − b)
    out['5.8'] = ('num', float(s_ / (1 - s_)))

    def d(lam):
        Ap, Bp, Cp, Dp = Vec(1, -1, 1), Vec(lam, -3, 4), Vec(-1, 2, -3), Vec(2, -4, 6)
        return box(Bp - Ap, Cp - Ap, Dp - Ap)
    lam = -d(0) / (d(1) - d(0))
    ok(close(d(lam), 0), 'root')
    out['5.9'] = ('num', lam)
    return out


def L6():
    out = {}
    out['6.1'] = ('num', Vec(2, -1, 3) @ Vec(1, 4, -1))
    a, b = I + J, J + K
    out['6.2'] = ('val', math.degrees(acos((a @ b) / (abs(a) * abs(b)))))
    lam = 5 / 2
    ok(close(Vec(2, lam, 1) @ Vec(1, -2, 3), 0), 'perpendicular')
    out['6.3'] = ('num', lam)
    good = []
    for i, (l1, l2, l3) in enumerate([(1, 3, 1), (1, 5, 1), (-0.5, 4, 0), (0.5, 4, -2)]):
        a, b, c = Vec(2, l1, 3), Vec(4, 3 - l2, 6), Vec(3, 6, l3 - 1)
        if close(b, 2 * a) and close(a @ c, 0):
            good.append(i)
    ok(len(good) == 1, 'one admissible triple')
    out['6.4'] = ('key', letter(good[0]))
    a, b, c = I, -I, -I
    ok(close(abs(a - b) ** 2 + abs(a - c) ** 2, 8), '2020 example')
    out['6.5'] = ('num', abs(a + 2 * b) ** 2 + abs(a + 2 * c) ** 2)
    a, b, c = Vec(3, 0, 0), 4 * J, Vec(0, 0, 5)  # |a| = 3, |b| = 4, |c| = 5, each ⟂ the sum of the other two (the
                                                # conditions force Σ a·b = 0, so any such triple gives the same length)
    ok(close(a @ (b + c), 0) and close(b @ (c + a), 0) and close(c @ (a + b), 0), 'mutually perpendicular works')
    out['6.6'] = ('val', abs(a + b + c))
    a, b = I, rot_unit(pi / 3)
    roots = [1 + sqrt(7), 1 - sqrt(7)]
    ok(all(close((r * a + 2 * b) @ (3 * a - r * b), 0, 1e-9) for r in roots), 'roots')
    out['6.7'] = ('val', float(sum(-1 <= r <= 3 for r in roots)))
    a, b = I, rot_unit(pi / 4)
    p, q = abs(a + b), abs(a - b)
    ok(close((p + q) / (p - q), sqrt(2) + 1), '2025 ratio')
    out['6.8'] = ('val', p ** 2 / abs(a) ** 2)
    a, b, c = I, rot_unit(2 * pi / 3), rot_unit(4 * pi / 3)
    ok(close(abs(a - b) ** 2 + abs(b - c) ** 2 + abs(c - a) ** 2, 9), '2026 condition')
    ks = [k for k in (x / 1000 for x in range(-10000, 10001)) if close(abs(2 * a + k * b + k * c), 3, 1e-9)]
    out['6.9'] = ('val', max(ks))
    out['6.10'] = ('num', Vec(2, 3, -1) @ (Vec(3, 4, 1) - Vec(1, 0, 2)))
    return out


def L7():
    out = {}
    a, b = Vec(1, -2, 2), Vec(4, 1, 1)
    out['7.1'] = ('val', (a @ b) / abs(a))
    b = Vec(3, 1, -1)
    par, per = Vec(48, 16, -16) / 11, Vec(-4, -5, -17) / 11
    ok(close(per @ b, 0) and close(unit(par), unit(b)), 'components along and across')
    out['7.2'] = ('val', abs(par + per) ** 2)
    u = Vec(3, -1, 0)
    lam = bisect(lambda L: (u @ Vec(2, 1, -L)) / (abs(u) * abs(Vec(2, 1, -L))) - sqrt(5) / (2 * sqrt(7)), 0.01, 50)
    v = Vec(2, 1, -lam)
    v1 = (u @ v) / (u @ u) * u
    out['7.3'] = ('val', abs(v1) ** 2 + abs(v - v1) ** 2)
    AP, uu = Vec(6, 1, 1) - Vec(1, 0, 0), Vec(1, 2, 2)
    d2 = abs(AP) ** 2 - (AP @ unit(uu)) ** 2
    ok(close(d2, (abs(AP ^ uu) / abs(uu)) ** 2), 'both distance formulas agree')
    out['7.4'] = ('num', d2)
    p, q = Vec(5, 1, 0), Vec(2, 3, 0)
    foot = (p @ q) / (p @ p) * p
    r = foot - q
    ok(close(r @ p, 0), 'altitude ⟂ AD')
    opts = [3 * q - 3 * (p @ q) / (p @ p) * p, -q + (q @ p) / (p @ p) * p, q - (q @ p) / (p @ p) * p, -3 * q + 3 * (p @ q) / (p @ p) * p]
    out['7.5'] = ('key', key_of(opts, r))
    a, b = Vec(7, -4, -4), Vec(-2, -1, 2)
    w = 3 * unit(unit(a) + unit(b))
    ok(close(acos(unit(w) @ unit(a)), acos(unit(w) @ unit(b))), 'bisects the angle')
    out['7.6'] = ('val', w)
    rr, uh = Vec(1, 2, 0), unit(Vec(1, 1, 0))
    ref = 2 * (rr @ uh) * uh - rr
    ok(close(abs(ref), abs(rr)), 'length kept')
    out['7.7'] = ('val', ref)
    a, b = Vec(2, 3, -1), Vec(0, 1, 1)
    x, y = solve2(a @ a, a @ b, 0, a @ b, b @ b, 24)
    u = float(x) * a + float(y) * b
    ok(close(u @ a, 0) and close(u @ b, 24), '2018 vector')
    out['7.8'] = ('val', abs(u) ** 2)
    a, b, c = Vec(1, 1, 1), Vec(1, -1, 1), Vec(1, -1, -1)
    opts = [Vec(1, -3, 3), Vec(-3, -3, -1), Vec(3, -1, 3), Vec(1, 3, -3)]
    good = [i for i, v in enumerate(opts) if close(box(a, b, v), 0) and close((v @ c) / abs(c), 1 / sqrt(3))]
    ok(len(good) == 1, 'one option in the plane with the right projection')
    out['7.9'] = ('key', letter(good[0]))
    a, b, c = Vec(2, -1, 2), Vec(1, 2, -1), Vec(3, 2, -1)
    x, y = solve2(a @ c, b @ c, 0, a @ a, a @ b, 19 * abs(a))
    v = float(x) * a + float(y) * b
    ok(close(v @ c, 0) and close((v @ a) / abs(a), 19), '2021 vector')
    out['7.10'] = ('num', abs(2 * v) ** 2)
    a, c = Vec(1, 1, sqrt(2)), Vec(5, 1, sqrt(2))
    b1, b2 = solve2(1, 1, 2, 5, 1, -10)
    b = Vec(float(b1), float(b2), sqrt(2))
    ok(close((a @ b) / (a @ a) * a, a) and close((a + b) @ c, 0), '2019 vector')
    out['7.11'] = ('val', abs(b))
    a, b = Vec(1, 2, 1), Vec(2, 1, -1)
    opts = [Vec(0, 1, -2) / sqrt(5), Vec(1, -1, 1) / sqrt(3), Vec(-1, 1, -1) / sqrt(3), Vec(-1, 0, 1) / sqrt(2)]
    good = [i for i, v in enumerate(opts) if close(abs(v), 1) and close(v @ a, 0) and close(box(a, b, v), 0)]
    ok(len(good) == 1, 'one unit vector ⟂ a in the plane')
    out['7.12'] = ('key', letter(good[0]))
    AB, AD = Vec(2, 10, 11), Vec(-1, 2, 2)
    n = unit(AB ^ AD)
    th = acos(unit(AB) @ unit(AD))
    rotated = [abs(AD) * (cos(al) * unit(AD) + sin(al) * sg * (n ^ unit(AD))) for sg in (1, -1) for al in (pi / 2 - th,)]
    ok(any(close(v @ AB, 0) for v in rotated), 'turning AD by α = 90° − θ in the plane makes it ⟂ AB')
    out['7.13'] = ('val', cos(pi / 2 - th))
    return out


def L8():
    out = {}
    P, Q, R = Vec(0.3, -1.2, 0.5), Vec(4.1, 0.7, -0.2), Vec(1.6, 3.3, 1.1)
    n = (Q - P) ^ (R - P)
    # orthocentre: in the plane, SP ⟂ QR and SQ ⟂ RP
    Mx = [list(R - Q), list(P - R), list(n)]
    S = Vec(*map(float, solve3(Mx, [(R - Q) @ P, (P - R) @ Q, n @ P])))
    eq = lambda S_: (P @ Q + R @ S_, R @ P + Q @ S_, Q @ R + P @ S_)
    ok(close(eq(S)[0], eq(S)[1]) and close(eq(S)[1], eq(S)[2]), 'the orthocentre satisfies the condition')
    Gc = (P + Q + R) / 3
    Mo = [list(Q - P), list(R - P), list(n)]                      # circumcentre: equally far from P, Q, R, in the plane
    Oc = Vec(*map(float, solve3(Mo, [(Q @ Q - P @ P) / 2, (R @ R - P @ P) / 2, n @ P])))
    la, lb, lc = abs(R - Q), abs(P - R), abs(Q - P)
    Ic = (la * P + lb * Q + lc * R) / (la + lb + lc)
    fails = [not (close(eq(X)[0], eq(X)[1]) and close(eq(X)[1], eq(X)[2])) for X in (Gc, Oc, Ic)]
    ok(all(fails), 'the centroid, circumcentre and incentre do not')
    out['8.1'] = ('key', letter(['centroid', 'circumcentre', 'incentre', 'orthocentre'].index('orthocentre')))
    A0, B0, C0 = 2 * rot_unit(0.4), 2 * rot_unit(2.1), 2 * rot_unit(4.0)     # circumcentre at the origin
    X = -(A0 + B0 + C0)                                                      # move the origin so that o = (a+b+c)/4
    a, b, c, o = A0 - X, B0 - X, C0 - X, -X
    ok(close(o, (a + b + c) / 4), 'circumcentre at (a + b + c)/4')
    M2 = [list(c - b), list(a - c), list(K)]
    h = Vec(*map(float, solve3(M2, [(c - b) @ a, (a - c) @ b, 0])))
    out['8.2'] = ('key', key_of([a + b + c, -(a + b + c) / 2, (a + b + c) / 2, O], h))
    A, B = Vec(0, 0, 0), Vec(7, 0, 0)
    cx = (49 + 81 - 64) / 14
    C = Vec(cx, sqrt(81 - cx * cx), 0)
    ok(close(abs(C - A), 9) and close(abs(C - B), 8), 'sides 7, 9, 8')
    out['8.3'] = ('num', abs((B + C) / 2 - A))
    uu = Vec(2, -4, 4)
    cen, R = uu / 2, abs(uu) / 2
    for k in range(20):
        dvec = unit(Vec(cos(k), sin(2 * k), cos(3 * k + 1)))
        r = cen + R * dvec
        ok(close(r @ r, r @ uu), 'points of the sphere satisfy the equation')
    ok(close(R, 3) and close(abs(cen), R), 'radius 3, through the origin')
    out['8.4'] = ('key', 'B')
    c = Vec(2, -3, 6)
    r = 2 * unit(c)
    ok(close(abs(r) ** 2, 4), 'on the sphere')
    out['8.5'] = ('num', c @ r)
    r = (2 / 3) * Vec(1, 2, 2)
    ok(close(r @ Vec(1, 2, 2), 6), 'on the plane')
    out['8.6'] = ('num', abs(r) ** 2)
    a, b, c = I, rot_unit(2 * pi / 3), rot_unit(4 * pi / 3)
    best = abs(a - b) ** 2 + abs(b - c) ** 2 + abs(c - a) ** 2
    import random
    rnd = random.Random(7)
    for _ in range(2000):
        vs = [unit(Vec(rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))) for _ in range(3)]
        ok(abs(vs[0] - vs[1]) ** 2 + abs(vs[1] - vs[2]) ** 2 + abs(vs[2] - vs[0]) ** 2 <= best + 1e-9, 'never above 9')
    out['8.7'] = ('val', best)
    lams = [L for L in range(-50, 51) if close(abs(Vec(2, -1, 1) ^ Vec(0, L, 2)) ** 2, 53)]
    ok(len(lams) == 1, 'one integer λ')
    c = Vec(2, -1, 1) ^ Vec(0, lams[0], 2)
    best = max((c @ Vec(0, 2 * cos(t), 2 * sin(t))) ** 2 for t in (k * 2 * pi / 20000 for k in range(20000)))
    out['8.8'] = ('val', round(best, 3))
    return out


def L9():
    out = {}
    out['9.1'] = ('val', Vec(1, 2, -1) ^ Vec(3, -1, 2))
    n = Vec(1, -2, 3) ^ Vec(2, 3, -1)
    ah = [sg * unit(n) for sg in (1, -1) if close((sg * unit(n)) @ unit(Vec(1, 1, 1)), -1 / 3)][0]
    alphas = [al for al in (x / 1000 for x in range(-5000, 5001)) if abs(acos(max(-1, min(1, ah @ unit(Vec(1, al, 1))))) - pi / 3) < 2e-4]
    ok(alphas and all(close(al, alphas[0], 1e-2) for al in alphas), 'one α')
    al = bisect(lambda x: acos(ah @ unit(Vec(1, x, 1))) - pi / 3, alphas[0] - 0.01, alphas[0] + 0.01)
    out['9.2'] = ('val', al)
    th = math.asin(sqrt(65) / 9)
    a, b = I, rot_unit(th)
    c = 3 * a + 6 * b + 9 * (a ^ b)
    out['9.3'] = ('val', 9 * (c @ a) - 3 * (c @ b))
    a = Vec(1, 1, 2)
    b = sqrt(6) * (cos(pi / 4) * unit(a) + sin(pi / 4) * perp_unit(a))
    ok(close(abs(b) ** 2, 6) and close(a @ b, 3 * sqrt(2)), '2024 vectors')
    out['9.4'] = ('val', (a[1] ** 2 + a[2] ** 2) * abs(a ^ b) ** 2)
    g = lambda x: abs(Vec(3, 2, x) ^ Vec(1, -1, 1))
    xm = bisect(lambda x: g(x + 1e-6) - g(x - 1e-6), -100, 100)
    ok(close(g(xm), 5 * sqrt(1.5), 1e-6) and g(1e6) > 1e5, 'minimum 5√(3/2), unbounded above')
    out['9.5'] = ('key', 'D')   # [5√(3/2), ∞) is exactly option D
    a, b = Vec(2, 1, -2), Vec(1, 1, 0)
    nh = unit(a ^ b)
    m = unit(nh ^ a)
    c = sqrt(3) * nh + (2 / 3) * unit(a) + sqrt(5 / 9) * m
    ok(close(abs(c - a), 3) and close(abs((a ^ b) ^ c), 3) and close(acos((c @ (a ^ b)) / (abs(c) * abs(a ^ b))), pi / 6), '2017 c')
    out['9.6'] = ('val', a @ c)
    d = sqrt(2) * (cos(pi / 4) * nh + sin(pi / 4) * m)
    ok(close(abs(d - a), sqrt(11)) and close(abs((a ^ b) ^ d), 3) and close(acos((d @ (a ^ b)) / (abs(d) * abs(a ^ b))), pi / 4), '2026 d')
    out['9.7'] = ('val', a @ d)
    c = Vec(1, 2, -2)
    alpha = 10 / 3 * abs(c) - 6 - 2
    beta = [bt for bt in range(-20, 21) if close(Vec(3, -bt, 4) ^ c, Vec(-6, 10, 7))]
    ok(len(beta) == 1 and close((Vec(alpha, 3, -1) @ c) / abs(c), 10 / 3), '2022')
    out['9.8'] = ('val', alpha + beta[0])
    out['9.9'] = ('val', (Vec(1, 0, 3) - Vec(0, 1, 1)) ^ Vec(2, 3, -1))
    return out


def L10():
    out = {}
    d1, d2 = Vec(3, 1, -2), Vec(1, -3, 4)
    sa, sb = (d1 - d2) / 2, (d1 + d2) / 2         # sides recovered from the diagonals
    ok(close(sa + sb, d1) and close(sb - sa, d2), 'sides')
    out['10.1'] = ('val', abs(sa ^ sb))
    for al in (2, -2):
        ok(close(abs(Vec(1, al, 3) ^ Vec(3, -al, 1)), 8 * sqrt(3)), '2021 area')
    out['10.2'] = ('num', Vec(1, 2, 3) @ Vec(3, -2, 1))
    a = Vec(1, 2, 2)
    lam = bisect(lambda L: abs(a + ((a @ Vec(L, 0, 4)) / (a @ a)) * a) - 7, 0, 100)
    bb = Vec(lam, 0, 4)
    cc = ((a @ bb) / (a @ a)) * a
    out['10.3'] = ('num', abs(bb ^ cc))
    xyz = sqrt(10 * 12 * 14)
    x, y, z = xyz / 12, xyz / 14, xyz / 10
    Bv, Cv, Dv = Vec(x, 0, 0), Vec(0, y, 0), Vec(0, 0, z)
    ok(close(abs(Bv ^ Cv) / 2, 5) and close(abs(Cv ^ Dv) / 2, 6) and close(abs(Dv ^ Bv) / 2, 7), '2025 faces')
    out['10.4'] = ('val', abs((Cv - Bv) ^ (Dv - Bv)) / 2)
    n = Vec(1, 1, 1) ^ Vec(1, 2, 3)
    out['10.5'] = ('val', abs(Vec(2, 3, 1) @ n) / abs(n))
    P, uu = Vec(1, 2, 3), Vec(1, 1, 1)
    dd = abs(P ^ uu) / abs(uu)
    ok(close(dd ** 2, abs(P) ** 2 - (P @ unit(uu)) ** 2), 'both formulas')
    out['10.6'] = ('val', dd)
    a, b = I, rot_unit(2 * pi / 3)
    c = -(a + b)
    lam, dv = a @ b + b @ c + c @ a, (a ^ b) + (b ^ c) + (c ^ a)
    opts = [(-1.5, 3 * (a ^ b)), (1.5, 3 * (c ^ b)), (1.5, 2 * (a ^ c)), (-1.5, 3 * (c ^ b))]
    out['10.7'] = ('key', letter([i for i, (l, w) in enumerate(opts) if close(l, lam) and close(w, dv)][0]))
    a = Vec(12, 0, 0)
    b = Vec(-6, sqrt(12), 0)                    # |b| = 4√3 and a·b = −72, chosen so that b·c = 24
    c = -a - b
    ok(close(abs(b), 4 * sqrt(3)) and close(b @ c, 24), 'PQR')
    truth = [close(abs(c) ** 2 / 2 - abs(a), 12), close(abs(c) ** 2 / 2 + abs(a), 30),
             close(abs((a ^ b) + (c ^ a)), 48 * sqrt(3)), close(a @ b, -72)]
    out['10.8'] = ('multi', {letter(i) for i, t_ in enumerate(truth) if t_})
    Bp, Cp = O, Vec(2 * sqrt(3), 0, 0)
    ang = acos(1 / sqrt(3))
    Ap = Cp + 2 * rot_unit(ang)
    p, q, r = Cp - Bp, Ap - Cp, Ap - Bp
    ok(close((p @ q) / (abs(p) * abs(q)), 1 / sqrt(3)), 'triangle')
    out['10.9'] = ('val', abs(p ^ (q - 3 * r)) ** 2 + 3 * abs(r) ** 2)
    return out


def L11():
    out = {}
    out['11.1'] = ('num', box(I + J, J + K, K + I))
    A, B, C, D = Vec(1, 1, 1), Vec(2, 1, 3), Vec(3, 2, 2), Vec(3, 3, 4)
    out['11.2'] = ('val', abs(box(B - A, C - A, D - A)) / 6)
    det = lambda lam: box(Vec(-lam * lam, 1, 1), Vec(1, -lam * lam, 1), Vec(1, 1, -lam * lam))
    for lam in (0.3, 1.7, -2.2, 3.1):
        t_ = -lam * lam
        ok(close(det(lam), (t_ + 2) * (t_ - 1) ** 2), 'factorisation')
    roots = [s_ * sqrt(2) for s_ in (1, -1)]               # t = −2; t = 1 has no real λ
    ok(all(close(det(r), 0) for r in roots), 'roots ±√2')
    out['11.3'] = ('key', letter([0, 1, 2, 3].index(len(roots))))
    sols = [lam for lam in (x / 4 for x in range(-40, 41)) if close(box(Vec(1, 2, 4), Vec(1, lam, 4), Vec(2, 4, lam * lam - 1)), 0)]
    ok(sorted(sols) == [-3, 2, 3], 'λ = 2, ±3')
    nz = [Vec(1, 2, 4) ^ Vec(2, 4, l * l - 1) for l in sols if abs(Vec(1, 2, 4) ^ Vec(2, 4, l * l - 1)) > 0]
    ok(len(nz) == 1, 'one non-zero cross product')
    out['11.4'] = ('val', nz[0])
    cs = []
    for lam in (x / 4 for x in range(-40, 41)):
        u, v, w = Vec(1, 1, lam), Vec(1, 1, 3), Vec(2, 1, 1)
        if close(abs(box(u, v, w)), 1):
            cs.append((u @ w) / (abs(u) * abs(w)))
    ok(len(cs) == 2, 'two values of λ')
    out['11.5'] = ('val', cs)
    PR, SQ, PT = Vec(3, 1, -2), Vec(1, -3, -4), Vec(1, 2, 3)
    PQ, PS = (PR + SQ) / 2, (PR - SQ) / 2
    ok(close(PQ + PS, PR) and close(PQ - PS, SQ), 'sides from diagonals')
    out['11.6'] = ('val', abs(box(PT, PQ, PS)))
    a, b, c, d = Vec(1, 2, -5), Vec(3, 6, 3), Vec(17 / 5, 16 / 5, 7), Vec(2, 1, 1)
    X = (b + 2 * d) / 3
    truth = [not close(box(b - a, c - a, d - a), 0), close(X, (5 * c + 4 * a) / 9), close(X, (5 * c - 4 * a) / 1), close(abs(b ^ d) ** 2, 95)]
    ok(truth.count(True) == 1, 'exactly one true statement')
    out['11.7'] = ('key', letter(truth.index(True)))
    V = [Vec(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    cnt = sum(1 for i in range(8) for j in range(i + 1, 8) for k in range(j + 1, 8) if not close(box(V[i], V[j], V[k]), 0))
    out['11.8'] = ('num', math.log2(cnt))
    a, b, c = Vec(1, 2, -1), Vec(0, 3, 2), Vec(2, -1, 4)
    out['11.9'] = ('val', box(a ^ b, b ^ c, c ^ a) / box(a, b, c) ** 2)
    u, v, w = Vec(1, 2, 0), Vec(0, 1, 3), Vec(2, 0, 1)
    for p, q in ((1.3, -0.7), (2, 5), (-1.5, 0.4)):
        lhs = box(3 * u, p * v, p * w) - box(p * v, w, q * u) - box(2 * w, q * v, q * u)
        ok(close(lhs, (3 * p * p - p * q + 2 * q * q) * box(u, v, w)), 'expansion')
    ok(1 - 24 < 0, 'negative discriminant: only p = q = 0')
    out['11.10'] = ('opt', 'exactly one value')
    a = I
    b = rot_unit(pi / 3)
    cz = sqrt(1 - 0.25 - (0.5 - 0.25) ** 2 / (sqrt(3) / 2) ** 2)
    c = Vec(0.5, (0.5 - 0.25) / (sqrt(3) / 2), cz)
    ok(close(abs(c), 1) and close(a @ b, 0.5) and close(b @ c, 0.5) and close(c @ a, 0.5), 'unit, pairwise ½')
    out['11.11'] = ('val', abs(box(a, b, c)))
    A, d1, B, d2 = Vec(1, 2, 3), Vec(1, 0, 1), Vec(2, 1, 0), Vec(0, 1, 1)
    sd = abs(box(B - A, d1, d2)) / abs(d1 ^ d2)
    # brute force: the closest points, from the two perpendicularity conditions
    s_, t_ = solve2(d1 @ d1, -(d1 @ d2), (B - A) @ d1, d1 @ d2, -(d2 @ d2), (B - A) @ d2)
    ok(close(abs((A + float(s_) * d1) - (B + float(t_) * d2)), sd), 'common perpendicular')
    out['11.12'] = ('val', sd)
    a, b = Vec(2, -3, 1), Vec(3, 2, 5)
    cxb = (a ^ b) - Vec(-18, -3, 12)
    c0 = (b ^ cxb) / (b @ b)
    ok(close(c0 ^ b, cxb), 'particular c')
    t_ = (3 - a @ c0) / (a @ b)
    c = c0 + t_ * b
    ok(close((a - c) ^ b, Vec(-18, -3, 12)) and close(a @ c, 3), '2025 c')
    out['11.13'] = ('val', abs(a @ (b ^ c)))
    a, b, c = Vec(2, 7, -1), Vec(3, 0, 5), Vec(1, -1, 2)
    n = a ^ b
    d = (12 / (c @ n)) * n
    ok(close(d @ a, 0) and close(d @ b, 0) and close(c @ d, 12), '2023 d')
    out['11.14'] = ('val', Vec(-1, 1, -1) @ (c ^ d))
    return out


def L12():
    out = {}
    out['12.1'] = ('val', (I ^ J) ^ J)
    b, c = I, rot_unit(2 * pi / 3)
    a = rot_unit(5 * pi / 6)
    ok(close(a ^ (b ^ c), (sqrt(3) / 2) * (b + c)), '2016 example')
    out['12.2'] = ('val', acos(a @ b))
    b, c, a = I, Vec(-1 / 3, 2 * sqrt(2) / 3, 0), K
    ok(close((a ^ b) ^ c, (1 / 3) * abs(b) * abs(c) * a), '2015 example')
    out['12.3'] = ('val', abs(b ^ c) / (abs(b) * abs(c)))
    e1, e2 = I, rot_unit(pi / 3)
    e3 = Vec(0.5, (0.5 - 0.25) / (sqrt(3) / 2), sqrt(2 / 3))
    x, y, z = sqrt(2) * e1, sqrt(2) * e2, sqrt(2) * e3
    ok(close(x @ y, 1) and close(y @ z, 1) and close(z @ x, 1) and close(abs(z), sqrt(2)), 'pairwise π/3, length √2')
    a = 1.7 * (x ^ (y ^ z))
    b = -0.6 * (y ^ (z ^ x))
    ok(close(a @ x, 0) and close(a @ (y ^ z), 0) and close(b @ y, 0) and close(b @ (z ^ x), 0), 'the two conditions')
    truth = [close(b, (b @ z) * (z - x)), close(a, (a @ y) * (y - z)), close(a @ b, -(a @ y) * (b @ z)), close(a, (a @ y) * (z - y))]
    out['12.4'] = ('multi', {letter(i) for i, t_ in enumerate(truth) if t_})
    a, b = Vec(3, 0, 1) / sqrt(10), Vec(2, 3, -6) / 7
    out['12.5'] = ('val', (2 * a - b) @ ((a ^ b) ^ (a + 2 * b)))
    a, b = Vec(1, -2, 0) / sqrt(5), Vec(2, 1, 3) / sqrt(14)
    out['12.6'] = ('num', (2 * a + b) @ ((a ^ b) ^ (a - 2 * b)))
    a, b = Vec(-1, 1, 2), Vec(1, -1, -3)
    out['12.7'] = ('val', (a - b) @ ((a ^ b) ^ a))
    return out


def L13():
    out = {}
    a, b, c = Vec(1, 2, -1), Vec(1, -1, 0), Vec(1, -1, -1)
    t_ = -(c @ b) / (a @ b)
    r = c + t_ * a
    ok(close(r ^ a, c ^ a) and close(r @ b, 0), '2021 r')
    out['13.1'] = ('num', r @ a)
    a, b = Vec(2, -1, 3), Vec(3, -5, 1)
    ts = [t for t in (x / 4 for x in range(-40, 41)) if close((a + t * (a + b)) @ (b + t * (a + b)), 168)]
    ok(sorted(ts) == [-2, 1], 'two values of t')
    out['13.2'] = ('val', max(abs(t * (a + b)) ** 2 for t in ts))
    a, b = Vec(2, -5, 5), Vec(1, -1, 3)
    w = 2 * a + 3 * b
    c = (-97 / ((a - b) @ w)) * w
    ok(close(2 * (a ^ c) + 3 * (b ^ c), O) and close((a - b) @ c, -97), '2026 c')
    out['13.3'] = ('val', abs(c ^ K) ** 2)
    b = 4 * I
    c = 2 * rot_unit(pi / 3)
    a = unit(b - 2 * c)
    ok(close(a ^ b, 2 * (a ^ c)) and close(b @ c, 4), '2026 vectors')
    out['13.4'] = ('val', abs(a @ c))
    a, c = Vec(1, 1, 1), Vec(0, 1, -1)
    b = solve_cross_dot(a, c, 3)
    out['13.5'] = ('val', abs(b))
    a, c = Vec(0, 1, -1), Vec(1, -1, -1)
    b = solve_cross_dot(a, -c, 3)
    ok(close((a ^ b) + c, O), '2010 b')
    out['13.6'] = ('val', b)
    a, b = Vec(1, 2, 1), Vec(3, -3, 3)
    c = solve_cross_dot(a, b, 3)
    out['13.7'] = ('num', a @ ((c ^ b) - b - c))
    a, b = Vec(-1, 2, 2), Vec(8, 7, -3)
    for s_ in (x / 2 for x in range(-40, 41)):
        c = (s_ * a - (a ^ b)) / (a @ a)
        if close(c @ Vec(1, 1, 1), 4):
            break
    ok(close(a ^ c, b) and close(c @ Vec(1, 1, 1), 4), '2026 c')
    out['13.8'] = ('val', abs(a + c) ** 2)
    wh = Vec(1, 1, 2) / sqrt(6)
    for uh in (unit(Vec(1, -1, 0)), unit(Vec(2, 0, -1)), unit(Vec(3, 1, -2))):
        ok(close(uh @ wh, 0), 'û ⟂ ŵ')
        v0 = wh ^ uh
        ok(all(close(uh ^ (v0 + t * uh), wh) for t in (0, 1.3, -4)), 'infinitely many v')
    ok(not close(unit(Vec(1, -1, 1)) @ wh, 0), 'û must be ⟂ ŵ for a solution to exist')
    u_xy, u_xz = unit(Vec(1, -1, 0)), unit(Vec(2, 0, -1))
    truth = [False, True, close(abs(u_xy[0]), abs(u_xy[1])), close(2 * abs(u_xz[0]), abs(u_xz[2]))]
    out['13.9'] = ('multi', {letter(i) for i, t in enumerate(truth) if t})
    a, b = I, J
    xx = sqrt(1.5)
    c = xx * a + xx * b + (a ^ b)
    ok(close(abs(c), 2) and close(acos((c @ a) / 2), acos((c @ b) / 2)), '2018 c')
    out['13.10'] = ('num', 8 * ((c @ a) / 2) ** 2)
    a, b = I, rot_unit(pi / 3)
    c = Vec(0.5, (0.5 - 0.25) / (sqrt(3) / 2), sqrt(2 / 3))
    lhs = (a ^ b) + (b ^ c)
    p, q, r = map(float, solve3([[a[i], b[i], c[i]] for i in range(3)], list(lhs)))
    ok(close(p * a + q * b + r * c, lhs), 'p, q, r')
    out['13.11'] = ('num', (p * p + 2 * q * q + r * r) / (q * q))
    a, b, c = I + J, J + K, K + I
    ap = (b ^ c) / box(a, b, c)
    ok(close(a @ ap, 1) and close(b @ ap, 0) and close(c @ ap, 0), 'reciprocal')
    out['13.12'] = ('val', ap)
    u = Vec(2, 3, 4)
    vals = []
    for t in (1, -1):
        s_ = t * u                                  # a + b
        a = Vec(0.7, -1.1, 2.0)
        b = s_ - a
        ok(close(a ^ u, u ^ b) and close(abs(a + b), sqrt(29)), 'a construction')
        vals.append((a + b) @ Vec(-7, 2, 3))
    out['13.13'] = ('val', vals)
    return out


def L14():
    out = {}
    out['14.1'] = ('fact', 'memory check')
    ok(close(Vec(0, 1, -1) ^ Vec(1, -1, -1), Vec(-2, -1, -1)), 'spot the slip')
    out['14.2'] = ('fact', '(j − k) × (i − j − k) = −2i − j − k')
    a, b = I, rot_unit(pi / 3)
    ok(close((a + 2 * b) @ (5 * a - 4 * b), 0), 'perpendicular at 60°')
    out['14.3'] = ('val', math.degrees(acos(a @ b)))
    a, b, c = Vec(1, 2, 0), Vec(0, 1, 3), Vec(2, 0, 1)
    a = (12 / abs(box(a + b, b + c, c + a))) * a      # scale a so that the box on a + b, b + c, c + a has volume 12
    ok(close(abs(box(a + b, b + c, c + a)), 12), 'scaled')
    out['14.4'] = ('val', abs(box(a, b, c)))
    a = 2 * I
    th = math.asin(4 * sqrt(2) / 6)
    b = 3 * rot_unit(th)
    ok(close(abs(a ^ b), 4 * sqrt(2)), 'the cross product')
    out['14.5'] = ('num', abs(a @ b))
    return out


def L15():
    out = {}
    a, b = Vec(-1, 1, 3), Vec(1, 3, 1)
    lam, mu = solve2(a @ Vec(3, -6, 2), b @ Vec(3, -6, 2), 10, a @ Vec(1, 1, 1), b @ Vec(1, 1, 1), -2)
    out['15.1'] = ('val', abs(float(lam) * a + float(mu) * b) ** 2)
    v1, v2, v3 = Vec(2, -1, 2), Vec(1, 2, -2), K
    x, y, z = solve3([[2, -1, -1], [1, 2, -5], [0, 0, 1]], [0, 0, 1])
    a = Vec(float(x), float(y), float(z))
    ok(close((a @ v1) / abs(v1), (a @ v2) / abs(v2)) and close((a @ v2) / abs(v2), (a @ v3) / abs(v3)), 'equal projections')
    out['15.2'] = ('val', unit(a))
    a = Vec(3, -1, 2)
    c = (a ^ Vec(1, 0, -2)) ^ K
    out['15.3'] = ('val', ((c - 2 * J) @ a) / abs(a))
    a, b = Vec(1, -2, 3), Vec(2, 1, -1)
    v = a ^ b
    lam = (11 - (v[1] + v[2])) / v[0]
    c = Vec(lam, 1, 1)
    out['15.4'] = ('val', 9 * ((b @ c) / abs(c)) ** 2)
    f = lambda al: box(Vec(al, 1, 3), Vec(2, 1, -al), Vec(al, -2, 3))
    ok(all(f(al) < 0 for al in (x / 10 for x in range(-500, 501))) and close(f(0), -18), 'never zero')
    out['15.5'] = ('opt', 'is empty')
    a, b = Vec(1, -2, 1), Vec(1, -1, 1)
    t_ = -(a @ a) / (a @ b)
    c = a + t_ * b
    ok(close(b ^ c, b ^ a) and close(c @ a, 0), '2020 c')
    out['15.6'] = ('val', c @ b)
    a, b, c = Vec(1, 2, 1), Vec(3, -3, 3), Vec(2, -1, 2)
    d = (4 / (a @ (b - c))) * (b - c)
    ok(close(b ^ d, c ^ d) and close(a @ d, 4), '2025 d')
    out['15.7'] = ('num', abs(a ^ d) ** 2)
    a, b = Vec(1, 1, 1), Vec(3, 2, -1)
    res = set()
    for sg in (1, -1):
        d = sg * unit(a - b)
        for lam in (x / 2 for x in range(-20, 21)):
            cc = Vec(0, lam, -lam)
            if close(cc @ d, 1) and close(a ^ d, b ^ d):
                res.add(round(abs(3 * lam * d + (-lam) * cc) ** 2, 9))
    ok(len(res) == 1, 'both signs agree')
    out['15.8'] = ('num', res.pop())
    a = Vec(1, -1, 2)
    b = solve_cross_dot(a, Vec(2, 0, -1), 3)
    out['15.9'] = ('val', (b @ (a - b)) / abs(a - b))
    a0 = bisect(lambda x: box(Vec(x + 1, x, x), Vec(x, x + 1, x), Vec(x, x, x + 1)), -1, 0)
    p, q, r = Vec(a0 + 1, a0, a0), Vec(a0, a0 + 1, a0), Vec(a0, a0, a0 + 1)
    out['15.10'] = ('num', 3 * (p @ q) ** 2 / abs(r ^ q) ** 2)
    lam = bisect(lambda L: abs(Vec(1, 1, 1) @ Vec(3, 6, L - 5)) / abs(Vec(3, 6, L - 5)) - 1, -2, 10)
    roots = sorted(((6 * lam + sg * sqrt(36 * lam * lam - 20 * lam * lam)) / (2 * lam * lam)) for sg in (1, -1))
    out['15.11'] = ('val', 2 * roots[1] - roots[0])
    vals = {round(box(Vec(1, 0, -1), Vec(x, 1, 1 - x), Vec(y, x, 1 + x - y)), 9) for x in (-2, 0.5, 3) for y in (-1, 0, 4.5)}
    ok(vals == {1.0}, 'always 1')
    out['15.12'] = ('key', 'C')
    xs = bisect(lambda x: (-9 - 2 * x) / 7 - 3 / 7, -20, 20)       # x = a·b from the ratio condition
    a = 3 * I
    b = 4 * rot_unit(acos(xs / 12))
    c = -a - b
    ok(close((a @ (c - b)) / (c @ (a - b)), 3 / 7), 'the condition')
    out['15.13'] = ('num', abs(a ^ b) ** 2)
    sols = []
    for k in range(1, 4000):
        aa = k / 1000
        bb = 4 / aa
        PQ, PS, w = Vec(aa, bb, 0), Vec(aa, -bb, 0), Vec(1, 1, 0)
        u, v = (w @ PQ) / abs(PQ), (w @ PS) / abs(PS)
        if close(abs(u) + abs(v), abs(w), 1e-6):
            sols.append((aa, bb))
    ok(sols and all(close(s_[0], 2, 1e-2) for s_ in sols), 'a = b = 2')
    aa = bb = 2.0
    PQ, PS, w = Vec(aa, bb, 0), Vec(aa, -bb, 0), Vec(1, 1, 0)
    truth = [close(aa + bb, 4), close(aa - bb, 2), close(abs(PQ + PS), 4), close(unit(w), unit(unit(PQ) + unit(PS)))]
    out['15.14'] = ('multi', {letter(i) for i, t in enumerate(truth) if t})
    OA, OB = Vec(2, 2, 1), Vec(1, -2, 2)
    lam = bisect(lambda L: abs(OB ^ ((OB - L * OA) / 2)) - 4.5, 0.001, 10)
    OC = (OB - lam * OA) / 2
    dg1, dg2 = OA + OC, OA - OC
    acute = acos(abs(dg1 @ dg2) / (abs(dg1) * abs(dg2)))
    truth = [close((OC @ OA) / abs(OA), -1.5), close(abs(OA ^ OB) / 2, 4.5), close(abs((OB - OA) ^ (OC - OA)) / 2, 4.5), close(acute, pi / 3)]
    out['15.15'] = ('multi', {letter(i) for i, t in enumerate(truth) if t})
    a = Vec(1, 1, 1)
    bvec = (1 / sqrt(2)) * Vec(2, -1, -1)
    ok(close(bvec @ a, 0) and close(abs(bvec), abs(a)) and close(box(a, I, bvec), 0) and bvec @ I > 0, 'the rotated vector')
    xI = solve2(a[0], bvec[0], 1, a[1], bvec[1], 0)          # î = x a + y b with x, y > 0: î lies between them
    ok(xI[0] > 0 and xI[1] > 0, 'passes the x-axis on the way')
    out['15.16'] = ('val', bvec)
    b, c = I, rot_unit(2 * pi / 3)
    a = Vec(-1 / sqrt(2), 1 / sqrt(6), 1 / sqrt(3))
    ok(close(abs(a), 1) and not close(box(a, b, c), 0) and close(a ^ (b ^ c), (b + c) / sqrt(2)), 'an example')
    out['15.17'] = ('val', acos(a @ b))
    for th in (0.4, 1.1, 2.3):
        a, b = I, rot_unit(th)
        u, v = a - (a @ b) * b, a ^ b
        truth = [close(abs(v), abs(u)), close(abs(v), abs(u) + abs(u @ a)), close(abs(v), abs(u) + abs(u @ b)), close(abs(v), abs(u) + u @ (a + b))]
        ok(truth == [True, False, True, False], 'statements at θ = %s' % th)
    out['15.18'] = ('multi', {'A', 'C'})
    a, b = I, rot_unit(2 * pi / 3)
    c = -(a + b)
    ab, bc, ca, ac = a ^ b, b ^ c, c ^ a, a ^ c
    truth = [close(ab, O) and close(bc, O) and close(ca, O), close(ab, bc) and close(bc, ca) and not close(ab, O),
             close(ab, bc) and close(bc, ac) and not close(ab, O), close(ab @ bc, 0) and close(bc @ ca, 0) and close(ca @ ab, 0)]
    ok(truth.count(True) == 1, 'one true statement')
    out['15.19'] = ('key', letter(truth.index(True)))
    for th in (0.3, 0.9, 1.4):
        ah, bh = I, rot_unit(th)
        ts = [k * pi / 20000 for k in range(20001)]
        tb = max(ts, key=lambda t: abs(ah * cos(t) + bh * sin(t)))
        P = ah * cos(tb) + bh * sin(tb)
        cand = [(unit(ah + bh), sqrt(1 + ah @ bh)), (unit(ah - bh), sqrt(1 + ah @ bh)), (unit(ah + bh), sqrt(1 + 2 * (ah @ bh))), (unit(ah - bh), sqrt(1 + 2 * (ah @ bh)))]
        hits = [i for i, (uh, M) in enumerate(cand) if close(uh, unit(P), 1e-6) and close(M, abs(P), 1e-6)]
        ok(hits == [0], 'farthest point at θ = %s' % th)
    out['15.20'] = ('key', 'A')
    return out


def table():
    t = {}
    for f in (L1, L2, L3, L4, L5, L6, L7, L8, L9, L10, L11, L12, L13, L14, L15):
        t.update(f())
    return t
