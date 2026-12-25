# m7kni design system: how to build with it

Operator-density product UI: petrol accent, petrol-tinted neutrals, 3px control radius, Hanken Grotesk
for UI text, JetBrains Mono for machine text (IDs, versions, counts, status words). Light is the default
theme; dark is first-class.

## Setup (no provider component)

There is no ThemeProvider. Theme and page ground come from the document:

```html
<html data-theme="light">  <!-- or "dark"; the same variables re-point -->
<body style="background: var(--color-bg-canvas); color: var(--color-fg-soft); font-family: var(--font-family-sans)">
```

Without the body styles, pages render on white with black system-font text: the components are
styled, but the ground isn't. Set `data-theme` on `<html>` (never on a subtree) so the dark tokens apply everywhere.

## Styling your own layout: tokens via `var()`

Components carry their own classes. For your layout glue, use CSS custom properties in `style`/CSS. Only
the utility classes the components already use exist in the compiled stylesheet, so don't invent
Tailwind classes.

| Family | Tokens |
|---|---|
| Ground | `--color-bg-canvas` (page), `--color-bg-surface` (panels), `--color-bg-raised` (overlays), `--color-bg-hover`, `--color-bg-selected`, `--color-bg-inverse` |
| Text | `--color-fg-default` (headings, values), `--color-fg-soft` (body), `--color-fg-muted` (meta), `--color-fg-faint` |
| Accent | `--color-bg-accent` (interactive only), `--color-bg-accent-soft`, `--color-fg-on-accent` |
| Lines | `--color-border-default`, `--color-border-strong` |
| Status | `--color-status-ok/warn/fail/running/queued/retired/info` (text and shape only, never a tinted background) |
| Space | `--space-1` `-2` `-3` `-4` `-5` `-6` `-8` `-12` `-16` |
| Type | `--font-size-2xs` `xs` `sm` `md` (13.5px body) `lg` `xl` `2xl`; `--font-family-sans`, `--font-family-mono` |
| Radius | `--radius-control` (3px), `--radius-overlay` (6px), `--radius-container` (square), `--radius-full` |

Never write a hex or rgb colour, a font family other than the two tokens, or a status colour as a fill.

## Rules the components assume

- Status is shape + word, never colour alone: use `StatusWord` (`status`: ok, warn, fail, running, queued,
  retired, info), one per row.
- Quantities use `Meter`. Tables use `Table`/`TableRow`/`TableCell`, grouped with `TableGroupRow`.
- Page anatomy comes from the blocks: `AppShell`, `ListPage`, `DetailPage`, `FactStrip`,
  `HealthBanner`, `StageTrack`. Read `guidelines/app-shell.md`, `list-page.md`, `detail-page.md`,
  `states.md` and `confirm-destructive.md` before composing a screen, and `voice.md` before writing copy.
- Destructive actions go through `Dialog` with a `Button variant="destructive"`.
- Banned: gradients, glassmorphism, emoji icons, bounce/scale hovers, three-column icon feature grids.

## Where the truth lives

`styles.css` (and `_ds_bundle.css`, `tokens/tokens.css`) for every variable; `FOUNDATIONS.md` for the
frozen decisions; `DESIGN.md` for the machine summary; `components/<group>/<Name>/<Name>.prompt.md` and
`.d.ts` for each component's API.

## Example

```jsx
const { Button, StatusWord, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } = window.M7kniUi;

function Fleet() {
  return (
    <section style={{ background: "var(--color-bg-surface)", padding: "var(--space-4)", display: "grid", gap: "var(--space-3)" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ fontSize: "var(--font-size-lg)", color: "var(--color-fg-default)", margin: 0 }}>Devices</h2>
        <Button>Run brew update</Button>
      </header>
      <Table>
        <TableHeader><TableRow><TableHead>Device</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
        <TableBody>
          <TableRow>
            <TableCell style={{ fontFamily: "var(--font-family-mono)" }}>mac-eng-0142</TableCell>
            <TableCell><StatusWord status="warn" note="FileVault off" /></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </section>
  );
}
```
