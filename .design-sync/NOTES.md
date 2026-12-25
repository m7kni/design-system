# design-sync notes (m7kni Design System v2)

Target: Claude Design project `a03561c4-ff48-4ee7-8eb6-2f2a21c7ee72`. The project was hand-seeded before the
first /design-sync run (flat `components/*.tsx`, `cards/`, root docs); the first converter sync replaced
the flat component files and kept the hand-authored extras refreshed from repo sources.

## Build
- Build order: `packages/tokens` (`node build.mjs`) then `packages/ui` (`npm run build`). `dist/` is gitignored, so
  always rebuild before the converter. Converter flags: `--node-modules packages/ui/node_modules --entry packages/ui/dist/index.js`.
- Reference storybook: `cd packages/ui && npx storybook build -c .storybook -o <repo>/.design-sync/sb-reference`.
- DTS extraction takes ~10 min; use `--skip-dts` only for fix-loop iteration.

## Fixes
- [GENERAL] 0 components found -> `packages/ui/package.json` declared types only under `exports`; converter
  (like TS node10 resolution) reads top-level `types` -> added `"types": "./dist/index.d.ts"` to the package.
- [GENERAL] previews lost canvas bg / fg-soft text / sans font -> decorator bundle failed on
  `.storybook/preview.tsx` importing `theme.css` (`@import "tailwindcss"`) -> forked `source-storybook.mjs`
  (`.design-sync/overrides/`) adding a `.css: 'empty'` loader to the decorator build. Needs
  `ln -sfn ../.ds-sync/node_modules .design-sync/node_modules` per clone.
- [GENERAL] fonts: storybook loads Hanken Grotesk / JetBrains Mono from Google Fonts; the bundle ships the
  self-hosted copies via `extraFonts: ../../claude-design-seed/fonts.css`.
- Storybook title `Toast` maps to the `Toaster` export (`titleMap`).
- Button: `cardMode: column` (Variants story wider than a grid cell).

## Known warnings (triaged)
- DiffView/Wrapped graded `close`: one word wraps a line earlier in the preview. Container width and padding match
  pixel-for-pixel; the cause is advance-width drift between the self-hosted JetBrains Mono and the Google Fonts copy
  storybook loads. Not fixable per component.

## Grading notes
- Compare sheets scale a tight storybook crop and the 900x700 preview page to the same column width, so previews
  look shrunk (or blocks look larger). Measure content bounding boxes in the raw PNGs before calling a size mismatch.
- StageTrack/Lifecycle and TableGroupRow have no intrinsic width and fill the preview page; storybook centres them at
  content width. Framing, not a bug (StageTrack/Narrow Labels, width-constrained, matches exactly).
- AppShell is full-height; the preview page's top padding pushes it ~14px down, so the bottom action bar and footer
  clip at the 900x700 capture. Component renders correctly; card framing only.
- Dialog, Sheet, Popover, Tooltip, DropdownMenu and Select each have an `Open` story, and their cards use
  `cardMode: "single"` on that story so the card shows the overlay, not just a trigger.
- Toaster `Shown` is skipped in the sync: Sonner's toast list is `position: fixed` without a portal, so both the card
  wrapper and the capture page contain it and the toasts render off the top. It works in storybook. The Toaster card
  uses `Triggers` in single mode (validate flags the empty fixed list as a grid escape).
- Tooltip `Open` wraps the trigger in `pt-12`: without headroom the default top placement flips below.
- A story whose only visible content is portalled (Sonner toasts) has an empty root and reads as `sb-error`; keep
  some in-flow content in the story.
- `DropdownMenuLabel` is Base UI `Menu.GroupLabel` and throws outside `DropdownMenuGroup`; an open-state capture is
  what surfaced it.

## Upload extras
- The project also holds files the converter does not emit. `node .design-sync/stage-extras.mjs` (after
  `node apps/site/build.mjs`) stages the repo-sourced ones into `.design-sync/.cache/extras/`; upload them in the
  same plan with `localDir` = repo root. Brand cards (`cards/brand-*`, `brand.css`, `marks.js`), `thumbnail.html`,
  `.thumbnail`, `_ds_manifest.json` and `_adherence.oxlintrc.json` have no repo source: never delete them.

## Re-sync risks
- `.design-sync/overrides/source-storybook.mjs` is a fork of the converter module; a skill update to the upstream
  module does not reach it. Diff it against `.ds-sync/lib/source-storybook.mjs` on each sync and re-apply the
  one-line `.css: 'empty'` loader change to a fresh copy if upstream moved.
- Adding a story that renders an open overlay (Dialog, Sheet, Popover, Select...) may need `cardMode: "single"`.
- A new component with no story ships in the bundle with no card.
- Rebuild `.design-sync/sb-reference` whenever stories or `packages/ui` change; a stale reference makes grades
  compare against the old design.
