import { useState } from "react";
import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import { mount, must } from "./harness";

const hint = "Devices report every 15 minutes.";

function ControlledTooltip() {
  const [open, setOpen] = useState(true);
  return (
    <TooltipProvider>
      <span id="saved-reading">Saved reading.</span>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger aria-describedby="saved-reading">Last poll</TooltipTrigger>
        <TooltipContent id="poll-interval">{hint}</TooltipContent>
      </Tooltip>
      <button type="button" onClick={() => setOpen(false)}>
        Close hint
      </button>
    </TooltipProvider>
  );
}

describe("Tooltip description", () => {
  it("adds a generated tooltip description on keyboard focus and removes it on Escape", async () => {
    const host = await mount(
      <TooltipProvider>
        <button type="button">Previous</button>
        <span id="cached-reading">Cached reading.</span>
        <Tooltip>
          <TooltipTrigger render={<Button aria-describedby="cached-reading">Last poll</Button>} />
          <TooltipContent>{hint}</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );
    const trigger = page.getByRole("button", { name: "Last poll" });
    await expect.element(trigger).toHaveAccessibleDescription("Cached reading.");
    must(host.querySelector("button")).focus();
    await userEvent.tab();
    await expect.element(trigger).toHaveFocus();
    await expect.element(trigger).toHaveAccessibleDescription(`Cached reading. ${hint}`);
    const popup = page.getByRole("tooltip");
    await expect.element(popup).toBeVisible();
    const id = must(popup.element().id || null, "generated tooltip ID");
    await expect.element(trigger).toHaveAttribute("aria-describedby", `cached-reading ${id}`);

    await userEvent.keyboard("{Escape}");
    await expect.element(trigger).toHaveAttribute("aria-describedby", "cached-reading");
    await expect.element(trigger).toHaveAccessibleDescription("Cached reading.");
  });

  it("uses the supplied popup ID and preserves the caller description when controlled", async () => {
    await mount(<ControlledTooltip />);
    const trigger = page.getByRole("button", { name: "Last poll" });
    await expect.element(trigger).toHaveAccessibleDescription(`Saved reading. ${hint}`);
    await expect.element(page.getByRole("tooltip")).toHaveAttribute("id", "poll-interval");
    await expect
      .element(trigger)
      .toHaveAttribute("aria-describedby", "saved-reading poll-interval");

    await page.getByRole("button", { name: "Close hint" }).click();
    await expect.element(trigger).toHaveAttribute("aria-describedby", "saved-reading");
    await expect.element(trigger).toHaveAccessibleDescription("Saved reading.");
  });
});
