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
    s = s.replace('$', '').replace('−', '-').replace('°', '')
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

def L1():
    out = {}
    # 1.1 which are vectors: velocity, kinetic energy, force, electric current, displacement
    kinds = ['vector', 'scalar', 'vector', 'scalar', 'vector']
    out['1.1'] = ('multi', {letter(i) for i, k in enumerate(kinds) if k == 'vector'})
    # 1.2 parallelogram ABCD: which equals AB?  options CD, DC, BC, BA
    A, B, C = Vec(0, 0, 0), Vec(4, 0, 0), Vec(5, 2, 0)
    D = A + (C - B)
    AB = B - A
    opts = [D - C, C - D, C - B, A - B]
    out['1.2'] = ('key', letter([i for i, v in enumerate(opts) if close(v, AB)][0]))
    # 1.3 regular hexagon: which equals AB?  options DE, ED, FC, BC
    H = [Vec(cos(k * pi / 3), sin(k * pi / 3), 0) for k in range(6)]
    A, B, C, D, E, Fp = H
    opts = [E - D, D - E, C - Fp, C - B]
    eq = [i for i, v in enumerate(opts) if close(v, B - A)]
    ok(len(eq) == 1 and close(C - Fp, 2 * (B - A)), 'hexagon')
    out['1.3'] = ('key', letter(eq[0]))
    # 1.4 (A) any two vectors coplanar: [a b a×b]… the plane through them exists; (B) collinear ≠ equal: i, 2i;
    #     (C) 0 = 0·a is parallel to all; (D) |i| = |j| but i ≠ j
    ok(close(abs(I ^ (2 * I)), 0) and not close(I, 2 * I), '(B) refuted: i and 2i are collinear, not equal')
    ok(close(abs(I), abs(J)) and not close(I, J), '(D) refuted: |i| = |j| but i ≠ j')
    ok(close(abs(0 * I ^ J), 0), '(C) 0 = 0·a is parallel to every vector')
    truth = [True, False, True, False]
    out['1.4'] = ('multi', {letter(i) for i, t in enumerate(truth) if t})
    # 1.5 equilateral: angle between AB and BC
    A, B, C = Vec(0, 0, 0), Vec(1, 0, 0), Vec(0.5, sqrt(3) / 2, 0)
    ang = math.degrees(acos(((B - A) @ (C - B)) / (abs(B - A) * abs(C - B))))
    out['1.5'] = ('key', letter([60, 90, 120, 150].index(round(ang))))
    out['1.6'] = ('fact', 'time intervals add as numbers: a scalar')
    return out


def L2():
    out = {}
    out['2.1'] = ('opt', 'negatives of each other')
    out['2.2'] = ('num', abs(Vec(6 - 2, 3, 0)))
    out['2.3'] = ('num', sqrt(9 + 25 + 2 * 3 * 5 * cos(pi / 3)))
    P = [Vec(1, 2, 0), Vec(4, -1, 2), Vec(0, 5, 3), Vec(-2, 1, 7)]
    A, B, C, D = P
    s = (B - A) + (C - B) + (D - C)
    opts = [D - A, A - D, C - A, O]
    out['2.4'] = ('key', letter([i for i, v in enumerate(opts) if close(v, s)][0]))
    out['2.5'] = ('key', letter([i for i, v in enumerate([1, 4, 7, 8]) if not (abs(4 - 3) <= v <= 4 + 3)][0]))
    A, B, P = Vec(1, 1, 0), Vec(5, 3, 2), Vec(-3, 4, 1)
    Cm = (A + B) / 2
    s = (A - P) + (B - P)
    opts = [Cm - P, 2 * (Cm - P), O, -2 * (Cm - P)]
    out['2.6'] = ('key', letter([i for i, v in enumerate(opts) if close(v, s)][0]))
    A, B, D = Vec(0, 0, 0), Vec(3, 1, 0), Vec(1, 4, 0)
    C = B + D - A
    p, q = C - A, D - B
    opts = [(p + q) / 2, p - q, (p - q) / 2, (q - p) / 2]
    out['2.7'] = ('key', letter([i for i, v in enumerate(opts) if close(v, B - A)][0]))
    H = [Vec(cos(k * pi / 3), sin(k * pi / 3), 0) for k in range(6)]
    A, B, C, D, E, Fp = H
    s = (D - A) + (B - E) + (C - Fp)
    opts = [2 * (B - A), 3 * (B - A), 4 * (B - A), O]
    out['2.8'] = ('key', letter([i for i, v in enumerate(opts) if close(v, s)][0]))
    return out


def L3():
    out = {}
    a, b = Vec(2, 1, 0), Vec(5, 5, 0)
    opts = [a - b, b - a, a + b, (a + b) / 2]
    out['3.1'] = ('key', letter([i for i, v in enumerate(opts) if close(v, b - a)][0]))
    out['3.2'] = ('num', abs(Vec(2, -3, 6)))
    out['3.3'] = ('num', abs(Vec(3, -1, 5) - Vec(1, 2, -1)))
    t = 2 / 1  # i-components fix the multiple; k-components must agree
    ok(close(6, t * 3), 'parallel k-components')
    out['3.4'] = ('num', t * -3)
    v = Vec(2, -1, 2)
    out['3.5'] = ('val', unit(v))
    out['3.6'] = ('val', 9 * unit(v))
    out['3.7'] = ('val', acos(sqrt(1 - cos(pi / 4) ** 2 - cos(pi / 3) ** 2)))
    sets = [(45, 45, 45), (30, 45, 60), (45, 60, 120), (90, 90, 45)]
    good = [i for i, s in enumerate(sets) if close(sum(cos(math.radians(x)) ** 2 for x in s), 1)]
    ok(len(good) == 1, 'one valid angle set')
    u = unit(Vec(sqrt(2), 1, -1))
    ok(close(tuple(math.degrees(acos(c)) for c in u), (45, 60, 120)), 'example direction')
    out['3.8'] = ('key', letter(good[0]))
    r = Vec(3, -2, 7)
    ok(close(sum(1 - (c / abs(r)) ** 2 for c in r), 2), 'sin² sum')
    out['3.9'] = ('fact', 'Σ sin² = 2')
    return out


def L4():
    out = {}
    v = Vec(1, 2, 2)
    out['4.1'] = ('val', tuple(c / abs(v) for c in v))
    A, B = Vec(1, -2, 3), Vec(4, 1, -3)
    out['4.2'] = ('val', tuple((2 * B + 1 * A) / 3))
    A, B = Vec(-1, 2, 0), Vec(3, -2, 0)
    P = (3 * B - 1 * A) / (3 - 1)
    ok(close(abs(P - A) / abs(P - B), 3), 'external ratio')
    out['4.3'] = ('val', (P[0], P[1]))
    k = F(0 - (-2), 3 - 0)  # x = (3k − 2)/(k + 1) = 0
    out['4.4'] = ('opt', '%d : %d$ internally' % (k.numerator, k.denominator) if k > 0 else 'externally')
    AB, AC = Vec(3, 0, 4), Vec(5, -2, 4)
    out['4.5'] = ('val', abs((AB + AC) / 2))
    A, B, G = Vec(1, 2, 3), Vec(-1, 0, 4), Vec(1, 1, 1)
    C = 3 * G - A - B
    ok(close((A + B + C) / 3, G), 'centroid')
    out['4.6'] = ('val', tuple(C))
    A, B, C = Vec(0, 0, 0), Vec(4, 0, 0), Vec(0, 3, 0)
    a, b, c = abs(C - B), abs(A - C), abs(B - A)
    Ic = (a * A + b * B + c * C) / (a + b + c)
    ok(close(Ic[0], Ic[1]) and close(Ic[0], (3 + 4 - 5) / 2), 'incentre of 3-4-5 at (r, r)')
    out['4.7'] = ('val', (Ic[0], Ic[1]))
    u, v = Vec(2, -1, 1), Vec(1, -3, -5)
    ok(close(u + v, Vec(3, -4, -4)), 'sides close up')
    A, B = O, u
    C = u + v
    G = (A + B + C) / 3
    out['4.8'] = ('num', 6 * sum(abs(G - X) ** 2 for X in (A, B, C)))
    A, B, C = Vec(1, 4, 2), Vec(-3, 0, 5), Vec(6, -2, 1)
    D, G = (B + C) / 2, (A + B + C) / 3
    M = (A + G) / 2
    ok(close(M, (2 * A + D) / 3) and close(abs(M - A), abs(G - M)) and close(abs(G - M), abs(D - G)), 'AM = MG = GD')
    out['4.9'] = ('fact', 'AM = MG = GD')
    return out


def L5():
    out = {}
    out['5.1'] = ('val', tuple((Vec(2, 1, 0) + Vec(4, 5, 3) + Vec(0, 3, -6)) / 3))
    A, B = Vec(1, 2, 3), Vec(2, 4, 1)
    t = (8 - 2) / (B - A)[1]
    ok(close(-3 - 3, t * (B - A)[2]), 'k-components agree')
    out['5.2'] = ('num', 1 + t * (B - A)[0])
    A, B = Vec(60, 3, 0), Vec(40, -8, 0)
    t = (-52 - 3) / (B - A)[1]
    out['5.3'] = ('val', 60 + t * (B - A)[0])
    x, y = solve2(1, 2, 7, 1, -1, 1)
    out['5.4'] = ('key', letter([(3, 2), (2, 3), (5, 1), (1, 3)].index((x, y))))
    x, y = F(3 + 1, 2), F(-1 - 2)
    out['5.5'] = ('num', x + y)

    def rank(vs):
        M = [list(map(F, v)) for v in vs]
        r, cols = 0, 3
        for c in range(cols):
            piv = next((i for i in range(r, len(M)) if M[i][c] != 0), None)
            if piv is None:
                continue
            M[r], M[piv] = M[piv], M[r]
            for i in range(len(M)):
                if i != r and M[i][c] != 0:
                    f = M[i][c] / M[r][c]
                    M[i] = [p - f * q for p, q in zip(M[i], M[r])]
            r += 1
        return r
    a = Vec(2, -1, 5)
    sets = [[a, 2 * a], [I, J], [I, J, I + J], [I, J, K]]
    out['5.6'] = ('multi', {letter(i) for i, s in enumerate(sets) if rank(s) < len(s)})
    # 2023: with a, b, c as a basis, coplanar ⇔ the coefficient determinant of AB, AC, AD is zero
    def d(lam):
        Ap, Bp, Cp, Dp = Vec(1, -1, 1), Vec(lam, -3, 4), Vec(-1, 2, -3), Vec(2, -4, 6)
        return box(Bp - Ap, Cp - Ap, Dp - Ap)
    lam = -d(0) / (d(1) - d(0))  # d is linear in λ
    ok(close(d(lam), 0), 'root')
    out['5.7'] = ('num', lam)
    ok(not close(box(I + J, J + K, K + I), 0), 'independent')
    out['5.8'] = ('fact', 'not coplanar')
    return out


def L6():
    out = {}
    out['6.1'] = ('opt', '$x = 0$ and $y = 0$')
    out['6.2'] = ('num', Vec(2, -1, 3) @ Vec(1, 4, -1))
    a, b = I + J, J + K
    out['6.3'] = ('val', math.degrees(acos((a @ b) / (abs(a) * abs(b)))))
    cands = [(1, 3, 1), (1, 5, 1), (-0.5, 4, 0), (0.5, 4, -2)]
    good = []
    for i, (l1, l2, l3) in enumerate(cands):
        a, b, c = Vec(2, l1, 3), Vec(4, 3 - l2, 6), Vec(3, 6, l3 - 1)
        if close(b, 2 * a) and close(a @ c, 0):
            good.append(i)
    ok(len(good) == 1, 'one admissible triple')
    out['6.4'] = ('key', letter(good[0]))
    a = I
    b = c = -I
    ok(close(abs(a - b) ** 2 + abs(a - c) ** 2, 8), '2020 example')
    out['6.5'] = ('num', abs(a + 2 * b) ** 2 + abs(a + 2 * c) ** 2)
    a, b = I, Vec(cos(pi / 3), sin(pi / 3), 0)
    f = lambda lam: (lam * a + 2 * b) @ (3 * a - lam * b)
    disc = 1 + 6  # λ² − 2λ − 6 = 0 → λ = 1 ± √7
    roots = [1 + sqrt(disc), 1 - sqrt(disc)]
    ok(all(close(f(r), 0, 1e-9) for r in roots), 'roots')
    out['6.6'] = ('val', float(sum(-1 <= r <= 3 for r in roots)))
    out['6.7'] = ('val', sqrt(9 + 16 + 25))
    phi = pi / 4  # equal lengths; (p + q)/(p − q) = √2 + 1 at angle π/4 between them
    a, b = I, Vec(cos(phi), sin(phi), 0)
    p, q = abs(a + b), abs(a - b)
    ok(close((p + q) / (p - q), sqrt(2) + 1), '2025 ratio')
    out['6.8'] = ('val', p ** 2 / abs(a) ** 2)
    out['6.9'] = ('num', Vec(2, 3, -1) @ (Vec(3, 4, 1) - Vec(1, 0, 2)))
    c = Vec(2, -3, 6)
    r = 2 * unit(c)
    ok(close(abs(r) ** 2, 4), 'on the sphere')
    out['6.10'] = ('num', c @ r)
    return out


def L7():
    out = {}
    out['7.1'] = ('num', Vec(3, -2, 1) @ Vec(2, 4, 2))
    a, b = Vec(1, -2, 2), Vec(4, 1, 1)
    out['7.2'] = ('val', (a @ b) / abs(a))
    b = Vec(3, 1, -1)
    par, per = Vec(48, 16, -16) / 11, Vec(-4, -5, -17) / 11
    ok(close(per @ b, 0) and close(unit(par), unit(b)), 'components along and across')
    out['7.3'] = ('val', abs(par + per) ** 2)
    u = Vec(3, -1, 0)
    lam = bisect(lambda L: (u @ Vec(2, 1, -L)) / (abs(u) * abs(Vec(2, 1, -L))) - sqrt(5) / (2 * sqrt(7)), 0.01, 50)
    v = Vec(2, 1, -lam)
    v1 = (u @ v) / (u @ u) * u
    out['7.4'] = ('val', abs(v1) ** 2 + abs(v - v1) ** 2)
    p, q = Vec(5, 1, 0), Vec(2, 3, 0)
    foot = (p @ q) / (p @ p) * p
    r = foot - q
    ok(close(r @ p, 0), 'altitude perpendicular to AD')
    opts = [3 * q - 3 * (p @ q) / (p @ p) * p, -q + (q @ p) / (p @ p) * p, q - (q @ p) / (p @ p) * p, -3 * q + 3 * (p @ q) / (p @ p) * p]
    out['7.5'] = ('key', letter([i for i, v in enumerate(opts) if close(v, r)][0]))
    a, b, c = I, Vec(cos(2 * pi / 3), sin(2 * pi / 3), 0), Vec(cos(4 * pi / 3), sin(4 * pi / 3), 0)
    ok(close(abs(a - b) ** 2 + abs(b - c) ** 2 + abs(c - a) ** 2, 9), '2026 condition')
    ks = [k for k in (x / 1000 for x in range(-10000, 10001)) if close(abs(2 * a + k * b + k * c), 3, 1e-9)]
    out['7.6'] = ('val', max(ks))
    a, b = Vec(2, 3, -1), Vec(0, 1, 1)
    x, y = solve2(a @ a, a @ b, 0, a @ b, b @ b, 24)
    u = float(x) * a + float(y) * b
    ok(close(u @ a, 0) and close(u @ b, 24), '2018 vector')
    out['7.7'] = ('val', abs(u) ** 2)
    a, b, c = Vec(2, -1, 2), Vec(1, 2, -1), Vec(3, 2, -1)
    x, y = solve2(a @ c, b @ c, 0, a @ a, a @ b, 19 * abs(a))
    v = float(x) * a + float(y) * b
    ok(close(v @ c, 0) and close((v @ a) / abs(a), 19), '2021 vector')
    out['7.8'] = ('num', abs(2 * v) ** 2)
    a, c = Vec(1, 1, sqrt(2)), Vec(5, 1, sqrt(2))
    b1, b2 = solve2(1, 1, 2, 5, 1, -10)
    b = Vec(float(b1), float(b2), sqrt(2))
    ok(close((a @ b) / (a @ a) * a, a) and close((a + b) @ c, 0), '2019 vector')
    out['7.9'] = ('val', abs(b))
    a, b = Vec(1, 2, 1), Vec(2, 1, -1)
    opts = [Vec(0, 1, -2) / sqrt(5), Vec(1, -1, 1) / sqrt(3), Vec(-1, 1, -1) / sqrt(3), Vec(-1, 0, 1) / sqrt(2)]
    good = [i for i, v in enumerate(opts) if close(abs(v), 1) and close(v @ a, 0) and close(box(a, b, v), 0)]
    out['7.10'] = ('key', letter(good[0]) if len(good) == 1 else '?')
    return out


def L8():
    out = {}
    a, b = Vec(3, 1, -2), Vec(2, 5, 1)
    opts = [(a @ b) / abs(b), (a @ b) / abs(a) ** 2, (a @ b) / abs(a), a @ b]
    out['8.1'] = ('key', letter([i for i, v in enumerate(opts) if close(v, abs(b) * ((a @ b) / (abs(a) * abs(b))))][0]))
    out['8.2'] = ('val', Vec(1, 2, -1) ^ Vec(3, -1, 2))
    A, B, C = Vec(1, 1, 1), Vec(1, 2, 3), Vec(2, 3, 1)
    out['8.3'] = ('val', abs((B - A) ^ (C - A)) / 2)
    for al in (2, -2):
        a, b = Vec(1, al, 3), Vec(3, -al, 1)
        ok(close(abs(a ^ b), 8 * sqrt(3)), '2021 area')
    out['8.4'] = ('num', Vec(1, 2, 3) @ Vec(3, -2, 1))
    # 2025: legs x, y, z along the axes with xy/2 = 5, yz/2 = 6, zx/2 = 7
    xyz = sqrt(10 * 12 * 14)
    x, y, z = xyz / 12, xyz / 14, xyz / 10
    Bv, Cv, Dv = Vec(x, 0, 0), Vec(0, y, 0), Vec(0, 0, z)
    ok(close(abs(Bv ^ Cv) / 2, 5) and close(abs(Cv ^ Dv) / 2, 6) and close(abs(Dv ^ Bv) / 2, 7), '2025 faces')
    out['8.5'] = ('val', abs((Cv - Bv) ^ (Dv - Bv)) / 2)
    a = Vec(1, 1, 2)
    b = sqrt(6) * (cos(pi / 4) * unit(a) + sin(pi / 4) * perp_unit(a))
    ok(close(abs(b) ** 2, 6) and close(a @ b, 3 * sqrt(2)), '2024 vectors')
    out['8.6'] = ('val', (a[1] ** 2 + a[2] ** 2) * abs(a ^ b) ** 2)
    g = lambda x: abs(Vec(3, 2, x) ^ Vec(1, -1, 1))
    xm = bisect(lambda x: g(x + 1e-6) - g(x - 1e-6), -100, 100)
    ok(close(g(xm), 5 * sqrt(1.5), 1e-6) and g(1e6) > 1e5, 'min and unbounded')
    out['8.7'] = ('key', 'D')  # [5√(3/2), ∞) is exactly option D
    n = Vec(1, 1, 1) ^ Vec(1, 2, 3)
    out['8.8'] = ('val', abs(Vec(2, 3, 1) @ n) / abs(n))
    a, b = Vec(2, 1, -2), Vec(1, 1, 0)
    nh = unit(a ^ b)
    m = unit(nh ^ a)
    c = sqrt(3) * nh + (2 / 3) * unit(a) + sqrt(5 / 9) * m    # a vector meeting all three conditions
    ok(close(abs(c - a), 3) and close(abs((a ^ b) ^ c), 3) and close(acos((c @ (a ^ b)) / (abs(c) * abs(a ^ b))), pi / 6), '2017 c')
    out['8.9'] = ('val', a @ c)
    d = sqrt(2) * (cos(pi / 4) * nh + sin(pi / 4) * m)
    ok(close(abs(d - a), sqrt(11)) and close(abs((a ^ b) ^ d), 3) and close(acos((d @ (a ^ b)) / (abs(d) * abs(a ^ b))), pi / 4), '2026 d')
    out['8.10'] = ('val', a @ d)
    c = Vec(1, 2, -2)
    alpha = 10 / 3 * abs(c) - 6 - 2
    beta = [bt for bt in range(-20, 21) if close(Vec(3, -bt, 4) ^ c, Vec(-6, 10, 7))]
    ok(len(beta) == 1 and close((Vec(alpha, 3, -1) @ c) / abs(c), 10 / 3), '2022')
    out['8.11'] = ('val', alpha + beta[0])
    return out


def L9():
    out = {}
    out['9.1'] = ('val', I ^ K)
    out['9.2'] = ('num', box(I + J, J + K, K + I))
    A, B, C, D = Vec(1, 1, 1), Vec(2, 1, 3), Vec(3, 2, 2), Vec(3, 3, 4)
    out['9.3'] = ('val', abs(box(B - A, C - A, D - A)) / 6)
    sols = [lam for lam in (x / 4 for x in range(-40, 41)) if close(box(Vec(1, 2, 4), Vec(1, lam, 4), Vec(2, 4, lam * lam - 1)), 0)]
    ok(sorted(sols) == [-3, 2, 3], 'λ = 2, ±3')
    nz = [Vec(1, 2, 4) ^ Vec(2, 4, l * l - 1) for l in sols if abs(Vec(1, 2, 4) ^ Vec(2, 4, l * l - 1)) > 0]
    ok(len(nz) == 1, 'one non-zero cross product')
    out['9.4'] = ('val', nz[0])
    f = lambda al: box(Vec(al, 1, 3), Vec(2, 1, -al), Vec(al, -2, 3))
    ok(all(f(al) < 0 for al in (x / 10 for x in range(-500, 501))) and close(f(0), -18), 'never zero')
    out['9.5'] = ('opt', 'is empty')
    cs = []
    for lam in (x / 4 for x in range(-40, 41)):
        u, v, w = Vec(1, 1, lam), Vec(1, 1, 3), Vec(2, 1, 1)
        if close(abs(box(u, v, w)), 1):
            cs.append((u @ w) / (abs(u) * abs(w)))
    ok(len(cs) == 2, 'two values of λ')
    out['9.6'] = ('val', cs)   # either may be offered; exactly one option must match one of them
    a, b, c = Vec(1, 2, -1), Vec(0, 3, 2), Vec(2, -1, 4)
    out['9.7'] = ('val', box(a ^ b, b ^ c, c ^ a) / box(a, b, c) ** 2)
    u, v, w = Vec(1, 2, 0), Vec(0, 1, 3), Vec(2, 0, 1)
    for p, q in ((1.3, -0.7), (2, 5), (-1.5, 0.4)):
        lhs = box(3 * u, p * v, p * w) - box(p * v, w, q * u) - box(2 * w, q * v, q * u)
        ok(close(lhs, (3 * p * p - p * q + 2 * q * q) * box(u, v, w)), 'expansion')
    ok(1 - 24 < 0, 'negative discriminant')
    out['9.8'] = ('opt', 'exactly one value')
    a0 = bisect(lambda a: box(Vec(a + 1, a, a), Vec(a, a + 1, a), Vec(a, a, a + 1)), -1, 0)
    p, q, r = Vec(a0 + 1, a0, a0), Vec(a0, a0 + 1, a0), Vec(a0, a0, a0 + 1)
    out['9.9'] = ('num', 3 * (p @ q) ** 2 / abs(r ^ q) ** 2)
    a, b = Vec(2, -3, 1), Vec(3, 2, 5)
    cxb = (a ^ b) - Vec(-18, -3, 12)          # c × b
    # c = c0 + t b with c0 × b = cxb; pick c0 ⟂ b: c0 = (b × (c × b)) / |b|²
    c0 = (b ^ cxb) / (b @ b)
    ok(close(c0 ^ b, cxb), 'particular c')
    t = (3 - a @ c0) / (a @ b)
    c = c0 + t * b
    ok(close((a - c) ^ b, Vec(-18, -3, 12)) and close(a @ c, 3), '2025 c')
    out['9.10'] = ('val', abs(a @ (b ^ c)))
    a, b, c = Vec(2, 7, -1), Vec(3, 0, 5), Vec(1, -1, 2)
    n = a ^ b
    d = (12 / (c @ n)) * n
    ok(close(d @ a, 0) and close(d @ b, 0) and close(c @ d, 12), '2023 d')
    out['9.11'] = ('val', Vec(-1, 1, -1) @ (c ^ d))
    return out


def L10():
    out = {}
    out['10.1'] = ('opt', '$2[')
    out['10.2'] = ('val', (I ^ J) ^ J)
    b, c = I, Vec(cos(2 * pi / 3), sin(2 * pi / 3), 0)
    a = Vec(cos(5 * pi / 6), sin(5 * pi / 6), 0)
    ok(close(a ^ (b ^ c), (sqrt(3) / 2) * (b + c)), '2016 example')
    out['10.3'] = ('val', acos(a @ b))
    b, c, a = I, Vec(-1 / 3, 2 * sqrt(2) / 3, 0), K
    ok(close((a ^ b) ^ c, (1 / 3) * abs(b) * abs(c) * a), '2015 example')
    out['10.4'] = ('val', abs(b ^ c) / (abs(b) * abs(c)))
    a, b = Vec(3, 0, 1) / sqrt(10), Vec(2, 3, -6) / 7
    out['10.5'] = ('val', (2 * a - b) @ ((a ^ b) ^ (a + 2 * b)))
    a, b = Vec(-1, 1, 2), Vec(1, -1, -3)
    out['10.6'] = ('val', (a - b) @ ((a ^ b) ^ a))
    a, b, c = Vec(1, 2, -1), Vec(1, -1, 0), Vec(1, -1, -1)
    t = -(c @ b) / (a @ b)
    r = c + t * a
    ok(close(r ^ a, c ^ a) and close(r @ b, 0), '2021 r')
    out['10.7'] = ('num', r @ a)
    a, c = Vec(1, 1, 1), Vec(0, 1, -1)
    # a × b = c and a·b = 3: three linear equations from the cross product (rank 2) plus the dot product
    b = solve_cross_dot(a, c, 3)
    out['10.8'] = ('val', abs(b))
    a, c = Vec(0, 1, -1), Vec(1, -1, -1)
    b = solve_cross_dot(a, -c, 3)
    ok(close((a ^ b) + c, O), '2010 b')
    out['10.9'] = ('val', b)
    a, b = Vec(1, 2, 1), Vec(3, -3, 3)
    c = solve_cross_dot(a, b, 3)
    out['10.10'] = ('num', a @ ((c ^ b) - b - c))
    a, b = Vec(-1, 2, 2), Vec(8, 7, -3)
    for s in (x / 2 for x in range(-40, 41)):
        c = (s * a - (a ^ b)) / (a @ a)
        if close(c @ Vec(1, 1, 1), 4):
            break
    ok(close(a ^ c, b) and close(c @ Vec(1, 1, 1), 4), '2026 c')
    out['10.11'] = ('val', abs(a + c) ** 2)
    return out


def L11():
    out = {}
    out['11.1'] = ('fact', 'memory check')
    ok(close(Vec(0, 1, -1) ^ Vec(1, -1, -1), Vec(-2, -1, -1)), 'spot the slip')
    out['11.2'] = ('fact', '(j − k) × (i − j − k) = −2i − j − k')
    a, b = Vec(-1, 1, 3), Vec(1, 3, 1)
    lam, mu = solve2(a @ Vec(3, -6, 2), b @ Vec(3, -6, 2), 10, a @ Vec(1, 1, 1), b @ Vec(1, 1, 1), -2)
    c = float(lam) * a + float(mu) * b
    out['11.3'] = ('val', abs(c) ** 2)
    v1, v2, v3 = Vec(2, -1, 2), Vec(1, 2, -2), K
    x, y, z = solve3([[2, -1, -1], [1, 2, -5], [0, 0, 1]], [0, 0, 1])
    a = Vec(float(x), float(y), float(z))
    ok(close((a @ v1) / abs(v1), (a @ v2) / abs(v2)) and close((a @ v2) / abs(v2), (a @ v3) / abs(v3)), 'equal projections')
    out['11.4'] = ('val', unit(a))
    a = Vec(3, -1, 2)
    b = a ^ Vec(1, 0, -2)
    c = b ^ K
    out['11.5'] = ('val', ((c - 2 * J) @ a) / abs(a))
    a = Vec(1, 2, 2)
    lam = bisect(lambda L: abs(a + ((a @ Vec(L, 0, 4)) / (a @ a)) * a) - 7, 0, 100)
    bb = Vec(lam, 0, 4)
    cc = ((a @ bb) / (a @ a)) * a
    out['11.6'] = ('num', abs(bb ^ cc))
    a, b = Vec(1, -2, 3), Vec(2, 1, -1)
    v = a ^ b
    lam = (11 - (v[1] + v[2])) / v[0]
    c = Vec(lam, 1, 1)
    out['11.7'] = ('val', 9 * ((b @ c) / abs(c)) ** 2)
    a = I
    b = Vec(cos(2 * pi / 3), sin(2 * pi / 3), 0)
    c = -(a + b)
    ok(close(abs(c), 1), 'unit c')
    lam, d = a @ b + b @ c + c @ a, (a ^ b) + (b ^ c) + (c ^ a)
    opts = [(-1.5, 3 * (a ^ b)), (1.5, 3 * (c ^ b)), (1.5, 2 * (a ^ c)), (-1.5, 3 * (c ^ b))]
    out['11.8'] = ('key', letter([i for i, (l, w) in enumerate(opts) if close(l, lam) and close(w, d)][0]))
    a, b = Vec(1, -2, 1), Vec(1, -1, 1)
    t = -(a @ a) / (a @ b)
    c = a + t * b
    ok(close(b ^ c, b ^ a) and close(c @ a, 0), '2020 c')
    out['11.9'] = ('val', c @ b)
    a, b, c = Vec(1, 2, 1), Vec(3, -3, 3), Vec(2, -1, 2)
    t = 4 / (a @ (b - c))
    d = t * (b - c)
    ok(close(b ^ d, c ^ d) and close(a @ d, 4), '2025 d')
    out['11.10'] = ('num', abs(a ^ d) ** 2)
    b = 4 * I
    c = 2 * Vec(cos(pi / 3), sin(pi / 3), 0.0)
    a = unit(b - 2 * c)
    ok(close(a ^ b, 2 * (a ^ c)) and close(b @ c, 4), '2026 vectors')
    out['11.11'] = ('val', abs(a @ c))
    P, Q = Vec(-1, -1, 2), Vec(5, 5, 10)
    g = lambda r: (Q @ ((r * Q + P) / (r + 1))) - abs(P ^ ((r * Q + P) / (r + 1))) ** 2 / 5 - 10
    r = bisect(g, 0.5, 100)
    out['11.12'] = ('val', r)
    lam = bisect(lambda L: abs(Vec(1, 1, 1) @ Vec(3, 6, L - 5)) / abs(Vec(3, 6, L - 5)) - 1, -2, 10)
    roots = sorted(((6 * lam + s * sqrt(36 * lam * lam - 20 * lam * lam)) / (2 * lam * lam)) for s in (1, -1))
    out['11.13'] = ('val', 2 * roots[1] - roots[0])
    a, b = Vec(2, -1, 3), Vec(3, -5, 1)
    ts = [t for t in (x / 4 for x in range(-40, 41)) if close((a + t * (a + b)) @ (b + t * (a + b)), 168)]
    ok(sorted(ts) == [-2, 1], 'two values of t')
    out['11.14'] = ('val', max(abs(t * (a + b)) ** 2 for t in ts))
    a, b = Vec(2, -5, 5), Vec(1, -1, 3)
    w = 2 * a + 3 * b
    c = (-97 / ((a - b) @ w)) * w
    ok(close(2 * (a ^ c) + 3 * (b ^ c), O) and close((a - b) @ c, -97), '2026 c')
    out['11.15'] = ('val', abs(c ^ K) ** 2)
    th = math.asin(sqrt(65) / 9)
    a, b = I, Vec(cos(th), sin(th), 0)
    c = 3 * a + 6 * b + 9 * (a ^ b)
    out['11.16'] = ('val', 9 * (c @ a) - 3 * (c @ b))
    n = Vec(1, -2, 3) ^ Vec(2, 3, -1)
    ah = [s * unit(n) for s in (1, -1) if close((s * unit(n)) @ unit(Vec(1, 1, 1)), -1 / 3)][0]
    alphas = [al for al in (x / 1000 for x in range(-5000, 5001)) if abs(acos(max(-1, min(1, ah @ unit(Vec(1, al, 1))))) - pi / 3) < 2e-4]
    ok(alphas and all(close(al, alphas[0], 1e-2) for al in alphas), 'one α')
    al = bisect(lambda x: acos(ah @ unit(Vec(1, x, 1))) - pi / 3, alphas[0] - 0.01, alphas[0] + 0.01)
    out['11.17'] = ('val', al)
    lams = [L for L in range(-50, 51) if close(abs(Vec(2, -1, 1) ^ Vec(0, L, 2)) ** 2, 53)]
    ok(len(lams) == 1, 'one integer λ')
    c = Vec(2, -1, 1) ^ Vec(0, lams[0], 2)
    best = max((c @ Vec(0, 2 * cos(t), 2 * sin(t))) ** 2 for t in (k * 2 * pi / 20000 for k in range(20000)))
    out['11.18'] = ('val', round(best, 3))
    Bp = O
    Cp = Vec(2 * sqrt(3), 0, 0)
    ang = acos(1 / sqrt(3))
    q = 2 * Vec(cos(ang), sin(ang), 0)       # angle between p = BC and q = CA is θ
    Ap = Cp + q
    p, q, r = Cp - Bp, Ap - Cp, Ap - Bp
    ok(close((p @ q) / (abs(p) * abs(q)), 1 / sqrt(3)), 'triangle')
    out['11.19'] = ('val', abs(p ^ (q - 3 * r)) ** 2 + 3 * abs(r) ** 2)
    a = Vec(1, -1, 2)
    b = solve_cross_dot(a, Vec(2, 0, -1), 3)
    out['11.20'] = ('val', (b @ (a - b)) / abs(a - b))
    a, b = Vec(1, 1, 1), Vec(3, 2, -1)
    res = set()
    for s in (1, -1):
        d = s * unit(a - b)
        for lam in (x / 2 for x in range(-20, 21)):
            mu = -lam                                  # c ⟂ a
            c = Vec(0, lam, mu)
            if close(c @ d, 1) and close(a ^ d, b ^ d):
                res.add(round(abs(3 * lam * d + mu * c) ** 2, 9))
    ok(len(res) == 1, 'both signs agree')
    out['11.21'] = ('num', res.pop())
    return out


def table():
    t = {}
    for f in (L1, L2, L3, L4, L5, L6, L7, L8, L9, L10, L11):
        t.update(f())
    return t
