import { describe, expect, it } from "vitest";

import { Separator } from "@/components/ui/separator";

import { mount, must } from "./harness";

// Base UI sets data-orientation on the separator and never data-horizontal or
// data-vertical, so the rule's size must key on data-orientation.
describe("Separator", () => {
  it("draws a one-pixel full-width rule when horizontal", async () => {
    const host = await mount(
      <div style={{ width: 200 }}>
        <Separator />
      </div>,
    );
    const rule = must(host.querySelector<HTMLElement>('[data-slot="separator"]'), "separator");
    expect(rule.getAttribute("data-orientation")).toBe("horizontal");
    expect(rule.hasAttribute("data-horizontal")).toBe(false);
    const box = rule.getBoundingClientRect();
    expect(box.height).toBe(1);
    expect(box.width).toBe(200);
  });

  it("draws a one-pixel rule that stretches to the row when vertical", async () => {
    const host = await mount(
      <div style={{ display: "flex", height: 40 }}>
        <span>Left</span>
        <Separator orientation="vertical" />
        <span>Right</span>
      </div>,
    );
    const rule = must(host.querySelector<HTMLElement>('[data-slot="separator"]'), "separator");
    expect(rule.getAttribute("data-orientation")).toBe("vertical");
    const box = rule.getBoundingClientRect();
    expect(box.width).toBe(1);
    expect(box.height).toBe(40);
  });
});
