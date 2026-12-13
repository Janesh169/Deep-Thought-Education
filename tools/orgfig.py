"""
Organic-mechanism figures for tools/add_chapter.py: structures with lone pairs, charges, partial charges,
attacker/target halos and curved (electron-pushing) arrows, drawn as plain SVG in the house classes so they follow
the colour theme, light/dark mode and the chapter's tone. Used by content/fundamental-mechanisms.

    <?py fig(360, 150, mech(
            {'o': ('O', 250, 70), 'c': ('C', 200, 70), 'r1': ('R', 170, 40), 'r2': ('H', 170, 100),
             'nu': ('CN^−', 260, 20)},
            [('c', 'o', 2), ('c', 'r1'), ('c', 'r2')],
            arrows=[('nu', 'c'), ('c-o', 'o')],
            lp={'o': [30, -30], 'nu': [180]}, q={'c': 'δ+', 'o': 'δ−'}, halo={'nu': 'nu', 'c': 'el'}),
        'Cyanide attacks the carbonyl carbon') ?>

Coordinates are SVG user units (y down). An atom is (label, x, y) or (label, x, y, align):
  align 'c' (default) centres the label on (x, y); 'l' puts the first letter on (x, y) and the rest to its right
  (CH3, NH2, MgBr); 'r' puts the last letter on (x, y) and the rest to its left (H3C, H2N). A label '' is a bare
  skeletal vertex. Labels use chemfig's formula text: digits after a letter are subscripts, '^' makes a superscript.
A bond is (a, b) or (a, b, order): order 1, 2, 3, 'p' (a partial bond, dashed: forming or breaking) or 'dp' (a
  double bond whose second line is partial).
Curved arrows go in `arrows`, each (from, to) or (from, to, bend). from/to name an atom or a bond 'a-b'. An arrow
  that starts on an atom starts at one of its lone pairs (the one facing the target) and is drawn with two dots
  there; one that starts on a bond starts at the bond's middle. An arrow that ends on 'a-b' ends between a and b,
  where a new bond forms; one that ends on an atom stops just short of it. bend is the sideways bulge as a fraction
  of the arrow's length (default 0.35; negative bends the other way).
lp:   {atom: [angles]}      lone pairs, angle in degrees counter-clockwise from +x as seen on screen (90 = up)
q:    {atom: label}         '+', '−', 'δ+', 'δ−' (or (label, angle)) — charges in the electron-rich / -poor colours
halo: {atom: kind}          'nu' (attacker, electron-rich), 'el' (target, electron-poor), 'lg' (leaving group)
"""
import math

from chemfig import chem, esc

NU, EL = 'fm-nu', 'fm-el'


def _f(v):
    return ('%.1f' % v).rstrip('0').rstrip('.')


def _width(label):
    """Rough width of a formula label in user units (KaTeX_Main at 14.5px; subscripts at 72%)."""
    w, prev, i = 0.0, '', 0
    while i < len(label):
        c = label[i]
        if c == '^' and i + 1 < len(label):
            w += 6.0
            i += 2
            continue
        if c.isdigit() and prev and (prev.isalpha() or prev in ')]'):
            w += 5.6
        elif c.isupper():
            w += 10.2 if c in 'MW' else 9.2
        elif c in '()[]':
            w += 5.0
        elif c in '+−-':
            w += 8.0
        else:
            w += 6.9
        prev = c
        i += 1
    return w


def _atom(spec):
    label, x, y = spec[0], spec[1], spec[2]
    align = spec[3] if len(spec) > 3 else 'c'
    return label, x, y, align


def _box(spec):
    """The label's box as (x0, y0, x1, y1), and the key letter's centre."""
    label, x, y, align = _atom(spec)
    if not label:
        return (x - 1, y - 1, x + 1, y + 1)
    w = _width(label)
    if align == 'l':
        x0 = x - 5.2
    elif align == 'r':
        x0 = x + 5.2 - w
    else:
        x0 = x - w / 2
    return (x0, y - 8.5, x0 + w, y + 7.5)


def _trim(spec, ux, uy):
    """How far along the unit direction (ux, uy) from the atom's point a bond should start."""
    label, x, y, align = _atom(spec)
    if not label:
        return 0.0
    x0, y0, x1, y1 = _box(spec)
    best = 1e9
    if ux > 1e-6:
        best = min(best, (x1 - x) / ux)
    if ux < -1e-6:
        best = min(best, (x0 - x) / ux)
    if uy > 1e-6:
        best = min(best, (y1 - y) / uy)
    if uy < -1e-6:
        best = min(best, (y0 - y) / uy)
    return max(0.0, best) + 3.0


def _key_r(spec, ux, uy):
    """Distance from the key letter's centre to just outside it, in a direction (for lone pairs and charges)."""
    label = spec[0]
    if not label:
        return 6.0
    hw, hh = 6.4, 9.0
    t = min(hw / abs(ux) if abs(ux) > 1e-6 else 1e9, hh / abs(uy) if abs(uy) > 1e-6 else 1e9)
    return t + 2.5


def _centre(spec):
    """Visual centre of the key letter (text sits on a baseline about 5 units below its middle)."""
    return spec[1], spec[2] - 0.5


def _pt(ref, atoms):
    if ref in atoms:
        x, y = _centre(atoms[ref])
        return x, y, 'atom'
    a, b = ref.split('-')
    (ax, ay), (bx, by) = _centre(atoms[a]), _centre(atoms[b])
    return (ax + bx) / 2, (ay + by) / 2, 'bond'


def _dir(deg):
    r = math.radians(deg)
    return math.cos(r), -math.sin(r)


def lonepair(x, y, deg, d=11.0, cls='dot'):
    """Two dots at distance d from (x, y), at angle deg (90 = up)."""
    ux, uy = _dir(deg)
    cx, cy = x + ux * d, y + uy * d
    px, py = -uy * 2.7, ux * 2.7
    return ('<circle class="%s" cx="%s" cy="%s" r="1.7"/>' % (cls, _f(cx + px), _f(cy + py)) +
            '<circle class="%s" cx="%s" cy="%s" r="1.7"/>' % (cls, _f(cx - px), _f(cy - py)))


def curly(x1, y1, x2, y2, bend=0.35, cls='ln fm-curly', head=7.5, dots=False, extra=''):
    """A curved electron-pushing arrow from (x1, y1) to (x2, y2), bulging to the left of its direction for bend > 0
    (at least 14 units, so short arrows still read as arcs). The head is drawn here, sized for the curve."""
    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy) or 1.0
    off = bend * L
    if abs(off) < 14:
        off = 14 if off >= 0 else -14
    cx, cy = (x1 + x2) / 2 - dy / L * off, (y1 + y2) / 2 + dx / L * off
    tx, ty = x2 - cx, y2 - cy
    tl = math.hypot(tx, ty) or 1.0
    tx, ty = tx / tl, ty / tl
    bx, by = x2 - tx * head * 0.8, y2 - ty * head * 0.8      # the line stops inside the head
    s = '<path class="%s" d="M%s %s Q%s %s %s %s"%s/>' % (cls, _f(x1), _f(y1), _f(cx), _f(cy), _f(bx), _f(by), extra)
    s += '<path class="fm-curly-head" d="M%s %s L%s %s L%s %s Z"/>' % (
        _f(x2), _f(y2), _f(x2 - tx * head - ty * head * 0.45), _f(y2 - ty * head + tx * head * 0.45),
        _f(x2 - tx * head + ty * head * 0.45), _f(y2 - ty * head - tx * head * 0.45))
    if dots:
        px, py = -dy / L * 2.7, dx / L * 2.7
        s = ('<circle class="fm-curly-dot" cx="%s" cy="%s" r="1.8"/><circle class="fm-curly-dot" cx="%s" cy="%s" r="1.8"/>'
             % (_f(x1 + px), _f(y1 + py), _f(x1 - px), _f(y1 - py))) + s
    return s


def _qcls(label):
    return EL + '-t' if '+' in label else NU + '-t'


def mech(atoms, bonds=(), arrows=(), lp=None, q=None, halo=None, cls='ln', lcls='rm', tint=True):
    """Atoms, bonds, lone pairs, charges, halos and curved arrows: see the module docstring."""
    lp, q, halo = lp or {}, q or {}, halo or {}
    out = []
    # halos sit behind everything
    for k, kind in halo.items():
        x, y = _centre(atoms[k])
        cl = {'nu': NU + '-halo', 'el': EL + '-halo', 'lg': 'fm-lg-halo'}[kind]
        out.append('<circle class="%s" cx="%s" cy="%s" r="15"/>' % (cl, _f(x), _f(y)))
    # bonds
    for bd in bonds:
        a, b = bd[0], bd[1]
        order = bd[2] if len(bd) > 2 else 1
        A, B = atoms[a], atoms[b]
        (ax, ay), (bx, by) = _centre(A), _centre(B)
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy) or 1.0
        ux, uy = dx / L, dy / L
        ta, tb = _trim(A, ux, uy), _trim(B, -ux, -uy)
        x1, y1, x2, y2 = ax + ux * ta, ay + uy * ta, bx - ux * tb, by - uy * tb
        px, py = -uy, ux
        if order == 1:
            out.append('<line class="%s" x1="%s" y1="%s" x2="%s" y2="%s"/>' % (cls, _f(x1), _f(y1), _f(x2), _f(y2)))
        elif order in (2, 'dp'):
            for k, o in enumerate((-2.4, 2.4)):
                c = cls + (' dash fm-partial' if order == 'dp' and k else '')
                out.append('<line class="%s" x1="%s" y1="%s" x2="%s" y2="%s"/>' % (c, _f(x1 + px * o), _f(y1 + py * o), _f(x2 + px * o), _f(y2 + py * o)))
        elif order == 3:
            for o in (-3.6, 0, 3.6):
                out.append('<line class="%s" x1="%s" y1="%s" x2="%s" y2="%s"/>' % (cls, _f(x1 + px * o), _f(y1 + py * o), _f(x2 + px * o), _f(y2 + py * o)))
        elif order == 'p':
            out.append('<line class="%s dash fm-partial" x1="%s" y1="%s" x2="%s" y2="%s"/>' % (cls, _f(x1), _f(y1), _f(x2), _f(y2)))
    # atom labels, tinted by element
    for k, spec in atoms.items():
        label, x, y, align = _atom(spec)
        if not label:
            continue
        tc = lcls
        if tint:
            head = label.lstrip('(').replace('H', '', 1) if label.startswith('H') and len(label) > 1 and align == 'r' else label
            if head[:1] == 'O':
                tc += ' t-ox'
            elif head[:1] == 'N' and head[:2] != 'Na':
                tc += ' fm-t-n'
            elif head[:2] in ('Cl', 'Br') or head[:1] in ('I', 'F'):
                tc += ' fm-t-x'
            elif head[:2] in ('Mg', 'Li', 'Na', 'Al', 'Zn') or head[:1] == 'K':
                tc += ' fm-t-m'
            elif head[:1] == 'S':
                tc += ' fm-t-s'
        anchor = {'l': 'start', 'r': 'end', 'c': 'middle'}[align]
        tx = x - 5.2 if align == 'l' else x + 5.2 if align == 'r' else x
        out.append('<text class="%s" x="%s" y="%s" text-anchor="%s">%s</text>' % (tc, _f(tx), _f(y + 5), anchor, chem(label)))
    # lone pairs
    for k, angs in lp.items():
        x, y = _centre(atoms[k])
        for d in angs:
            ux, uy = _dir(d)
            out.append(lonepair(x, y, d, _key_r(atoms[k], ux, uy)))
    # charges
    for k, lab in q.items():
        ang = 70
        if isinstance(lab, tuple):
            lab, ang = lab
        x, y = _centre(atoms[k])
        ux, uy = _dir(ang)
        r = _key_r(atoms[k], ux, uy) + (5 if lab.startswith('δ') else 3)
        if atoms[k][0] and len(atoms[k]) > 3 and atoms[k][3] == 'l' and ux > 0:
            x0, y0, x1, y1 = _box(atoms[k])
            x = x1 - 4
        out.append('<text class="sm %s" x="%s" y="%s" text-anchor="middle" font-weight="800" opacity="1">%s</text>' % (
            _qcls(lab), _f(x + ux * r), _f(y + uy * r + 4), esc(lab)))
    # curved arrows on top
    for ar in arrows:
        fr, to = ar[0], ar[1]
        bend = ar[2] if len(ar) > 2 else 0.35
        sx, sy, sk = _pt(fr, atoms)
        ex, ey, ek = _pt(to, atoms)
        dx, dy = ex - sx, ey - sy
        L = math.hypot(dx, dy) or 1.0
        dots = False
        if sk == 'atom':
            # start from the lone pair that faces the target, or a point just off the atom
            angs = lp.get(fr, [])
            if angs:
                best = max(angs, key=lambda d: (_dir(d)[0] * dx + _dir(d)[1] * dy) / L)
                ux, uy = _dir(best)
                r = _key_r(atoms[fr], ux, uy)
                sx, sy = sx + ux * (r + 5), sy + uy * (r + 5)
            else:
                ux, uy = dx / L, dy / L
                r = _key_r(atoms[fr], ux, uy)
                sx, sy = sx + ux * r, sy + uy * r
                dots = True
        if ek == 'atom':
            dx, dy = ex - sx, ey - sy
            L = math.hypot(dx, dy) or 1.0
            r = _key_r(atoms[to], -dx / L, -dy / L) + 4
            ex, ey = ex - dx / L * r, ey - dy / L * r
        out.append(curly(sx, sy, ex, ey, bend, dots=dots))
    return ''.join(out)


def eqarrow(x1, y, x2, top='', bottom='', cls='ln'):
    """Equilibrium half-arrows (⇌) with conditions above and below."""
    s = '<path class="%s" d="M%s %s L%s %s l-7 -5"/>' % (cls, _f(x1), _f(y - 3), _f(x2), _f(y - 3))
    s += '<path class="%s" d="M%s %s L%s %s l7 5"/>' % (cls, _f(x2), _f(y + 3), _f(x1), _f(y + 3))
    mx = (x1 + x2) / 2
    if top:
        s += '<text class="sm" x="%s" y="%s" text-anchor="middle">%s</text>' % (_f(mx), _f(y - 10), chem(top))
    if bottom:
        s += '<text class="sm" x="%s" y="%s" text-anchor="middle">%s</text>' % (_f(mx), _f(y + 19), chem(bottom))
    return s


def zig(x0, y0, n, dx=26, dy=15, up=True):
    """Points of a zig-zag chain: n vertices from (x0, y0), stepping dx right and alternating dy up and down."""
    return [(x0 + i * dx, y0 - (dy if (i % 2 == 0) == up else 0)) for i in range(n)]


def gear(x, y, r, teeth=10, cls='ln', depth=None, hole=None):
    """A gear outline: the chapter's emblem for its four engines (spin it with g(…, 'fm-spin'))."""
    depth = depth or r * 0.16
    pts = []
    for k in range(teeth * 4):
        a = 2 * math.pi * k / (teeth * 4)
        rr = r if (k % 4) in (1, 2) else r - depth
        pts.append((x + rr * math.cos(a), y + rr * math.sin(a)))
    d = 'M' + ' L'.join('%s %s' % (_f(px), _f(py)) for px, py in pts) + ' Z'
    s = '<path class="%s" d="%s"/>' % (cls, d)
    hr = hole if hole is not None else r * 0.32
    if hr:
        s += '<circle class="%s" cx="%s" cy="%s" r="%s" fill="none"/>' % (cls, _f(x), _f(y), _f(hr))
    return s


def diamond(x, y, w, h, label, sub='', cls='ln', fill='shade', tcls='rm'):
    """A decision diamond for flowcharts, centred on (x, y)."""
    pts = '%s,%s %s,%s %s,%s %s,%s' % (_f(x), _f(y - h / 2), _f(x + w / 2), _f(y), _f(x), _f(y + h / 2), _f(x - w / 2), _f(y))
    s = '<polygon class="%s" points="%s"/><polygon class="%s thin" points="%s" fill="none"/>' % (fill, pts, cls, pts)
    s += '<text class="%s" x="%s" y="%s" text-anchor="middle">%s</text>' % (tcls, _f(x), _f(y + (0 if sub else 5)), esc(label))
    if sub:
        s += '<text class="sm" x="%s" y="%s" text-anchor="middle">%s</text>' % (_f(x), _f(y + 15), esc(sub))
    return s


def pill(x, y, label, kind='el', anchor='middle'):
    """A small rounded tag: kind 'nu' (attacker), 'el' (target), 'lg' (leaving group), 'ok', 'bad'."""
    w = _width(label) * 0.78 + 16
    x0 = x - w / 2 if anchor == 'middle' else x if anchor == 'start' else x - w
    return ('<rect class="fm-pill fm-pill--%s" x="%s" y="%s" width="%s" height="18" rx="9"/>' % (kind, _f(x0), _f(y - 12.5), _f(w)) +
            '<text class="fm-pill-t fm-pill-t--%s" x="%s" y="%s" text-anchor="middle">%s</text>' % (kind, _f(x0 + w / 2), _f(y + 1), chem(label, 11)))


NAMES = dict(mech=mech, curly=curly, lonepair=lonepair, eqarrow=eqarrow, zig=zig, gear=gear, diamond=diamond, pill=pill)
