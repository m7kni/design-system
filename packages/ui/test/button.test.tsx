import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";

import { contrastOn, painted } from "./contrast";
import { interact, mount, must, runAxe, setTheme, settle } from "./harness";

/** The computed value of a token, resolved the same way the browser paints it. */
function tokenColor(token: string): string {
  const probe = document.createElement("div");
  probe.style.backgroundColor = `var(${token})`;
  document.body.append(probe);
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return value;
}

/**
 * A CSS colour as sRGB bytes. Chromium builds disagree on how they serialise
 * computed colours (rgb() locally, oklab() on CI), so compare painted bytes.
 */
function srgb(color: string): number[] {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d canvas context");
  ctx.fillStyle = "#000";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  return [...ctx.getImageData(0, 0, 1, 1).data];
}

/** Same colour after sRGB conversion, within one byte per channel. */
function expectSameColour(actual: string, expected: string) {
  const a = srgb(actual);
  const e = srgb(expected);
  const close = a.every((v, i) => Math.abs(v - (e[i] ?? 0)) <= 1);
  expect(close, `${actual} -> [${a}] vs ${expected} -> [${e}]`).toBe(true);
}

function byText(host: HTMLElement, text: string): HTMLButtonElement {
  const el = [...host.querySelectorAll("button")].find((b) => b.textContent?.includes(text));
  if (!el) throw new Error(`no button labelled ${text}`);
  return el;
}

const VARIANTS = ["default", "outline", "secondary", "ghost", "destructive", "link"] as const;

function BusyFocusHarness() {
  const [busy, setBusy] = useState(false);
  return (
    <Button busy={busy} onClick={() => setBusy(true)}>
      {busy ? "Saving" : "Save"}
    </Button>
  );
}

describe("Button busy state", () => {
  it("sets aria-busy, blocks activation and hides the decorative spinner", async () => {
    const onClick = vi.fn();
    const host = await mount(
      <Button busy onClick={onClick}>
        Saving
      </Button>,
    );
    const button = byText(host, "Saving");
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.getAttribute("aria-disabled") === "true" || button.disabled).toBe(true);

    const spinner = must(button.querySelector('[data-slot="button-spinner"]'), "button spinner");
    expect(spinner.getAttribute("aria-hidden")).toBe("true");
    expect(button.textContent).toBe("Saving");

    await interact(() => button.click());
    expect(onClick).not.toHaveBeenCalled();
  });

  it("is not busy by default", async () => {
    const host = await mount(<Button>Save</Button>);
    const button = byText(host, "Save");
    expect(button.hasAttribute("aria-busy")).toBe(false);
    expect(button.querySelector('[data-slot="button-spinner"]')).toBeNull();
  });

  it("keeps the full fill while busy", async () => {
    for (const variant of ["default", "destructive"] as const) {
      const host = await mount(
        <>
          <Button variant={variant}>Retire</Button>
          <Button variant={variant} busy>
            Retiring
          </Button>
        </>,
      );
      const idle = getComputedStyle(byText(host, "Retire"));
      const busy = getComputedStyle(byText(host, "Retiring"));
      expectSameColour(busy.backgroundColor, idle.backgroundColor);
      expectSameColour(busy.color, idle.color);
      expect(busy.opacity).toBe("1");
    }
  });

  it("keeps keyboard focus when a pressed button goes busy", async () => {
    const host = await mount(<BusyFocusHarness />);
    const button = must(host.querySelector("button"), "button");
    button.focus();
    await interact(() => button.click());
    await settle();
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(document.activeElement).toBe(button);
  });
});

describe("colour comparison", () => {
  it("treats the oklab and rgb serialisations of one colour as equal", () => {
    // The exact strings CI's and a local Chromium produced for --color-status-fail.
    expectSameColour("oklab(0.504015 0.128068 0.0721448)", "rgb(168, 58, 46)");
    expectSameColour("oklab(0.681174 0.100638 0.0696667)", "rgb(217, 123, 100)");
    expect(() => expectSameColour("rgb(168, 58, 46)", "rgb(217, 123, 100)")).toThrow();
    expect(() =>
      expectSameColour("oklab(0.504015 0.128068 0.0721448 / 0.1)", "rgb(168, 58, 46)"),
    ).toThrow();
  });
});

describe("Button disabled and destructive treatment", () => {
  it("disables with token colours, never an opacity wash", async () => {
    const host = await mount(<Button disabled>Activate</Button>);
    const style = getComputedStyle(byText(host, "Activate"));
    expect(style.opacity).toBe("1");
    expectSameColour(style.backgroundColor, tokenColor("--color-bg-hover"));
    expectSameColour(style.color, tokenColor("--color-fg-faint"));
  });

  for (const theme of ["light", "dark"] as const) {
    it(`passes axe colour contrast for every variant, idle and busy (${theme})`, async () => {
      setTheme(theme);
      const host = await mount(
        <div style={{ background: "var(--color-bg-canvas)", padding: 16 }}>
          {VARIANTS.map((variant) => (
            <span key={variant}>
              <Button variant={variant}>Retire {variant}</Button>
              <Button variant={variant} busy>
                Retiring {variant}
              </Button>
            </span>
          ))}
        </div>,
      );
      await settle();
      const results = await runAxe(host);
      expect(
        results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`),
      ).toEqual([]);
      expect(results.passes.map((r) => r.id)).toContain("color-contrast");
    });
  }
});

describe("surface and action contrast: buttons", () => {
  for (const theme of ["light", "dark"] as const) {
    it(`keeps a shallow Marigold edge with 3:1 boundary contrast (${theme})`, async () => {
      setTheme(theme);
      const host = await mount(<Button>Save</Button>);
      const style = getComputedStyle(byText(host, "Save"));
      const canvas = getComputedStyle(document.body).backgroundColor;
      expect(painted(style.backgroundColor)).toEqual(painted("#ffbf47"));
      expect(
        painted(style.borderTopColor),
        "primary edge must differ from its label ink",
      ).not.toEqual(painted(style.color));
      expect(style.borderTopWidth).toBe("1px");
      expect(contrastOn(style.borderTopColor, canvas)).toBeGreaterThanOrEqual(3);
      expect(contrastOn(style.color, style.backgroundColor)).toBeGreaterThanOrEqual(4.5);
    });

    it(`keeps destructive button ink readable on a solid red fill (${theme})`, async () => {
      setTheme(theme);
      const host = await mount(
        <div className="bg-raised">
          <Button variant="destructive">Remove</Button>
          <span className="text-fail">Failed</span>
        </div>,
      );
      const button = byText(host, "Remove");
      const style = getComputedStyle(button);
      const under = getComputedStyle(must(button.parentElement)).backgroundColor;
      const failInk = getComputedStyle(must(host.querySelector("span"))).color;
      const fill = painted(style.backgroundColor);
      if (theme === "dark") {
        expect(painted(failInk)).toEqual(painted("#ffad9f"));
        expect(fill, "dark destructive fill must differ from failure ink").not.toEqual(
          painted(failInk),
        );
      }
      expect(fill[0]).toBeGreaterThan(Math.max(fill[1], fill[2]));
      expect(contrastOn(style.color, style.backgroundColor)).toBeGreaterThanOrEqual(4.5);
      expect(
        Math.max(contrastOn(style.borderTopColor, under), contrastOn(style.backgroundColor, under)),
      ).toBeGreaterThanOrEqual(3);
    });
  }
});

async function tabTo(target: Element, maxTabs = 10) {
  for (let i = 0; i < maxTabs; i++) {
    await userEvent.tab();
    if (document.activeElement === target) return;
  }
  throw new Error(`did not reach ${target.tagName} via Tab within ${maxTabs} presses`);
}

function expectFocusRing(element: Element, surface: string, label: string) {
  expect(document.activeElement, `${label} is focused`).toBe(element);
  expect(element.matches(":focus-visible"), `${label} matches :focus-visible`).toBe(true);
  const style = getComputedStyle(element);
  expect(style.outlineStyle, `${label} outlineStyle`).toBe("solid");
  expect(Number.parseFloat(style.outlineWidth), `${label} outlineWidth`).toBeGreaterThanOrEqual(2);
  expect(Number.parseFloat(style.outlineOffset), `${label} outlineOffset`).toBeGreaterThanOrEqual(
    2,
  );
  expect(
    contrastOn(style.outlineColor, surface),
    `${label} focus ring contrast`,
  ).toBeGreaterThanOrEqual(3);
}

describe("Button keyboard focus", () => {
  for (const theme of ["light", "dark"] as const) {
    it(`shows a solid 3:1 focus ring across all Button variants (${theme})`, async () => {
      setTheme(theme);
      const host = await mount(
        <div className="flex flex-wrap gap-3 bg-canvas p-4">
          {VARIANTS.map((variant) => (
            <Button key={variant} variant={variant}>
              {variant}
            </Button>
          ))}
        </div>,
      );
      const surface = getComputedStyle(must(host.firstElementChild)).backgroundColor;
      for (const variant of VARIANTS) {
        const button = byText(host, variant);
        await tabTo(button);
        expectFocusRing(button, surface, `Button ${variant} (${theme})`);
      }
    });

    it(`shows a solid 3:1 focus ring on DialogClose (${theme})`, async () => {
      setTheme(theme);
      await mount(
        <Dialog open>
          <DialogContent>
            <DialogTitle>Confirm</DialogTitle>
            <DialogDescription>Check keyboard focus on dialog close.</DialogDescription>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          </DialogContent>
        </Dialog>,
      );
      await expect
        .poll(() => document.querySelector('[data-slot="dialog-content"]'))
        .not.toBeNull();
      const dialog = must(document.querySelector('[data-slot="dialog-content"]'));
      const dialogSurface = getComputedStyle(dialog).backgroundColor;
      for (const closeButton of dialog.querySelectorAll('[data-slot="dialog-close"]')) {
        await tabTo(closeButton);
        expectFocusRing(
          closeButton,
          dialogSurface,
          `DialogClose ${closeButton.textContent?.trim()} (${theme})`,
        );
      }
    });

    it(`shows a solid 3:1 focus ring on SheetClose (${theme})`, async () => {
      setTheme(theme);
      await mount(
        <Sheet open>
          <SheetContent>
            <SheetTitle>Panel</SheetTitle>
            <SheetDescription>Check keyboard focus on sheet close.</SheetDescription>
            <SheetClose render={<Button variant="outline" />}>Dismiss</SheetClose>
          </SheetContent>
        </Sheet>,
      );
      await expect.poll(() => document.querySelector('[data-slot="sheet-content"]')).not.toBeNull();
      const sheet = must(document.querySelector('[data-slot="sheet-content"]'));
      const sheetSurface = getComputedStyle(sheet).backgroundColor;
      for (const closeButton of sheet.querySelectorAll('[data-slot="sheet-close"]')) {
        await tabTo(closeButton);
        expectFocusRing(
          closeButton,
          sheetSurface,
          `SheetClose ${closeButton.textContent?.trim()} (${theme})`,
        );
      }
    });

    it(`shows a solid 3:1 focus ring on InputGroupButton (${theme})`, async () => {
      setTheme(theme);
      const groupHost = await mount(
        <div className="bg-canvas p-4">
          <InputGroup>
            <InputGroupInput aria-label="Filter" />
            <InputGroupAddon align="inline-end">
              <InputGroupButton>Clear</InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </div>,
      );
      const group = must(groupHost.querySelector('[data-slot="input-group"]'));
      const groupButton = must(group.querySelector("button"));
      await tabTo(groupButton);
      expectFocusRing(
        groupButton,
        getComputedStyle(group).backgroundColor,
        `InputGroupButton (${theme})`,
      );
    });

    it(`shows a solid 3:1 focus ring on an anchor styled with buttonVariants() (${theme})`, async () => {
      setTheme(theme);
      const host = await mount(
        <div className="bg-canvas p-4">
          <a href="#action" className={buttonVariants()}>
            Open report
          </a>
        </div>,
      );
      const surface = getComputedStyle(must(host.firstElementChild)).backgroundColor;
      const anchor = must(host.querySelector("a"));
      await tabTo(anchor);
      expectFocusRing(anchor, surface, `buttonVariants anchor (${theme})`);
    });

    it(`keeps a solid 3:1 focus ring when a focused button becomes busy (${theme})`, async () => {
      setTheme(theme);
      const host = await mount(
        <div className="bg-canvas p-4">
          <BusyFocusHarness />
        </div>,
      );
      const surface = getComputedStyle(must(host.firstElementChild)).backgroundColor;
      const button = must(host.querySelector("button"));
      await tabTo(button);
      await userEvent.keyboard("{Enter}");
      await settle();
      expect(button.getAttribute("aria-busy")).toBe("true");
      expectFocusRing(button, surface, `busy Button (${theme})`);
    });
  }
});
