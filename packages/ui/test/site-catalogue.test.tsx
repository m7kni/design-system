/// <reference types="vite/client" />
import axe from "axe-core";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import catalogueCss from "../../../apps/site/catalogue.css?raw";
import catalogueJs from "../../../apps/site/catalogue.js?raw";
import indexHtml from "../../../apps/site/index.html?raw";
import tokensCss from "../../tokens/dist/tokens.css?raw";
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
    .replace('<link rel="stylesheet" href="/fonts.css">', "")
    .replace('<link rel="stylesheet" href="/tokens.css">', `<style>${tokensCss}</style>`)
    .replace('<link rel="stylesheet" href="/catalogue.css">', `<style>${catalogueCss}</style>`)
    .replace(
      /<script>\s*document\.documentElement\.dataset\.theme[\s\S]*?<\/script>/,
      `<script>document.documentElement.dataset.theme = "${theme}";</script>`,
    )
    .replace(
      '<script defer src="/catalogue.js"></script>',
      `<script type="module">${catalogueJs}</script>`,
    );
}

async function mountSite(width: number, theme: "light" | "dark") {
  const frame = document.createElement("iframe");
  frame.title = `Orbit site (${theme}, ${width}px)`;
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

  frame.srcdoc = buildSiteHtml(theme);
  document.body.append(frame);
  await loaded;

  const doc = must(frame.contentDocument, "iframe contentDocument");
  const win = must(frame.contentWindow, "iframe contentWindow");
  // Wait a microtask/frame for the module script and layout to settle.
  await new Promise((resolve) => setTimeout(resolve, 20));
  return { frame, doc, win };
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
      expect(buttons.map((b) => b.textContent)).toEqual([
        "All",
        "Guides",
        "Blocks",
        "Components",
        "Assets",
      ]);

      const allBtn = must(buttons[0], "All button");
      const guidesBtn = must(buttons[1], "Guides button");
      await userEvent.click(guidesBtn);

      expect(guidesBtn.getAttribute("aria-pressed")).toBe("true");
      expect(allBtn.getAttribute("aria-pressed")).toBe("false");
      expect(guidesBtn.textContent).toBe("Guides");
      const guideRows = [...doc.querySelectorAll<HTMLLIElement>('[data-group="Guides"]')];
      const assetRows = [...doc.querySelectorAll<HTMLLIElement>('[data-group="Assets"]')];
      expect(guideRows.length).toBeGreaterThan(0);
      expect(guideRows.every((row) => !row.hidden)).toBe(true);
      expect(assetRows.every((row) => row.hidden)).toBe(true);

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
});
