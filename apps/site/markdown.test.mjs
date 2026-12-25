import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { buildSite, resolveDocHref, verifyDistLinks } from "./build.mjs";
import { extractDocSummary, renderMarkdown } from "./markdown.mjs";

const repoRoot = join(import.meta.dirname, "..", "..");

test("renderMarkdown escapes HTML in code blocks and inline code without mangling identifiers", () => {
  const md = [
    "# Install",
    "",
    "Use `my_snake_case_var` and `--color-bg-accent` with **Marigold**.",
    "",
    "```tsx",
    "<Button onClick={refresh}>Refresh</Button>",
    "```",
  ].join("\n");

  const { title, html } = renderMarkdown(md);
  assert.equal(title, "Install");
  assert.match(html, /<code>my_snake_case_var<\/code>/);
  assert.doesNotMatch(html, /<em>/);
  assert.match(html, /<strong>Marigold<\/strong>/);
  assert.match(html, /<button type="button" class="copy-button" hidden>Copy<\/button>/);
  assert.match(html, /&lt;Button onClick=\{refresh\}&gt;Refresh&lt;\/Button&gt;/);
});

test("renderMarkdown formats tables with empty cells and rewrites links", () => {
  const md = [
    "# Marks",
    "",
    "| Identity | Light | Mono |",
    "| --- | --- | --- |",
    "| Agent | | [Glyph](brewmdm/agent-glyph.svg) |",
  ].join("\n");

  const routes = new Map([["docs/adoption.md", "/docs/adoption/"]]);
  const { html } = renderMarkdown(md, {
    resolveHref: (href) => resolveDocHref(href, "brand/construction.md", routes),
  });

  assert.match(html, /<div class="table-wrap" tabindex="0" role="region" aria-label="Data table">/);
  assert.match(
    html,
    /<td>Agent<\/td><td><\/td><td><a href="\/brand\/brewmdm\/agent-glyph\.svg">Glyph<\/a><\/td>/,
  );
});

test("resolveDocHref rewrites relative and canonical design.m7kni.io doc links", () => {
  const routes = new Map([
    ["FOUNDATIONS.md", "/FOUNDATIONS/"],
    ["docs/adoption.md", "/docs/adoption/"],
    ["docs/patterns/app-shell.md", "/docs/patterns/app-shell/"],
    ["docs/patterns/list-page.md", "/docs/patterns/list-page/"],
  ]);

  assert.equal(
    resolveDocHref("patterns/app-shell.md", "docs/adoption.md", routes),
    "/docs/patterns/app-shell/",
  );
  assert.equal(
    resolveDocHref("list-page.md#rows", "docs/patterns/app-shell.md", routes),
    "/docs/patterns/list-page/#rows",
  );
  assert.equal(
    resolveDocHref("https://design.m7kni.io/FOUNDATIONS.md", "DESIGN.md", routes),
    "/FOUNDATIONS/",
  );
  assert.equal(
    resolveDocHref("https://design.m7kni.io/r/registry.json", "docs/adoption.md", routes),
    "/r/registry.json",
  );
});

test("extractDocSummary reads heading and first sentence", () => {
  const { title, description } = extractDocSummary(
    "# Record page\n\nUse `DetailPage` for a single device, domain or report. Keep its identity stable.\n",
  );
  assert.equal(title, "Record page");
  assert.equal(description, "Use DetailPage for a single device, domain or report");
});

test("buildSite generates HTML pages, preserves raw endpoints, and verifies links", () => {
  const result = buildSite(repoRoot);
  const dist = result.dist;

  try {
    // AC1: index links to HTML installation and brand pages
    const indexHtml = readFileSync(join(dist, "index.html"), "utf8");
    assert.match(indexHtml, /<a class="action" href="\/docs\/adoption\/">Get started/);
    assert.match(indexHtml, /<a href="\/docs\/adoption\/">Installation<\/a>/);
    assert.match(indexHtml, /<a href="\/brand\/construction\/">Brand<\/a>/);

    // AC2: all 6 pattern guides listed in catalogue and generated as HTML pages
    for (const stem of [
      "app-shell",
      "list-page",
      "detail-page",
      "settings",
      "confirm-destructive",
      "states",
    ]) {
      assert.match(
        indexHtml,
        new RegExp(`<li data-group="Patterns"><a href="/docs/patterns/${stem}/">`),
      );
      assert.ok(existsSync(join(dist, "docs", "patterns", stem, "index.html")));
    }

    // AC3: raw Markdown, llms.txt, and registry JSON stay intact
    assert.equal(
      readFileSync(join(dist, "docs", "adoption.md"), "utf8"),
      readFileSync(join(repoRoot, "docs", "adoption.md"), "utf8"),
    );
    assert.equal(
      readFileSync(join(dist, "FOUNDATIONS.md"), "utf8"),
      readFileSync(join(repoRoot, "FOUNDATIONS.md"), "utf8"),
    );
    assert.equal(
      readFileSync(join(dist, "r", "registry.json"), "utf8"),
      readFileSync(join(repoRoot, "packages", "ui", "registry.json"), "utf8"),
    );
    assert.ok(existsSync(join(dist, "llms.txt")));
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
});

test("verifyDistLinks rejects broken internal HTML links", () => {
  const scratch = join(tmpdir(), `site-link-check-${process.pid}`);
  rmSync(scratch, { recursive: true, force: true });
  mkdirSync(scratch, { recursive: true });

  try {
    writeFileSync(join(scratch, "llms.txt"), "# ok\n");
    writeFileSync(join(scratch, "index.html"), '<a href="/missing-page/">Missing</a>');
    assert.throws(() => verifyDistLinks(scratch), /missing-page/);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
