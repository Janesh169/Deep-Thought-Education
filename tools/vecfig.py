"""
Vector-figure helpers for tools/add_chapter.py — arrows that carry vector names, angle arcs, right-angle marks,
grids, and an oblique 3D view for axes, boxes, parallelograms and parallelepipeds.

Lesson sources call these inside <?py … ?>, together with the helpers in chemfig.py and physfig.py:

    <?py fig(300, 160, vec(40, 120, 200, 60, '~a') + vec(200, 60, 260, 130, '~b', 'v') + vt(150, 30, '~a + ~b'),
           'Two arrows, head to tail', 'aria description') ?>

    <?py fig(320, 230, (V := Ob(150, 150, 42)).axes() + V.box(2, 3, 2) + V.vec((0, 0, 0), (2, 3, 2), '~r'),
           'A point in space', 'aria description') ?>

Vector names use a tiny markup: '~a' is a with an arrow over it, '^i' is i with a hat, '_1' after a name is a
subscript; everything else is set as it is (operators upright, letters italic). Colours: c='' ink, 'a' accent,
'v' violet (the chapter's second colour), 'w' warn, 'o' ok, 'p' pos. Coordinates are viewBox units; angles are in
degrees, measured anticlockwise from the +x direction (the usual maths convention, although SVG's y points down).
"""
import math
import re

from chemfig import esc, line, note  # noqa: F401
from physfig import _f, dot, path, var  # noqa: F401

TXT = {'': '', 'a': ' t-a', 'v': ' t-v', 'w': ' t-w', 'o': ' t-o', 'p': ' t-p'}
STR = {'': '', 'a': ' acc', 'v': ' vio', 'w': ' wrn', 'o': ' okk', 'p': ' hot'}
MK = {'': 'ah', 'a': 'ah-a', 'v': 'ah-v', 'w': 'ah-w', 'o': 'ah-o', 'p': 'ah-p'}

# rough advance widths (viewBox units at the house 15.5px maths size) — enough to centre labels and place arrows
WIDE = {'m': 13, 'w': 11, 'M': 14, 'W': 15}
NARROW = {'i': 5.6, 'j': 6.2, 'l': 4.8, 't': 5.6, 'f': 6.4, 'r': 7.0, '1': 7.8}
OPS = {'+': 13, '−': 13, '-': 13, '×': 13, '·': 8, '=': 14, ',': 5, '(': 6, ')': 6, '[': 6, ']': 6, '|': 5,
       ' ': 4, '/': 7, ':': 6, '′': 4}


def _w(ch, size):
    k = size / 15.5
    if ch in OPS:
        return OPS[ch] * k
    if ch.isdigit():
        return 7.8 * k
    return (WIDE.get(ch) or NARROW.get(ch) or 8.2) * k


def _tokens(s):
    """'~a + 2^i' → [('arrow', 'a', ''), ('op', ' + ', ''), ('num', '2', ''), ('hat', 'i', '')] (with subscripts)."""
    out = []
    for m in re.finditer(r'([~^])([^\W\d_]+)(?:_(\{[^}]*\}|\w))?|([^\W\d_]+)(?:_(\{[^}]*\}|\w))?|(\d+(?:\.\d+)?)|([^\w~^]+|_)', s):
        if m.group(2):
            out.append(('arrow' if m.group(1) == '~' else 'hat', m.group(2), (m.group(3) or '').strip('{}')))
        elif m.group(4):
            out.append(('it', m.group(4), (m.group(5) or '').strip('{}')))
        elif m.group(6):
            out.append(('num', m.group(6), ''))
        else:
            out.append(('op', m.group(7), ''))
    return out


def vt(x, y, s, c='', anchor='middle', size=15.5):
    """A maths label with vector arrows / hats, e.g. vt(100, 40, '~a × ~b'). y is the text baseline."""
    toks = _tokens(s)
    widths = []
    for kind, body, sub in toks:
        w = sum(_w(ch, size) for ch in body)
        if sub:
            w += sum(_w(ch, size * 0.7) for ch in sub) + 1
        widths.append(w)
    total = sum(widths)
    x0 = x - total / 2 if anchor == 'middle' else (x - total if anchor == 'end' else x)
    tc, sc = TXT[c], STR[c]
    fs = '' if size == 15.5 else ' style="font-size:%spx"' % _f(size)
    out, cx = [], x0
    for (kind, body, sub), w in zip(toks, widths):
        bw = w - (sum(_w(ch, size * 0.7) for ch in sub) + 1 if sub else 0)
        mid = cx + bw / 2
        cls = ('rm' if kind in ('op', 'num') else 'it') + tc
        txt = esc(body.replace('-', '−') if kind == 'op' else body)
        if sub:
            txt += '<tspan dy="4" font-size="70%%">%s</tspan>' % esc(sub)
        if kind == 'op' and body.strip():
            out.append('<text class="%s" x="%s" y="%s" text-anchor="middle"%s>%s</text>' % (cls, _f(mid), _f(y), fs, esc(body.strip().replace('-', '−'))))
        elif kind != 'op':
            out.append('<text class="%s" x="%s" y="%s" text-anchor="%s"%s>%s</text>' % (cls, _f(cx if sub else mid), _f(y), 'start' if sub else 'middle', fs, txt))
        k = size / 15.5
        if kind == 'arrow':
            half = max(4.2, bw / 2) * 1.0
            ay = y - 13.2 * k
            out.append('<path class="ln vh%s" d="M%s %sH%s M%s %sl-3 -2.2 M%s %sl-3 2.2"/>' % (
                sc, _f(mid - half + 1), _f(ay), _f(mid + half + 1), _f(mid + half + 1), _f(ay), _f(mid + half + 1), _f(ay)))
        elif kind == 'hat':
            ay = y - 12.4 * k
            out.append('<path class="ln vh%s" d="M%s %sl2.9 -3.1l2.9 3.1"/>' % (sc, _f(mid - 2.3), _f(ay)))
        cx += w
    return ''.join(out)


def vec(x1, y1, x2, y2, name='', c='a', t=0.5, off=13, side=1, dash=False, thin=False, extra=''):
    """An arrow from (x1, y1) to (x2, y2), with an optional vector name beside its middle (t = 0…1 along it).
    side=1 puts the name on the left of the arrow's direction, side=-1 on its right."""
    cls = 'ln' + STR[c] + (' dash' if dash else '') + (' thin' if thin else '')
    s = '<line class="%s" x1="%s" y1="%s" x2="%s" y2="%s" marker-end="url(#%s)"%s/>' % (cls, _f(x1), _f(y1), _f(x2), _f(y2), MK[c], extra)
    if name:
        L = math.hypot(x2 - x1, y2 - y1) or 1
        nx, ny = (y2 - y1) / L, -(x2 - x1) / L  # left normal (screen coordinates, y down)
        mx, my = x1 + (x2 - x1) * t + nx * off * side, y1 + (y2 - y1) * t + ny * off * side
        s += vt(mx, my + 5, name, c)
    return s


def seg(x1, y1, x2, y2, c='', dash=False, thin=False, extra=''):
    return line(x1, y1, x2, y2, 'ln' + STR[c] + (' dash' if dash else '') + (' thin' if thin else ''), extra)


def pt(x, y, label='', c='', dx=0, dy=-9, r=2.8, anchor='middle', cls='it'):
    """A point (a filled dot) with an italic label nudged by (dx, dy)."""
    s = '<circle class="%s" cx="%s" cy="%s" r="%s"/>' % ('dot-a' if c == 'a' else 'dot', _f(x), _f(y), _f(r))
    if label:
        s += '<text class="%s%s" x="%s" y="%s" text-anchor="%s">%s</text>' % (cls, TXT[c], _f(x + dx), _f(y + dy + 4), anchor, esc(label))
    return s


def _pt(cx, cy, r, a):
    return cx + r * math.cos(math.radians(a)), cy - r * math.sin(math.radians(a))


def arc(cx, cy, r, a1, a2, label='', c='a', lr=None, dash=False):
    """An angle arc of radius r at (cx, cy) from direction a1 to a2 (degrees, anticlockwise), with a label."""
    x1, y1 = _pt(cx, cy, r, a1)
    x2, y2 = _pt(cx, cy, r, a2)
    large = 1 if (a2 - a1) % 360 > 180 else 0
    s = path('M%s %s A%s %s 0 %d 0 %s %s' % (_f(x1), _f(y1), _f(r), _f(r), large, _f(x2), _f(y2)), 'ln' + STR[c] + (' dash' if dash else ''))
    if label:
        mx, my = _pt(cx, cy, lr or r + 11, (a1 + ((a2 - a1) % 360) / 2))
        s += vt(mx, my + 5, label, c)
    return s


def rtm(x, y, a1, a2, s=9, c=''):
    """A right-angle mark at (x, y) between directions a1 and a2 (degrees)."""
    p1 = _pt(x, y, s, a1)
    p2 = _pt(x, y, s, a2)
    q = (p1[0] + p2[0] - x, p1[1] + p2[1] - y)
    return path('M%s %s L%s %s L%s %s' % (_f(p1[0]), _f(p1[1]), _f(q[0]), _f(q[1]), _f(p2[0]), _f(p2[1])), 'ln thin' + STR[c])


def grid(x0, y0, w, h, step):
    """Faint square grid filling the rectangle (x0, y0, w, h)."""
    d = ''
    k = 0
    while k * step <= w + 0.01:
        d += 'M%s %sV%s' % (_f(x0 + k * step), _f(y0), _f(y0 + h))
        k += 1
    k = 0
    while k * step <= h + 0.01:
        d += 'M%s %sH%s' % (_f(x0), _f(y0 + k * step), _f(x0 + w))
        k += 1
    return path(d, 'ln gridl')


def axes2(ox, oy, xn, xp, yn, yp, xl='x', yl='y', ticks=0):
    """2D axes through (ox, oy): x from ox − xn to ox + xp, y from oy + yn (down) to oy − yp (up)."""
    s = line(ox - xn, oy, ox + xp, oy, 'ln thin', ' marker-end="url(#ah)"') + line(ox, oy + yn, ox, oy - yp, 'ln thin', ' marker-end="url(#ah)"')
    s += var(ox + xp + 2, oy + 17, xl, 'it sm-it', 'end') + var(ox - 8, oy - yp + 6, yl, 'it sm-it', 'end')
    if ticks:
        k = 1
        while k * ticks < xp - 6:
            s += line(ox + k * ticks, oy - 3, ox + k * ticks, oy + 3, 'ln thin')
            k += 1
        k = 1
        while k * ticks < yp - 6:
            s += line(ox - 3, oy - k * ticks, ox + 3, oy - k * ticks, 'ln thin')
            k += 1
    return s


def poly2(pts, cls='shade'):
    return '<polygon class="%s" points="%s"/>' % (cls, ' '.join('%s,%s' % (_f(x), _f(y)) for x, y in pts))


class Ob:
    """An oblique 3D view: z up, y to the right, x coming out of the page towards the lower left.

        V = Ob(ox, oy, s)    origin on screen at (ox, oy); s viewBox units per unit length
        V.p(x, y, z)         → screen (X, Y)
    """

    def __init__(self, ox, oy, s=40, k=0.55, ang=222):
        a = math.radians(ang)
        self.ox, self.oy, self.s = ox, oy, s
        self.ex = (k * math.cos(a), -k * math.sin(a))

    def p(self, x, y, z):
        return (self.ox + self.s * (x * self.ex[0] + y), self.oy + self.s * (x * self.ex[1] - z))


    def axes(self, n=(3.2, 3.6, 2.8), neg=(0.0, 0.0, 0.0), labels=('x', 'y', 'z'), c=''):
        if not isinstance(n, (tuple, list)):
            n = (n, n, n)
        if not isinstance(neg, (tuple, list)):
            neg = (neg, neg, neg)
        s = ''
        for i, lab in enumerate(labels):
            a = [0, 0, 0]
            b = [0, 0, 0]
            a[i], b[i] = -neg[i], n[i]
            A, B = self.p(*a), self.p(*b)
            s += line(A[0], A[1], B[0], B[1], 'ln thin' + STR[c], ' marker-end="url(#ah)"')
            L = math.hypot(B[0] - A[0], B[1] - A[1]) or 1
            ux, uy = (B[0] - A[0]) / L, (B[1] - A[1]) / L
            s += var(B[0] + ux * 11, B[1] + uy * 11 + 5, lab, 'it sm-it')
        return s

    def vec(self, P, Q, name='', c='a', t=0.55, off=12, side=1, dash=False, thin=False):
        A, B = self.p(*P), self.p(*Q)
        return vec(A[0], A[1], B[0], B[1], name, c, t, off, side, dash, thin)

    def seg(self, P, Q, c='', dash=True, thin=True):
        A, B = self.p(*P), self.p(*Q)
        return seg(A[0], A[1], B[0], B[1], c, dash, thin)

    def pt(self, P, label='', c='', dx=0, dy=-9, anchor='middle'):
        A = self.p(*P)
        return pt(A[0], A[1], label, c, dx, dy, anchor=anchor)

    def lab(self, P, s, c='', dx=0, dy=0, anchor='middle'):
        A = self.p(*P)
        return vt(A[0] + dx, A[1] + dy + 5, s, c, anchor)

    def face(self, pts, cls='shade'):
        return poly2([self.p(*q) for q in pts], cls)

    def box(self, x, y, z, c=''):
        """The dashed box from the origin to (x, y, z): the edges that are not on the axes."""
        E = [((x, 0, 0), (x, y, 0)), ((0, y, 0), (x, y, 0)), ((x, y, 0), (x, y, z)), ((0, 0, z), (x, 0, z)),
             ((x, 0, z), (x, y, z)), ((0, y, z), (x, y, z)), ((0, 0, z), (0, y, z)), ((x, 0, 0), (x, 0, z)), ((0, y, 0), (0, y, z))]
        return ''.join(self.seg(a, b, c) for a, b in E)

    def para(self, O, a, b, cls='shade', edge=True, c='a'):
        """The parallelogram with corner O and sides a, b (3-tuples)."""
        P = [O, tuple(O[i] + a[i] for i in range(3)), tuple(O[i] + a[i] + b[i] for i in range(3)), tuple(O[i] + b[i] for i in range(3))]
        s = self.face(P, cls)
        if edge:
            s += self.seg(P[1], P[2], c) + self.seg(P[3], P[2], c)
        return s

    def ppd(self, a, b, c, O=(0, 0, 0), cls='shade', col=''):
        """A parallelepiped on edges a, b, c from O: a shaded base and 12 edges, the three meeting at the vertex
        farthest from the viewer dashed."""
        def add(*vs):
            return tuple(O[i] + sum(v[i] for v in vs) for i in range(3))
        Vt = {k: add(*[(a, b, c)[i] for i in range(3) if k >> i & 1]) for k in range(8)}
        view = (1.0, -self.ex[0], self.ex[1])  # (x, y, z)·view grows towards the viewer
        far = min(range(8), key=lambda k: sum(Vt[k][i] * view[i] for i in range(3)))
        s = self.face([Vt[0], Vt[1], Vt[3], Vt[2]], cls)
        for k in range(8):
            for i in range(3):
                if not k >> i & 1:
                    m = k | 1 << i
                    hidden = far in (k, m)
                    A, B = self.p(*Vt[k]), self.p(*Vt[m])
                    s += seg(A[0], A[1], B[0], B[1], col, dash=hidden, thin=hidden)
        return s

    def arc(self, O, u, w, r=0.7, label='', c='a', lr=1.35, n=24):
        """An angle arc at O from direction u towards direction w (3-tuples), radius r (world units)."""
        def unit(v):
            L = math.sqrt(sum(t * t for t in v)) or 1
            return tuple(t / L for t in v)
        U, W = unit(u), unit(w)
        cosang = max(-1, min(1, sum(U[i] * W[i] for i in range(3))))
        ang = math.acos(cosang)
        perp = unit(tuple(W[i] - cosang * U[i] for i in range(3)))
        pts = []
        for k in range(n + 1):
            t = ang * k / n
            q = tuple(O[i] + r * (math.cos(t) * U[i] + math.sin(t) * perp[i]) for i in range(3))
            pts.append(self.p(*q))
        s = path('M' + ' L'.join('%s %s' % (_f(x), _f(y)) for x, y in pts), 'ln' + STR[c])
        if label:
            t = ang / 2
            q = tuple(O[i] + r * lr * (math.cos(t) * U[i] + math.sin(t) * perp[i]) for i in range(3))
            X, Y = self.p(*q)
            s += vt(X, Y + 5, label, c)
        return s


def _clip(x1, y1, x2, y2, box):
    """Liang–Barsky: the part of segment (x1, y1)–(x2, y2) inside box = (xmin, ymin, xmax, ymax), or None."""
    t0, t1, dx, dy = 0.0, 1.0, x2 - x1, y2 - y1
    for p, q in ((-dx, x1 - box[0]), (dx, box[2] - x1), (-dy, y1 - box[1]), (dy, box[3] - y1)):
        if p == 0:
            if q < 0:
                return None
            continue
        r = q / p
        if p < 0:
            t0 = max(t0, r)
        else:
            t1 = min(t1, r)
    if t0 > t1:
        return None
    return x1 + t0 * dx, y1 + t0 * dy, x1 + t1 * dx, y1 + t1 * dy


def lattice(ox, oy, a, b, box, n=12, ca='a', cb='v'):
    """The slanted grid of whole-number combinations of screen vectors a and b from (ox, oy), clipped to box:
    lines parallel to b through O + k a (colour cb) and lines parallel to a through O + k b (colour ca)."""
    s = ''
    for k in range(-n, n + 1):
        for (px, py), (dx, dy), c in (((ox + k * a[0], oy + k * a[1]), b, cb), ((ox + k * b[0], oy + k * b[1]), a, ca)):
            seg_ = _clip(px - 40 * dx, py - 40 * dy, px + 40 * dx, py + 40 * dy, box)
            if seg_:
                s += line(*seg_, cls='ln thin dash' + STR[c])
    return s


def drone(x, y, s=1.0, cls='', style=''):
    """Vayu, the chapter's little survey drone, centred at (x, y); s scales it (1 → about 44 units wide)."""
    k = s
    arms = path('M%s %sL%s %sM%s %sL%s %s' % (_f(x - 16 * k), _f(y - 7 * k), _f(x + 16 * k), _f(y + 7 * k), _f(x - 16 * k), _f(y + 7 * k), _f(x + 16 * k), _f(y - 7 * k)), 'ln')
    rot = ''.join('<ellipse class="ln acc thin" cx="%s" cy="%s" rx="%s" ry="%s"/>' % (_f(x + dx * k), _f(y + dy * k - 3 * k), _f(9 * k), _f(2.6 * k))
                  for dx, dy in ((-16, -7), (16, 7), (-16, 7), (16, -7)))
    body = '<rect class="fill-a" x="%s" y="%s" width="%s" height="%s" rx="%s"/>' % (_f(x - 6 * k), _f(y - 4 * k), _f(12 * k), _f(8 * k), _f(3 * k))
    return '<g%s%s>%s%s%s</g>' % ((' class="%s"' % cls) if cls else '', (' style="%s"' % style) if style else '', arms, rot, body)


NAMES = dict(lattice=lattice, drone=drone, vt=vt, vec=vec, seg=seg, pt=pt, arc=arc, rtm=rtm, grid=grid, axes2=axes2, poly2=poly2, Ob=Ob,
             sqrt=math.sqrt, cos=math.cos, sin=math.sin, rad=math.radians, atan2=math.atan2, deg=math.degrees)
