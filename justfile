set shell := ["bash", "-euo", "pipefail", "-c"]

# List available recipes
default:
    @just --list

# Install toolchain dependencies
setup:
    uv sync --locked
    cd packages/tokens && npm install --no-fund --no-audit
    cd packages/ui && npm install --no-fund --no-audit
    cd apps/site && npm install --no-fund --no-audit
    cd packages/ui && npx playwright install chromium

# Install locked dependencies and prepare the headless browser and static preview.
cloud-bootstrap:
    cd packages/tokens && npm ci --no-fund --no-audit
    cd packages/ui && npm ci --no-fund --no-audit
    cd packages/ui && ./node_modules/.bin/playwright install --only-shell chromium
    just build pkg-build
    cd packages/ui && STORYBOOK_DISABLE_TELEMETRY=1 ./node_modules/.bin/storybook build --quiet --output-dir node_modules/.cache/cursor-storybook

# Format Python, TypeScript/JS/CSS/JSON and DTCG token sources in place
[group('dev')]
fmt:
    uv run --locked ruff format tools
    ./packages/ui/node_modules/.bin/biome format --write .
    node -e 'for (const f of require("fs").readdirSync(".", {recursive:true}).filter(p => p.endsWith(".tokens.json"))) { const s = require("fs").readFileSync(f, "utf8"); require("fs").writeFileSync(f, JSON.stringify(JSON.parse(s), null, 2) + "\n"); }'

# Verify Python, Biome and token formatting
[group('check')]
fmt-check:
    uv run --locked ruff format --check tools
    ./packages/ui/node_modules/.bin/biome format .
    node -e 'let bad = 0; for (const f of require("fs").readdirSync(".", {recursive:true}).filter(p => p.endsWith(".tokens.json"))) { const s = require("fs").readFileSync(f, "utf8"); if (s !== JSON.stringify(JSON.parse(s), null, 2) + "\n") { console.error("needs fmt: " + f); bad++; } } process.exit(bad ? 1 : 0)'

# Lint Python and TypeScript/JS/CSS/JSON, and check for drift in tokens and the design summary
[group('check')]
lint: && (token-check "drift")
    uv run --locked ruff check tools
    ./packages/ui/node_modules/.bin/biome check --error-on-warnings .

# Check for unused files, dependencies and dead exports
[group('check')]
knip:
    cd packages/ui && npx knip --treat-config-hints-as-errors

# AA contrast gate over freshly built tokens, both themes
[group('check')]
test: (token-check "contrast")

# Typecheck the Python tools and the component library
[group('check')]
typecheck:
    uv run --locked ty check tools
    cd packages/ui && npx tsc --noEmit

# Build out of tree so a failed check leaves tracked assets alone.
[private]
token-check $mode:
    #!/usr/bin/env bash
    set -euo pipefail
    scratch=$(mktemp -d)
    trap 'rm -rf -- "$scratch"' EXIT
    mkdir -p "$scratch/packages/tokens"
    cp -R packages/tokens/{build.mjs,package.json,src} "$scratch/packages/tokens/"
    ln -s "$PWD/packages/tokens/node_modules" "$scratch/packages/tokens/node_modules"
    cp -R tools "$scratch/"
    (cd "$scratch/packages/tokens" && node build.mjs)
    case "$mode" in
        drift)
            uv run --locked python "$scratch/tools/gen_design_md.py"
            diff -ru packages/tokens/dist "$scratch/packages/tokens/dist"
            diff -u DESIGN.md "$scratch/DESIGN.md"
            ;;
        contrast)
            uv run --locked python "$scratch/tools/contrast_check.py"
            ;;
        *) exit 2 ;;
    esac

# Component behaviour tests in headless Chromium: axe, focus, keyboard
[group('check')]
test-ui:
    cd packages/ui && npx vitest run

# Verify static site Markdown rendering and link rewriting
[group('check')]
test-site:
    node --test apps/site/*.test.mjs

# Regenerate registry.json + public/r and fail if they drift from source
[group('check')]
registry:
    cd packages/ui && node scripts-build-registry.mjs && npx shadcn build >/dev/null
    git diff --exit-code packages/ui/registry.json packages/ui/public/r

# Check registry drift without regenerating tracked files in the working tree.
[private]
registry-check:
    #!/usr/bin/env bash
    set -euo pipefail
    scratch=$(mktemp -d)
    trap 'rm -rf -- "$scratch"' EXIT
    mkdir -p "$scratch/packages/"{ui,tokens}
    cp -R packages/ui/{scripts-build-registry.mjs,package.json,components.json,tsconfig.json,src} "$scratch/packages/ui/"
    cp -R packages/tokens/dist "$scratch/packages/tokens/"
    ln -s "$PWD/packages/ui/node_modules" "$scratch/packages/ui/node_modules"
    (cd "$scratch/packages/ui" && node scripts-build-registry.mjs && npx shadcn build >/dev/null)
    diff -u packages/ui/registry.json "$scratch/packages/ui/registry.json"
    diff -u packages/ui/registry-src/theme.css "$scratch/packages/ui/registry-src/theme.css"
    diff -ru packages/ui/public/r "$scratch/packages/ui/public/r"

# Launch Storybook locally (hot reload, opens the browser) — ad-hoc visual
# review of every component and block, light/dark via the toolbar
[group('dev')]
storybook-dev:
    cd packages/ui && npx storybook dev -p 6006

# Build the Storybook static site
[group('build')]
storybook:
    cd packages/ui && STORYBOOK_DISABLE_TELEMETRY=1 npx storybook build --quiet

# Compile DTCG sources to dist/tokens.css
[group('build')]
build:
    cd packages/tokens && node build.mjs

# Assemble the design.m7kni.io static site from the repo's canonical files
[group('build')]
site-build:
    node apps/site/build.mjs

# Assemble the design.m7kni.io static site, requiring Storybook previews for every item
[group('build')]
site-build-strict:
    node apps/site/build.mjs --require-previews

# Dry-run the Cloudflare Worker deployment without credentials
[group('check')]
site-check:
    cd apps/site && npm run check

# Build Storybook previews, assemble the strict site, and dry-run the Worker config
[group('check')]
site-verify: storybook site-build-strict site-check

# Build the publishable @m7kni/ui package (tsc emit + alias/extension rewrite)
[group('build')]
pkg-build:
    cd packages/ui && node scripts-build-package.mjs

# Regenerate DESIGN.md from the built tokens
[group('gen')]
gen: build
    uv run --locked python tools/gen_design_md.py

# The pre-commit gate: the language toolchain plus a headless Chromium for the UI browser tests
check: fmt-check lint typecheck knip test test-ui test-site registry-check site-build pkg-build
