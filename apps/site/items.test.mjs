import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import vm from "node:vm";
import { buildSite } from "./build.mjs";
import {
  assertRegistryDescriptions,
  GENERIC_DESCRIPTION_RE,
  isCataloguedItem,
  loadStorybookIndex,
  storiesForRegistryItem,
} from "./items.mjs";

const repoRoot = join(import.meta.dirname, "..", "..");

function createFixtureStorybook(dir, registryItems) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), "<!doctype html><title>Storybook</title>");
  writeFileSync(join(dir, "iframe.html"), "<!doctype html><div id='storybook-root'></div>");

  const entries = {};
  for (const item of registryItems) {
    if (!isCataloguedItem(item)) continue;
    const folder = item.type === "registry:block" ? "blocks" : "ui";
    const storyFile = `./src/components/${folder}/${item.name}.stories.tsx`;
    const primaryId = `${folder}-${item.name}--default`;
    entries[primaryId] = {
      id: primaryId,
      title: `${folder}/${item.title}`,
      name: "Default",
      importPath: storyFile,
      type: "story",
    };
    if (item.name === "dialog" || item.name === "button") {
      const secondName = item.name === "dialog" ? "Open" : "Variants";
      const secondId = `${folder}-${item.name}--${secondName.toLowerCase()}`;
      entries[secondId] = {
        id: secondId,
        title: `${folder}/${item.title}`,
        name: secondName,
        importPath: storyFile,
        type: "story",
      };
    }
  }
  writeFileSync(join(dir, "index.json"), JSON.stringify({ v: 5, entries }, null, 2));
}

test("AC3 & AC4: every registry item has a bespoke description and absolute registryDependencies", () => {
  const registry = JSON.parse(readFileSync(join(repoRoot, "packages/ui/registry.json"), "utf8"));
  assertRegistryDescriptions(registry.items);

  const catalogued = registry.items.filter(isCataloguedItem);
  assert.ok(catalogued.length >= 36);

  for (const item of registry.items) {
    assert.ok(
      item.description && item.description.trim().length > 0,
      `empty description: ${item.name}`,
    );
    assert.doesNotMatch(item.description, GENERIC_DESCRIPTION_RE);

    const itemJsonPath = join(repoRoot, "packages/ui/public/r", `${item.name}.json`);
    assert.ok(existsSync(itemJsonPath), `missing public/r/${item.name}.json`);
    const itemJson = JSON.parse(readFileSync(itemJsonPath, "utf8"));
    assert.equal(itemJson.description, item.description);

    for (const dep of itemJson.registryDependencies ?? []) {
      assert.match(dep, /^https:\/\/design\.m7kni\.io\/r\/[a-z0-9-]+\.json$/);
    }
  }

  assert.throws(
    () =>
      assertRegistryDescriptions([
        { name: "widget", description: "m7kni design system widget component." },
      ]),
    /widget/,
  );
});

test("AC1, AC2 & AC4: buildSite links catalogue entries to /items/<name>/ with install, deps, previews, and raw JSON", () => {
  const registry = JSON.parse(readFileSync(join(repoRoot, "packages/ui/registry.json"), "utf8"));
  const scratchDist = join(tmpdir(), `site-items-dist-${process.pid}`);
  const scratchStorybook = join(tmpdir(), `site-items-sb-${process.pid}`);
  rmSync(scratchDist, { recursive: true, force: true });
  createFixtureStorybook(scratchStorybook, registry.items);

  try {
    const { dist } = buildSite(repoRoot, {
      dist: scratchDist,
      storybookDir: scratchStorybook,
      requirePreviews: true,
    });

    const indexHtml = readFileSync(join(dist, "index.html"), "utf8");
    assert.ok(existsSync(join(dist, "storybook/index.html")));
    assert.ok(existsSync(join(dist, "storybook/iframe.html")));

    // Theme and utils remain in Assets linking to /r/*.json
    assert.match(indexHtml, /<li data-group="Assets"><a href="\/r\/theme\.json">m7kni theme<\/a>/);
    assert.match(indexHtml, /<li data-group="Assets"><a href="\/r\/utils\.json">cn utility<\/a>/);

    for (const item of registry.items.filter(isCataloguedItem)) {
      const group = item.type === "registry:block" ? "Blocks" : "Components";
      const expectedRoute = `/items/${item.name}/`;
      assert.match(
        indexHtml,
        new RegExp(`<li data-group="${group}"><a href="${expectedRoute}">`),
        `index.html missing item route for ${item.name}`,
      );

      const pagePath = join(dist, "items", item.name, "index.html");
      assert.ok(existsSync(pagePath), `missing ${pagePath}`);
      const pageHtml = readFileSync(pagePath, "utf8");

      // AC1: full-URL install command and dependencies
      assert.ok(
        pageHtml.includes(`npx shadcn add https://design.m7kni.io/r/${item.name}.json`),
        `missing install command on ${item.name}`,
      );
      for (const dep of item.dependencies ?? []) {
        assert.ok(
          pageHtml.includes(`<code>${dep}</code>`),
          `missing npm dep ${dep} on ${item.name}`,
        );
      }
      for (const regDep of item.registryDependencies ?? []) {
        assert.ok(
          pageHtml.includes(`<code>${regDep}</code>`),
          `missing registryDep ${regDep} on ${item.name}`,
        );
      }

      // AC2: embedded Storybook preview iframe and Storybook link
      assert.match(
        pageHtml,
        /<iframe class="item-preview-frame[^"]*"[^>]*src="\/storybook\/iframe\.html\?id=/,
      );
      assert.match(pageHtml, /href="\/storybook\/\?path=\/story\//);

      // AC4: raw JSON endpoint stays intact and matches source
      assert.ok(pageHtml.includes(`href="/r/${item.name}.json"`));
      assert.equal(
        readFileSync(join(dist, "r", `${item.name}.json`), "utf8"),
        readFileSync(join(repoRoot, "packages/ui/public/r", `${item.name}.json`), "utf8"),
      );
    }

    // Sibling dependency links resolve to /items/<dep>/ while utils links to /r/utils.json
    const listPageHtml = readFileSync(join(dist, "items/list-page/index.html"), "utf8");
    assert.match(listPageHtml, /href="\/items\/status-word\/"/);
    assert.match(listPageHtml, /href="\/r\/utils\.json"/);

    // Overlay components default to Open story when present; multi-story items render story tabs
    const dialogHtml = readFileSync(join(dist, "items/dialog/index.html"), "utf8");
    assert.match(dialogHtml, /data-story-id="ui-dialog--open"/);
    assert.match(dialogHtml, /data-story-select="ui-dialog--default"/);
    assert.match(dialogHtml, /data-story-select="ui-dialog--open" aria-current="true"/);

    // Every actual .stories.tsx file on disk maps to the expected importPath convention
    const sbIndex = loadStorybookIndex(scratchStorybook);
    for (const item of registry.items.filter(isCataloguedItem)) {
      const { primaryStory } = storiesForRegistryItem(item, sbIndex);
      assert.ok(primaryStory, `expected story mapping for ${item.name}`);
      const folder = item.type === "registry:block" ? "blocks" : "ui";
      assert.ok(
        existsSync(
          join(repoRoot, "packages/ui/src/components", folder, `${item.name}.stories.tsx`),
        ),
        `missing story file for ${item.name}`,
      );
    }
  } finally {
    rmSync(scratchDist, { recursive: true, force: true });
    rmSync(scratchStorybook, { recursive: true, force: true });
  }
});

test("buildSite writes _headers whose policies allow exactly the inline scripts it ships", () => {
  const scratchDist = join(tmpdir(), `site-headers-dist-${process.pid}`);
  const scratchStorybook = join(tmpdir(), `site-headers-sb-${process.pid}`);
  const registry = JSON.parse(readFileSync(join(repoRoot, "packages/ui/registry.json"), "utf8"));
  createFixtureStorybook(scratchStorybook, registry.items);
  writeFileSync(join(scratchStorybook, "iframe.html"), "<script>window.preview = 1;</script>");

  const inlineScripts = (file) =>
    [...readFileSync(file, "utf8").matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
      ([, body]) => `'sha256-${createHash("sha256").update(body).digest("base64")}'`,
    );

  try {
    const { dist } = buildSite(repoRoot, { dist: scratchDist, storybookDir: scratchStorybook });
    const headers = readFileSync(join(dist, "_headers"), "utf8");
    const [site, storybook] = headers.split("/storybook/*");
    const scriptSrc = (rule) => rule.match(/script-src ([^;\n]+)/)[1].split(" ");

    for (const name of [
      "Content-Security-Policy",
      "Strict-Transport-Security",
      "X-Content-Type-Options",
      "X-Frame-Options",
      "Referrer-Policy",
      "Permissions-Policy",
    ]) {
      assert.match(site, new RegExp(`^  ${name}: \\S`, "m"));
    }
    // Other sites read the registry and token files.
    assert.doesNotMatch(headers, /Cross-Origin-Resource-Policy/);

    for (const page of ["index.html", "404.html", "tokens/index.html", "items/button/index.html"]) {
      const hashes = inlineScripts(join(dist, page));
      assert.equal(hashes.length, 1, page);
      assert.ok(scriptSrc(site).includes(hashes[0]), `${page} theme script is not allowed`);
    }
    assert.doesNotMatch(scriptSrc(site).join(" "), /unsafe/);
    assert.ok(scriptSrc(site).includes("https://static.cloudflareinsights.com"));

    assert.match(storybook, /! Content-Security-Policy\n/);
    assert.deepEqual(scriptSrc(storybook), [
      "'self'",
      "https://static.cloudflareinsights.com",
      ...inlineScripts(join(dist, "storybook/iframe.html")),
    ]);
  } finally {
    rmSync(scratchDist, { recursive: true, force: true });
    rmSync(scratchStorybook, { recursive: true, force: true });
  }
});

test("buildSite fails with requirePreviews when Storybook build or story is missing", () => {
  const scratchDist = join(tmpdir(), `site-items-req-${process.pid}`);
  const missingStorybook = join(tmpdir(), `site-items-missing-sb-${process.pid}`);
  rmSync(scratchDist, { recursive: true, force: true });
  rmSync(missingStorybook, { recursive: true, force: true });

  try {
    assert.throws(
      () =>
        buildSite(repoRoot, {
          dist: scratchDist,
          storybookDir: missingStorybook,
          requirePreviews: true,
        }),
      /Storybook build not found/,
    );
  } finally {
    rmSync(scratchDist, { recursive: true, force: true });
  }
});

test("doc.js syncs Storybook preview iframe theme and switches stories", () => {
  const docJs = readFileSync(join(repoRoot, "apps/site/doc.js"), "utf8");

  function makeElement(attrs = {}) {
    const map = new Map(Object.entries(attrs));
    const listeners = {};
    return {
      hidden: false,
      textContent: "",
      dataset: {},
      style: {},
      getAttribute(name) {
        return map.get(name) ?? null;
      },
      setAttribute(name, value) {
        map.set(name, String(value));
      },
      removeAttribute(name) {
        map.delete(name);
      },
      addEventListener(event, fn) {
        listeners[event] = fn;
      },
      click(event = { preventDefault() {} }) {
        listeners.click?.(event);
      },
    };
  }

  const themeBtn = makeElement();
  const previewFrame = makeElement({
    src: "/storybook/iframe.html?id=components-button--primary&viewMode=story&globals=theme:light",
  });
  previewFrame.dataset.storyId = "components-button--primary";

  const storybookLink = makeElement({
    href: "/storybook/?path=/story/components-button--primary",
  });

  const tabPrimary = makeElement({ "aria-current": "true" });
  tabPrimary.dataset.storySelect = "components-button--primary";
  const tabVariants = makeElement();
  tabVariants.dataset.storySelect = "components-button--variants";

  const rootEl = { dataset: { theme: "dark" }, style: {} };

  const context = {
    URL,
    document: {
      documentElement: rootEl,
      querySelector(sel) {
        if (sel === "#theme") return themeBtn;
        if (sel === ".item-preview-frame") return previewFrame;
        return null;
      },
      querySelectorAll(sel) {
        if (sel === ".item-storybook-link") return [storybookLink];
        if (sel === "[data-story-select]") return [tabPrimary, tabVariants];
        return [];
      },
    },
    navigator: {},
    WeakMap,
    setTimeout,
    clearTimeout,
  };

  vm.runInNewContext(docJs, context);

  // Initial dark theme updates iframe globals
  assert.match(previewFrame.getAttribute("src"), /globals=theme%3Adark/);

  // Clicking story tab switches story while preserving active dark theme
  tabVariants.click();
  assert.match(previewFrame.getAttribute("src"), /id=components-button--variants/);
  assert.match(previewFrame.getAttribute("src"), /globals=theme%3Adark/);
  assert.equal(tabPrimary.getAttribute("aria-current"), null);
  assert.equal(tabVariants.getAttribute("aria-current"), "true");
  assert.equal(
    storybookLink.getAttribute("href"),
    "/storybook/?path=/story/components-button--variants",
  );

  // Clicking theme toggle switches iframe back to light
  themeBtn.click();
  assert.match(previewFrame.getAttribute("src"), /globals=theme%3Alight/);
});

test("item pages render keyboard-focusable, labelled code blocks", () => {
  const scratchDist = join(tmpdir(), `site-items-code-focus-${process.pid}`);
  rmSync(scratchDist, { recursive: true, force: true });

  try {
    const { dist, items } = buildSite(repoRoot, { dist: scratchDist });
    assert.ok(items.length >= 36);

    for (const item of items) {
      const pageHtml = readFileSync(join(dist, "items", item.name, "index.html"), "utf8");
      const preMatches = [...pageHtml.matchAll(/<pre\b([^>]*)><code([^>]*)>/g)];
      assert.ok(preMatches.length >= 2, `expected install and source code blocks on ${item.name}`);

      for (const [, preAttrs, codeAttrs] of preMatches) {
        assert.match(preAttrs, /\btabindex="0"/, `missing tabindex="0" on ${item.name}`);
        const labelMatch = preAttrs.match(/\baria-label="([^"]*)"/);
        assert.ok(
          labelMatch && labelMatch[1].trim().length > 0,
          `missing non-empty aria-label on ${item.name}`,
        );
        // Source file path labels must not emit invalid language-path/to/file.tsx classes
        assert.doesNotMatch(
          codeAttrs,
          /\bclass="language-[^"]*[/\\]/,
          `unexpected path language class on ${item.name}`,
        );
      }
    }
  } finally {
    rmSync(scratchDist, { recursive: true, force: true });
  }
});

test("doc.css gives active story tabs >= 3:1 contrast with a non-colour cue and unclipped code focus", () => {
  const docCss = readFileSync(join(repoRoot, "apps/site/doc.css"), "utf8").replaceAll(
    /\/\*[\s\S]*?\*\//g,
    "",
  );
  const tokensCss = readFileSync(join(repoRoot, "packages/tokens/dist/tokens.css"), "utf8");

  function parseThemeVars(blockSelector) {
    const escaped = blockSelector.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = tokensCss.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`));
    assert.ok(match, `missing token block ${blockSelector}`);
    const vars = new Map();
    for (const [, name, value] of match[1].matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
      vars.set(name, value.trim());
    }
    return vars;
  }

  function parseRuleDecls(css, selector) {
    const escaped = selector.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = css.match(new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`));
    if (!match) return null;
    const decls = new Map();
    for (const [, prop, value] of match[1].matchAll(/([a-z-]+)\s*:\s*([^;]+);/gi)) {
      decls.set(prop.toLowerCase(), value.trim());
    }
    return decls;
  }

  function resolveColor(value, vars) {
    const varMatch = value?.match(/^var\((--[a-z0-9-]+)\)$/i);
    return varMatch ? vars.get(varMatch[1]) : value;
  }

  function hexLuminance(hex) {
    const clean = hex.replace("#", "");
    const [r, g, b] = [0, 2, 4].map((offset) => {
      const channel = Number.parseInt(clean.slice(offset, offset + 2), 16) / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function contrastRatio(hexA, hexB) {
    const l1 = hexLuminance(hexA);
    const l2 = hexLuminance(hexB);
    const [bright, dark] = l1 >= l2 ? [l1, l2] : [l2, l1];
    return (bright + 0.05) / (dark + 0.05);
  }

  // Code block pre focus ring must be inset so .code-block overflow: hidden does not clip it
  const codePreFocus = parseRuleDecls(docCss, ".code-block pre:focus-visible");
  assert.ok(codePreFocus, "missing .code-block pre:focus-visible rule");
  const outlineOffset = Number.parseFloat(codePreFocus.get("outline-offset") ?? "");
  assert.ok(outlineOffset < 0, `expected negative outline-offset, got ${outlineOffset}`);

  // Active story tab must have a non-colour ::before indicator and >= 3:1 state contrast
  const inactiveTab = parseRuleDecls(docCss, ".doc-prose .item-story-tab");
  const activeTab = parseRuleDecls(docCss, '.doc-prose .item-story-tab[aria-current="true"]');
  const activeCue = parseRuleDecls(
    docCss,
    '.doc-prose .item-story-tab[aria-current="true"]::before',
  );
  assert.ok(inactiveTab, "missing .doc-prose .item-story-tab rule");
  assert.ok(activeTab, 'missing .doc-prose .item-story-tab[aria-current="true"] rule');
  assert.ok(
    activeCue && activeCue.get("content") !== undefined,
    "missing ::before non-colour indicator on active story tab",
  );

  const lightVars = parseThemeVars(":root");
  const darkVars = parseThemeVars('[data-theme="dark"]');

  for (const [themeName, vars] of [
    ["light", lightVars],
    ["dark", darkVars],
  ]) {
    const inactiveBg = resolveColor(inactiveTab.get("background"), vars);
    const activeBg = resolveColor(activeTab.get("background"), vars);
    const activeFg = resolveColor(activeTab.get("color"), vars);
    assert.match(inactiveBg ?? "", /^#[0-9a-f]{6}$/i);
    assert.match(activeBg ?? "", /^#[0-9a-f]{6}$/i);
    assert.match(activeFg ?? "", /^#[0-9a-f]{6}$/i);

    const stateContrast = contrastRatio(activeBg, inactiveBg);
    assert.ok(
      stateContrast >= 3,
      `${themeName} active vs inactive tab contrast ${stateContrast.toFixed(2)}:1 < 3:1`,
    );
    const textContrast = contrastRatio(activeFg, activeBg);
    assert.ok(
      textContrast >= 4.5,
      `${themeName} active tab text contrast ${textContrast.toFixed(2)}:1 < 4.5:1`,
    );
  }
});
