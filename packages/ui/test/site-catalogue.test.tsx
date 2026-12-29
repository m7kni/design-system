/// <reference types="vite/client" />
import axe from "axe-core";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import catalogueCss from "../../../apps/site/catalogue.css?raw";
import catalogueJs from "../../../apps/site/catalogue.js?raw";
import docCss from "../../../apps/site/doc.css?raw";
import docHtml from "../../../apps/site/doc.html?raw";
import docJs from "../../../apps/site/doc.js?raw";
import indexHtml from "../../../apps/site/index.html?raw";
import themeJs from "../../../apps/site/theme.js?raw";
import tokensCss from "../../tokens/dist/tokens.css?raw";
import spaceGroteskLatinUrl from "../src/fonts/space-grotesk-latin.woff2?url";
import fontsCss from "../src/fonts.css?raw";
import { contrastOn } from "./contrast";
import { must } from "./harness";

const mountedFrames: HTMLIFrameElement[] = [];

afterEach(() => {
  for (const frame of mountedFrames.splice(0)) {
    frame.remove();
  }
});

function buildSiteHtml(theme: "light" | "dark"): string {
  return indexHtml
    .replace('<link rel="icon" href="/brand/m7kni/mark.svg">', "")
    .replace(/<link rel="preload"[^>]*>\s*/g, "")
    .replace('<link rel="stylesheet" href="/fonts.css">', "")
    .replace('<link rel="stylesheet" href="/tokens.css">', `<style>${tokensCss}</style>`)
    .replace('<link rel="stylesheet" href="/catalogue.css">', `<style>${catalogueCss}</style>`)
    .replace(
      "<!-- Pattern items -->",
      '<li data-group="Patterns"><a href="/docs/patterns/app-shell/">App shell</a>Use the Eclipse layout</li>',
    )
    .replace(
      /<script>\s*document\.documentElement\.dataset\.theme[\s\S]*?<\/script>/,
      `<script>document.documentElement.dataset.theme = "${theme}";</script>`,
    )
    .replace('<script defer src="/theme.js"></script>', `<script>${themeJs}</script>`)
    .replace(
      '<script defer src="/catalogue.js"></script>',
      `<script type="module">${catalogueJs}</script>`,
    );
}

function buildDocPageHtml(theme: "light" | "dark"): string {
  const topNavLinks = [
    '<a href="/docs/adoption/" aria-current="page">Installation</a>',
    '<a href="/brand/construction/">Brand</a>',
  ].join("\n      ");

  const sidebarNav = [
    '<div class="doc-nav-group">',
    '<h2 class="doc-nav-heading">Guides</h2>',
    "<ul>",
    '<li><a href="/FOUNDATIONS/">Foundations</a></li>',
    '<li><a href="/docs/adoption/" aria-current="page">Installation</a></li>',
    "</ul>",
    "</div>",
    '<div class="doc-nav-group">',
    '<h2 class="doc-nav-heading">Patterns</h2>',
    "<ul>",
    '<li><a href="/docs/patterns/app-shell/">App shell</a></li>',
    '<li><a href="/docs/patterns/states/">Empty, loading and error states</a></li>',
    "</ul>",
    "</div>",
  ].join("\n");

  const articleContent = [
    '<h1 id="adopt-orbit">Adopt Orbit in an app or site</h1>',
    "<p>Install the library or copy components from the registry.</p>",
    '<div class="code-block">',
    '<div class="code-header"><span class="code-lang">sh</span><button type="button" class="copy-button" hidden>Copy</button></div>',
    '<pre tabindex="0" aria-label="sh code snippet"><code class="language-sh">npm install @m7kni/ui@3</code></pre>',
    "</div>",
    '<div class="code-block">',
    '<div class="code-header"><span class="code-lang">tsx</span><button type="button" class="copy-button" hidden>Copy</button></div>',
    '<pre tabindex="0" aria-label="tsx code snippet"><code class="language-tsx">&lt;Button onClick={refresh}&gt;Refresh&lt;/Button&gt;</code></pre>',
    "</div>",
    '<div class="table-wrap" tabindex="0" role="region" aria-label="Data table">',
    "<table><thead><tr><th>Role</th><th>Route</th></tr></thead>",
    '<tbody><tr><td>App shell</td><td><a href="/docs/patterns/app-shell/">App shell</a></td></tr></tbody></table>',
    "</div>",
  ].join("\n");

  return docHtml
    .replace("<!-- TITLE -->", "Adopt Orbit in an app or site")
    .replace('<link rel="icon" href="/brand/m7kni/mark.svg">', "")
    .replace(/<link rel="preload"[^>]*>\s*/g, "")
    .replace('<link rel="stylesheet" href="/fonts.css">', "")
    .replace('<link rel="stylesheet" href="/tokens.css">', `<style>${tokensCss}</style>`)
    .replace('<link rel="stylesheet" href="/catalogue.css">', `<style>${catalogueCss}</style>`)
    .replace('<link rel="stylesheet" href="/doc.css">', `<style>${docCss}</style>`)
    .replace("<!-- TOP_NAV_LINKS -->", topNavLinks)
    .replace("<!-- SIDEBAR_NAV -->", sidebarNav)
    .replace("<!-- RAW_HREF -->", "/docs/adoption.md")
    .replace("<!-- CONTENT -->", articleContent)
    .replace(
      /<script>\s*document\.documentElement\.dataset\.theme[\s\S]*?<\/script>/,
      `<script>document.documentElement.dataset.theme = "${theme}";</script>`,
    )
    .replace('<script defer src="/theme.js"></script>', `<script>${themeJs}</script>`)
    .replace('<script defer src="/doc.js"></script>', `<script type="module">${docJs}</script>`);
}

async function mountHtml(srcdoc: string, title: string, width: number) {
  const frame = document.createElement("iframe");
  frame.title = title;
  frame.style.width = `${width}px`;
  frame.style.height = "812px";
  frame.style.border = "0";
  frame.style.display = "block";
  mountedFrames.push(frame);

  const loaded = new Promise<void>((resolve, reject) => {
    frame.addEventListener("load", () => resolve(), { once: true });
    frame.addEventListener("error", () => reject(new Error("iframe failed to load")), {
      once: true,
    });
  });

  frame.srcdoc = srcdoc;
  document.body.append(frame);
  await loaded;

  const doc = must(frame.contentDocument, "iframe contentDocument");
  const win = must(frame.contentWindow, "iframe contentWindow");
  // Wait a microtask/frame for the module script and layout to settle.
  await new Promise((resolve) => setTimeout(resolve, 20));
  return { frame, doc, win };
}

function mountSite(width: number, theme: "light" | "dark") {
  return mountHtml(buildSiteHtml(theme), `Orbit site (${theme}, ${width}px)`, width);
}

function hasNonFillCue(win: Window, el: HTMLElement, backingBg: string): boolean {
  const style = win.getComputedStyle(el);
  const before = win.getComputedStyle(el, "::before");
  const after = win.getComputedStyle(el, "::after");

  for (const pseudo of [before, after]) {
    if (pseudo.content === "none") continue;
    const width = Number.parseFloat(pseudo.width) || 0;
    const height = Number.parseFloat(pseudo.height) || 0;
    if (width <= 0 || height <= 0) continue;
    const colour =
      pseudo.borderRightStyle !== "none" && Number.parseFloat(pseudo.borderRightWidth) > 0
        ? pseudo.borderRightColor
        : pseudo.backgroundColor;
    if (contrastOn(colour, backingBg) >= 3) return true;
  }

  const borderWidth = Number.parseFloat(style.borderTopWidth) || 0;
  if (
    borderWidth >= 1 &&
    style.borderTopStyle !== "none" &&
    style.borderTopColor !== "rgba(0, 0, 0, 0)" &&
    contrastOn(style.borderTopColor, backingBg) >= 3
  ) {
    return true;
  }

  return style.textDecorationLine !== "none";
}

describe("Orbit catalogue site accessibility", () => {
  for (const theme of ["light", "dark"] as const) {
    it(`gives the pressed filter >= 3:1 fill and non-fill cue without changing textContent (${theme})`, async () => {
      const { doc, win } = await mountSite(1280, theme);
      const filters = must(doc.querySelector<HTMLElement>("#filters"), "#filters");
      const buttons = [...filters.querySelectorAll<HTMLButtonElement>("button")];
      // Patterns filter added per issue #12 to expose screen pattern guides in the catalogue.
      expect(buttons.map((b) => b.textContent)).toEqual([
        "All",
        "Guides",
        "Patterns",
        "Blocks",
        "Components",
        "Assets",
      ]);

      const allBtn = must(buttons[0], "All button");
      const guidesBtn = must(buttons[1], "Guides button");
      const patternsBtn = must(buttons[2], "Patterns button");
      await userEvent.click(guidesBtn);

      expect(guidesBtn.getAttribute("aria-pressed")).toBe("true");
      expect(allBtn.getAttribute("aria-pressed")).toBe("false");
      expect(guidesBtn.textContent).toBe("Guides");
      const guideRows = [...doc.querySelectorAll<HTMLLIElement>('[data-group="Guides"]')];
      const patternRows = [...doc.querySelectorAll<HTMLLIElement>('[data-group="Patterns"]')];
      const assetRows = [...doc.querySelectorAll<HTMLLIElement>('[data-group="Assets"]')];
      expect(guideRows.length).toBeGreaterThan(0);
      expect(guideRows.every((row) => !row.hidden)).toBe(true);
      expect(patternRows.every((row) => row.hidden)).toBe(true);
      expect(assetRows.every((row) => row.hidden)).toBe(true);

      await userEvent.click(patternsBtn);
      expect(patternsBtn.getAttribute("aria-pressed")).toBe("true");
      expect(patternRows.length).toBeGreaterThan(0);
      expect(patternRows.every((row) => !row.hidden)).toBe(true);
      expect(guideRows.every((row) => row.hidden)).toBe(true);
      await userEvent.click(guidesBtn);

      const canvasBg = win.getComputedStyle(doc.body).backgroundColor;
      const pressedStyle = win.getComputedStyle(guidesBtn);
      const unpressedStyle = win.getComputedStyle(allBtn);

      expect(contrastOn(pressedStyle.color, pressedStyle.backgroundColor)).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(contrastOn(pressedStyle.backgroundColor, canvasBg)).toBeGreaterThanOrEqual(3);
      expect(
        contrastOn(pressedStyle.backgroundColor, unpressedStyle.backgroundColor),
      ).toBeGreaterThanOrEqual(3);

      expect(
        hasNonFillCue(win, guidesBtn, pressedStyle.backgroundColor),
        `expected pressed filter button in ${theme} theme to have a >= 3:1 cue besides fill colour`,
      ).toBe(true);
      expect(hasNonFillCue(win, allBtn, unpressedStyle.backgroundColor)).toBe(false);
    });
  }

  it("matches header keyboard Tab order to visual order below 840px", async () => {
    const { doc, win } = await mountSite(375, "light");
    const header = must(doc.querySelector("header"), "header");
    const skip = must(doc.querySelector<HTMLAnchorElement>(".skip-link"), "skip link");
    const expectedOrder = [
      must(header.querySelector<HTMLElement>(".brand"), ".brand"),
      ...header.querySelectorAll<HTMLElement>("nav a"),
      must(header.querySelector<HTMLElement>("#theme"), "#theme"),
    ];

    win.focus();
    skip.focus();
    expect(doc.activeElement).toBe(skip);

    const tabbed: HTMLElement[] = [];
    for (let i = 0; i < expectedOrder.length; i++) {
      await userEvent.tab();
      const active = doc.activeElement;
      expect(
        active !== null && header.contains(active),
        `expected activeElement inside header, got ${active?.tagName ?? "null"}`,
      ).toBe(true);
      tabbed.push(active as HTMLElement);
    }

    expect(tabbed).toEqual(expectedOrder);

    for (let i = 1; i < tabbed.length; i++) {
      const prev = must(tabbed[i - 1], "previous header item").getBoundingClientRect();
      const curr = must(tabbed[i], "current header item").getBoundingClientRect();
      const sameRow = Math.abs(prev.top - curr.top) < Math.min(prev.height, curr.height) * 0.5;
      const followsVisually = sameRow ? curr.left >= prev.right - 1 : curr.top >= prev.bottom - 1;
      expect(
        followsVisually,
        `expected ${tabbed[i]?.textContent} (${JSON.stringify(curr)}) to visually follow ${tabbed[i - 1]?.textContent} (${JSON.stringify(prev)})`,
      ).toBe(true);
      expect(curr.right).toBeLessThanOrEqual(375);
    }
  });

  it("places filter buttons inside a named group with no axe violations", async () => {
    for (const theme of ["light", "dark"] as const) {
      const { doc, win } = await mountSite(1280, theme);
      const filters = must(doc.querySelector<HTMLElement>("#filters"), "#filters");
      expect(filters.hidden).toBe(false);

      const group = filters.closest('[role="group"], fieldset');
      expect(group, "filters must sit in a group or fieldset").not.toBeNull();
      const groupEl = must(group, "filter group");
      const label =
        groupEl.getAttribute("aria-label") ??
        groupEl.querySelector("legend")?.textContent ??
        (groupEl.getAttribute("aria-labelledby")
          ? doc.getElementById(groupEl.getAttribute("aria-labelledby") ?? "")?.textContent
          : null);
      expect(label?.trim().length ?? 0).toBeGreaterThan(0);

      (win as unknown as { eval: (code: string) => unknown }).eval(axe.source);
      const results = await (win as unknown as { axe: typeof axe }).axe.run(doc.body, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] },
      });
      expect(results.violations).toEqual([]);
    }
  });

  it("links Get started, Tokens, Installation, and Brand to HTML guide routes", async () => {
    const { doc } = await mountSite(1280, "light");
    const action = must(doc.querySelector<HTMLAnchorElement>(".hero .action"), "Get started");
    const navLinks = [...doc.querySelectorAll<HTMLAnchorElement>("header nav a")];

    expect(action.getAttribute("href")).toBe("/docs/adoption/");
    expect(navLinks.map((a) => a.getAttribute("href"))).toEqual([
      "#catalogue",
      "/tokens/",
      "/docs/adoption/",
      "/brand/construction/",
    ]);
  });
});

describe("Orbit documentation pages accessibility and copy controls", () => {
  for (const theme of ["light", "dark"] as const) {
    it(`passes WCAG AA axe checks and contrast on doc pages (${theme})`, async () => {
      for (const width of [1280, 375]) {
        const { doc, win } = await mountHtml(
          buildDocPageHtml(theme),
          `Orbit doc (${theme}, ${width}px)`,
          width,
        );

        const activeSidebar = must(
          doc.querySelector<HTMLAnchorElement>('.doc-sidebar a[aria-current="page"]'),
          "active sidebar link",
        );
        const sidebarStyle = win.getComputedStyle(activeSidebar);
        expect(contrastOn(sidebarStyle.color, sidebarStyle.backgroundColor)).toBeGreaterThanOrEqual(
          4.5,
        );

        (win as unknown as { eval: (code: string) => unknown }).eval(axe.source);
        const results = await (win as unknown as { axe: typeof axe }).axe.run(doc.body, {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] },
        });
        expect(results.violations).toEqual([]);
      }
    });

    it(`copies exact code text and updates live status on click (${theme})`, async () => {
      const { doc, win } = await mountHtml(
        buildDocPageHtml(theme),
        `Orbit doc copy (${theme})`,
        1280,
      );

      const copied: string[] = [];
      Object.defineProperty(win.navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async (text: string) => {
            copied.push(text);
          },
        },
      });

      const buttons = [...doc.querySelectorAll<HTMLButtonElement>(".copy-button")];
      expect(buttons.length).toBe(2);
      expect(buttons.every((b) => !b.hidden)).toBe(true);

      const secondButton = must(buttons[1], "second copy button");
      const defaultStyle = win.getComputedStyle(secondButton);
      expect(contrastOn(defaultStyle.color, defaultStyle.backgroundColor)).toBeGreaterThanOrEqual(
        4.5,
      );

      await userEvent.click(secondButton);
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(copied).toEqual(["<Button onClick={refresh}>Refresh</Button>"]);
      expect(secondButton.textContent).toBe("Copied");
      expect(secondButton.dataset.copied).toBe("true");
      expect(doc.querySelector("#copy-status")?.textContent).toBe("Copied to clipboard.");

      const copiedStyle = win.getComputedStyle(secondButton);
      expect(contrastOn(copiedStyle.color, copiedStyle.backgroundColor)).toBeGreaterThanOrEqual(
        4.5,
      );
    });
  }
});

function buildTokensJumpHtml(fallbackOnlyFontsCss: string): string {
  const topNavLinks = [
    '<a href="/tokens/" aria-current="page">Tokens</a>',
    '<a href="/docs/adoption/">Installation</a>',
    '<a href="/brand/construction/">Brand</a>',
  ].join("\n      ");

  const sidebarNav = [
    '<div class="doc-nav-group">',
    '<h2 class="doc-nav-heading">Guides</h2>',
    "<ul>",
    '<li><a href="/FOUNDATIONS/">Foundations</a></li>',
    '<li><a href="/tokens/" aria-current="page">Tokens</a></li>',
    '<li><a href="/docs/adoption/">Installation</a></li>',
    "</ul>",
    "</div>",
  ].join("\n");

  const jumpLabels = [
    ["status-pairs", "Status pairs"],
    ["role-pairs", "Role pairs"],
    ["surfaces", "Surfaces"],
    ["foregrounds", "Foregrounds"],
    ["borders", "Borders"],
    ["status", "Status"],
    ["diff", "Diff"],
    ["accent", "Accent"],
    ["scales", "Scales"],
  ];

  const articleContent = [
    '<h1 id="token-reference">Token reference</h1>',
    '<p class="token-intro">Semantic colour pairs and scale tokens generated from the canonical Orbit sources in light and dark themes.</p>',
    '<nav class="token-jump" aria-label="Token groups">',
    ...jumpLabels.map(([id, label]) => `<a class="token-jump-link" href="#${id}">${label}</a>`),
    "</nav>",
    '<h2 id="status-pairs">Status pairs</h2>',
    "<p>Pair each status ink token with its matching status background over artwork or busy surfaces.</p>",
    '<div class="table-wrap" tabindex="0" role="region" aria-label="Status pairs">',
    "<table><thead><tr><th>Status</th><th>Light</th><th>Dark</th><th>Foreground</th><th>Background</th></tr></thead>",
    "<tbody><tr><td><strong>ok</strong></td><td>ok</td><td>ok</td><td><code>--color-status-ok</code></td><td><code>--color-status-ok-bg</code></td></tr></tbody>",
    "</table>",
    "</div>",
  ].join("\n");

  return docHtml
    .replace("<!-- TITLE -->", "Token reference")
    .replace('<link rel="icon" href="/brand/m7kni/mark.svg">', "")
    .replace(/<link rel="preload"[^>]*>\s*/g, "")
    .replace('<link rel="stylesheet" href="/fonts.css">', `<style>${fallbackOnlyFontsCss}</style>`)
    .replace('<link rel="stylesheet" href="/tokens.css">', `<style>${tokensCss}</style>`)
    .replace('<link rel="stylesheet" href="/catalogue.css">', `<style>${catalogueCss}</style>`)
    .replace('<link rel="stylesheet" href="/doc.css">', `<style>${docCss}</style>`)
    .replace("<!-- TOP_NAV_LINKS -->", topNavLinks)
    .replace("<!-- SIDEBAR_NAV -->", sidebarNav)
    .replace(
      "<!-- META_LINKS -->",
      '<a class="raw-link" href="/tokens.css">View raw tokens.css</a>',
    )
    .replace("<!-- ARTICLE_CLASS -->", "doc-prose token-reference")
    .replace("<!-- CONTENT -->", articleContent)
    .replace(
      /<script>\s*document\.documentElement\.dataset\.theme[\s\S]*?<\/script>/,
      '<script>document.documentElement.dataset.theme = "light";</script>',
    )
    .replace('<script defer src="/theme.js"></script>', "")
    .replace('<script defer src="/doc.js"></script>', "");
}

describe("Orbit font preload and fallback metrics", () => {
  it("preloads Space Grotesk latin before fonts.css in index.html and doc.html", () => {
    const expectedTag =
      '<link rel="preload" href="/fonts/space-grotesk-latin.woff2" as="font" type="font/woff2" crossorigin>';
    const stylesheetTag = '<link rel="stylesheet" href="/fonts.css">';

    for (const [name, html] of [
      ["apps/site/index.html", indexHtml],
      ["apps/site/doc.html", docHtml],
    ] as const) {
      const preloadIdx = html.indexOf(expectedTag);
      const fontsCssIdx = html.indexOf(stylesheetTag);
      expect(preloadIdx, `${name} must include ${expectedTag}`).toBeGreaterThan(-1);
      expect(fontsCssIdx, `${name} must include ${stylesheetTag}`).toBeGreaterThan(-1);
      expect(preloadIdx, `${name} must preload the font before /fonts.css`).toBeLessThan(
        fontsCssIdx,
      );
    }
  });

  it("keeps /tokens/ jump navigation on one row with CLS < 0.01 when Space Grotesk swaps in", async () => {
    // Strip the primary Space Grotesk @font-face rules initially to force a slow-font
    // fallback paint, while keeping any calibrated Space Grotesk Fallback @font-face rules.
    const fallbackOnlyFontsCss = fontsCss.replace(
      /@font-face\s*\{[^}]*font-family:\s*"Space Grotesk"[^}]*\}/g,
      "",
    );

    const frame = document.createElement("iframe");
    frame.title = "Orbit tokens font swap CLS check";
    frame.style.width = "1280px";
    frame.style.height = "800px";
    frame.style.border = "0";
    frame.style.display = "block";
    mountedFrames.push(frame);

    const loaded = new Promise<void>((resolve, reject) => {
      frame.addEventListener("load", () => resolve(), { once: true });
      frame.addEventListener("error", () => reject(new Error("iframe failed to load")), {
        once: true,
      });
    });

    frame.srcdoc = buildTokensJumpHtml(fallbackOnlyFontsCss);
    document.body.append(frame);
    await loaded;

    const doc = must(frame.contentDocument, "iframe contentDocument");
    const win = must(frame.contentWindow, "iframe contentWindow");

    // Observe layout shifts in the iframe window before Space Grotesk swaps in.
    let clsTotal = 0;
    const WinPerfObs = (win as unknown as { PerformanceObserver: typeof PerformanceObserver })
      .PerformanceObserver;
    const observer = new WinPerfObs((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & { value: number; hadRecentInput: boolean };
        if (!shift.hadRecentInput) clsTotal += shift.value;
      }
    });
    observer.observe({ type: "layout-shift", buffered: true });

    await doc.fonts.ready;
    await new Promise((r) => win.requestAnimationFrame(() => win.requestAnimationFrame(r)));

    const measure = () => {
      const jump = must(doc.querySelector<HTMLElement>(".token-jump"), ".token-jump");
      const h2 = must(doc.querySelector<HTMLElement>("#status-pairs"), "#status-pairs");
      const links = [...doc.querySelectorAll<HTMLElement>(".token-jump-link")];
      const rows = new Set(links.map((a) => Math.round(a.getBoundingClientRect().top))).size;
      return {
        rows,
        jumpHeight: Math.round(jump.getBoundingClientRect().height),
        h2Top: Math.round(h2.getBoundingClientRect().top),
      };
    };

    const beforeSwap = measure();

    // Now simulate Space Grotesk finishing download and swapping in.
    const resolvedWoff2Url = new URL(spaceGroteskLatinUrl, window.location.href).href;
    const style = doc.createElement("style");
    style.textContent = `
      @font-face {
        font-family: "Space Grotesk";
        font-style: normal;
        font-display: swap;
        font-weight: 300 700;
        src: url(${resolvedWoff2Url}) format("woff2-variations");
      }
    `;
    doc.head.append(style);

    await doc.fonts.load('600 13px "Space Grotesk"');
    await doc.fonts.ready;
    await new Promise((r) => win.requestAnimationFrame(() => win.requestAnimationFrame(r)));
    await new Promise((r) => setTimeout(r, 50));

    const afterSwap = measure();
    observer.disconnect();

    expect(
      beforeSwap.rows,
      `expected 1 row in .token-jump before swap, got ${JSON.stringify({ beforeSwap, afterSwap })}`,
    ).toBe(1);
    expect(afterSwap.rows).toBe(1);
    expect(
      Math.abs(afterSwap.jumpHeight - beforeSwap.jumpHeight),
      `expected <=1px jump nav height delta, got before=${beforeSwap.jumpHeight} after=${afterSwap.jumpHeight}`,
    ).toBeLessThanOrEqual(1);
    expect(
      Math.abs(afterSwap.h2Top - beforeSwap.h2Top),
      `expected <=1px #status-pairs shift, got before=${beforeSwap.h2Top} after=${afterSwap.h2Top}`,
    ).toBeLessThanOrEqual(1);
    expect(clsTotal, `expected CLS < 0.01 across font swap, got ${clsTotal}`).toBeLessThan(0.01);
  });
});
