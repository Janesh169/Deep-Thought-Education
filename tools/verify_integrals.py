"""
Independent checks for every question of Indefinite Integration (content/indefinite-integration), used by
tools/verify_answers.py. Standard library only.

The heart of it is a small reader for the LaTeX the lessons use in their options ($\\frac{1}{2}\\ln\\left|x+1\\right| + C$,
$\\tan^{-1}(x^2)$, $-\\dfrac{1}{3(1+\\tan^3 x)}$ …). Each option becomes a real function of x, so an antiderivative can be
*checked by differentiating it*: for a question “∫ f dx = ?”, every option is differentiated numerically at several
points and compared with f, which is written out again here, independently of the lesson. Only the keyed option may
match — so the distractors are checked as well.

Check kinds (each builds a function check(attrs, options) → error text or None):
  anti(f, pts)        single-correct: the options are antiderivatives; only the keyed one has derivative f
  anti_multi(f, pts)  one-or-more-correct: the keyed set is exactly the set of options with derivative f
  fnv(g, pts)         single-correct: the options are functions; only the keyed one equals g
  val(v)              single-correct: the options are numbers (or tuples); only the keyed one equals v
  num(v)              integer / numerical: the key must equal v (within the question's tolerance)
  key(letter, note)   single-correct whose options can't be read as maths: the letter is worked out by hand (note)
  multi(letters, note) one-or-more-correct worked out by hand
  fact(note)          think-then-reveal
"""
import math
import re

# ═══════════════════════════════════════ LaTeX → function ═══════════════════════════════════════

FUNCS = {'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'cosec', 'ln', 'log', 'exp', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh'}
DROP = ('\\left.', '\\right.', '\\displaystyle', '\\,', '\\;', '\\!', '\\:', '\\quad', '\\qquad', '\\ ', '\\limits')


def _pre(s):
    s = s.strip()
    s = re.sub(r'\\(?:dfrac|tfrac)', r'\\frac', s)
    s = re.sub(r'\\operatorname\{(\w+)\}', r'\\\1', s)
    s = re.sub(r'\\(?:text|mathrm)\{\s*(cosec|sec|cot)\s*\}', r'\\\1', s)
    s = re.sub(r'\\log_\{?e\}?', r'\\ln', s)
    s = s.replace('\\lvert', '\\left|').replace('\\rvert', '\\right|').replace('−', '-').replace('\\cdot', '*').replace('\\times', '*')
    for d in DROP:
        s = s.replace(d, ' ')
    s = re.sub(r'\+\s*[Cck]\s*$', '', s.strip())           # the constant of integration
    return s


TOKEN = re.compile(r'\\left\||\\right\||\\left[(\[{]|\\right[)\]}]|\\[A-Za-z]+|\\[{}|]|\d+\.\d+|\d+|[A-Za-z]|\S')


def _tokens(s):
    out = []
    for t in TOKEN.findall(s):
        if t in ('\\left(', '\\left[', '\\left{', '\\{'):
            t = {'\\left(': '(', '\\left[': '[', '\\left{': '(', '\\{': '('}[t]
        elif t in ('\\right)', '\\right]', '\\right}', '\\}'):
            t = {'\\right)': ')', '\\right]': ']', '\\right}': ')', '\\}': ')'}[t]
        elif t == '\\left|':
            t = 'L|'
        elif t == '\\right|':
            t = 'R|'
        elif t == '\\|':
            t = '|'
        out.append(t)
    return out


class ParseError(Exception):
    pass


def _pow(a, b):
    if a < 0 and abs(b - round(b)) > 1e-12:
        # odd roots of negatives: x^{1/3} for x < 0
        q = 1 / b if b else 0
        if abs(q - round(q)) < 1e-9 and int(round(q)) % 2 == 1:
            return -((-a) ** b)
        raise ValueError('fractional power of a negative number')
    return a ** b


def _ln(v):
    if v <= 0:
        raise ValueError('log of a non-positive number')
    return math.log(v)


def _acot(v):
    return math.pi / 2 - math.atan(v)


F1 = {'sin': math.sin, 'cos': math.cos, 'tan': math.tan, 'cot': lambda v: 1 / math.tan(v), 'sec': lambda v: 1 / math.cos(v),
      'csc': lambda v: 1 / math.sin(v), 'cosec': lambda v: 1 / math.sin(v), 'ln': _ln, 'log': _ln, 'exp': math.exp,
      'arcsin': math.asin, 'arccos': math.acos, 'arctan': math.atan, 'sinh': math.sinh, 'cosh': math.cosh}
INV = {'sin': math.asin, 'cos': math.acos, 'tan': math.atan, 'cot': _acot, 'sec': lambda v: math.acos(1 / v),
       'csc': lambda v: math.asin(1 / v), 'cosec': lambda v: math.asin(1 / v)}


class Parser:
    def __init__(self, toks, var='x'):
        self.t, self.i, self.var, self.abs = toks, 0, var, 0

    def peek(self, k=0):
        return self.t[self.i + k] if self.i + k < len(self.t) else None

    def take(self, want=None):
        t = self.peek()
        if t is None or (want is not None and t != want):
            raise ParseError('expected %r, got %r at %d in %s' % (want, t, self.i, ' '.join(self.t)))
        self.i += 1
        return t

    # expr := term (± term)*
    def expr(self):
        node = self.term()
        while self.peek() in ('+', '-'):
            op = self.take()
            r = self.term()
            node = (lambda a, b: lambda x: a(x) + b(x))(node, r) if op == '+' else (lambda a, b: lambda x: a(x) - b(x))(node, r)
        return node

    def starts_factor(self, t):
        if t is None or t in ('+', '-', ')', ']', '}', 'R|', ',', '=', '&'):
            return False
        if t == '|':
            return self.abs == 0
        return True

    # term := factor ((*|/)? factor)*
    def term(self):
        node = self.unary()
        while True:
            t = self.peek()
            if t == '*':
                self.take()
                r = self.unary()
                node = (lambda a, b: lambda x: a(x) * b(x))(node, r)
            elif t == '/':
                self.take()
                r = self.unary()
                node = (lambda a, b: lambda x: a(x) / b(x))(node, r)
            elif self.starts_factor(t):
                r = self.power()
                node = (lambda a, b: lambda x: a(x) * b(x))(node, r)
            else:
                return node

    def unary(self):
        if self.peek() == '-':
            self.take()
            r = self.unary()
            return lambda x: -r(x)
        if self.peek() == '+':
            self.take()
            return self.unary()
        return self.power()

    def group(self):
        """A {…} group or a single token, as the argument of ^, \\frac, \\sqrt."""
        if self.peek() == '{':
            self.take('{')
            e = self.expr()
            self.take('}')
            return e
        t = self.take()
        if re.fullmatch(r'\d{2,}', t):       # \frac14: TeX reads one digit at a time here
            self.t.insert(self.i, t[1:])
            t = t[0]
        if re.fullmatch(r'\d', t):
            v = float(t)
            return lambda x: v
        if t == self.var:
            return lambda x: x
        if t == '\\pi':
            return lambda x: math.pi
        if t == '-':  # ^-1 without braces
            r = self.group()
            return lambda x: -r(x)
        if t == 'e':
            return lambda x: math.e
        raise ParseError('bad group token %r' % t)

    def power(self):
        base = self.atom()
        while self.peek() == '^':
            self.take('^')
            ex = self.group()
            base = (lambda a, b: lambda x: _pow(a(x), b(x)))(base, ex)
        return base

    def simple(self):
        """Argument of a function written without brackets: \\sin 2x, \\ln x, \\tan^{-1}\\frac{x}{2} — a product of
        numbers, the variable, fractions, roots and powers, stopping at the next function or operator."""
        node = None
        while True:
            t = self.peek()
            if t is None or not (re.fullmatch(r'\d+(\.\d+)?', t) or t == self.var or t in ('\\frac', '\\sqrt', '\\pi')):
                break
            r = self.power()
            node = r if node is None else (lambda a, b: lambda x: a(x) * b(x))(node, r)
        if node is None:
            raise ParseError('function without an argument near %d' % self.i)
        return node

    def atom(self):
        t = self.take()
        if re.fullmatch(r'\d+(\.\d+)?', t):
            v = float(t)
            return lambda x: v
        if t == self.var:
            return lambda x: x
        if t == 'e':
            if self.peek() == '^':
                self.take('^')
                ex = self.group()
                return lambda x: math.exp(ex(x))
            return lambda x: math.e
        if t == '\\pi':
            return lambda x: math.pi
        if t in ('(', '['):
            e = self.expr()
            self.take(')' if t == '(' else ']')
            return e
        if t == '{':
            e = self.expr()
            self.take('}')
            return e
        if t in ('|', 'L|'):
            self.abs += 1 if t == '|' else 0
            e = self.expr()
            self.take('|' if t == '|' else 'R|')
            self.abs -= 1 if t == '|' else 0
            return lambda x: abs(e(x))
        if t == '\\frac':
            a = self.group()
            b = self.group()
            return lambda x: a(x) / b(x)
        if t == '\\sqrt':
            n = None
            if self.peek() == '[':
                self.take('[')
                n = self.expr()
                self.take(']')
            a = self.group()
            if n is None:
                return lambda x: math.sqrt(a(x))
            return lambda x: _pow(a(x), 1 / n(x))
        if t.startswith('\\') and t[1:] in FUNCS:
            name, inv, p = t[1:], False, None
            if self.peek() == '_':          # \log_e handled in _pre; anything else: skip the subscript
                self.take('_')
                self.group()
            if self.peek() == '^':
                self.take('^')
                ex = self.group()
                v = ex(1.2345)
                if abs(v + 1) < 1e-12 and name in INV:
                    inv = True
                else:
                    p = ex
            nt = self.peek()
            if nt in ('(', '[', '{', '|', 'L|'):
                arg = self.atom()
                # \sin(x)^2 is not used; a power after the bracket applies to the bracket
                while self.peek() == '^':
                    self.take('^')
                    ex2 = self.group()
                    arg = (lambda a, b: lambda x: _pow(a(x), b(x)))(arg, ex2)
            elif nt is not None and nt.startswith('\\') and nt[1:] in FUNCS:
                arg = self.atom()            # \ln\sin x
            else:
                arg = self.simple()
            f = INV[name] if inv else F1[name]
            if p is None:
                return lambda x: f(arg(x))
            return lambda x: _pow(f(arg(x)), p(x))
        raise ParseError('unexpected token %r' % t)


def parse(tex, var='x'):
    """LaTeX → function of `var`. A top-level comma gives a tuple of functions."""
    toks = _tokens(_pre(tex))
    # a bracketed pair (a, b) at the top level → tuple
    if toks and toks[0] in ('(', '[') and ',' in toks:
        depth, parts, cur = 0, [], []
        for k, t in enumerate(toks):
            if t in ('(', '[', '{', 'L|'):
                depth += 1
                if depth == 1 and k == 0:
                    continue
            if t in (')', ']', '}', 'R|'):
                depth -= 1
                if depth == 0 and k == len(toks) - 1:
                    parts.append(cur)
                    break
            if t == ',' and depth == 1:
                parts.append(cur)
                cur = []
                continue
            cur.append(t)
        else:
            parts = None
        if parts and len(parts) > 1:
            fs = []
            for p in parts:
                P = Parser(p, var)
                fs.append(P.expr())
                if P.peek() is not None:
                    raise ParseError('trailing tokens in %s' % tex)
            return lambda x: tuple(f(x) for f in fs)
    P = Parser(toks, var)
    f = P.expr()
    if P.peek() is not None:
        raise ParseError('trailing tokens %r in %s' % (P.t[P.i:], tex))
    return f


def opt_tex(opt):
    """The maths of an option: the single $…$ it consists of (text around it is not allowed)."""
    m = re.fullmatch(r'\s*\$([^$]+)\$\s*', opt)
    return m.group(1) if m else None


# ═══════════════════════════════════════ numeric helpers ═══════════════════════════════════════

def deriv(F, x):
    h = 1e-4 * max(1.0, abs(x))
    return (8 * (F(x + h) - F(x - h)) - (F(x + 2 * h) - F(x - 2 * h))) / (12 * h)


def close(a, b, tol=2e-6):
    if isinstance(a, tuple) or isinstance(b, tuple):
        return isinstance(a, tuple) and isinstance(b, tuple) and len(a) == len(b) and all(close(p, q, tol) for p, q in zip(a, b))
    return abs(a - b) <= tol * max(1.0, abs(a), abs(b))


def _safe(fn, *a):
    try:
        v = fn(*a)
        if isinstance(v, complex):
            return None
        return v
    except (ValueError, ZeroDivisionError, OverflowError, TypeError):
        return None


def simpson(f, a, b, n=2000):
    """∫_a^b f — used to compute values of an antiderivative from scratch (F(b) − F(a))."""
    h = (b - a) / n
    s = f(a) + f(b) + sum((4 if k % 2 else 2) * f(a + k * h) for k in range(1, n))
    return s * h / 3


def is_anti(F, f, pts):
    """True if F' = f at every point."""
    for x in pts:
        d, v = _safe(deriv, F, x), _safe(f, x)
        if d is None or v is None or not close(d, v, 2e-6):
            return False
    return True


def _letters(a):
    return [s for s in a.get('answer', '').split(',') if s]


def _parse_opts(opts, var, subs=None):
    fs, bad = [], []
    for i, o in enumerate(opts):
        tex = opt_tex(o)
        for k, v in (subs or {}).items():   # a named function in the options, e.g. p(x), written out explicitly
            tex = tex.replace(k, '(' + v + ')') if tex else tex
        try:
            if tex is None:
                raise ParseError('option is not a single formula')
            fs.append(parse(tex, var))
        except ParseError as e:
            fs.append(None)
            bad.append('%s (%s)' % (chr(65 + i), e))
    return fs, bad


# ═══════════════════════════════════════ check builders ═══════════════════════════════════════

def anti(f, pts=(0.3, 0.55, 0.8, 1.1), var='x', subs=None):
    def check(a, opts):
        if a.get('type') != 'single':
            return 'expected a single-correct question'
        fs, bad = _parse_opts(opts, var, subs)
        if bad:
            return 'could not read option ' + '; '.join(bad)
        hits = [chr(65 + i) for i, F in enumerate(fs) if is_anti(F, f, pts)]
        if hits != _letters(a):
            return 'options with the right derivative: %s; key is %s' % (','.join(hits) or 'none', a.get('answer'))
    return check


def anti_form(f, form, pts=(0.3, 0.55, 0.8, 1.1), var='x', subs=None):
    """single-correct “∫ f = (something built from the option) + C”: form(o, x) is the antiderivative that option o
    implies (e.g. lambda o, x: o(x) * sqrt(2*x - 1)); only the keyed option may make it an antiderivative of f."""
    def check(a, opts):
        fs, bad = _parse_opts(opts, var, subs)
        if bad:
            return 'could not read option ' + '; '.join(bad)
        hits = [chr(65 + i) for i, o in enumerate(fs) if is_anti(lambda x, o=o: form(o, x), f, pts)]
        if (set(hits) != set(_letters(a))) if a.get('type') == 'multi' else (hits != _letters(a)):
            return 'options that make it an antiderivative: %s; key is %s' % (','.join(hits) or 'none', a.get('answer'))
    return check


def anti_multi(f, pts=(0.3, 0.55, 0.8, 1.1), var='x', subs=None):
    def check(a, opts):
        if a.get('type') != 'multi':
            return 'expected a one-or-more-correct question'
        fs, bad = _parse_opts(opts, var, subs)
        if bad:
            return 'could not read option ' + '; '.join(bad)
        hits = [chr(65 + i) for i, F in enumerate(fs) if is_anti(F, f, pts)]
        if set(hits) != set(_letters(a)):
            return 'options with the right derivative: %s; key is %s' % (','.join(hits) or 'none', a.get('answer'))
    return check


def fnv(g, pts=(0.3, 0.55, 0.8, 1.1), var='x', subs=None):
    def check(a, opts):
        fs, bad = _parse_opts(opts, var, subs)
        if bad:
            return 'could not read option ' + '; '.join(bad)
        hits = []
        for i, F in enumerate(fs):
            if all(_safe(F, x) is not None and _safe(g, x) is not None and close(F(x), g(x)) for x in pts):
                hits.append(chr(65 + i))
        if a.get('type') == 'multi':
            return None if set(hits) == set(_letters(a)) else 'matching options %s; key is %s' % (','.join(hits) or 'none', a.get('answer'))
        if hits != _letters(a):
            return 'matching options %s; key is %s' % (','.join(hits) or 'none', a.get('answer'))
    return check


def val(v, subs=None):
    def check(a, opts):
        if a.get('type') != 'single':
            return 'expected a single-correct question'
        fs, bad = _parse_opts(opts, 'x', subs)
        if bad:
            return 'could not read option ' + '; '.join(bad)
        vals = [_safe(F, 0.0) for F in fs]
        hits = [chr(65 + i) for i, w in enumerate(vals) if w is not None and close(w, v, 1e-7)]
        if hits != _letters(a):
            return 'computed %r matches option(s) %s; key is %s' % (v, ','.join(hits) or 'none', a.get('answer'))
    return check


def num(v):
    def check(a, opts):
        if a.get('type') not in ('integer', 'numeric'):
            return 'expected a numeric question'
        tol = float(a.get('tol', '0') or 0) or 1e-6
        if abs(float(a['answer']) - v) > tol + 1e-9:
            return 'key %s, computed %.6f' % (a['answer'], v)
    return check


def key(letter, note=''):
    def check(a, opts):
        if a.get('answer') != letter:
            return 'key %s, worked out %s (%s)' % (a.get('answer'), letter, note)
    return check


def multi(letters, note=''):
    def check(a, opts):
        if set(_letters(a)) != set(letters.split(',')):
            return 'key %s, worked out %s (%s)' % (a.get('answer'), letters, note)
    return check


def fact(note=''):
    def check(a, opts):
        if a.get('type') != 'reveal':
            return 'expected a reveal question'
    return check


def ok(cond, what):
    if not cond:
        raise AssertionError('check failed: ' + what)
    return True


# ═══════════════════════════════════════ the chapter ═══════════════════════════════════════
# Shorthand for the integrands (written out again here, independently of the lessons).
sin, cos, tan, exp, ln, sqrt, atan, asin, pi, E = math.sin, math.cos, math.tan, math.exp, math.log, math.sqrt, math.atan, math.asin, math.pi, math.e


def sec(x):
    return 1 / cos(x)


def csc(x):
    return 1 / sin(x)


def cot(x):
    return 1 / tan(x)


TABLE = {}


def table():
    return TABLE


# ── Lesson 1: Running the Film Backwards ──
_p78 = r'\ln x - \frac{1}{6}\ln(1+x^6)'                    # p(x) = ∫dx/(x + x⁷), written out to test the options
ok(is_anti(lambda x: tan(x) ** 2, lambda x: 2 * tan(x) * sec(x) ** 2, (0.2, 0.7)) and is_anti(lambda x: sec(x) ** 2, lambda x: 2 * tan(x) * sec(x) ** 2, (0.2, 0.7)), '1.5')
TABLE.update({
    '1.1': anti_multi(lambda x: sin(2 * x)),
    '1.2': num((lambda C: 2 ** 3 - 2 * 2 + C)(4 - (1 - 2))),       # F = x³ − 2x + C through (1, 4)
    '1.3': anti(lambda x: x ** 6 / (x + x ** 7), subs={'p(x)': _p78}),
    '1.4': fact('d/dx (x ln x − x) = ln x'),
    '1.5': key('C', 'tan²x and sec²x both differentiate to 2 tan x sec²x'),
    '1.6': num(2 ** 3 - 2 * 2 ** 2 + 2 + 2),                        # x = t³ − 2t² + t + 2
})


# ── Lesson 2: The Table and the Make-over ──
ok(is_anti(lambda x: exp(3 * x) / 3, lambda x: exp(3 * x), (0.2, 0.9)) and is_anti(lambda x: (2 * x + 1) ** 6 / 12, lambda x: (2 * x + 1) ** 5, (0.2, 0.9))
   and not is_anti(lambda x: exp(x * x) / (2 * x), lambda x: exp(x * x), (0.4, 0.9)) and is_anti(lambda x: -cos(pi * x) / pi, lambda x: sin(pi * x), (0.2, 0.9)), '2.3')
_i83 = simpson(lambda x: cos(x) ** 3, pi / 2, 3 * pi / 2)       # f(3π/2) − f(π/2) for an antiderivative f of cos³x
ok(abs(_i83) > 0.1 and abs(simpson(lambda x: cos(x) ** 3, 0, 2 * pi)) < 1e-9, '2.10: period 2π, not π')
TABLE.update({
    '2.1': anti(lambda x: 3 * x * x - 4 / x + 2 * exp(x) - 1 / sqrt(x)),
    '2.2': anti(lambda x: 1 / (3 - 2 * x)),
    '2.3': multi('A,B,D', 'only linear insides allow dividing by the coefficient'),
    '2.4': anti_multi(lambda x: 1 / (1 + cos(x)), (0.4, 1.0, 1.7, 2.5)),
    '2.5': anti(lambda x: sin(2.5 * x) / sin(0.5 * x)),
    '2.6': val(simpson(lambda x: atan(sec(x) + tan(x)), 0, 1)),                       # f(1) = ∫₀¹ f′ with f(0) = 0
    '2.7': val(simpson(lambda x: (x * x + sin(x) ** 2) / (1 + x * x) * sec(x) ** 2, 0, 1)),
    '2.8': anti(lambda x: (sin(x) ** 8 - cos(x) ** 8) / (1 - 2 * sin(x) ** 2 * cos(x) ** 2)),
    '2.9': val((lambda x: -((cos(8 * x) + 1) / (cot(2 * x) - tan(2 * x))) / (8 * sin(8 * x)))(0.11)),   # (A cos 8x)′ = integrand
    '2.10': key('D', 'antiderivative of cos³x has period 2π, not π; cos³x is periodic'),
})


# ── Lesson 3: Substitution: Find the Inside ──
_f31 = lambda x: (exp(3 * ln(2 * x)) + 5 * exp(2 * ln(2 * x))) / (exp(4 * ln(x)) + 5 * exp(3 * ln(x)) - 7 * exp(2 * ln(x)))
ok(is_anti(lambda t: 0.5 * math.asinh(t) ** 2, lambda t: ln(t + sqrt(1 + t * t)) / sqrt(1 + t * t), (0.4, 1.3, 2.0)), '3.9 g = sinh⁻¹')
TABLE.update({
    '3.1': anti(lambda x: x / (1 + x * x) ** 2),
    '3.2': anti(lambda x: sin(sqrt(x)) / sqrt(x)),
    '3.3': anti_multi(sec, (0.2, 0.6, 1.0, 1.4)),
    '3.4': anti_form(lambda x: (x + 1) / sqrt(2 * x - 1), lambda o, x: o(x) * sqrt(2 * x - 1), (1.0, 1.7, 2.6)),
    '3.5': anti(lambda x: (2 * x - 1) * cos(sqrt((2 * x - 1) ** 2 + 5)) / sqrt(4 * x * x - 4 * x + 6)),
    '3.6': anti(_f31, (1.5, 2.0, 2.5, 3.0)),
    '3.7': val(3 + simpson(lambda x: 6 / (sin(x) ** 2 * (1 - cot(x)) ** 2) if x else 6.0, 0, pi / 12)),
    '3.8': val(math.asinh(2)),
    '3.9': anti(lambda x: (x * x - x) / (x ** 3 - x * x + x - 1), (1.5, 2.0, 2.5, 3.0)),
    '3.10': anti(lambda x: sqrt(1 + 2 * cot(x) * (csc(x) + cot(x))), (0.3, 0.7, 1.1, 1.4)),
})


# ── Lesson 4: Substitution Power Moves ──
_f2026a = lambda x: 1 / (x ** (2 / 3) + 2 * sqrt(x))
_f1 = -26 + 24 * ln(2) + simpson(lambda s: _f2026a(s ** 6) * 6 * s ** 5 if s else 0.0, 0, 1)   # x = s⁶ (smooth): f(1) − f(0)
_ab = [(round(_f1 - b * ln(3)), b) for b in range(-60, 61) if abs(_f1 - b * ln(3) - round(_f1 - b * ln(3))) < 1e-6]
ok(len(_ab) == 1, '4.4: exactly one integer pair (a, b) with a + b ln 3 = f(1)')
_f53 = lambda x: sqrt(1 - x * x) / x ** 4
ok(is_anti(lambda x: -1 / (3 * x ** 3) * sqrt(1 - x * x) ** 3, _f53, (0.2, 0.5, 0.8)), '4.6: A = −1/(3x³), m = 3')
_f42 = lambda x: cos(x) / (sin(x) ** 3 * (1 + sin(x) ** 6) ** (2 / 3))
ok(is_anti(lambda x: -(1 + sin(x) ** 6) ** (1 / 3) / (2 * sin(x) ** 2), _f42, (0.3, 0.8, 1.3)), '4.9: f = −1/(2 sin²x), λ = 3')
_f10 = lambda x: 1 / ((x - 11) ** (11 / 13) * (x + 15) ** (15 / 13))
ok(abs(simpson(_f10, 24, 37) - 0.25 * (4 ** (-1 / 13) - 9 ** (-1 / 13))) < 1e-9, '4.10: b = 4, c = 9')
_f5 = lambda x: 3 / ((4 * x + 6) * sqrt(4 * x * x + 8 * x + 3))
ok(abs(sqrt(3) / 4 + 20 + simpson(_f5, 0, 0.5) - (3 * sqrt(2) / 8 + 20)) < 1e-9, '4.11: I(1/2) = 3√2/8 + 20')
TABLE.update({
    '4.1': anti(lambda x: 1 / (x * x * (x ** 4 + 1) ** 0.75)),
    '4.2': anti(lambda x: (3 * x ** 13 + 2 * x ** 11) / (2 * x ** 4 + 3 * x * x + 1) ** 4),
    '4.3': anti(lambda x: 1 / ((x + 4) ** (8 / 7) * (x - 3) ** (6 / 7)), (3.5, 4.5, 6.0, 8.0)),
    '4.4': val(sum(_ab[0])),
    '4.5': anti(lambda x: 1 / (x * sqrt(x + 4)), (0.5, 1.0, 2.0, 3.0)),
    '4.6': fnv(lambda x: (-1 / (3 * x ** 3)) ** 3, (0.3, 0.6, 0.9)),
    '4.7': anti_form(lambda x: 1 / (x ** 3 * (1 + x ** 6) ** (2 / 3)), lambda o, x: x * o(x) * (1 + x ** 6) ** (1 / 3)),
    '4.8': val(simpson(lambda x: (5 * x ** 8 + 7 * x ** 6) / (x * x + 1 + 2 * x ** 7) ** 2, 0, 1)),
    '4.9': val(3 * (-1 / (2 * sin(pi / 3) ** 2))),
    '4.10': val(3 * (4 + 9)),
    '4.11': val(3 + 8 + 20),
})


# ── Lesson 5: Triangles Inside Square Roots ──
_f45 = lambda x: 1 / (x * x - 2 * x + 10) ** 2
_o45 = [(1 / 54, lambda x: 9 * (x - 1) ** 2), (1 / 54, lambda x: 3 * (x - 1)), (1 / 81, lambda x: 3 * (x - 1)), (1 / 27, lambda x: 9 * (x - 1) ** 2)]
_h45 = [chr(65 + i) for i, (A, f) in enumerate(_o45) if is_anti(lambda x, A=A, f=f: A * (atan((x - 1) / 3) + f(x) / (x * x - 2 * x + 10)), _f45, (0.3, 1.4, 2.5))]
ok(_h45 == ['B'], '5.4: only option B is an antiderivative (%s)' % _h45)
_ab101 = (4 / (3 * sqrt(3)), 1 / 3)
ok(is_anti(lambda x: _ab101[0] * atan((2 * x + 1) / sqrt(3)) + _ab101[1] * (2 * x + 1) / (x * x + x + 1), lambda x: 1 / (x * x + x + 1) ** 2, (0.3, 0.9, 1.6)), '5.9')
TABLE.update({
    '5.1': anti(lambda x: 1 / (4 + 9 * x * x)),
    '5.2': anti(lambda x: 1 / sqrt(4 * x * x + 9)),
    '5.3': anti(lambda x: x * x / sqrt(1 - x * x), (0.2, 0.4, 0.6, 0.8)),
    '5.4': key('B', 'only A = 1/54, f = 3(x − 1) differentiates back'),
    '5.5': anti(lambda x: sqrt((1 - x) / (1 + x)), (-0.6, -0.1, 0.4, 0.8)),
    '5.6': val(simpson(lambda x: sqrt(x) / (1 + x) ** 2, 1, 3)),
    '5.7': anti(lambda x: 1 / ((1 + sqrt(x)) * sqrt(x - x * x)), (0.2, 0.4, 0.6, 0.8)),
    '5.8': val(-simpson(lambda r: sqrt(r * r / (2 - r * r)) / (1 - r * r) * 2 * r, 0, sqrt(0.5))),   # x = 1 − r² smooths the root at x = 1
    '5.9': num(9 * (sqrt(3) * _ab101[0] + _ab101[1])),
})


# ── Lesson 6: The Quadratic Family ──
_f59 = lambda x: (2 * x + 5) / sqrt(7 - 6 * x - x * x)
ok(is_anti(lambda x: -2 * sqrt(7 - 6 * x - x * x) - asin((x + 3) / 4), _f59, (-3, -1, 0.3)), '6.3 (A, B) = (−2, −1)')
_f33 = lambda x: (cos(x) - sin(x)) / sqrt(8 - sin(2 * x))
ok(is_anti(lambda x: asin((sin(x) + cos(x)) / 3), _f33, (0.2, 0.9, 1.7)), '6.4 (a, b) = (1, 3)')
_f34 = lambda t: cos(t) / (5 + 7 * sin(t) - 2 * cos(t) ** 2)
ok(is_anti(lambda t: 0.2 * ln(abs((2 * sin(t) + 1) / (sin(t) + 3))), _f34, (0.2, 0.9, 1.7)), '6.6 A = 1/5')
_al, _be = 3.5, 6.25
ok(is_anti(lambda x: x * sqrt(x * x + x + 1) + _al * sqrt(x * x + x + 1) + _be * ln(x + 0.5 + sqrt(x * x + x + 1)),
           lambda x: (2 * x * x + 5 * x + 9) / sqrt(x * x + x + 1), (0.2, 0.9, 1.7)), '6.8 α, β')
TABLE.update({
    '6.1': anti(lambda x: 1 / (x * x + 4 * x + 13)),
    '6.2': anti(lambda x: 1 / sqrt(3 + 2 * x - x * x), (0.0, 0.5, 1.5, 2.5)),
    '6.3': val((-2, -1)),
    '6.4': val((1, 3)),
    '6.5': anti(lambda x: sqrt(x * x + 2 * x + 5)),
    '6.6': fnv(lambda t: 5 * (2 * sin(t) + 1) / (sin(t) + 3), (0.2, 0.9, 1.7), var='\\theta'),
    '6.7': val(0.5 * (ln(5) - ln(6)) + simpson(lambda x: 2 * x / ((x * x + 1) * (x * x + 3)), 3, 4)),
    '6.8': num(_al + 2 * _be),
})


# ── Lesson 7: Integration by Parts ──
_g9 = lambda x: -x ** 3 * cos(x) + 3 * x * x * sin(x) + 6 * x * cos(x) - 6 * sin(x)
ok(is_anti(_g9, lambda x: x ** 3 * sin(x), (0.3, 1.1, 2.0)), '7.3 g by the DI table')
_v9 = 8 * (_g9(pi / 2) + (pi / 2) ** 3)                                  # = απ³ + βπ² + γ
_abg = [(a, b, round(_v9 - a * pi ** 3 - b * pi ** 2)) for a in range(-3, 4) for b in range(-10, 11)
        if abs(_v9 - a * pi ** 3 - b * pi ** 2 - round(_v9 - a * pi ** 3 - b * pi ** 2)) < 1e-9 and abs(round(_v9 - a * pi ** 3 - b * pi ** 2)) < 100]
ok(len(_abg) == 1, '7.3 unique integers α, β, γ: %s' % _abg)
_f38 = lambda x: asin(sqrt(x / (1 + x)))
_f22 = lambda x: x * x * (x * sec(x) ** 2 + tan(x)) / (x * tan(x) + 1) ** 2
_ab95 = (-0.25, 0.375)
ok(is_anti(lambda x: _ab95[0] * cot(x) * csc(x) * (csc(x) ** 2 + 1.5) + _ab95[1] * ln(abs(tan(x / 2))), lambda x: csc(x) ** 5, (0.4, 1.0, 1.9)), '7.11 α, β')
ok(is_anti(lambda x: tan(x) ** 5 / 5, lambda x: tan(x) ** 4 + tan(x) ** 6, (0.2, 0.7, 1.2)), '7.6 I₄ + I₆')
TABLE.update({
    '7.1': anti(lambda x: x * cos(x)),
    '7.2': anti(lambda x: x * atan(x)),
    '7.3': val(sum(_abg[0][:2]) - _abg[0][2]),
    '7.4': anti(lambda x: cos(ln(x)), (0.5, 1.2, 2.0, 3.0)),
    '7.5': val((0.2, 0)),
    '7.6': key('C', 'with t = x³: ⅓[x³ψ(x³) − ∫3x²ψ(x³)dx]'),
    '7.7': anti_form(lambda x: x ** 5 * exp(-4 * x ** 3), lambda o, x: exp(-4 * x ** 3) / 48 * o(x)),
    '7.8': anti(lambda x: x * math.acos((1 - x * x) / (1 + x * x))),
    '7.9': anti_form(_f38, lambda o, x: o(x)[0] * atan(sqrt(x)) + o(x)[1]),
    '7.10': val(simpson(_f22, 0, pi / 4)),
    '7.11': num(8 * sum(_ab95)),
})


# ── Lesson 8: Think Like the Setter ──
def acot(x):
    return pi / 2 - atan(x)


_f26 = lambda x: (x * x + 1) * exp(x) / (x + 1) ** 2
ok(is_anti(lambda x: exp(x) * (x - 1) / (x + 1), _f26, (0.3, 1.0, 2.0)), '8.1 f = (x − 1)/(x + 1)')
_h = 0.02
_f3 = lambda x: (x - 1) / (x + 1)
_d3 = (_f3(1 + 2 * _h) - 2 * _f3(1 + _h) + 2 * _f3(1 - _h) - _f3(1 - 2 * _h)) / (2 * _h ** 3)   # numerical f‴(1)
ok(abs(_d3 - 0.75) < 2e-3, '8.1 f‴(1) ≈ 3/4 (%.5f)' % _d3)
_opt46 = [lambda x: x * sec(x) + tan(x) + 0.5, lambda x: sec(x) + x * tan(x) - 0.5, lambda x: sec(x) - tan(x) - 0.5, lambda x: sec(x) + tan(x) + 0.5]
_h46 = [chr(65 + i) for i, o in enumerate(_opt46)
        if is_anti(lambda x, o=o: exp(sec(x)) * o(x), lambda x, o=o: exp(sec(x)) * (sec(x) * tan(x) * o(x) + sec(x) * tan(x) + sec(x) ** 2), (0.2, 0.6, 1.0))]
ok(_h46 == ['D'], '8.7 only D works (%s)' % _h46)
_g11 = lambda x: exp(x) * x * asin(x) / sqrt(1 - x * x)
ok(is_anti(_g11, lambda x: exp(x) * (x * asin(x) / sqrt(1 - x * x) + asin(x) / (1 - x * x) ** 1.5 + x / (1 - x * x)), (0.2, 0.5, 0.8)), '8.10')
_f4 = lambda t: (1 - sin(ln(t))) / (1 - cos(ln(t)))
_al4 = (-exp(pi / 2) - simpson(_f4, exp(pi / 4), exp(pi / 2))) / exp(pi / 4)     # f(e^{π/4}) = f(e^{π/2}) − ∫
_n = 2022
ok(is_anti(lambda x: tan(x) / sin(x) ** _n, lambda x: (sec(x) ** 2 - _n) / sin(x) ** _n, (1.45, 1.5, 1.53)), '8.12 I = tan x / sin²⁰²²x')
_lI = lambda x: ln(tan(x)) - _n * ln(sin(x))                                 # log of I(x), with C = 0 from I(π/4)
ok(abs(_lI(pi / 4) - 1011 * ln(2)) < 1e-9 and abs(1010 * ln(3) + _lI(pi / 3) - _lI(pi / 6)) < 1e-9
   and abs(1011 * ln(3) + _lI(pi / 3) - _lI(pi / 6)) > 0.5, '8.12: 3^1010 I(π/3) = I(π/6)')
TABLE.update({
    '8.1': val(round(_d3, 2)),
    '8.2': anti(lambda x: exp(x) * (1 + sin(x)) / (1 + cos(x)), (-1.0, 0.0, 1.0, 2.0)),
    '8.3': anti(lambda x: (1 + x - 1 / x) * exp(x + 1 / x), (0.5, 1.0, 1.5, 2.0)),
    '8.4': val(1 + simpson(lambda x: exp(sin(x) ** 2) * (cos(x) * sin(2 * x) - sin(x)), 0, pi / 3)),
    '8.5': anti(lambda x: ((ln(x) - 1) / (1 + ln(x) ** 2)) ** 2, (0.5, 1.5, 2.5, 4.0)),
    '8.6': anti(lambda x: 1 / ln(x) - 1 / ln(x) ** 2, (1.5, 2.0, 3.0, 5.0)),
    '8.7': key('D', 'f′ must be sec x tan x + sec²x'),
    '8.8': anti_form(lambda x: (x * x - x + 1) / (x * x + 1) * exp(acot(x)), lambda o, x: o(x) * exp(acot(x)), (0.2, 0.5, 0.8)),
    '8.9': anti(lambda x: (x / (x * sin(x) + cos(x))) ** 2),
    '8.10': val(_g11(0.5)),
    '8.11': val(_al4),
    '8.12': key('A', '3^1010 I(π/3) = I(π/6)'),
})


# ── Lesson 9: Partial Fractions ──
_f1a = lambda x: (16 * x + 24) / (x * x + 2 * x - 15)
_v7 = 14 * ln(3) + simpson(_f1a, 4, 7)                                   # f(7), on the same interval x > 3 as f(4)
_ab1 = [(a, b) for a in range(0, 80) for b in range(0, 80) if abs(a * ln(2) + b * ln(3) - _v7) < 1e-7]
ok(len(_ab1) == 1, '9.2 unique (α, β): %s' % _ab1)
_raw16 = lambda x: 0.0 if abs(x - pi / 2) < 1e-12 else (csc(x) + sin(x)) / (csc(x) * sec(x) + tan(x) * sin(x) ** 2)
_x60 = lambda t: (2 * t + 4) / (1 - t)                                   # inverse of t = (x − 4)/(x + 2)
ok(all(abs((_x60(t) - 4) / (_x60(t) + 2) - t) < 1e-12 for t in (-0.5, 0.3)), '9.8 inverse')
_x61 = lambda t: 4 * (1 + t) / (3 * (1 - t))                             # inverse of t = (3x − 4)/(3x + 4)
ok(all(abs((3 * _x61(t) - 4) / (3 * _x61(t) + 4) - t) < 1e-12 for t in (-0.5, 0.3)), '9.9 inverse')
ok(is_anti(lambda t: -8 / 3 * ln(abs(1 - t)) + 2 / 3 * t, lambda t: _x61(t) + 2, (-0.5, 0.2, 0.6, 2.0)), '9.9 (A, B)')
TABLE.update({
    '9.1': anti(lambda x: 1 / (x * x - 3 * x + 2), (0.3, 0.6, 2.5, 3.5)),
    '9.2': val(sum(_ab1[0])),
    '9.3': anti(lambda x: (5 * x + 1) / ((x - 1) ** 2 * (x + 2)), (1.5, 2.0, 3.0, 4.0)),
    '9.4': anti(lambda x: (2 * x ** 3 - 1) / (x ** 4 + x)),
    '9.5': anti(lambda x: x * x / ((x * x + 1) * (x * x + 4))),
    '9.6': val(-simpson(_raw16, pi / 4, pi / 2)),                         # y(π/2⁻) = 0
    '9.7': val(-simpson(lambda x: (x + 1) / (x * (1 + x * exp(x)) ** 2), 1, 40, 8000)),   # I(∞) = 0
    '9.8': anti(lambda t: 2 * _x60(t) + 1, (-0.5, 0.0, 0.4, 0.8)),
    '9.9': val((-8 / 3, 2 / 3)),
    '9.10': anti(lambda x: (x ** 8 - x * x) / ((x ** 12 + 3 * x ** 6 + 1) * atan(x ** 3 + x ** -3)), (0.4, 0.8, 1.3, 2.0)),
})


# ── Lesson 10: Trigonometric Integrals ──
ok(is_anti(lambda x: atan(3 * tan(x)) / 12, lambda x: 1 / (36 * sin(x) ** 2 + 4 * cos(x) ** 2), (0.2, 0.7, 1.2)), '10.5 a = 6, b = 2')
ok(is_anti(lambda x: 0.5 * (x + ln(abs(sin(x) + 3 * cos(x)))), lambda x: (2 - tan(x)) / (3 + tan(x)), (0.2, 0.7, 1.2)), '10.6 α = β = 1, γ = 3')
_al = 0.7
ok(is_anti(lambda x: x * cos(_al) + sin(_al) * ln(sin(x - _al)), lambda x: sin(x) / sin(x - _al), (0.9, 1.3, 1.9)), '10.7')
ok(is_anti(lambda x: sqrt(tan(x)) + tan(x) ** 2.5 / 5, lambda x: 1 / (cos(x) ** 3 * sqrt(2 * sin(2 * x))), (0.2, 0.6, 1.0)), '10.10')
_A2, _B2 = (lambda d: ((2 * -7 - 4 * 3) / d, (4 * 3 - 2 * 7) / d))(4 * -7 - 4 * 7)   # 4A + 4B = 2, 7A − 7B = 3 (Cramer)
ok(is_anti(lambda x: _A2 * x + _B2 * ln(4 * exp(x) + 7 * exp(-x)), lambda x: (2 * exp(x) + 3 * exp(-x)) / (4 * exp(x) + 7 * exp(-x)), (0.1, 0.8, 1.5)), '10.11')
_a12 = 0.5
_f12 = lambda x: (tan(x) + tan(_a12)) / (tan(x) - tan(_a12))
_o12 = [(lambda x: x - _a12, lambda x: ln(abs(cos(x - _a12)))), (lambda x: x + _a12, lambda x: ln(abs(sin(x - _a12)))),
        (lambda x: x + _a12, lambda x: ln(abs(sin(x + _a12)))), (lambda x: x - _a12, lambda x: ln(abs(sin(x - _a12))))]
_h12 = [chr(65 + i) for i, (A, B) in enumerate(_o12) if is_anti(lambda x, A=A, B=B: A(x) * cos(2 * _a12) + B(x) * sin(2 * _a12), _f12, (0.8, 1.0, 1.3))]
ok(_h12 == ['B', 'D'], '10.12 (%s)' % _h12)
TABLE.update({
    '10.1': anti(lambda x: sin(x) ** 3 * cos(x) ** 2),
    '10.2': anti(lambda x: sec(x) ** (2 / 3) * csc(x) ** (4 / 3), (0.3, 0.6, 0.9, 1.2)),
    '10.3': anti(lambda x: 1 / (2 + cos(x)), (-1.0, 0.0, 1.0, 2.0)),
    '10.4': anti(lambda x: 1 / (cos(x) + sqrt(3) * sin(x)), (0.2, 0.5, 0.8, 1.1)),
    '10.5': val(sqrt(6 ** 2 + 2 ** 2)),
    '10.6': val(1 + 3 / 1),
    '10.7': key('B', '(A, B) = (cos α, sin α)'),
    '10.8': anti(lambda x: sin(x) ** 2 * cos(x) ** 2 / (sin(x) ** 5 + cos(x) ** 3 * sin(x) ** 2 + sin(x) ** 3 * cos(x) ** 2 + cos(x) ** 5) ** 2, (0.2, 0.5, 0.9, 1.2)),
    '10.9': anti_form(lambda t: 1 / (cos(t) ** 2 * (tan(2 * t) + sec(2 * t))), lambda o, t: o(t)[0] * tan(t) + 2 * ln(abs(o(t)[1])), (0.1, 0.25, 0.4, 0.6), var='\\theta'),
    '10.10': val(0.5 + 2.5 + 0.2),
    '10.11': num(14 * (_A2 + _B2)),
    '10.12': multi('B,D', 'A(x) = x + any constant, B(x) = ln|sin(x − α)|'),
})


# ── Lesson 11: Wrap-up ──
from fractions import Fraction as _Fr
ok(is_anti(lambda x: x - 2 / sqrt(3) * atan((2 * tan(x) + 1) / sqrt(3)), lambda x: tan(x) / (1 + tan(x) + tan(x) ** 2), (0.2, 0.7, 1.2)), '11.8 (K, A) = (2, 3)')
ok(is_anti(lambda x: (exp(x) + 1) * exp(exp(x) + exp(-x)), lambda x: (exp(2 * x) + 2 * exp(x) - exp(-x) - 1) * exp(exp(x) + exp(-x)), (0.1, 0.4, 0.8)), '11.9 g = eˣ + 1')
_c90 = (_Fr(2, 9), _Fr(6, 5), _Fr(6, 1), _Fr(2, 3))                    # p_i/q_i in lowest terms
ok(is_anti(lambda x: -float(_c90[0]) * cot(x) ** 4.5 - float(_c90[1]) * cot(x) ** 2.5 - float(_c90[2]) * cot(x) ** 0.5 + float(_c90[3]) * cot(x) ** -1.5,
           lambda x: sin(x) ** -5.5 * cos(x) ** -2.5, (0.5, 0.8, 1.1)), '11.12')
_s92 = lambda x: sqrt(1 + x * x)
ok(is_anti(lambda x: (_s92(x) + x) ** 19 * (19 * _s92(x) - x) / 360, lambda x: (_s92(x) + x) ** 10 / (_s92(x) - x) ** 9, (0.1, 0.3, 0.5)), '11.13 m = 360, n = 19')
ok(is_anti(lambda x: 1.25 * ((x - 1) / (x + 3)) ** 0.2, lambda x: 1 / ((x - 1) ** 4 * (x + 3) ** 6) ** 0.2, (1.5, 2.5, 4.0)), '11.14')
_I1 = 12 + 7 * ln(7) - simpson(lambda x: sqrt((x + 7) / x), 1, 9)        # I(1) = I(9) − ∫₁⁹
_a97 = _I1 - 7 * ln(1 + 2 * sqrt(2))
_abg99 = (-1 / 3, 1 / 6, 1 / sqrt(3))
ok(is_anti(lambda x: _abg99[0] * ln(abs(1 + tan(x))) + _abg99[1] * ln(abs(1 - tan(x) + tan(x) ** 2)) + _abg99[2] * atan((2 * tan(x) - 1) / sqrt(3)),
           lambda x: sin(x) / (sin(x) ** 3 + cos(x) ** 3), (0.2, 0.7, 1.2)), '11.16')
_u105 = lambda x: x * x - 1


def _pairs():
    """Antiderivative Pairs (lesson 11): every card pair must match, and no integral may match another pair's answer."""
    src = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'content', 'indefinite-integration', 'lessons', '11.html'), encoding='utf-8').read()
    fs = dict(re.findall(r'data-k="pa(\d+)\.f">\$\\displaystyle\\int\s*(.*?)\\,dx\$', src))
    Fs = dict(re.findall(r'data-k="pa(\d+)\.F">\$(.*?)\$</span>', src))
    ok(fs and set(fs) == set(Fs), 'pairs: every integral has an answer')
    sets = ((0.2, 0.4, 0.6, 0.8), (1.2, 1.5, 1.8, 2.1))
    f = {k: parse(v) for k, v in fs.items()}
    F = {k: parse(v) for k, v in Fs.items()}
    for k in f:
        ok(any(is_anti(F[k], f[k], p) for p in sets), 'pair %s: %s is not an antiderivative of %s' % (k, Fs[k], fs[k]))
        for j in F:
            ok(j == k or not any(is_anti(F[j], f[k], p) for p in sets), 'pairs %s and %s are ambiguous' % (k, j))
    return len(f)


import os  # noqa: E402
_npairs = _pairs()
TABLE.update({
    '11.1': key('B', 'polynomial × exponential: DI table'),
    '11.2': key('D', 'eˣ(f + f′) with f = 1/(x + 3)'),
    '11.3': key('C', 'linear numerator over an irreducible quadratic'),
    '11.4': key('A', 'squares only: divide by cos⁴x, t = tan²x'),
    '11.5': anti(lambda x: 1 / (cos(x) - sin(x)), (-1.0, -0.5, 0.0, 0.5)),
    '11.6': anti(lambda x: x / (2 - x * x + sqrt(2 - x * x)), (0.2, 0.5, 0.8, 1.1)),
    '11.7': anti(lambda x: 1 / ((x + 1) ** 0.75 * (x - 2) ** 1.25), (2.5, 3.0, 4.0, 6.0)),
    '11.8': val((2, 3)),
    '11.9': val(exp(0) + 1),
    '11.10': anti(lambda x: (1 - 1 / sqrt(3)) * (cos(x) - sin(x)) / (1 + 2 / sqrt(3) * sin(2 * x)), (0.1, 0.4, 0.7, 1.0)),
    '11.11': val(-simpson(lambda x: (1 - 5 * cos(x) ** 2) / (sin(x) ** 5 * cos(x) ** 2), pi / 6, pi / 4)),
    '11.12': num(float(15 * _c90[0] * _c90[1] * _c90[2] * _c90[3])),
    '11.13': num(360 + 19),
    '11.14': num(1 + 1 + 20 * 1.25 * 0.2),
    '11.15': num(_a97 ** 4),
    '11.16': num(18 * (_abg99[0] + _abg99[1] + _abg99[2] ** 2)),
    '11.17': anti_multi(lambda x: x * sqrt((2 * sin(_u105(x)) - sin(2 * _u105(x))) / (2 * sin(_u105(x)) + sin(2 * _u105(x)))), (1.2, 1.5, 1.8)),
})
