"""Shared layout for the CP cheat-sheet posters (tools/*cheat.py). Drawn in code with the explainer-diagrams library.

A Sheet stacks blocks top to bottom and measures each card before drawing it, so text never runs out of its box.
Rich text: `code` is mono purple, **bold** is bold. Run a sheet: python -I tools/<name>cheat.py <out.png>
"""
import sys, os, re
sys.path.insert(0, os.path.expanduser(r"~/.claude/skills/explainer-diagrams/scripts"))
from diagram_lib import *  # noqa: F401,F403

SYMBOLS.update("⇄↔≈÷≡≥≤→←↑↓✓✗⇒")
KW, VAL, STR, CMT, TXT = "#C3A6FF", "#9CDCFE", "#F2C08A", "#8A8AA0", "#E6E6F0"
JAVA_KW = set("""abstract boolean break catch class else extends final finally for if implements import int long new
private protected public return static synchronized this throw throws try void volatile while var double true false null""".split())
BODY = 17


def _tokens(s, size=BODY, col=INK):
    """Split rich text into (text, font, colour, breakable) runs."""
    out = []
    for part in re.split(r"(`[^`]*`|\*\*[^*]*\*\*)", s):
        if not part: continue
        if part.startswith("`"):
            out.append((part[1:-1], M(size - 1), PUR, False))
        elif part.startswith("**"):
            for w_ in re.split(r"(\s+)", part[2:-2]):
                if w_: out.append((w_, B(size), col, True))
        else:
            for w_ in re.split(r"(\s+)", part):
                if not w_: continue
                if w_[0] in "✓✗":
                    out.append((w_[0], B(size + 2), GRN if w_[0] == "✓" else RED, True))
                    if w_[1:]: out.append((w_[1:], R(size), col, True))
                else: out.append((w_, R(size), col, True))
    return out


def rich(p, x, y, s, maxw, size=BODY, col=INK, lh=None, draw=True):
    """Word-wrap rich text from (x, y) (y = middle of the first line). Returns y of the next line."""
    lh = lh or int(size * 1.42)
    # group runs with no space between them (code followed by "." etc.) so they wrap as one unit
    units, cur = [], []
    for text, f, c, brk in _tokens(s, size, col):
        if text.isspace():
            if cur: units.append(cur); cur = []
            units.append([(" ", f, c)])
        else: cur.append((text, f, c))
    if cur: units.append(cur)
    lines, line, lw = [], [], 0
    for u in units:
        uw = sum(p.w(t_, f_) for t_, f_, _ in u)
        if u[0][0] == " ":
            if line: line.append(u[0]); lw += uw
            continue
        if lw + uw > maxw and line:
            while line and line[-1][0] == " ": lw -= p.w(" ", line[-1][1]); line.pop()
            lines.append(line); line, lw = [], 0
        line.extend(u); lw += uw
    if line: lines.append(line)
    for ln in lines:
        if draw: p.mixed(x, y, ln)
        y += lh
    return y


def java_parts(ln):
    """Very small Java highlighter for the dark code box."""
    if ln.strip().startswith("//"): return [(ln, CMT)]
    parts = []
    for tok in re.split(r'("[^"]*"|//.*$|\b\w+\b)', ln):
        if not tok: continue
        if tok.startswith("//"): parts.append((tok, CMT))
        elif tok.startswith('"'): parts.append((tok, STR))
        elif tok in JAVA_KW: parts.append((tok, KW))
        elif re.match(r"^[A-Z]\w*$", tok): parts.append((tok, VAL))
        else: parts.append((tok, TXT))
    return parts


class Sheet:
    W, M_ = 1280, 30

    def __init__(self, title, sub, h=4200):
        self.p = Pic(self.W, h)
        self.p.t((640, 40), title, B(34)); self.p.t((640, 80), sub, R(20), MUT)
        self.y, self.n = 120, 0

    # ---- card content: a list of items, measured first, then drawn ----
    def _items(self, p, x, y, w, items, draw):
        for it in items:
            kind = it[0]
            if kind == "h":
                col = it[2] if len(it) > 2 else PUR
                y += 14
                if draw: p.t((x, y), it[1], B(20), col, "lm")
                y += 26
            elif kind == "p":
                y = rich(p, x, y + 11, it[1], w, it[2] if len(it) > 2 else BODY, draw=draw) - 11 + 8
            elif kind == "note":
                y = rich(p, x, y + 10, it[1], w, 15, MUT, draw=draw) - 10 + 6
            elif kind == "b":
                col = it[2] if len(it) > 2 else ORG
                for s in it[1]:
                    if draw: p.t((x, y + 12), "•", B(20), col, "lm")
                    y = rich(p, x + 20, y + 12, s, w - 20, draw=draw) - 12 + 8
            elif kind == "kv":
                kw = it[2] if len(it) > 2 else 230
                for k, v in it[1]:
                    y0 = y
                    ky = rich(p, x, y + 12, k, kw - 12, draw=draw) - 12
                    vy = rich(p, x + kw, y + 12, v, w - kw, draw=draw) - 12
                    y = max(ky, vy) + 6
                    if draw and it is not None and k is not it[1][-1][0]:
                        p.d.line((x, y + 1, x + w, y + 1), fill="#E4E4EC", width=1)
                    y += 8
            elif kind == "code":
                lines = it[1]; size = it[2] if len(it) > 2 else 16
                while size > 11 and max(p.w(ln, M(size)) for ln in lines) > w - 32: size -= 1
                lh = int(size * 1.6)
                h = 22 + lh * len(lines)
                if draw:
                    p.box((x, y, x + w, y + h), "#1E1E2E", None, 0, 12)
                    yy = y + 12 + lh / 2
                    for ln in lines:
                        p.mixed(x + 16, yy, [(s, M(size), c) for s, c in java_parts(ln)]); yy += lh
                y += h + 10
            elif kind == "table":
                hdr, rows = it[1], it[2]
                fr = it[3] if len(it) > 3 else [1] * len(hdr)
                xs = [x + w * sum(fr[:i]) / sum(fr) for i in range(len(fr))] + [x + w]
                if draw:
                    p.box((x - 6, y, x + w + 6, y + 36), PURS, None, 0, 8)
                    for i, h_ in enumerate(hdr): p.t((xs[i] + 4, y + 18), h_, B(17), PUR, "lm")
                y += 44
                for r in rows:
                    ys = [rich(p, xs[i] + 4, y + 12, c, xs[i + 1] - xs[i] - 14, draw=draw) - 12 for i, c in enumerate(r)]
                    y = max(ys) + 6
                    if draw and r is not rows[-1]: p.d.line((x, y + 1, x + w, y + 1), fill="#E4E4EC", width=1)
                    y += 8
            elif kind == "draw":
                if draw: it[2](p, x, y, w)
                y += it[1]
            elif kind == "gap":
                y += it[1]
        return y

    def card(self, title=None, items=(), fill="#FAFAFD", edge=LINE, tcol=PUR):
        return dict(title=title, items=list(items), fill=fill, edge=edge, tcol=tcol)

    def _card_h(self, c, w):
        dry = Pic(self.W, 3000)
        y = 18 + (44 if c["title"] else 0)
        return self._items(dry, 0, y, w - 40, c["items"], False) + 12

    def row(self, cards, weights=None, gap=14):
        weights = weights or [1] * len(cards)
        tot = self.W - 2 * self.M_ - gap * (len(cards) - 1)
        ws = [tot * k / sum(weights) for k in weights]
        h = max(self._card_h(c, w) for c, w in zip(cards, ws))
        x = self.M_
        for c, w in zip(cards, ws):
            p = self.p
            p.box((x, self.y, x + w, self.y + h), c["fill"], c["edge"], 2 if c["edge"] else 0, 16)
            yy = self.y + 18
            if c["title"]:
                p.t((x + 20, yy + 16), c["title"], B(22), c["tcol"], "lm"); yy += 44
            self._items(p, x + 20, yy, w - 40, c["items"], True)
            x += w + gap
        self.y += h + 16

    def section(self, text):
        self.n += 1; p = self.p; y = self.y + 26
        p.box((30, y - 20, 74, y + 20), PUR, None, 0, 12); p.t((52, y), str(self.n), B(22), "white")
        p.t((88, y), text, B(25), INK, "lm")
        self.y += 60

    def watch(self, items, cols=2, title="Watch out"):
        per = -(-len(items) // cols)
        cards = [self.card(None, ([("h", title, ORG)] if i == 0 else [("h", " ", ORG)]) + [("b", items[i * per:(i + 1) * per])],
                           fill=PANELS[1], edge=None) for i in range(cols)]
        # one panel behind all columns
        tot = self.W - 2 * self.M_
        h = max(self._card_h(k, tot / cols) for k in cards)
        self.p.box((self.M_, self.y, self.W - self.M_, self.y + h), PANELS[1], None, 0, 18)
        for i, k in enumerate(cards):
            self._items(self.p, self.M_ + 20 + i * tot / cols, self.y + 18, tot / cols - 40, k["items"], True)
        self.y += h + 16

    def footer(self, *lines):
        h = 30 + 36 * len(lines)
        self.p.box((20, self.y, 1260, self.y + h), "#F1EFFB", None, 0, 16)
        for i, ln in enumerate(lines):
            parts = []
            for j, seg in enumerate(ln):
                parts.append((seg, M(19) if j % 2 == 0 else R(18), PUR if j % 2 == 0 else INK))
            self.p.mixed(640, self.y + 33 + i * 36, parts, center=True)
        self.y += h + 14

    def save(self, path):
        self.p.img = self.p.img.crop((0, 0, self.W, self.y + 6))
        print(path, self.W, self.y + 6)
        return self.p.save(path)


# ---- small diagram helpers for "draw" items ----
def flow(p, x, y, w, steps, cols=None, h=46, f=None, arrow=MUT):
    """A row of chips joined by arrows, spread over width w. steps = [(text, fg, bg)]."""
    f = f or B(17)
    n = len(steps); gap = 34; cw = (w - gap * (n - 1)) / n
    for i, (s, fg, bg) in enumerate(steps):
        cx = x + i * (cw + gap)
        p.box((cx, y, cx + cw, y + h), bg, fg, 2, 12)
        lines = _fit(p, s, f, cw - 16)
        for k, ln in enumerate(lines):
            p.t((cx + cw / 2, y + h / 2 + (k - (len(lines) - 1) / 2) * 20), ln, f, fg)
        if i < n - 1: p.arrow((cx + cw + 4, y + h / 2), (cx + cw + gap - 4, y + h / 2), arrow, 3, 11)


def _fit(p, s, f, maxw):
    lines, line = [], ""
    for word in s.split():
        t_ = (line + " " + word).strip()
        if p.w(t_, f) <= maxw or not line: line = t_
        else: lines.append(line); line = word
    if line: lines.append(line)
    return lines
