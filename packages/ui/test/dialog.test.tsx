import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { mount, must, runAxe, settle } from "./harness";

function popups() {
  return [...document.querySelectorAll<HTMLElement>('[data-slot="dialog-content"]')].filter(
    (el) => !el.hasAttribute("data-closed") && !el.hasAttribute("data-ending-style"),
  );
}

function NestedDialogs() {
  return (
    <Dialog>
      <DialogTrigger render={<Button />}>Open outer</DialogTrigger>
      <DialogContent>
        <DialogTitle>Outer dialog</DialogTitle>
        <DialogDescription>The first layer.</DialogDescription>
        <Dialog>
          <DialogTrigger render={<Button />}>Open inner</DialogTrigger>
          <DialogContent>
            <DialogTitle>Inner dialog</DialogTitle>
            <DialogDescription>The second layer.</DialogDescription>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
}

function byText(text: string): HTMLElement {
  const el = [...document.querySelectorAll<HTMLElement>("button")].find(
    (b) => b.textContent === text,
  );
  if (!el) throw new Error(`no button labelled ${text}`);
  return el;
}

async function waitFor(check: () => boolean, ms = 2000) {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error("condition not reached");
    await settle(20);
  }
}

describe("Dialog", () => {
  it("Escape in a nested dialog closes only the top dialog", async () => {
    await mount(<NestedDialogs />);
    await userEvent.click(byText("Open outer"));
    await waitFor(() => popups().length === 1);
    await userEvent.click(byText("Open inner"));
    await waitFor(() => popups().length === 2);

    await userEvent.keyboard("{Escape}");
    await settle(400);
    const open = popups();
    expect(
      open.map(
        (el) =>
          el.textContent?.includes("Outer dialog") && !el.textContent?.includes("Inner dialog"),
      ),
    ).toEqual([true]);

    await userEvent.keyboard("{Escape}");
    await settle(400);
    expect(popups()).toEqual([]);
  });

  it("uses the overlay radius, no backdrop blur and no scale animation", async () => {
    await mount(<NestedDialogs />);
    await userEvent.click(byText("Open outer"));
    await waitFor(() => popups().length === 1);
    await settle(300);

    const popup = must(popups()[0], "dialog popup");
    const style = getComputedStyle(popup);
    const radius = getComputedStyle(document.documentElement)
      .getPropertyValue("--radius-overlay")
      .trim();
    expect(style.borderTopLeftRadius).toBe(radius);
    expect(popup.className).not.toMatch(/zoom-/);

    const overlay = must(
      document.querySelector<HTMLElement>('[data-slot="dialog-overlay"]'),
      "dialog overlay",
    );
    const overlayStyle = getComputedStyle(overlay);
    expect(overlayStyle.backdropFilter).toBe("none");
    expect(overlay.className).not.toMatch(/bg-black/);

    const results = await runAxe(popup);
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});
