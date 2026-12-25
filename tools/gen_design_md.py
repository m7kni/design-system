"""Generate DESIGN.md from the built Orbit tokens.

Frontmatter is machine-derived from dist/tokens.css so it cannot drift; the body is
authored here. Run after the tokens build; `just check` fails if the output differs
from the committed DESIGN.md.
"""

import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
CSS = ROOT / "packages/tokens/dist/tokens.css"


def block(selector_re):
    m = re.search(selector_re + r"\s*{([^}]*)}", CSS.read_text())
    if m is None:
        raise ValueError(f"missing selector in {CSS.name}: {selector_re}")
    return dict(re.findall(r"--([a-z0-9-]+):\s*([^;]+?)\s*(?:/\*.*?\*/)?;", m.group(1)))


light = block(r":root")
dark = block(r'\[data-theme="dark"\]')


def fm_colors(vars_, keys):
    return "\n".join(f'  {k.replace("color-", "")}: "{vars_[k]}"' for k in keys)


COLOR_KEYS = [k for k in light if k.startswith("color-")]
SCALE_KEYS = ["space", "radius", "font-size", "font-weight", "duration", "row", "ease", "tracking"]


def fm_scales():
    out = []
    for prefix in SCALE_KEYS:
        entries = {k: v for k, v in light.items() if k.startswith(prefix + "-")}
        if not entries:
            continue
        out.append(f"{prefix.replace('-', '_')}:")
        out.extend(f'  {k[len(prefix) + 1 :]}: "{v}"' for k, v in entries.items())
    return "\n".join(out)


design_md = f"""---
name: m7kni
version: "3.0"
description: >-
  Orbit for m7kni. Space Grotesk, Deep teal navigation, mint selection and Marigold actions.
  Compact lists, soft corners, Phosphor duotone icons and Glide motion.
colors_light:
{fm_colors(light, COLOR_KEYS)}
colors_dark:
{fm_colors(dark, COLOR_KEYS)}
typography:
  sans: "{light.get("font-family-sans", "")}"
  mono: "{light.get("font-family-mono", "")}"
{fm_scales()}
---

# Orbit

Read [Foundations](https://design.m7kni.io/FOUNDATIONS.md) for the visual rules and
[Adoption](https://design.m7kni.io/docs/adoption.md) for setup. Use the generated values above through their semantic variables. Apply
`data-theme="dark"` on the root to switch every surface, including overlays.

## Layout

Eclipse gives consoles a Deep teal rail with visible sections, saved views and search.
Use `AppShell` around a full-width `ListPage`, a stable `DetailPage` or a narrow `SettingsPage`.
Keep one heading. Preserve the working set when returning from a record. Public sites and
docs use horizontal navigation. Studio pairs a portrait with a first-person introduction.

## Type and colour

Set Space Grotesk throughout. Use tabular figures for counts and sentence case for labels.
Use mint for the current destination, Marigold with its dark ink for the main action and
the teal accent for links on the workspace. Keep illustration inside a header. Use strong
borders for controls and lighter rules between ordinary rows.

## States and interaction

Give each `StatusWord` a symbol, a product label and a reason where needed. Keep the age
of evidence separate from a verdict. Put an opaque surface under a status on artwork.
Use Phosphor duotone with a 34% second shade and bold directional strokes. Give every
icon-only control an accessible name.

Use `duration-base` and `ease-glide` for moving the selected tab. Keep content readable
while it moves. Switch instantly under reduced motion. Show focus in both themes.
Start destructive confirmation on Cancel and restore focus on close.
"""

out = ROOT / "DESIGN.md"
out.write_text(design_md)
print(f"wrote {out}")
