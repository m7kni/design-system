import { expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { AppShell, BulkActionBar } from "@/components/blocks/app-shell";
import { contrastOn } from "./contrast";
import { mount, must, setTheme } from "./harness";

it("keeps sections and saved views reachable in a narrow pane and returns focus on Escape", async () => {
  const host = await mount(
    <div style={{ width: 360 }}>
      <AppShell
        productName="Example"
        nav={[{ label: "Work", href: "#work", active: true }]}
        savedViews={[{ label: "Mine", href: "#mine" }]}
        title="Work"
      />
    </div>,
  );
  const nav = must(host.querySelector("nav"));
  expect(nav.checkVisibility()).toBe(false);
  const trigger = must(host.querySelector<HTMLButtonElement>("button[aria-controls]"));
  await userEvent.click(trigger);
  const current = must(nav.querySelector<HTMLAnchorElement>('[aria-current="page"]'));
  expect(current.href.endsWith("#work")).toBe(true);
  expect(current.checkVisibility()).toBe(true);
  const saved = must(nav.querySelector<HTMLAnchorElement>('a[href="#mine"]'));
  expect(saved.checkVisibility()).toBe(true);
  saved.focus();
  await userEvent.keyboard("{Escape}");
  expect(nav.checkVisibility()).toBe(false);
  expect(document.activeElement).toBe(trigger);
});

for (const theme of ["light", "dark"] as const) {
  it(`reveals the skip link on first Tab with >= 3:1 contrast (${theme})`, async () => {
    setTheme(theme);
    const host = await mount(
      <div style={{ width: 960 }}>
        <AppShell
          productName="Example"
          nav={[{ label: "Work", href: "#work", active: true }]}
          title="Work"
        >
          <p>Workspace body</p>
        </AppShell>
      </div>,
    );
    const skip = must(host.querySelector<HTMLAnchorElement>("a"));
    expect(skip.textContent).toBe("Skip to main content");
    expect(skip.getBoundingClientRect().width).toBeLessThanOrEqual(2);

    await userEvent.tab();
    expect(document.activeElement).toBe(skip);
    expect(skip.matches(":focus-visible")).toBe(true);
    expect(skip.checkVisibility()).toBe(true);

    const rect = skip.getBoundingClientRect();
    expect(rect.width).toBeGreaterThan(20);
    expect(rect.height).toBeGreaterThan(20);

    const style = getComputedStyle(skip);
    expect(style.position).toBe("absolute");
    expect(contrastOn(style.color, style.backgroundColor)).toBeGreaterThanOrEqual(4.5);

    const aside = must(host.querySelector("aside"));
    const navSurface = getComputedStyle(aside).backgroundColor;
    expect(style.outlineStyle).toBe("solid");
    expect(Number.parseFloat(style.outlineWidth)).toBeGreaterThanOrEqual(2);
    expect(Number.parseFloat(style.outlineOffset)).toBeGreaterThanOrEqual(2);
    expect(contrastOn(style.outlineColor, navSurface)).toBeGreaterThanOrEqual(3);
  });
}

it("moves focus to main on Enter without changing window.location.hash and wraps shell content in main", async () => {
  const previousHref = window.location.href;
  window.location.hash = "#/releases?state=raw";
  try {
    const host = await mount(
      <div style={{ width: 960, height: 480 }}>
        <AppShell
          productName="Example"
          nav={[{ label: "Work", href: "#work", active: true }]}
          title="Releases"
          actions={<button type="button">Sync</button>}
          subheader={<div data-test-subheader>Banner message</div>}
          bulkBar={<BulkActionBar count="2 selected" />}
        >
          <div style={{ height: 1200 }} data-test-body>
            Workspace content
          </div>
        </AppShell>
      </div>,
    );

    const skip = must(host.querySelector<HTMLAnchorElement>("a"));
    const main = must(host.querySelector("main"));
    expect(main.getAttribute("tabindex")).toBe("-1");
    expect(skip.getAttribute("href")).toBe(`#${main.id}`);

    // Verify <main> wraps heading, actions, subheader, workspace body, and bulkBar.
    const heading = must(main.querySelector("h1"));
    expect(heading.textContent).toBe("Releases");
    expect(must(main.querySelector("button")).textContent).toBe("Sync");
    expect(main.querySelector("[data-test-subheader]")?.textContent).toBe("Banner message");
    expect(main.querySelector("[data-test-body]")?.textContent).toContain("Workspace content");
    expect(main.querySelector('[data-slot="bulk-action-bar"]')?.textContent).toContain(
      "2 selected",
    );

    await userEvent.tab();
    expect(document.activeElement).toBe(skip);

    await userEvent.keyboard("{Enter}");
    expect(document.activeElement).toBe(main);
    expect(window.location.hash).toBe("#/releases?state=raw");
    expect(getComputedStyle(main).outlineStyle).toBe("none");

    // Verify body scrolls independently while heading, subheader, and bulkBar stay pinned.
    const scrollContainer = must(main.querySelector("[data-test-body]")?.parentElement);
    const headingTopBefore = heading.getBoundingClientRect().top;
    const bulkTopBefore = must(
      main.querySelector('[data-slot="bulk-action-bar"]'),
    ).getBoundingClientRect().top;
    scrollContainer.scrollTop = 200;
    expect(scrollContainer.scrollTop).toBeGreaterThan(0);
    expect(main.scrollTop).toBe(0);
    expect(heading.getBoundingClientRect().top).toBe(headingTopBefore);
    expect(
      must(main.querySelector('[data-slot="bulk-action-bar"]')).getBoundingClientRect().top,
    ).toBe(bulkTopBefore);
  } finally {
    window.history.replaceState(null, "", previousHref);
  }
});
