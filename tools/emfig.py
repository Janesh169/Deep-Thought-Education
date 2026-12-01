"""
Electromagnetism figure helpers for tools/add_chapter.py — field regions (dots and crosses), bar magnets, coils seen
from the side, field lines, and circuit symbols (resistor, inductor, cell, switch, capacitor, bulb, galvanometer).

Lesson sources call these inside <?py … ?>, together with the helpers in chemfig.py, physfig.py and vecfig.py:

    <?py fig(360, 200, bfield(20, 20, 200, 160, 'in') + rod(120, 20, 120, 180) + resistor(20, 100, 20, 160),
           'A rod on rails', 'aria description') ?>

Circuit symbols are drawn between two points (x1, y1) → (x2, y2) in any direction, with straight leads filling the
gap. Everything is plain SVG with the house classes plus the chapter's own (.fx field marks, .cu copper wire,
.mag-n/.mag-s poles, .freg field region, .bulb-glow …, defined in content/emi/theme.css), so figures follow
light/dark mode and the chapter's colour tone. Coordinates are viewBox units.
"""
import math

from chemfig import esc


def _f(v):
    return '%.1f' % v


def _place(x1, y1, x2, y2, body):
    """Draw body(L) in a local frame running from (0, 0) to (L, 0), then move it onto (x1, y1) → (x2, y2)."""
    L = math.hypot(x2 - x1, y2 - y1)
    a = math.degrees(math.atan2(y2 - y1, x2 - x1))
    return '<g transform="translate(%s %s) rotate(%s)">%s</g>' % (_f(x1), _f(y1), _f(a), body(L))


def _ln(x1, y1, x2, y2, cls='ln', extra=''):
    return '<line class="%s" x1="%s" y1="%s" x2="%s" y2="%s"%s/>' % (cls, _f(x1), _f(y1), _f(x2), _f(y2), extra)


# ═══════════════════════════════ fields ═══════════════════════════════

def bmark(x, y, kind='in', r=4.2):
    """One field mark: a cross (field into the page) or a dot (out of the page)."""
    if kind == 'out':
        return '<circle class="fxd" cx="%s" cy="%s" r="%s"/>' % (_f(x), _f(y), _f(r * 0.55))
    d = r * 0.75
    return '<path class="fx" d="M%s %sL%s %sM%s %sL%s %s"/>' % (_f(x - d), _f(y - d), _f(x + d), _f(y + d), _f(x - d), _f(y + d), _f(x + d), _f(y - d))


def bfield(x, y, w, h, kind='in', step=26, region=True, label='', lx=None, ly=None):
    """A rectangular region of uniform field, filled with crosses ('in') or dots ('out')."""
    s = '<rect class="freg" x="%s" y="%s" width="%s" height="%s" rx="6"/>' % (_f(x), _f(y), _f(w), _f(h)) if region else ''
    nx, ny = max(1, int(w // step)), max(1, int(h // step))
    gx, gy = w / nx, h / ny
    for i in range(nx):
        for j in range(ny):
            s += bmark(x + gx * (i + 0.5), y + gy * (j + 0.5), kind)
    if label:
        s += '<text class="it t-v" x="%s" y="%s" text-anchor="end">%s</text>' % (_f(lx if lx is not None else x + w - 6), _f(ly if ly is not None else y - 6), esc(label))
    return s


def flines(x1, x2, ys, cls='fl', marker='ah-v', mid=True):
    """Straight, parallel field lines from x1 to x2 at each height in ys, each with an arrowhead."""
    s = ''
    for y in ys:
        if mid:
            xm = (x1 + x2) / 2
            s += _ln(x1, y, x2, y, cls) + '<line class="%s" x1="%s" y1="%s" x2="%s" y2="%s" marker-end="url(#%s)"/>' % (cls, _f(x1), _f(y), _f(xm + (6 if x2 > x1 else -6)), _f(y), marker)
        else:
            s += '<line class="%s" x1="%s" y1="%s" x2="%s" y2="%s" marker-end="url(#%s)"/>' % (cls, _f(x1), _f(y), _f(x2), _f(y), marker)
    return s


def vlines(xs, y1, y2, cls='fl', marker='ah-v'):
    """Straight vertical field lines at each x in xs, from y1 to y2 (arrow at the middle)."""
    s = ''
    for x in xs:
        ym = (y1 + y2) / 2
        s += _ln(x, y1, x, y2, cls) + '<line class="%s" x1="%s" y1="%s" x2="%s" y2="%s" marker-end="url(#%s)"/>' % (cls, _f(x), _f(y1), _f(x), _f(ym + (6 if y2 > y1 else -6)), marker)
    return s


def magfield(cx, cy, length, width, horiz=True, loops=3, spread=1.0, cls='fl'):
    """Field lines of a bar magnet centred on (cx, cy): closed curves leaving the N end and entering the S end.
    The N end is on the left (horiz) or at the top (vertical). Drawn as flattened ellipse halves either side."""
    s = ''
    half = length / 2
    for k in range(1, loops + 1):
        b = (width / 2 + 14 * k) * spread
        a = half + 10 + 12 * k
        if horiz:
            for sgn in (-1, 1):
                s += '<path class="%s" d="M%s %s C%s %s %s %s %s %s"/>' % (
                    cls, _f(cx - half), _f(cy), _f(cx - a), _f(cy + sgn * b * 1.5), _f(cx + a), _f(cy + sgn * b * 1.5), _f(cx + half), _f(cy))
        else:
            for sgn in (-1, 1):
                s += '<path class="%s" d="M%s %s C%s %s %s %s %s %s"/>' % (
                    cls, _f(cx), _f(cy - half), _f(cx + sgn * b * 1.5), _f(cy - a), _f(cx + sgn * b * 1.5), _f(cy + a), _f(cx), _f(cy + half))
    return s


# ═══════════════════════════════ magnets & coils ═══════════════════════════════

def magnet(cx, cy, length=90, width=26, horiz=True, first='N', labels=True):
    """A bar magnet centred on (cx, cy). `first` is the pole on the left (horiz) or at the top (vertical)."""
    second = 'S' if first == 'N' else 'N'
    s = ''
    if horiz:
        x0, y0 = cx - length / 2, cy - width / 2
        s += '<rect class="mag-%s" x="%s" y="%s" width="%s" height="%s" rx="4"/>' % (first.lower(), _f(x0), _f(y0), _f(length / 2), _f(width))
        s += '<rect class="mag-%s" x="%s" y="%s" width="%s" height="%s" rx="4"/>' % (second.lower(), _f(cx), _f(y0), _f(length / 2), _f(width))
        if labels:
            s += '<text class="wh-t" x="%s" y="%s" text-anchor="middle">%s</text>' % (_f(cx - length / 4), _f(cy + 4.5), first)
            s += '<text class="wh-t" x="%s" y="%s" text-anchor="middle">%s</text>' % (_f(cx + length / 4), _f(cy + 4.5), second)
    else:
        x0, y0 = cx - width / 2, cy - length / 2
        s += '<rect class="mag-%s" x="%s" y="%s" width="%s" height="%s" rx="4"/>' % (first.lower(), _f(x0), _f(y0), _f(width), _f(length / 2))
        s += '<rect class="mag-%s" x="%s" y="%s" width="%s" height="%s" rx="4"/>' % (second.lower(), _f(x0), _f(cy), _f(width), _f(length / 2))
        if labels:
            s += '<text class="wh-t" x="%s" y="%s" text-anchor="middle">%s</text>' % (_f(cx), _f(cy - length / 4 + 4.5), first)
            s += '<text class="wh-t" x="%s" y="%s" text-anchor="middle">%s</text>' % (_f(cx), _f(cy + length / 4 + 4.5), second)
    return s


def coil(cx, cy, length, radius, turns=6, horiz=True, cls='cu', back='cu-b', tilt=0.32, part=None):
    """A helical coil seen from the side, centred on (cx, cy), its axis horizontal (horiz) or vertical.
    Each turn is an ellipse: the front half solid, the back half faint. part='back' or 'front' draws only that half,
    so a magnet can be drawn in between and look as if it is inside the coil."""
    s_back, s_front = '', ''
    ry = radius * tilt
    for i in range(turns):
        t = (i + 0.5) / turns
        if horiz:
            x = cx - length / 2 + length * t
            s_back += '<path class="%s" d="M%s %s A%s %s 0 0 1 %s %s"/>' % (back, _f(x), _f(cy + radius), _f(ry), _f(radius), _f(x), _f(cy - radius))
            s_front += '<path class="%s" d="M%s %s A%s %s 0 0 1 %s %s"/>' % (cls, _f(x), _f(cy - radius), _f(ry), _f(radius), _f(x + length / turns * 0.0), _f(cy + radius))
        else:
            y = cy - length / 2 + length * t
            s_back += '<path class="%s" d="M%s %s A%s %s 0 0 1 %s %s"/>' % (back, _f(cx - radius), _f(y), _f(radius), _f(ry), _f(cx + radius), _f(y))
            s_front += '<path class="%s" d="M%s %s A%s %s 0 0 1 %s %s"/>' % (cls, _f(cx + radius), _f(y), _f(radius), _f(ry), _f(cx - radius), _f(y))
    return s_back if part == 'back' else s_front if part == 'front' else s_back + s_front


def loop(cx, cy, r, cls='cu', extra=''):
    """A circular loop seen face-on."""
    return '<circle class="%s" cx="%s" cy="%s" r="%s"%s/>' % (cls, _f(cx), _f(cy), _f(r), extra)


def ellipse(cx, cy, rx, ry, cls='cu', extra=''):
    return '<ellipse class="%s" cx="%s" cy="%s" rx="%s" ry="%s"%s/>' % (cls, _f(cx), _f(cy), _f(rx), _f(ry), extra)


def turn(cx, cy, r, sense='acw', a0=-60, sweep=120, cls='ln acc', marker='ah-a'):
    """A curved arrow on a circle of radius r showing a sense of rotation: 'acw' (anticlockwise) or 'cw'.
    a0 is the start angle in degrees, measured anticlockwise from the +x axis as on paper."""
    sgn = 1 if sense == 'acw' else -1
    a1 = a0 + sgn * sweep
    p0 = (cx + r * math.cos(math.radians(a0)), cy - r * math.sin(math.radians(a0)))
    p1 = (cx + r * math.cos(math.radians(a1)), cy - r * math.sin(math.radians(a1)))
    large = 1 if sweep > 180 else 0
    sweep_flag = 0 if sense == 'acw' else 1
    return '<path class="%s" d="M%s %s A%s %s 0 %d %d %s %s" marker-end="url(#%s)"/>' % (
        cls, _f(p0[0]), _f(p0[1]), _f(r), _f(r), large, sweep_flag, _f(p1[0]), _f(p1[1]), marker)


def eloops(cx, cy, radii, sense='acw', cls='ln vio', marker='ah-v', arrows=3, flow=True):
    """Concentric circles of induced electric field with `arrows` arrowheads each; flowing dashes if flow."""
    s = ''
    sgn = 1 if sense == 'acw' else -1
    for r in radii:
        s += '<circle class="%s%s" cx="%s" cy="%s" r="%s" fill="none"%s/>' % (
            cls, (' emi-flow' if sense == 'cw' else ' emi-flow-r') if flow else '', _f(cx), _f(cy), _f(r), ' style="--T:%.1fs"' % (0.9 + r / 60) if flow else '')
        for k in range(arrows):
            a = math.radians(90 + 360 * k / arrows)
            x, y = cx + r * math.cos(a), cy - r * math.sin(a)
            tx, ty = -math.sin(a) * sgn, -math.cos(a) * sgn   # tangent in screen coordinates
            s += '<line class="%s" x1="%s" y1="%s" x2="%s" y2="%s" marker-end="url(#%s)"/>' % (cls, _f(x - tx * 4), _f(y - ty * 4), _f(x + tx * 2), _f(y + ty * 2), marker)
    return s


# ═══════════════════════════════ circuit symbols ═══════════════════════════════

def resistor(x1, y1, x2, y2, size=36, amp=6, cls='ln'):
    def body(L):
        a = max(0.0, (L - size) / 2)
        pts = [(0, 0), (a, 0)]
        n = 6
        for i in range(n):
            pts.append((a + size * (i + 0.5) / n, -amp if i % 2 == 0 else amp))
        pts += [(a + size, 0), (L, 0)]
        return '<polyline class="%s" points="%s"/>' % (cls, ' '.join('%s,%s' % (_f(x), _f(y)) for x, y in pts))
    return _place(x1, y1, x2, y2, body)


def inductor(x1, y1, x2, y2, n=4, r=6, cls='ln', core=False):
    """A coil symbol: n humps of radius r (on the left side of the direction of travel), optional iron core lines."""
    def body(L):
        w = 2 * r * n
        a = max(0.0, (L - w) / 2)
        d = 'M0 0 L%s 0' % _f(a)
        for i in range(n):
            d += ' A%s %s 0 0 1 %s 0' % (_f(r), _f(r), _f(a + 2 * r * (i + 1)))
        d += ' L%s 0' % _f(L)
        s = '<path class="%s" d="%s"/>' % (cls, d)
        if core:
            s += _ln(a, -r - 5, a + w, -r - 5, 'ln thin') + _ln(a, -r - 8, a + w, -r - 8, 'ln thin')
        return s
    return _place(x1, y1, x2, y2, body)


def cell(x1, y1, x2, y2, gap=7, long=24, short=12, plus_first=True, cls='ln'):
    """A cell: long thin plate (+) and short thick plate (−). plus_first puts + nearer (x1, y1)."""
    def body(L):
        m = L / 2
        p1, p2 = (m - gap / 2, m + gap / 2)
        lx, sx = (p1, p2) if plus_first else (p2, p1)
        return (_ln(0, 0, p1, 0, cls) + _ln(p2, 0, L, 0, cls) + _ln(lx, -long / 2, lx, long / 2, cls) +
                _ln(sx, -short / 2, sx, short / 2, cls, ' style="stroke-width:4"'))
    return _place(x1, y1, x2, y2, body)


def capacitor(x1, y1, x2, y2, gap=8, plate=24, cls='ln'):
    def body(L):
        m = L / 2
        return (_ln(0, 0, m - gap / 2, 0, cls) + _ln(m + gap / 2, 0, L, 0, cls) +
                _ln(m - gap / 2, -plate / 2, m - gap / 2, plate / 2, cls) + _ln(m + gap / 2, -plate / 2, m + gap / 2, plate / 2, cls))
    return _place(x1, y1, x2, y2, body)


def switch(x1, y1, x2, y2, closed=False, size=30, cls='ln'):
    def body(L):
        a = max(0.0, (L - size) / 2)
        b = a + size
        blade = _ln(a, 0, b, 0, cls) if closed else _ln(a, 0, b - 3, -size * 0.45, cls)
        return (_ln(0, 0, a, 0, cls) + _ln(b, 0, L, 0, cls) + blade +
                '<circle class="dot" cx="%s" cy="0" r="2.6"/><circle class="dot" cx="%s" cy="0" r="2.6"/>' % (_f(a), _f(b)))
    return _place(x1, y1, x2, y2, body)


def bulb(cx, cy, r=11, glow=0.0, glow_cls='bulb-glow', extra=''):
    """A filament lamp symbol (circle with a cross). glow (0–1) draws a soft halo behind it."""
    s = ''
    if glow:
        s += '<circle class="%s" cx="%s" cy="%s" r="%s" opacity="%.2f"%s/>' % (glow_cls, _f(cx), _f(cy), _f(r * 1.9), 0.35 * glow, extra)
        s += '<circle class="%s" cx="%s" cy="%s" r="%s" opacity="%.2f"%s/>' % (glow_cls, _f(cx), _f(cy), _f(r * 1.25), 0.5 * glow, extra)
    d = r * 0.7
    s += '<circle class="ln" cx="%s" cy="%s" r="%s" fill="none"/>' % (_f(cx), _f(cy), _f(r))
    s += '<path class="ln" d="M%s %sL%s %sM%s %sL%s %s"/>' % (_f(cx - d), _f(cy - d), _f(cx + d), _f(cy + d), _f(cx - d), _f(cy + d), _f(cx + d), _f(cy - d))
    return s


def meter(cx, cy, r=13, letter='G'):
    """A meter symbol: a circle with a letter (G, A, V)."""
    return ('<circle class="ln" cx="%s" cy="%s" r="%s" fill="none"/>' % (_f(cx), _f(cy), _f(r)) +
            '<text class="rm" x="%s" y="%s" text-anchor="middle" font-weight="700">%s</text>' % (_f(cx), _f(cy + 5), esc(letter)))


def gauge(cx, cy, r=34, deg=0, cls_needle='ln acc thick', anim='', style='', label='0'):
    """A centre-zero galvanometer dial: a scale arc above (cx, cy) and a needle pivoted at (cx, cy).
    deg tilts the needle (positive = to the right). anim/style animate the needle (e.g. 'emi-kick')."""
    s = '<path class="ln thin" d="M%s %s A%s %s 0 0 1 %s %s"/>' % (
        _f(cx - r * math.sin(math.radians(55))), _f(cy - r * math.cos(math.radians(55))), _f(r), _f(r),
        _f(cx + r * math.sin(math.radians(55))), _f(cy - r * math.cos(math.radians(55))))
    for k in range(-5, 6):
        a = math.radians(k * 11)
        r0 = r - (6 if k == 0 else 3.5)
        s += _ln(cx + r0 * math.sin(a), cy - r0 * math.cos(a), cx + r * math.sin(a), cy - r * math.cos(a), 'ln thin')
    if label:
        s += '<text class="sm" x="%s" y="%s" text-anchor="middle">%s</text>' % (_f(cx), _f(cy - r - 5), esc(label))
    needle = _ln(cx, cy, cx, cy - r + 4, cls_needle)
    st = 'transform-origin:%spx %spx;%s' % (_f(cx), _f(cy), style)
    if anim:
        s += '<g class="%s" style="%s">%s</g>' % (anim, st, needle)
    else:
        s += '<g transform="rotate(%s %s %s)">%s</g>' % (_f(deg), _f(cx), _f(cy), needle)
    s += '<circle class="dot" cx="%s" cy="%s" r="3.2"/>' % (_f(cx), _f(cy))
    return s


def wire(pts, cls='ln', extra=''):
    """A polyline wire through the given points."""
    return '<polyline class="%s" points="%s" fill="none"%s/>' % (cls, ' '.join('%s,%s' % (_f(x), _f(y)) for x, y in pts), extra)


def flow(pts, cls='cu emi-flow', T=1.2, extra=''):
    """An animated current: flowing dashes along a polyline (stops with the Motion switch)."""
    return '<polyline class="%s" points="%s" fill="none" style="--T:%ss"%s/>' % (cls, ' '.join('%s,%s' % (_f(x), _f(y)) for x, y in pts), T, extra)


def iarrow(x, y, dx, dy, cls='ln acc', marker='ah-a', size=9):
    """A short arrow centred on (x, y) pointing along (dx, dy): marks current direction on a wire."""
    L = math.hypot(dx, dy) or 1
    ux, uy = dx / L, dy / L
    return '<line class="%s" x1="%s" y1="%s" x2="%s" y2="%s" marker-end="url(#%s)"/>' % (cls, _f(x - ux * size), _f(y - uy * size), _f(x + ux * size * 0.4), _f(y + uy * size * 0.4), marker)


def plus(x, y, sign='+', cls='t-p'):
    """A small + or − sign label (for the ends of a rod, the terminals of a cell…)."""
    return '<text class="rm %s" x="%s" y="%s" text-anchor="middle" font-weight="800">%s</text>' % (cls, _f(x), _f(y + 5), '+' if sign == '+' else '−')


NAMES = dict(bmark=bmark, bfield=bfield, flines=flines, vlines=vlines, magfield=magfield, magnet=magnet, coil=coil, loop=loop,
             ellipse=ellipse, turn=turn, eloops=eloops, resistor=resistor, inductor=inductor, cell=cell, capacitor=capacitor,
             switch=switch, bulb=bulb, meter=meter, gauge=gauge, wire=wire, flow=flow, iarrow=iarrow, plus=plus,
             atan2=math.atan2, hypot=math.hypot, log=math.log, e=math.e)
