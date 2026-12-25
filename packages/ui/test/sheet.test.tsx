import { describe, expect, it } from "vitest";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";

import { mount, must, runAxe, settle } from "./harness";

function popup() {
  const el = document.querySelector<HTMLElement>('[data-slot="sheet-content"]');
  if (!el) throw new Error("sheet not open");
  return el;
}

function overlayRadius() {
  return getComputedStyle(document.documentElement).getPropertyValue("--radius-overlay").trim();
}

function SheetOn({ side }: { side: "bottom" | "right" }) {
  return (
    <Sheet open>
      <SheetContent side={side}>
        <SheetTitle>Retire this device?</SheetTitle>
        <SheetDescription>The device stops reporting.</SheetDescription>
      </SheetContent>
    </Sheet>
  );
}

describe("Sheet", () => {
  it("rounds only the top corners of a bottom sheet and shows a decorative handle", async () => {
    await mount(<SheetOn side="bottom" />);
    await settle(300);
    const el = popup();
    const style = getComputedStyle(el);
    expect(style.borderTopLeftRadius).toBe(overlayRadius());
    expect(style.borderTopRightRadius).toBe(overlayRadius());
    expect(style.borderBottomLeftRadius).toBe("0px");
    expect(style.borderBottomRightRadius).toBe("0px");

    const handle = must(el.querySelector('[data-slot="sheet-handle"]'), "sheet handle");
    expect(handle.getAttribute("aria-hidden")).toBe("true");

    const results = await runAxe(el);
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });

  it("keeps side sheets square with no handle", async () => {
    await mount(<SheetOn side="right" />);
    await settle(300);
    const el = popup();
    expect(getComputedStyle(el).borderTopLeftRadius).toBe("0px");
    expect(el.querySelector('[data-slot="sheet-handle"]')).toBeNull();
  });

  it("dims without a backdrop blur", async () => {
    await mount(<SheetOn side="bottom" />);
    await settle(300);
    const overlay = must(
      document.querySelector<HTMLElement>('[data-slot="sheet-overlay"]'),
      "sheet overlay",
    );
    expect(getComputedStyle(overlay).backdropFilter).toBe("none");
    expect(overlay.className).not.toMatch(/bg-black/);
  });
});
