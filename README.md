# Orbit - m7kni design system

[![Catalogue](https://img.shields.io/badge/catalogue-design.m7kni.io-003f40?style=flat)](https://design.m7kni.io/)
[![@m7kni/ui](https://img.shields.io/npm/v/%40m7kni%2Fui?label=%40m7kni%2Fui&color=00645c)](https://www.npmjs.com/package/@m7kni/ui)
[![@m7kni/tokens](https://img.shields.io/npm/v/%40m7kni%2Ftokens?label=%40m7kni%2Ftokens&color=00645c)](https://www.npmjs.com/package/@m7kni/tokens)
[![Licence](https://img.shields.io/npm/l/%40m7kni%2Fui?color=003f40)](LICENSE)

Shared design system for m7kni apps, documentation and public sites. Orbit compiles W3C DTCG
design tokens with Style Dictionary into light and dark CSS variables and SwiftUI scales, ships
React 19 components built on Base UI and Tailwind CSS v4, and publishes a shadcn registry backed
by an automated WCAG AA contrast gate.

Deep teal navigation, mint selection, Marigold actions and Space Grotesk set the visual baseline.
Native apps use the generated Swift scales with platform controls. Start with the
[foundations](FOUNDATIONS.md), then follow the [adoption guide](docs/adoption.md).

## Quick start

Install the React component library in a React 19 and Tailwind CSS v4 project:

```sh
npm install @m7kni/ui@3
```

Import the theme once from your CSS entry point (includes tokens, self-hosted Space Grotesk and
the Tailwind source directive):

```css
@import "@m7kni/ui/theme.css";
```

To copy editable component source, use a shadcn project configured for Base UI and Phosphor icons.
See the [registry prerequisites](docs/adoption.md#copy-components-from-the-registry), then pass full
URLs from the [Orbit registry](https://design.m7kni.io/r/registry.json):

```sh
npx shadcn add https://design.m7kni.io/r/theme.json
npx shadcn add https://design.m7kni.io/r/list-page.json https://design.m7kni.io/r/status-word.json
```

For CSS variables alone, install `@m7kni/tokens@3` and import `@m7kni/tokens/tokens.css`. Follow the
[adoption guide](docs/adoption.md) for [static pages and fonts](docs/adoption.md#static-pages-and-fonts),
[SwiftUI colours and scales](docs/adoption.md#swiftui) and v3 upgrades.

## Architecture

```mermaid
flowchart LR
    DTCG["DTCG sources (packages/tokens/src)"] --> SD["Style Dictionary"]
    SD --> CSS["CSS variables (light and dark)"]
    SD --> Swift["SwiftUI colours and scales"]
    SD --> Gate["WCAG AA contrast gate and DESIGN.md"]
    CSS --> UI["React 19, Base UI and Tailwind v4 (packages/ui)"]
    UI --> NPM["npm (@m7kni/tokens, @m7kni/ui)"]
    UI --> Reg["shadcn registry and catalogue (design.m7kni.io)"]
    UI --> SB["Storybook catalogue"]
```

## What is included

| Surface | What it provides | Canonical source |
| --- | --- | --- |
| Tokens (`@m7kni/tokens`) | W3C DTCG sources compiled to light and dark CSS variables and SwiftUI colour and scale files | [packages/tokens](packages/tokens/), [DESIGN.md](DESIGN.md) |
| Components (`@m7kni/ui`) | React 19 primitives and page blocks built on Base UI, Tailwind CSS v4 and Phosphor icons | [packages/ui](packages/ui/) |
| Catalogue and registry | Public shadcn registry, self-hosted Space Grotesk fonts, tokens, agent docs and Signal marks | [design.m7kni.io](https://design.m7kni.io/), [Signal marks](brand/construction.md) |
| Foundations and patterns | Frozen visual constitution, voice glossary and screen patterns | [FOUNDATIONS.md](FOUNDATIONS.md), [voice guide](docs/voice.md), [page patterns](docs/patterns/) |

## Build and verify

Run `just setup` once. Use `just storybook-dev` to try the same stories in both themes.
`just storybook` creates a static catalogue. `just site-build` assembles the registry website.

Edit DTCG sources in `packages/tokens/src`. Run `just gen` to rebuild CSS, Swift and the
[generated summary](DESIGN.md). Edit React components in `packages/ui/src`. Export additions
from the package entry point and add a story. Regenerate the registry from those sources.

```sh
(cd packages/ui && node scripts-build-registry.mjs && npx shadcn build)
just check
```

The gate checks formatting, lint, types, unused code, contrast, browser behaviour, generated
files and builds. Keep product screens and copy in the consumer. Exercise shared changes in two
contexts. The [agent skill](.claude/skills/design-system/SKILL.md) describes the review steps.

## Design references

Use the [published Orbit catalogue](https://design.m7kni.io/) for foundations, tokens and patterns.
Use [Storybook](https://design.m7kni.io/storybook/) to try components in both themes.
