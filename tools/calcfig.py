"""
Calculus-figure helpers for tools/add_chapter.py — graphs of functions, families of antiderivatives, slope fields,
shaded regions, tangents, reference triangles and an hourglass.

Lesson sources call these inside <?py … ?>. A graph is a frame plus layers; each layer is drawn in the frame's own
data coordinates, so nothing needs converting by hand:

    <?py fig(420, 240, graph(0, 0, 420, 240, (-3, 3), (-1, 5),
            family(lambda x: x * x, [-1, 0, 1, 2]), fn(lambda x: 2 * x, 'ln wrn'), dotp(1, 2, 'P')),
         'caption', 'aria description') ?>

Everything is plain SVG using the house classes (.ln .thin .dash .acc .wrn .okk .vio .shade .it .rm .sm .t-a …), so
figures follow light/dark mode and the chapter's colour tone. Curves are cut where the function jumps or is undefined
(1/x, tan x …) instead of being joined across the gap. Maths labels: 'x_0' → x with subscript 0.
"""
import math

from chemfig import esc, fig, line, note  # noqa: F401  (re-exported)
from physfig import var, path, poly, g, arr  # noqa: F401


def _f(v):
    return '%.1f' % v


class Frame:
    """Maps data (x, y) to SVG user units inside the rectangle (px, py, pw, ph)."""

    def __init__(self, px, py, pw, ph, xr, yr, pad):
        self.px, self.py, self.pw, self.ph = px, py, pw, ph
        self.x0, self.x1 = xr
        self.y0, self.y1 = yr
        l, t, r, b = pad
        self.L, self.T, self.R, self.B = px + l, py + t, px + pw - r, py + ph - b

    def X(self, x):
        return self.L + (x - self.x0) / (self.x1 - self.x0) * (self.R - self.L)

    def Y(self, y):
        return self.B - (y - self.y0) / (self.y1 - self.y0) * (self.B - self.T)

    def P(self, x, y):
        return self.X(x), self.Y(y)

    def sx(self):
        return (self.R - self.L) / (self.x1 - self.x0)

    def sy(self):
        return (self.B - self.T) / (self.y1 - self.y0)


def _val(f, x):
    try:
        v = f(x)
        if v is None or isinstance(v, complex) or v != v or abs(v) > 1e9:
            return None
        return v
    except (ValueError, ZeroDivisionError, OverflowError):
        return None


def _runs(F, f, a, b, n, ylo, yhi):
    """Sample y = f(x) on [a, b]; split wherever it is undefined, leaves the box by far, or jumps."""
    runs, cur, prev = [], [], None
    span = yhi - ylo
    for i in range(n + 1):
        x = a + (b - a) * i / n
        y = _val(f, x)
        if y is None or y < ylo - 3 * span or y > yhi + 3 * span or (prev is not None and abs(y - prev) > 1.2 * span):
            if len(cur) > 1:
                runs.append(cur)
            cur = [] if y is None or y < ylo - 3 * span or y > yhi + 3 * span else [(x, y)]
            prev = y
            continue
        cur.append((x, y))
        prev = y
    if len(cur) > 1:
        runs.append(cur)
    return runs


def _clipd(F, pts):
    """Clip a polyline (data coords) to the frame's y-range by interpolating at the edges."""
    out, seg = [], []
    lo, hi = F.y0, F.y1
    for i, (x, y) in enumerate(pts):
        inside = lo <= y <= hi
        if i:
            px_, py_ = pts[i - 1]
            pin = lo <= py_ <= hi
            if inside != pin:
                edge = hi if (y > hi or py_ > hi) else lo
                t = (edge - py_) / (y - py_) if y != py_ else 0
                xe = px_ + (x - px_) * t
                seg.append((xe, edge))
                if not inside:
                    out.append(seg)
                    seg = []
        if inside:
            seg.append((x, y))
    if len(seg) > 1:
        out.append(seg)
    return [s for s in out if len(s) > 1]


def _pl(F, pts, cls, extra=''):
    return '<polyline class="%s" points="%s"%s/>' % (cls, ' '.join('%s,%s' % (_f(F.X(x)), _f(F.Y(y))) for x, y in pts), extra)


# ═════════════════════════════════ layers: each returns a function of the frame ═════════════════════════════════

def fn(f, cls='ln acc', a=None, b=None, n=240, extra=''):
    """The graph of y = f(x) over [a, b] (default: the whole frame), cut at gaps and clipped to the frame."""
    def draw(F):
        lo, hi = (F.x0 if a is None else a), (F.x1 if b is None else b)
        s = ''
        for run in _runs(F, f, lo, hi, n, F.y0, F.y1):
            for seg in _clipd(F, run):
                s += _pl(F, seg, cls, extra)
        return s
    return draw


def family(Fn, Cs, cls='ln thin', hl=None, hlcls='ln acc', a=None, b=None, labels=False, lx=None):
    """y = F(x) + C for each C in Cs; the member with C == hl is drawn in hlcls. labels: write 'C = …' at x = lx."""
    def draw(F):
        s = ''
        for C in Cs:
            s += fn(lambda x, C=C: Fn(x) + C, hlcls if C == hl else cls, a, b)(F)
            if labels:
                x = F.x1 - 0.06 * (F.x1 - F.x0) if lx is None else lx
                y = _val(Fn, x)
                if y is not None and F.y0 <= y + C <= F.y1:
                    s += '<text class="sm" x="%s" y="%s" text-anchor="start">%s</text>' % (_f(F.X(x) + 5), _f(F.Y(y + C) + 4),
                                                                                       esc('C = %s' % fmtn(C)))
        return s
    return draw


def field(f, nx=17, ny=11, L=13, cls='ln thin', xs=None, ys=None):
    """Slope field: a short segment of slope f(x, y) at each grid point (f may take one argument, x only)."""
    def draw(F):
        try:
            f(0.5, 0.5)
            two = True
        except TypeError:
            two = False
        s = ''
        gx = xs or [F.x0 + (F.x1 - F.x0) * (i + 0.5) / nx for i in range(nx)]
        gy = ys or [F.y0 + (F.y1 - F.y0) * (j + 0.5) / ny for j in range(ny)]
        for x in gx:
            for y in gy:
                m = _val((lambda x_, y=y: f(x_, y)) if two else f, x)
                if m is None:
                    continue
                dx, dy = F.sx(), m * F.sy()  # screen direction of slope m
                k = L / 2 / math.hypot(dx, dy)
                cx, cy = F.P(x, y)
                s += line(cx - dx * k, cy + dy * k, cx + dx * k, cy - dy * k, cls)
        return s
    return draw


def area(f, a, b, cls='shade', base=0.0, n=120):
    """Shade between y = f(x) and y = base for x in [a, b]."""
    def draw(F):
        pts = [(a + (b - a) * i / n, _val(f, a + (b - a) * i / n)) for i in range(n + 1)]
        pts = [(x, max(F.y0, min(F.y1, y))) for x, y in pts if y is not None]
        d = 'M%s %s ' % (_f(F.X(a)), _f(F.Y(base)))
        d += ' '.join('L%s %s' % (_f(F.X(x)), _f(F.Y(y))) for x, y in pts)
        d += ' L%s %s Z' % (_f(F.X(b)), _f(F.Y(base)))
        return '<path class="%s" d="%s"/>' % (cls, d)
    return draw


def tangent(Fn, x, slope=None, half=0.9, cls='ln wrn', dot=True, dcls='dot-a'):
    """The tangent to y = F(x) at x (slope given, or found numerically), drawn ±half in x."""
    def draw(F):
        y = Fn(x)
        m = slope if slope is not None else (Fn(x + 1e-5) - Fn(x - 1e-5)) / 2e-5
        s = _pl(F, [(x - half, y - m * half), (x + half, y + m * half)], cls)
        if dot:
            cx, cy = F.P(x, y)
            s += '<circle class="%s" cx="%s" cy="%s" r="3.2"/>' % (dcls, _f(cx), _f(cy))
        return s
    return draw


def dotp(x, y, label='', dx=8, dy=-8, cls='dot-a', tcls='it', anchor='start', r=3.2):
    def draw(F):
        cx, cy = F.P(x, y)
        s = '<circle class="%s" cx="%s" cy="%s" r="%s"/>' % (cls, _f(cx), _f(cy), r)
        if label:
            s += var(cx + dx, cy + dy, label, tcls, anchor)
        return s
    return draw


def hole(x, y, r=3.4):
    """An open circle (a point that is left out)."""
    def draw(F):
        cx, cy = F.P(x, y)
        return '<circle class="ln" cx="%s" cy="%s" r="%s" style="fill:var(--bg0, #000)"/>' % (_f(cx), _f(cy), r)
    return draw


def vline(x, cls='ln thin dash', y0=None, y1=None):
    def draw(F):
        return line(F.X(x), F.Y(F.y0 if y0 is None else y0), F.X(x), F.Y(F.y1 if y1 is None else y1), cls)
    return draw


def hline(y, cls='ln thin dash', x0=None, x1=None):
    def draw(F):
        return line(F.X(F.x0 if x0 is None else x0), F.Y(y), F.X(F.x1 if x1 is None else x1), F.Y(y), cls)
    return draw


def seg(x1, y1, x2, y2, cls='ln', extra=''):
    def draw(F):
        return line(F.X(x1), F.Y(y1), F.X(x2), F.Y(y2), cls, extra)
    return draw


def arrow(x1, y1, x2, y2, cls='ln', marker='ah'):
    def draw(F):
        return arr(F.X(x1), F.Y(y1), F.X(x2), F.Y(y2), cls, marker)
    return draw


def lab(x, y, s, cls='it', anchor='middle', dx=0, dy=0):
    """A label at data coordinates (italic maths by default; 'sm' for small upright notes)."""
    def draw(F):
        cx, cy = F.P(x, y)
        if 'sm' in cls.split() and 'it' not in cls.split():
            return '<text class="%s" x="%s" y="%s" text-anchor="%s">%s</text>' % (cls, _f(cx + dx), _f(cy + dy), anchor, esc(s))
        return var(cx + dx, cy + dy, s, cls, anchor)
    return draw


def polyd(pts, cls='shade', closed=True):
    """A polygon (or polyline when closed=False) through points given in data coordinates."""
    def draw(F):
        d = ' '.join(('M' if i == 0 else 'L') + '%s %s' % (_f(F.X(x)), _f(F.Y(y))) for i, (x, y) in enumerate(pts))
        return '<path class="%s" d="%s%s"/>' % (cls, d, ' Z' if closed else '')
    return draw


def sectord(cx, cy, r, a1, a2, cls='shade-v', n=48, edge=True):
    """A circular sector (data coordinates; angles in degrees, anticlockwise from the +x direction), drawn as a polygon
    so it stays correct even if the frame's x and y scales differ slightly."""
    pts = [(cx, cy)] + [(cx + r * math.cos(math.radians(a1 + (a2 - a1) * i / n)), cy + r * math.sin(math.radians(a1 + (a2 - a1) * i / n))) for i in range(n + 1)]
    return polyd(pts, cls, edge)


def anim(layer, cls, style=''):
    """Wrap a layer in a <g> with an animation class from the chapter's theme.css."""
    def draw(F):
        body = layer(F) if callable(layer) else layer
        return g(body, cls, style)
    return draw


def fmtn(v):
    if abs(v - round(v)) < 1e-9:
        v = int(round(v))
        return ('−%d' % -v) if v < 0 else str(v)
    s = ('%.2f' % abs(v)).rstrip('0').rstrip('.')
    return ('−' if v < 0 else '') + s


def graph(px, py, pw, ph, xr, yr, *layers, pad=(30, 14, 22, 24), axes=True, xl='x', yl='y', xt=(), yt=(), gridl=0,
          box=False):
    """A plotting frame at (px, py) of size pw × ph showing x in xr and y in yr, with axes through the origin (or along
    the frame's edge when the origin is outside), optional ticks xt / yt (lists of values or (value, label) pairs),
    an optional faint grid every `gridl` units, and the layers drawn on top."""
    F = Frame(px, py, pw, ph, xr, yr, pad)
    s = ''
    if gridl:
        d = ''
        k = math.ceil(F.x0 / gridl)
        while k * gridl <= F.x1 + 1e-9:
            d += 'M%s %sV%s' % (_f(F.X(k * gridl)), _f(F.T), _f(F.B))
            k += 1
        k = math.ceil(F.y0 / gridl)
        while k * gridl <= F.y1 + 1e-9:
            d += 'M%s %sH%s' % (_f(F.L), _f(F.Y(k * gridl)), _f(F.R))
            k += 1
        s += '<path class="ln gridl" d="%s"/>' % d
    if box:
        s += '<rect class="ln thin" x="%s" y="%s" width="%s" height="%s" rx="6"/>' % (_f(F.L), _f(F.T), _f(F.R - F.L), _f(F.B - F.T))
    if axes:
        ax = F.Y(min(max(0, F.y0), F.y1))
        ay = F.X(min(max(0, F.x0), F.x1))
        s += arr(F.L - 6, ax, F.R + 10, ax, 'ln thin') + arr(ay, F.B + 6, ay, F.T - 8, 'ln thin')
        s += var(F.R + 12, ax + 16, xl, 'it sm-it', 'end') + var(ay - 7, F.T + 2, yl, 'it sm-it', 'end')
        for t in xt:
            v, txt = (t if isinstance(t, tuple) else (t, fmtn(t)))
            x = F.X(v)
            s += line(x, ax - 3, x, ax + 3, 'ln thin') + '<text class="sm" x="%s" y="%s" text-anchor="middle">%s</text>' % (_f(x), _f(ax + 15), esc(txt))
        for t in yt:
            v, txt = (t if isinstance(t, tuple) else (t, fmtn(t)))
            y = F.Y(v)
            s += line(ay - 3, y, ay + 3, y, 'ln thin') + '<text class="sm" x="%s" y="%s" text-anchor="end">%s</text>' % (_f(ay - 6), _f(y + 4), esc(txt))
    for L in layers:
        s += L(F) if callable(L) else L
    return s


# ═════════════════════════════════ shapes that are not graphs ═════════════════════════════════

def rtri(x, y, w, h, base='', height='', hyp='', theta='θ', where='left', cls='ln', tcls='it', hcls='it t-a'):
    """A right triangle with the right angle at (x + w, y) (bottom right), base along y, height up from the right end.
    The angle θ is at the bottom-left corner. Labels: base (under), height (right), hypotenuse (above-left)."""
    A, B, C = (x, y), (x + w, y), (x + w, y - h)
    s = path('M%s %s L%s %s L%s %s Z' % (_f(A[0]), _f(A[1]), _f(B[0]), _f(B[1]), _f(C[0]), _f(C[1])), cls)
    s += path('M%s %s L%s %s L%s %s' % (_f(B[0] - 10), _f(B[1]), _f(B[0] - 10), _f(B[1] - 10), _f(B[0]), _f(B[1] - 10)), 'ln thin')
    ang = math.atan2(h, w)
    r = 26
    s += path('M%s %s A%d %d 0 0 0 %s %s' % (_f(x + r), _f(y), r, r, _f(x + r * math.cos(ang)), _f(y - r * math.sin(ang))), 'ln acc')
    if theta:
        s += var(x + (r + 12) * math.cos(ang / 2), y - (r + 12) * math.sin(ang / 2) + 5, theta, 'it t-a')
    if base:
        s += var(x + w / 2, y + 20, base, tcls)
    if height:
        s += var(x + w + 8, y - h / 2 + 5, height, tcls, 'start')
    if hyp:
        nx, ny = -math.sin(ang), -math.cos(ang)
        s += var(x + w / 2 + nx * 14, y - h / 2 + ny * 14 + 4, hyp, hcls, 'end')
    return s


def node(x, y, w, h, title, sub='', cls='ln', fill='', tcls='', r=10):
    """A rounded box for flowcharts: a title line and an optional small second line, centred (plain text)."""
    s = ''
    if fill:
        s += '<rect class="%s" x="%s" y="%s" width="%s" height="%s" rx="%d"/>' % (fill, _f(x), _f(y), _f(w), _f(h), r)
    s += '<rect class="%s" x="%s" y="%s" width="%s" height="%s" rx="%d" fill="none"/>' % (cls, _f(x), _f(y), _f(w), _f(h), r)
    ty = y + h / 2 + (-3 if sub else 5)
    s += '<text class="%s" x="%s" y="%s" text-anchor="middle" font-weight="650" font-size="13">%s</text>' % (tcls, _f(x + w / 2), _f(ty), esc(title))
    if sub:
        s += '<text class="sm" x="%s" y="%s" text-anchor="middle">%s</text>' % (_f(x + w / 2), _f(ty + 16), esc(sub))
    return s


def hourglass(cx, cy, w=70, h=120, top=0.55, bottom=0.35, grains=True, cls='ln'):
    """An hourglass centred on (cx, cy): `top` and `bottom` are the fractions of each bulb filled with sand.
    The falling grains carry the class ii-fall (animated in the chapter's theme.css)."""
    hw, hh, neck = w / 2, h / 2, 4
    s = ''
    # sand in the top bulb: a band above the neck, its surface at depth set by `top`
    st = -hh + 8 + (1 - top) * (hh - 14)
    wt = neck + (hw - 4 - neck) * (-st) / hh
    s += path('M%s %s L%s %s L%s %s L%s %s Z' % (_f(cx - wt), _f(cy + st), _f(cx + wt), _f(cy + st), _f(cx + neck), _f(cy - 3), _f(cx - neck), _f(cy - 3)), 'sand')
    # the pile in the bottom bulb: a mound
    pb = hh - 8 - bottom * (hh - 14)
    wb = neck + (hw - 4 - neck) * pb / hh
    s += path('M%s %s Q%s %s %s %s L%s %s L%s %s Z' % (_f(cx - (hw - 5)), _f(cy + hh - 7), _f(cx), _f(cy + pb - 10), _f(cx + hw - 5), _f(cy + hh - 7),
                                                    _f(cx + hw - 5), _f(cy + hh - 7), _f(cx - (hw - 5)), _f(cy + hh - 7)), 'sand')
    del wb
    # glass
    s += path('M%s %s C%s %s %s %s %s %s C%s %s %s %s %s %s' % (
        _f(cx - hw), _f(cy - hh + 6), _f(cx - hw), _f(cy - 18), _f(cx - neck), _f(cy - 8), _f(cx - neck), _f(cy),
        _f(cx - neck), _f(cy + 8), _f(cx - hw), _f(cy + 18), _f(cx - hw), _f(cy + hh - 6)), cls)
    s += path('M%s %s C%s %s %s %s %s %s C%s %s %s %s %s %s' % (
        _f(cx + hw), _f(cy - hh + 6), _f(cx + hw), _f(cy - 18), _f(cx + neck), _f(cy - 8), _f(cx + neck), _f(cy),
        _f(cx + neck), _f(cy + 8), _f(cx + hw), _f(cy + 18), _f(cx + hw), _f(cy + hh - 6)), cls)
    s += line(cx - hw - 8, cy - hh + 4, cx + hw + 8, cy - hh + 4, 'ln', ' stroke-width="4"')
    s += line(cx - hw - 8, cy + hh - 4, cx + hw + 8, cy + hh - 4, 'ln', ' stroke-width="4"')
    if grains:
        fall = hh - 12 - (hh - 8 - pb)
        for k in range(6):
            s += '<circle class="fill-a ii-fall" cx="%s" cy="%s" r="1.5" style="--fall:%spx;animation-delay:%.2fs"/>' % (
                _f(cx + (k % 3 - 1) * 0.8), _f(cy + 2), _f(max(10, fall)), -k * 0.18)
    return s


NAMES = dict(graph=graph, fn=fn, family=family, field=field, area=area, tangent=tangent, dotp=dotp, hole=hole, vline=vline,
             hline=hline, cseg=seg, polyd=polyd, sectord=sectord, carrow=arrow, lab=lab, anim=anim, rtri=rtri, node=node, hourglass=hourglass, fmtn=fmtn,
             exp=math.exp, log=math.log, sqrt=math.sqrt, sin=math.sin, cos=math.cos, tan=math.tan, atan=math.atan,
             asin=math.asin, pi=math.pi, e=math.e)
