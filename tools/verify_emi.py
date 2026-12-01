#!/usr/bin/env python3
"""
Independent checks for the Electromagnetic Induction chapter (content/emi/), used by tools/verify_answers.py.

Every answer is worked out again here from the physics, and where it can be, not from the formula the lesson uses:
rods on rails, falling rods and LR circuits are simulated step by step (Runge–Kutta), emfs of rotating or bent rods
are integrated piece by piece, the square-loop mutual inductance comes from the Biot–Savart law summed along the wire,
and so on. Kinds of check (table() maps a question id like '5.4' to one of these):

  ('num', v)                 numeric / integer answer: v must be within the question's tolerance of the key
  ('unum', (v, rel))         single-correct with numbers in the options (units, ×10ⁿ and π are read from each option's
                             LaTeX): the keyed option, and only it, must equal v within the relative tolerance rel.
                             v may be a tuple when each option gives two numbers.
  ('sym', (v, [o...], rel))  single-correct with formulas as options: o are the options evaluated (by hand-written
                             Python, one per option) at sample values, v is the answer worked out independently at the
                             same values. Only the keyed option may match.
  ('dims', (exps, letters))  single-correct dimensional formula: exponents of M, L, T, A read from each option
  ('multi', [letters])       multi-correct: the set worked out must equal the key
  ('opt', text)              single-correct: the keyed option must contain the text worked out (for word answers)
  ('fact', note)             a reveal question, or a key that is a definition; checked by reading
"""
import math
import re

pi, sqrt, exp, log, sin, cos = math.pi, math.sqrt, math.exp, math.log, math.sin, math.cos
MU0 = 4 * pi * 1e-7
E = math.e


# ═══════════════════════════════ small numerical tools ═══════════════════════════════

def integrate(f, a, b, n=20000):
    """Simpson's rule."""
    if n % 2:
        n += 1
    h = (b - a) / n
    s = f(a) + f(b) + sum((4 if k % 2 else 2) * f(a + k * h) for k in range(1, n))
    return s * h / 3


def rk4(f, y, t0, t1, n=20000):
    """Integrate dy/dt = f(t, y) (y a list) from t0 to t1; returns y(t1)."""
    h = (t1 - t0) / n
    t = t0
    for _ in range(n):
        k1 = f(t, y)
        k2 = f(t + h / 2, [a + h / 2 * b for a, b in zip(y, k1)])
        k3 = f(t + h / 2, [a + h / 2 * b for a, b in zip(y, k2)])
        k4 = f(t + h, [a + h * b for a, b in zip(y, k3)])
        y = [a + h / 6 * (b + 2 * c + 2 * d + e) for a, b, c, d, e in zip(y, k1, k2, k3, k4)]
        t += h
    return y


def first_time(f, y, cond, t_max, n=200000):
    """Step dy/dt = f(t, y) with RK4 until cond(t, y) first holds; returns that time (linearly refined)."""
    h = t_max / n
    t, prev = 0.0, None
    for _ in range(n):
        if cond(t, y):
            return t
        k1 = f(t, y)
        k2 = f(t + h / 2, [a + h / 2 * b for a, b in zip(y, k1)])
        k3 = f(t + h / 2, [a + h / 2 * b for a, b in zip(y, k2)])
        k4 = f(t + h, [a + h * b for a, b in zip(y, k3)])
        y = [a + h / 6 * (b + 2 * c + 2 * d + e) for a, b, c, d, e in zip(y, k1, k2, k3, k4)]
        t += h
    raise AssertionError('condition never met')


def cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def close(x, y, rel):
    return abs(x - y) <= rel * max(abs(x), abs(y), 1e-300)


# ═══════════════════════════════ reading the options ═══════════════════════════════

NUM = re.compile(r'(?P<sign>[-−])?\s*(?P<num>\d+(?:\.\d+)?)\s*(?P<pi>\\pi)?\s*(?:(?:\\times|×)\s*10\^\{?(?P<exp>[-−]?\d+)\}?)?')


UNITS = ('V', 'A', 'C', 'Wb', 'H', 's', 'J', 'T', 'W', 'Ω', 'Omega')
PREFIX = {'m': 1e-3, 'k': 1e3, 'M': 1e6, 'n': 1e-9}


def _scale(seg):
    """The SI multiplier of the unit written after a number: µV → 1e-6, mC → 1e-3, kV → 1e3, V → 1."""
    if re.search(r'\\mu|µ', seg):
        return 1e-6
    m = re.search(r'\\(?:text|mathrm)\{([^}]*)\}', seg)
    u = m.group(1).strip() if m else ''
    if len(u) > 1 and u[0] in PREFIX and u[1:] in UNITS:
        return PREFIX[u[0]]
    return 1.0


def numbers(tex):
    """Each number in an option, in SI units: '$1.1 \\times 10^{-3}\\ \\text{V}$' → [0.0011]; '$50\\ \\mu\\text{V}$' → [5e-05];
    '$450\\ \\text{V},\\ 15\\ \\text{A}$' → [450, 15]; 'zero' → [0]. None if the option is a formula or words."""
    s = tex.replace('$', '').replace('\\,', '').replace('\\ ', ' ').replace('\\!', '')
    if s.strip().lower().startswith('zero'):
        return [0.0]
    bare = re.sub(r'\\(text|mathrm)\{[^}]*\}', ' ', s)
    bare = re.sub(r'\\(mu|Omega)\b', ' ', bare)
    if re.search(r'\\(d?frac|ln|sqrt)|[a-zA-Z]{2,}', bare.replace('\\pi', '').replace('\\times', '')):
        return None   # a formula or words, not a plain number
    out = []
    for seg in s.split(','):
        for m in NUM.finditer(seg):
            v = float(m.group('num'))
            if m.group('pi'):
                v *= pi
            if m.group('exp'):
                v *= 10 ** int(m.group('exp').replace('−', '-'))
            if m.group('sign'):
                v = -v
            out.append(v * _scale(seg[m.end():]))
    return out or None


def dims(tex):
    """'$[\\text{M}\\,\\text{L}^{2}\\,\\text{T}^{-2}\\,\\text{A}^{-1}]$' → (1, 2, -2, -1)."""
    s = tex.replace('\\,', ' ').replace('$', '')
    out = []
    for q in 'MLTA':
        m = re.search(r'\\text\{%s\}(?:\^\{?(-?\d+)\}?)?' % q, s)
        out.append(0 if not m else int(m.group(1) or 1))
    return tuple(out)


def check(kind, val, a, opts):
    """Checks the kinds verify_answers.py doesn't know; returns an error message or None."""
    key = a.get('answer', '')
    if a.get('type') != 'single':
        return 'expected a single-correct question'
    want = [ord(key) - 65]
    if kind == 'unum':
        v, rel = val
        vs = v if isinstance(v, tuple) else (v,)
        parsed = [numbers(o) for o in opts]
        bad = [chr(65 + i) for i, p in enumerate(parsed) if p is None]
        if bad:
            return 'option(s) %s could not be read as numbers' % ', '.join(bad)
        hits = [i for i, p in enumerate(parsed) if len(p) == len(vs) and all(close(x, y, rel) for x, y in zip(p, vs))]
    elif kind == 'sym':
        v, ovals, rel = val
        if len(ovals) != len(opts):
            return 'evaluated %d options, the question has %d' % (len(ovals), len(opts))
        hits = [i for i, o in enumerate(ovals) if o is not None and close(o, v, rel)]
    elif kind == 'dims':
        exps = val
        hits = [i for i, o in enumerate(opts) if dims(o) == exps]
    else:
        return 'unknown check kind %r' % kind
    if hits != want:
        return 'worked out %r, which matches option(s) %s; the key is %s' % (val if kind != 'sym' else val[0], ''.join(chr(65 + i) for i in hits) or 'none', key)
    return None


# ═══════════════════════════════ Lenz’s law, as a little engine ═══════════════════════════════

def lenz(flux_out, increasing):
    """Flux through a loop pointing out of the page (True) or into it (False), rising or falling → current sense seen
    from the front. The induced field opposes a rise and props up a fall; a field out of the page needs anticlockwise."""
    induced_out = (not flux_out) if increasing else flux_out
    return 'anticlockwise' if induced_out else 'clockwise'


# ═══════════════════════════════ the checks ═══════════════════════════════

def table():
    T = {}

    # ── Lesson 1 ──
    # 1.1: which situations change the flux through the coil?
    changes = {'A': True, 'B': False, 'C': True, 'D': True}
    T['1.1'] = ('multi', [k for k, v in changes.items() if v])
    T['1.2'] = ('unum', (0.50 * 0.20 * cos(math.radians(90 - 30)), 0.01))
    T['1.3'] = ('dims', (1, 2, -2, -1))            # [B] = M T⁻² A⁻¹ (from F = BIl), times L²
    # 1.4: area vector of a polygon = ½ Σ rᵢ × rᵢ₊₁, then B · A
    P = [(0, 0, 0), (5, 0, 0), (5, 5, 0), (0, 5, 0), (0, 5, 5), (0, 0, 5)]
    Av = [0.0, 0.0, 0.0]
    for i in range(len(P)):
        c = cross(P[i], P[(i + 1) % len(P)])
        Av = [Av[k] + c[k] / 2 for k in range(3)]
    T['1.4'] = ('num', dot((3, 0, 4), Av))
    T['1.5'] = ('opt', r'\phi_i = -\phi_0')        # ∮B·dA = 0 over the plane closed far away
    T['1.6'] = ('fact', 'squash and turn about a diameter change Φ; sliding in a uniform field and spinning about the field axis do not')

    # ── Lesson 2 ──
    T['2.1'] = ('unum', (-(20 * 3 - 50), 1e-9))
    T['2.2'] = ('num', (6 * pi * 2) / pi)           # Φ = 3t²·π(1)² → |ε| = 6πt
    # 2.3: the flux graph (t, mWb): slopes on each stretch
    s02, s24, s45 = (4 - 0) / 2, 0.0, (0 - 4) / 1
    stm = {'A': s24 == 0, 'B': False,               # at t = 3 the slope is zero, so the emf is least, not largest
           'C': abs(s45) == 2 * abs(s02) and s45 * s02 < 0, 'D': abs(s45) == abs(s02)}
    T['2.3'] = ('multi', [k for k, v in stm.items() if v])
    T['2.4'] = ('unum', (3.5e-3 * (0.4 * sin(50 * pi * 0.01) - 0) / 10, 0.02))
    T['2.5'] = ('unum', (integrate(lambda t: 10 * (1 - t / 0.5), 0, 0.5) * 100, 0.001))
    side = 0.30 / 4
    T['2.6'] = ('unum', (side ** 2 * 0.032 / (1.23e-8 * 0.30 / (pi * 0.002 ** 2)), 0.01))
    r, B0, tau, R = 0.1, 2.0, 0.5, 3.0              # 2.7: heat from B = B0 e^(−t/τ), integrated numerically
    heat = integrate(lambda t: (pi * r * r * B0 / tau * exp(-t / tau)) ** 2 / R, 0, 40 * tau, 40000)
    T['2.7'] = ('sym', (heat, [pi ** 2 * r ** 4 * B0 ** 2 / (2 * tau * R), pi ** 2 * r ** 4 * B0 ** 2 / (tau * R),
                               pi ** 2 * r ** 4 * B0 ** 2 * R / tau, pi ** 2 * r ** 4 * B0 ** 4 / R], 1e-4))
    # 2.8: the same flux change done in time T and in T/2 (straight ramps)
    def ramp(T_):
        e = 1.0 / T_
        return {'peak_e': e, 'charge': e * T_ / 1.0, 'heat': e * e * T_}
    slow, fast = ramp(2.0), ramp(1.0)
    T['2.8'] = ('multi', [k for k, v in {'A': fast['peak_e'] > slow['peak_e'], 'B': fast['charge'] > slow['charge'] + 1e-12,
                                          'C': fast['heat'] > slow['heat'], 'D': fast['peak_e'] > slow['peak_e']}.items() if v])

    # ── Lesson 3 ──
    T['3.1'] = ('opt', lenz(flux_out=True, increasing=True))
    # 3.2: S pole leaving: the ring attracts it, so its near face must be N; an N face seen from outside is anticlockwise
    T['3.2'] = ('opt', 'anticlockwise, and the ring pulls the magnet back')
    T['3.3'] = ('fact', 'work against the ring’s repulsion becomes I²R heat')
    T['3.4'] = ('opt', 'less than $g$ both above and below')   # repelled on approach, attracted on leaving: both upward
    t_rev = 0.5                                     # 3.5: V_R ∝ dI/dt = I0(1 − 2t) changes sign where it is zero
    assert abs(1 - 2 * t_rev) < 1e-12
    T['3.5'] = ('opt', 'At $t = %.1f$ the direction of $I_R$ reverses' % t_rev)
    T['3.6'] = ('opt', 'towards')                   # falling flux: induced current parallel to the coil's: attraction
    T['3.7'] = ('opt', 'move away from the wire')   # rising flux: the loop seeks weaker field

    # ── Lesson 4 ──
    v, Bv = (0, 1, 0), (0, 0, -1)                   # east x, north y, up z
    f = cross(v, Bv)
    T['4.1'] = ('opt', 'the west end' if f[0] < 0 else 'the east end')
    T['4.2'] = ('unum', (0.1 * 6 * 0.02, 1e-9))
    T['4.3'] = ('unum', (0.2 * 5 * math.hypot(0.03, 0.04), 1e-9))
    Bs, ls, vs = 0.3, 0.2, 1.5                      # 4.4: the enclosed length shrinks at 2v
    T['4.4'] = ('sym', (Bs * ls * 2 * vs, [0, Bs * ls * vs, 2 * Bs * ls * vs, -Bs * ls * vs], 1e-9))
    T['4.5'] = ('unum', (5.0e-5 * 1.50 * 2, 1e-9))
    wire = (10 * cos(math.radians(45)), 10 * sin(math.radians(45)), 0)    # NE–SW, as (east, north, up)
    vdir, BH = (0, 0, -5.0), (0, 0.3e-4, 0)
    T['4.6'] = ('unum', (abs(dot(cross(vdir, BH), wire)), 0.05))         # the exam's key is rounded: 1.06 → 1.1
    T['4.7'] = ('num', 2.5e-4 * sin(math.radians(60)) * (180 / 3.6) * 10 * 1e3)
    I, vv, lw = 7.0, 3.0, 0.4                       # 4.8: integrate μ0I/2πr · v from l to 2l
    emf = integrate(lambda r_: MU0 * I / (2 * pi * r_) * vv, lw, 2 * lw)
    T['4.8'] = ('sym', (emf, [MU0 * I * vv / (2 * pi), MU0 * I * vv / (4 * pi), MU0 * I * vv / (2 * pi) * log(2),
                              MU0 * I * vv * lw / (2 * pi)], 1e-6))

    # ── Lesson 5 ──
    e, rr, Rend = 1 * 4 * 0.5, 1.0, 2.0
    Itot = e / (rr + Rend * Rend / (2 * Rend))
    T['5.1'] = ('unum', (Itot / 2, 1e-9))
    m, v0, R, B, l = 0.1, 2.0, 1.0, 0.5, 0.4        # 5.2: simulate the coasting rod
    k = B * B * l * l / R
    x_end = rk4(lambda t, y: [y[1], -k * y[1] / m], [0.0, v0], 0, 60 * m / k)[0]
    T['5.2'] = ('num', x_end)
    m, R, B, l, g = 0.02, 0.5, 1.0, 0.2, 10.0      # 5.3: simulate the falling rod to its terminal speed
    k = B * B * l * l / R
    T['5.3'] = ('num', rk4(lambda t, y: [g - k * y[0] / m], [0.0], 0, 40 * m / k)[0])
    m, R, B, l, g, th = 0.05, 2.0, 0.8, 0.3, 9.8, math.radians(30)       # 5.4: incline, field normal to the rails
    k = B * B * l * l / R
    vt = rk4(lambda t, y: [g * sin(th) - k * y[0] / m], [0.0], 0, 40 * m / k)[0]
    T['5.4'] = ('sym', (vt, [m * g * R * sin(th) / (B * l) ** 2, m * g * R / math.tan(th) / (B * l) ** 2,
                             m * g * R * math.tan(th) / (B * l) ** 2, m * g * R * cos(th) / (B * l) ** 2], 1e-4))
    b = 0.1 ** 2 * 0.1 ** 2 / 10                    # 5.5: damping constant B²l²/R
    T['5.5'] = ('unum', ((2 * 0.05 / b) / (2 * pi * sqrt(0.05 / 0.5)), 0.02))
    front = 2 * 10                                  # 5.6: cm, at t = 10 s
    inside = front - 15 >= 0 and front <= 50
    T['5.6'] = ('opt', 'zero' if inside else 'x')
    a_side = sqrt(25e-4)
    vel = a_side / 1.0
    T['5.7'] = ('unum', ((40 * a_side * vel) ** 2 / 10 * 1.0, 1e-9))
    # 5.8: flux through the moving loop in a field B(x, t) = B0 − Gx − rt, by integrating over the loop
    G, rate, w, h, vx, Rl = 0.1, 1e-3, 0.12, 0.05, 0.05, 6e-3
    def flux(t):
        x0 = vx * t
        return integrate(lambda x: (5.0 - G * x - rate * t) * h, x0, x0 + w, 200)
    dphi = (flux(1e-3) - flux(-1e-3)) / 2e-3
    T['5.8'] = ('num', round(dphi ** 2 / Rl * 1e9, 3))   # rounded: numerical differentiation noise

    # ── Lesson 6 ──
    T['6.1'] = ('unum', (integrate(lambda r_: 0.2e-4 * 5 * r_, 0, 1.0), 1e-6))
    Bq, w, lq = 0.7, 3.0, 0.25                     # 6.2: rod from 2l to 3l
    emf = integrate(lambda r_: Bq * w * r_, 2 * lq, 3 * lq)
    T['6.2'] = ('sym', (emf, [9 * Bq * w * lq ** 2 / 2, 5 * Bq * w * lq ** 2 / 2, Bq * w * lq ** 2 / 2, 2 * Bq * w * lq ** 2], 1e-6))
    Bq, w, lq = 0.4, 6.0, 0.8                      # 6.3: potential along the rod, measured from the centre
    V = lambda s_: integrate(lambda r_: Bq * w * r_, 0, abs(s_))
    tip_tip, centre_tip = V(lq / 2) - V(-lq / 2), V(lq / 2)
    T['6.3'] = ('multi', [kk for kk, ok in {'A': abs(tip_tip) < 1e-12, 'B': close(tip_tip, Bq * w * lq ** 2 / 2, 1e-6),
                                             'C': close(centre_tip, Bq * w * lq ** 2 / 2, 1e-6), 'D': close(centre_tip, Bq * w * lq ** 2 / 8, 1e-6)}.items() if ok])
    ts = [k_ / 1000 for k_ in range(1, 10000)]       # 6.4: |e| ∝ |sin(2πt/10)|, first maximum and the next zero
    tmax = max(ts, key=lambda t: abs(sin(2 * pi * t / 10)) if t < 5 else -1)
    tmin = min((t for t in ts if t > tmax), key=lambda t: abs(sin(2 * pi * t / 10)) if t < 7.5 else 9)
    T['6.4'] = ('opt', '$%.1f$ s and $%.1f$ s' % (tmax, tmin))
    T['6.5'] = ('num', round(1000 * 0.07 * 1 * 2 * pi))
    Bq, rq, w, R = 0.6, 0.2, 9.0, 4.0              # 6.6: mean power of the turning semicircle, averaged over a turn
    Pm = integrate(lambda t: (Bq * pi * rq * rq / 2 * w * sin(w * t)) ** 2 / R, 0, 2 * pi / w) / (2 * pi / w)
    T['6.6'] = ('sym', (Pm, [(Bq * pi * rq ** 2 * w) ** 2 / (8 * R), (Bq * pi * rq ** 2 * w) ** 2 / (2 * R),
                             Bq * pi * rq ** 2 * w / (2 * R), (Bq * pi * rq * w) ** 2 / (8 * R)], 1e-6))
    # 6.7: falling hinged rod. Simulate the swing (I = ml²/3 about the hinge) to angle θ, take ½Bωl², then see which
    # option's l- and θ-dependence matches at three different (l, θ)
    def emf_fall(lr, thf):
        y = [0.0, 0.0]   # angle below horizontal, angular speed
        def fn(t, y):
            return [y[1], (0.5 * lr * 9.8 * cos(y[0])) / (lr * lr / 3)]
        tt = first_time(fn, y, lambda t, y: y[0] >= thf, 5.0, 100000)
        ysol = rk4(fn, [0.0, 0.0], 0, tt, 20000)
        return 0.5 * 0.3 * ysol[1] * lr * lr
    samples = [(1.0, 0.4), (2.0, 0.4), (1.0, 1.1)]
    em = [emf_fall(*s_) for s_ in samples]
    forms = [lambda L_, t_: L_ ** 2 * sin(t_), lambda L_, t_: L_ ** 0.5 * sin(t_), lambda L_, t_: L_ ** 1.5 * sqrt(sin(t_)), lambda L_, t_: L_ ** 2 * sqrt(sin(t_))]
    ratios = [[e_ / fm(*s_) for e_, s_ in zip(em, samples)] for fm in forms]
    T['6.7'] = ('sym', (1.0, [rt[1] / rt[0] if close(rt[2], rt[0], 2e-3) else None for rt in ratios], 2e-3))

    # ── Lesson 7 ──
    T['7.1'] = ('num', 0.1 ** 2 / (2 * 0.2) * 0.02 * 1e3)
    T['7.2'] = ('multi', ['A', 'B', 'D'])           # closed lines, ∮E·dl = −dΦ/dt ≠ 0, no potential; exists in vacuum (so C false)
    T['7.3'] = ('fact', 'the dying flux’s induced E circles in the sense of the original current and drives the charged ring round')
    def fall_time(vt, L_=0.5, g_=9.8):              # 7.4: m dv/dt = mg − mg v/vt, time to fall L
        if vt == math.inf:
            return sqrt(2 * L_ / g_)
        return first_time(lambda t, y: [y[1], g_ - g_ * y[1] / vt], [0.0, 0.0], lambda t, y: y[0] >= L_, 10.0, 200000)
    order = sorted([('plastic', fall_time(math.inf)), ('slit copper', fall_time(3.0)), ('copper', fall_time(0.15))], key=lambda p: p[1])
    T['7.4'] = ('opt', ', '.join(p[0] for p in order))
    T['7.5'] = ('opt', 'eddy currents')
    T['7.6'] = ('multi', ['A', 'B', 'D'])           # cooktop, dead-beat frame, magnetic brakes; a transformer works by M
    T['7.7'] = ('opt', 'The solid aluminium plate stops first')

    # ── Lesson 8 ──
    T['8.1'] = ('unum', (8 / (abs(-2 - 2) / 0.05), 1e-9))
    N, A, l = 500, 4e-4, 0.5                        # 8.2: flux linkage per ampere of a long solenoid
    T['8.2'] = ('num', N * (MU0 * N / l * 1.0 * A) / 1.0 * 1e3)
    sides = 3
    T['8.3'] = ('opt', 'increases by a factor of %d' % (sides ** 2 * sides))
    Lself = lambda length: MU0 * 100 ** 2 * 1e-4 / length
    expo = log(Lself(2.0) / Lself(1.0)) / log(2)
    T['8.4'] = ('opt', '$1/L$' if abs(expo + 1) < 1e-9 else 'x')
    Lc = 25 / ((25 - 10) / 1)
    T['8.5'] = ('unum', (0.5 * Lc * (25 ** 2 - 10 ** 2), 1e-9))
    Iend = rk4(lambda t, y: [3 * t / 2.0], [0.0], 0, 4)[0]   # 8.6: L dI/dt = 3t
    T['8.6'] = ('num', 0.5 * 2.0 * Iend ** 2)
    T['8.7'] = ('unum', (1.0 ** 2 / (2 * MU0), 0.02))
    T['8.8'] = ('num', 2 * 2 + 0.01 * 100)

    # ── Lesson 9 ──
    T['9.1'] = ('opt', 'relative position and orientation')
    T['9.2'] = ('unum', (1e-3 / 3 * 2, 0.005))
    T['9.3'] = ('unum', (MU0 * 300 * 400 * 10e-4 / 0.20, 1e-6))
    a_, b_, I0, w, t = 0.01, 0.4, 2.0, 50.0, 0.013   # 9.4: differentiate the flux numerically at one instant
    Phi = lambda tt: MU0 * I0 * cos(w * tt) / (2 * b_) * pi * a_ * a_
    emf = -(Phi(t + 1e-7) - Phi(t - 1e-7)) / 2e-7
    T['9.4'] = ('sym', (emf, [pi * MU0 * I0 * a_ ** 2 / (2 * b_) * w * cos(w * t), pi * MU0 * I0 * b_ ** 2 / a_ * w * cos(w * t),
                              pi * MU0 * I0 * b_ ** 2 / a_ * w * sin(w * t), pi * MU0 * I0 * a_ ** 2 / (2 * b_) * w * sin(w * t)], 1e-5))
    M = 0.5 * sqrt(4 * 9)
    possible = {4 + 9 + 2 * M, 4 + 9 - 2 * M}
    T['9.5'] = ('multi', [kk for kk, val in {'A': 19, 'B': 13, 'C': 7, 'D': 25}.items() if val in possible])
    T['9.6'] = ('unum', ((0.9 * 3000 / 6, 3000 / 200), 1e-9))
    T['9.7'] = ('unum', (0.9 * 2300 * 5 / 230, 1e-9))
    loss = lambda V_: (100e3 / V_) ** 2 * 0.5
    T['9.8'] = ('num', loss(1e3) / loss(10e3))

    # ── Lesson 10 ──
    Lr, Rr = 10e-3, 0.1 + 0.9                        # 10.1: simulate the growth to 80%
    T['10.1'] = ('unum', (first_time(lambda t, y: [(1.0 - Rr * y[0]) / Lr], [0.0], lambda t, y: y[0] >= 0.8 / Rr, 0.1, 200000), 0.02))
    I1 = rk4(lambda t, y: [-150 * y[0] / 0.03], [15 / 150], 0, 1e-3, 20000)[0]
    T['10.2'] = ('unum', (I1, 0.02))
    Ld, Rd = 0.5, 5.0                                # 10.3: no source in the loop: V_R and V_L at t = L/R
    Id = rk4(lambda t, y: [-Rd * y[0] / Ld], [1.0], 0, Ld / Rd)[0]
    VR, VL = Id * Rd, Ld * (-Rd * Id / Ld)
    T['10.3'] = ('sym', (VR / VL, [E, E / (1 - E), 1, -1], 1e-6))
    Es, R1, R2, Lp = 12.0, 4.0, 4.0, 2.0             # 10.4: simulate the parallel circuit, time to 63.2% of the final current
    def dI(t, y):
        Vn = (Es / R1 - y[0]) / (1 / R1 + 1 / R2)
        return [Vn / Lp]
    Ifin = Es / R1
    T['10.4'] = ('num', first_time(dI, [0.0], lambda t, y: y[0] >= (1 - exp(-1)) * Ifin, 10.0, 200000))
    V0, Ra, Rb, La = 6.0, 3.0, 2.0, 0.4              # 10.5: battery current just after closing, and long after
    def batt(t):
        iL = rk4(lambda tt, y: [(V0 - Ra * y[0]) / La], [0.0], 0, t, 4000)[0] if t > 0 else 0.0
        return iL + V0 / Rb
    i0, iinf = batt(0), batt(60 * La / Ra)
    T['10.5'] = ('sym', (i0 * 1000 + iinf, [V0 * (Ra + Rb) / (Ra * Rb) * 1000 + V0 / Rb, V0 * Ra * Rb / sqrt(Ra ** 2 + Rb ** 2) * 1000 + V0 / Rb,
                                            V0 / Rb * 1000 + V0 * (Ra + Rb) / (Ra * Rb), V0 / Rb * 1000 + V0 * Ra * Rb / sqrt(Ra ** 2 + Rb ** 2)], 1e-6))
    Lq, Rq, Eq = 20.0, 10.0, 7.0                     # 10.6: time when I²R equals LI dI/dt
    tq = first_time(lambda t, y: [(Eq - Rq * y[0]) / Lq], [0.0], lambda t, y: t > 0 and y[0] * Rq >= Eq - Rq * y[0], 10.0, 200000)
    T['10.6'] = ('sym', (tq, [2 * log(2), log(2), 0.5 * log(2), 2 / log(2)], 2e-3))
    T['10.7'] = ('num', 0.5 * 2 * (10 / 4) ** 2 / 1e-2)
    Lh, Rh, Eh = 1.0, 1.0, 1.0                       # 10.8: time when ½LI² reaches half of ½L(E/R)²
    th_ = first_time(lambda t, y: [(Eh - Rh * y[0]) / Lh], [0.0], lambda t, y: 0.5 * Lh * y[0] ** 2 >= 0.25 * Lh * (Eh / Rh) ** 2, 10.0, 400000)
    tau_h = Lh / Rh
    T['10.8'] = ('sym', (th_, [tau_h * log(2), tau_h * log(2 + sqrt(2)), tau_h / 2, tau_h * log(sqrt(2))], 2e-3))

    # ── Lesson 11 ──
    n_, W1, W2, R_, t_ = 30, 0.2, 0.05, 2.0, 0.5    # 11.1: average current
    Ival = -n_ * (W2 - W1) / t_ / (R_ + 4 * R_)
    T['11.1'] = ('sym', (Ival, [-(W2 - W1) * n_ / (5 * R_ * t_), -(W2 - W1) / (5 * R_ * n_ * t_), -(W2 - W1) * n_ / (R_ * t_), -(W2 - W1) / (R_ * n_ * t_)], 1e-9))
    T['11.2'] = ('unum', (0.30e-4 * 5.0 * 20, 1e-9))
    emf_ratio, R_ratio = 4, 4 / (0.5 ** 2)          # 11.3: ε ∝ N; R ∝ length / radius²
    T['11.3'] = ('opt', 'the same' if close(emf_ratio ** 2 / R_ratio, 1, 1e-12) else 'x')
    T['11.4'] = ('num', 2 * pi / (200 * 0.01 * 0.20 * (2 * pi * 0.5)))
    Bax = MU0 * 2.0 * 0.2 ** 2 / (2 * (0.2 ** 2 + 0.15 ** 2) ** 1.5)
    T['11.5'] = ('unum', (Bax * pi * 0.003 ** 2, 0.01))
    pi2 = 10.0                                       # 11.6: as the question says, π² = 10
    T['11.6'] = ('num', (4 * pi2 * 1e-7) * 200 * 10 * 1e-4 / (2 * 10.0) / 1e-8)
    # 11.7: Biot–Savart field at the centre of a square loop of side Ls, summed along the wire; then M = B·l²/I with L = l²
    ls_ = 0.5
    Ls = ls_ ** 2
    def Bside(n=40000):
        tot, h = 0.0, Ls / n
        for k in range(n):
            x = -Ls / 2 + (k + 0.5) * h
            r_ = (0 - x, 0 - (-Ls / 2), 0)            # from the wire element on the bottom side to the centre
            dl = (h, 0, 0)
            c = cross(dl, r_)
            tot += MU0 / (4 * pi) * c[2] / math.hypot(r_[0], r_[1]) ** 3
        return tot
    Bc = 4 * Bside()
    Mq = Bc * ls_ ** 2
    T['11.7'] = ('num', round((Mq / 1e-7) ** 2, 3))   # rounded: Biot–Savart summation noise
    T['11.8'] = ('sym', (rk4(lambda t, y: [-100 * y[0] / 0.1], [1.0], 0, 1e-3)[0], [1, E, 1 / E, 0.1], 1e-6))
    T['11.9'] = ('sym', (rk4(lambda t, y: [(5 - 5 * y[0]) / 10], [0.0], 0, 2.0)[0], [1 - 1 / E, E, 1 / E, 1 - E], 1e-6))
    m, R, B, a, g = 0.03, 0.7, 0.9, 0.15, 9.8       # 11.10: only the top edge in the field
    k = B * B * a * a / R
    vt = rk4(lambda t, y: [g - k * y[0] / m], [0.0], 0, 40 * m / k)[0]
    T['11.10'] = ('sym', (vt, [m * g * R / (2 * (B * a) ** 2), m * g * R / (B * a) ** 2, 2 * m * g * R / (B * a) ** 2, None], 1e-4))
    T['11.11'] = ('multi', ['A', 'C', 'D'])          # zero flux ↔ peak emf; laminations cut eddy (not hysteresis) loss;
    return T                                          # I_L continuous but V_L can jump; eddy drag in copper


if __name__ == '__main__':
    for k, v in table().items():
        print(k, v[0], v[1] if v[0] != 'sym' else (v[1][0], v[1][1]))
