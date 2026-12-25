import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import vm from "node:vm";
import { buildSite } from "./build.mjs";
import { loadTokenReferenceData, renderTokenReferenceHtml, tokenPathToCssVar } from "./tokens.mjs";

const repoRoot = join(import.meta.dirname, "..", "..");

function collectLeafCssVars(node, prefix = []) {
  if (!node || typeof node !== "object" || Array.isArray(node)) return [];
  if ("$value" in node || "value" in node) return [tokenPathToCssVar(prefix)];
  const out = [];
  for (const [k, v] of Object.entries(node)) {
    if (k.startsWith("$")) continue;
    out.push(...collectLeafCssVars(v, [...prefix, k]));
  }
  return out;
}

test("tokenPathToCssVar converts camelCase DTCG paths to CSS variable names", () => {
  assert.equal(tokenPathToCssVar(["color", "bg", "canvas"]), "--color-bg-canvas");
  assert.equal(tokenPathToCssVar(["color", "bg", "accentSoft"]), "--color-bg-accent-soft");
  assert.equal(
    tokenPathToCssVar(["color", "fg", "onActionDestructive"]),
    "--color-fg-on-action-destructive",
  );
  assert.equal(tokenPathToCssVar(["color", "status", "okBg"]), "--color-status-ok-bg");
  assert.equal(tokenPathToCssVar(["font", "size", "2xs"]), "--font-size-2xs");
});

test("buildSite generates /tokens/ with every semantic colour in light and dark, copy controls, navigation links, and unchanged asset URLs", () => {
  const scratchDist = join(tmpdir(), `site-tokens-dist-${process.pid}`);
  rmSync(scratchDist, { recursive: true, force: true });
  const { dist } = buildSite(repoRoot, { dist: scratchDist });

  try {
    const tokensHtmlPath = join(dist, "tokens", "index.html");
    assert.ok(existsSync(tokensHtmlPath), "expected dist/tokens/index.html");
    const tokensHtml = readFileSync(tokensHtmlPath, "utf8");

    // AC1: every semantic colour token from light & dark canonical files appears with CSS var and copy control
    const lightJson = JSON.parse(
      readFileSync(join(repoRoot, "packages/tokens/src/semantic/light.tokens.json"), "utf8"),
    );
    const darkJson = JSON.parse(
      readFileSync(join(repoRoot, "packages/tokens/src/semantic/dark.tokens.json"), "utf8"),
    );
    const expectedVars = new Set([
      ...collectLeafCssVars(lightJson),
      ...collectLeafCssVars(darkJson),
    ]);

    const data = loadTokenReferenceData(repoRoot);
    assert.equal(data.colorTokens.length, expectedVars.size);

    for (const token of data.colorTokens) {
      assert.ok(
        tokensHtml.includes(`<code>${token.cssVar}</code>`),
        `missing CSS variable ${token.cssVar} on /tokens/`,
      );
      assert.ok(
        tokensHtml.includes(`data-copy="${token.cssVar}"`),
        `missing copy control for ${token.cssVar} on /tokens/`,
      );
      if (token.light) {
        assert.ok(
          tokensHtml.includes(token.light),
          `missing light value ${token.light} for ${token.cssVar}`,
        );
      }
      if (token.dark) {
        assert.ok(
          tokensHtml.includes(token.dark),
          `missing dark value ${token.dark} for ${token.cssVar}`,
        );
      }
    }

    // Status pairs appear in both light and dark preview frames
    for (const status of ["ok", "warn", "fail", "running", "queued", "retired", "info"]) {
      assert.match(tokensHtml, new RegExp(`<td><strong>${status}</strong></td>`));
    }
    assert.match(tokensHtml, /data-preview-theme="light"/);
    assert.match(tokensHtml, /data-preview-theme="dark"/);

    // Navigation links from index.html and doc sidebar/top nav
    const indexHtml = readFileSync(join(dist, "index.html"), "utf8");
    assert.match(indexHtml, /<a href="\/tokens\/">Tokens<\/a>/);
    assert.match(indexHtml, /<li data-group="Guides"><a href="\/tokens\/">Token reference<\/a>/);

    const foundationsHtml = readFileSync(join(dist, "FOUNDATIONS", "index.html"), "utf8");
    assert.match(foundationsHtml, /<a href="\/tokens\/">Tokens<\/a>/);
    assert.match(tokensHtml, /<a href="\/tokens\/" aria-current="page">Tokens<\/a>/);

    // AC3: existing raw token and stylesheet URLs remain verbatim
    assert.equal(
      readFileSync(join(dist, "tokens.css"), "utf8"),
      readFileSync(join(repoRoot, "packages/tokens/dist/tokens.css"), "utf8"),
    );
    assert.equal(
      readFileSync(join(dist, "theme.css"), "utf8"),
      readFileSync(join(repoRoot, "packages/ui/registry-src/theme.css"), "utf8"),
    );
    assert.equal(
      readFileSync(join(dist, "fonts.css"), "utf8"),
      readFileSync(join(repoRoot, "packages/ui/src/fonts.css"), "utf8"),
    );
    assert.match(indexHtml, /<a href="\/tokens\.css">Tokens<\/a>/);
    assert.match(indexHtml, /<a href="\/theme\.css">Theme<\/a>/);
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
});

test("AC2: changing canonical semantic tokens updates the generated /tokens/ page during site-build", () => {
  const scratch = join(tmpdir(), `site-tokens-ac2-${process.pid}`);
  rmSync(scratch, { recursive: true, force: true });
  mkdirSync(scratch, { recursive: true });

  try {
    // Link unchanged directories/files, and copy packages/tokens/src + apps/site shell
    for (const item of [
      "FOUNDATIONS.md",
      "DESIGN.md",
      ".claude",
      "docs",
      "claude-design-seed",
      "brand",
      "llms.txt",
    ]) {
      symlinkSync(join(repoRoot, item), join(scratch, item));
    }

    mkdirSync(join(scratch, "packages", "ui"), { recursive: true });
    for (const uiItem of ["public", "registry-src", "src"]) {
      symlinkSync(
        join(repoRoot, "packages", "ui", uiItem),
        join(scratch, "packages", "ui", uiItem),
      );
    }
    cpSync(
      join(repoRoot, "packages", "ui", "registry.json"),
      join(scratch, "packages", "ui", "registry.json"),
    );

    mkdirSync(join(scratch, "packages", "tokens"), { recursive: true });
    symlinkSync(
      join(repoRoot, "packages", "tokens", "dist"),
      join(scratch, "packages", "tokens", "dist"),
    );
    cpSync(
      join(repoRoot, "packages", "tokens", "src"),
      join(scratch, "packages", "tokens", "src"),
      {
        recursive: true,
      },
    );

    mkdirSync(join(scratch, "apps", "site"), { recursive: true });
    for (const entry of readdirSync(join(repoRoot, "apps", "site"))) {
      if (entry === "dist") continue;
      symlinkSync(join(repoRoot, "apps", "site", entry), join(scratch, "apps", "site", entry));
    }

    // Mutate canonical semantic tokens (without touching packages/tokens/dist/tokens.css)
    const lightPath = join(scratch, "packages/tokens/src/semantic/light.tokens.json");
    const darkPath = join(scratch, "packages/tokens/src/semantic/dark.tokens.json");
    const lightJson = JSON.parse(readFileSync(lightPath, "utf8"));
    const darkJson = JSON.parse(readFileSync(darkPath, "utf8"));

    lightJson.color.bg.accent.$value = "#123456";
    darkJson.color.bg.accent.$value = "#abcdef";
    lightJson.color.status.paused = { $value: "{amber.600}" };
    lightJson.color.status.pausedBg = { $value: "{amber.fillLight}" };
    darkJson.color.status.paused = { $value: "{amber.300}" };
    darkJson.color.status.pausedBg = { $value: "{amber.fillDark}" };

    writeFileSync(lightPath, JSON.stringify(lightJson, null, 2));
    writeFileSync(darkPath, JSON.stringify(darkJson, null, 2));

    const { dist } = buildSite(scratch);
    const html = readFileSync(join(dist, "tokens", "index.html"), "utf8");

    assert.match(html, /#123456/);
    assert.match(html, /#abcdef/);
    assert.match(html, /<code>--color-status-paused<\/code>/);
    assert.match(html, /<code>--color-status-paused-bg<\/code>/);
    assert.match(html, /<td><strong>paused<\/strong><\/td>/);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test("renderTokenReferenceHtml detects circular references", () => {
  const scratch = join(tmpdir(), `site-tokens-cycle-${process.pid}`);
  rmSync(scratch, { recursive: true, force: true });
  mkdirSync(join(scratch, "packages/tokens/src/semantic"), { recursive: true });

  try {
    writeFileSync(
      join(scratch, "packages/tokens/src/semantic/light.tokens.json"),
      JSON.stringify({
        color: {
          bg: { loopA: { $value: "{color.bg.loopB}" }, loopB: { $value: "{color.bg.loopA}" } },
        },
      }),
    );
    writeFileSync(
      join(scratch, "packages/tokens/src/semantic/dark.tokens.json"),
      JSON.stringify({
        color: { bg: { loopA: { $value: "#000000" }, loopB: { $value: "#111111" } } },
      }),
    );
    assert.throws(() => loadTokenReferenceData(scratch), /Circular token reference/);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test("doc.js enables token copy controls and copies CSS variable name with live status announcement", async () => {
  const docJs = readFileSync(join(repoRoot, "apps", "site", "doc.js"), "utf8");
  const copied = [];
  const statusEl = { textContent: "" };
  const themeEl = { textContent: "", hidden: true, addEventListener() {} };

  function makeButton(copyValue) {
    const listeners = {};
    return {
      hidden: true,
      textContent: "Copy",
      dataset: { copy: copyValue },
      addEventListener(event, fn) {
        listeners[event] = fn;
      },
      async click() {
        await listeners.click?.();
      },
    };
  }

  const button = makeButton("--color-bg-accent");
  const timers = [];

  const context = {
    document: {
      documentElement: { dataset: { theme: "light" }, style: {} },
      querySelector(sel) {
        if (sel === "#theme") return themeEl;
        if (sel === "#copy-status") return statusEl;
        return null;
      },
      querySelectorAll(sel) {
        if (sel === ".code-block") return [];
        if (sel === "[data-copy]") return [button];
        return [];
      },
    },
    navigator: {
      clipboard: {
        async writeText(text) {
          copied.push(text);
        },
      },
    },
    WeakMap,
    setTimeout(fn) {
      timers.push(fn);
      return timers.length;
    },
    clearTimeout() {},
  };

  vm.runInNewContext(docJs, context);

  assert.equal(button.hidden, false);
  await button.click();
  assert.deepEqual(copied, ["--color-bg-accent"]);
  assert.equal(button.textContent, "Copied");
  assert.equal(button.dataset.copied, "true");
  assert.equal(statusEl.textContent, "Copied --color-bg-accent to clipboard.");

  // Reset timer restores Copy label
  timers[0]?.();
  assert.equal(button.textContent, "Copy");
  assert.equal(button.dataset.copied, undefined);
});

test("renderTokenReferenceHtml escapes HTML characters in token descriptions", () => {
  const html = renderTokenReferenceHtml({
    colorTokens: [
      {
        dotPath: "color.bg.test",
        path: ["color", "bg", "test"],
        cssVar: "--color-bg-test",
        group: "bg",
        name: "test",
        light: "#ffffff",
        dark: "#000000",
        description: 'Use <script> & "quotes" safely.',
      },
    ],
    statusPairs: [],
    rolePairs: [],
    scaleTokens: [],
    canvas: { light: "#ffffff", dark: "#07191c" },
    border: { light: "#667f79", dark: "#7b9993" },
  });
  assert.match(html, /Use &lt;script&gt; &amp; &quot;quotes&quot; safely\./);
  assert.doesNotMatch(html, /<script>/);
});
