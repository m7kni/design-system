"""AA contrast gate for dist/tokens.css. Fails the build on any pair below threshold.

Require 4.5:1 even for larger text, and 3:1 for essential boundaries and symbols.
The faint foreground is for decoration and disabled controls only.
"""

import math
import pathlib
import re
import sys

CSS = pathlib.Path(__file__).resolve().parent.parent / "packages/tokens/dist/tokens.css"


def parse_blocks(text):
    blocks = {}
    for sel, body in re.findall(r'(:root|\[data-theme="dark"\])\s*{([^}]*)}', text):
        theme = "light" if sel == ":root" else "dark"
        d = blocks.setdefault(theme, {})
        for name, val in re.findall(r"--([a-z0-9-]+):\s*([^;]+);", body):
            d[name] = val.split("/*")[0].strip()
    return blocks


def srgb_from_hex(v):
    v = v.lstrip("#")
    if len(v) == 3:
        v = "".join(c * 2 for c in v)
    return tuple(int(v[i : i + 2], 16) / 255 for i in (0, 2, 4))


def srgb_from_oklch(L, C, H):
    h = math.radians(H)
    a, b = C * math.cos(h), C * math.sin(h)
    l_ = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m_ = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s_ = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    r = +4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_
    g = -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_
    bb = -0.0041960863 * l_ - 0.7034186147 * m_ + 1.7076147010 * s_

    def gam(c):
        c = min(1.0, max(0.0, c))
        return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055

    return tuple(gam(c) for c in (r, g, bb))


def to_rgb(v):
    if v.startswith("#"):
        return srgb_from_hex(v)
    m = re.match(r"oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)\)", v)
    if m:
        return srgb_from_oklch(*(float(x) for x in m.groups()))
    raise ValueError(f"unparseable colour: {v}")


def luminance(rgb):
    def lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = (lin(c) for c in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(f, b):
    lf, lb = luminance(to_rgb(f)), luminance(to_rgb(b))
    hi, lo = max(lf, lb), min(lf, lb)
    return (hi + 0.05) / (lo + 0.05)


STATUSES = ("ok", "warn", "fail", "running", "queued", "retired", "info")
# A focused row keeps its background. The offset outline uses the accent.
ROWS = ("canvas", "surface", "raised", "hover", "selected", "accent-soft")
NAV_SURFACES = ("color-bg-nav", "color-bg-nav-hover")

TEXT = [
    # Include muted notes, quiet rows and links even while the row is selected.
    *[
        (ink, f"color-bg-{row}")
        for ink in (
            "color-fg-default",
            "color-fg-soft",
            "color-fg-muted",
            "color-bg-accent",
            "color-accent-hover",
        )
        for row in ROWS
    ],
    ("color-fg-on-accent", "color-bg-accent"),
    ("color-fg-on-accent", "color-accent-hover"),
    ("color-fg-on-accent", "color-status-fail"),
    ("color-fg-on-inverse", "color-bg-inverse"),
    *[
        (ink, backing)
        for ink in ("color-fg-on-nav", "color-fg-on-nav-link", "color-fg-on-nav-muted")
        for backing in NAV_SURFACES
    ],
    ("color-fg-on-nav-selected", "color-bg-nav-selected"),
    ("color-fg-on-action", "color-bg-action"),
    ("color-fg-on-action-destructive", "color-bg-action-destructive"),
    ("color-fg-default", "color-diff-added"),
    ("color-fg-default", "color-diff-removed"),
    # A status can sit directly on the row or use its own opaque backing.
    # The symbol inherits the same ink and therefore the stronger text gate.
    *[(f"color-status-{s}", f"color-bg-{row}") for s in STATUSES for row in ROWS],
    *[(f"color-status-{s}", f"color-status-{s}-bg") for s in STATUSES],
    ("color-fg-muted", "color-status-ok-bg"),
]
UI = [
    *[
        (ink, f"color-bg-{row}")
        for ink in (
            "color-border-strong",
            "color-border-action",
            "color-border-action-destructive",
            "color-bg-accent",
            "color-status-warn",
            "color-status-fail",
        )
        for row in ROWS
    ],
    # Test the outline border and mint focus ring on idle and hovered controls.
    *[
        (ink, backing)
        for ink in ("color-border-on-nav", "color-bg-nav-selected")
        for backing in NAV_SURFACES
    ],
    ("color-bg-action", "color-bg-nav"),
    ("color-status-warn", "color-bg-track"),
    ("color-status-fail", "color-bg-track"),
]


def main():
    blocks = parse_blocks(CSS.read_text())
    failures = 0
    for theme in ("light", "dark"):
        if theme not in blocks:
            print(f"FAIL {theme} theme missing")
            failures += 1
            continue
        vars_ = blocks[theme]
        for pairs, floor, kind in ((TEXT, 4.5, "text"), (UI, 3.0, "ui")):
            for fg, bg in pairs:
                if fg not in vars_ or bg not in vars_:
                    print(f"FAIL {theme:5} {kind:4} {fg} on {bg}: token missing")
                    failures += 1
                    continue
                r = ratio(vars_[fg], vars_[bg])
                ok = r >= floor
                mark = "ok  " if ok else "FAIL"
                if not ok:
                    failures += 1
                print(f"{mark} {theme:5} {kind:4} {r:5.2f}:1  {fg} on {bg}")
    print(f"\n{'PASS' if not failures else 'FAIL'} — {failures} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
