import { describe, expect, it } from "vitest";
import { commands } from "vitest/browser";

import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import { contrastOn, ringColour } from "./contrast";
import { mount, must, setTheme } from "./harness";

const menu = (
  <DropdownMenu defaultOpen>
    <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
    <DropdownMenuContent>
      <DropdownMenuSub defaultOpen>
        <DropdownMenuSubTrigger>More actions</DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          <DropdownMenuItem>Inspect</DropdownMenuItem>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    </DropdownMenuContent>
  </DropdownMenu>
);

const overlays = {
  "dialog-content": (
    <Dialog defaultOpen>
      <DialogTrigger>Open details</DialogTrigger>
      <DialogContent>
        <DialogTitle>Details</DialogTitle>
      </DialogContent>
    </Dialog>
  ),
  "popover-content": (
    <Popover defaultOpen>
      <PopoverTrigger>Open help</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>Help</PopoverTitle>
      </PopoverContent>
    </Popover>
  ),
  "select-content": (
    <Select defaultOpen defaultValue="all">
      <SelectTrigger aria-label="View">
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        <SelectItem value="all">All</SelectItem>
      </SelectContent>
    </Select>
  ),
  "dropdown-menu-content": menu,
  "dropdown-menu-sub-content": menu,
};

const tooltip = (
  <TooltipProvider>
    <Tooltip defaultOpen>
      <TooltipTrigger>Last poll</TooltipTrigger>
      <TooltipContent>Devices report every 15 minutes.</TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

const forcedColourPopups = {
  "select-content": overlays["select-content"],
  "dropdown-menu-content": menu,
  "dropdown-menu-sub-content": menu,
  "tooltip-content": tooltip,
};

describe("surface and action contrast: overlays", () => {
  for (const theme of ["light", "dark"] as const) {
    for (const [slot, fixture] of Object.entries(overlays)) {
      it(`gives ${slot} a visible edge (${theme})`, async () => {
        setTheme(theme);
        await mount(fixture);
        const selector = `[data-slot="${slot}"]`;
        await expect.poll(() => document.querySelector(selector)).not.toBeNull();
        const popup = must(document.querySelector(selector));
        const style = getComputedStyle(popup);
        const edge = ringColour(style);
        expect(
          contrastOn(edge, style.backgroundColor),
          "overlay edge must meet 3:1",
        ).toBeGreaterThanOrEqual(3);
        expect(
          contrastOn(edge, getComputedStyle(document.body).backgroundColor),
        ).toBeGreaterThanOrEqual(3);
      });
    }

    it(`gives the tooltip a 3:1 edge against Orbit surfaces (${theme})`, async () => {
      setTheme(theme);
      const host = await mount(
        <>
          <div data-backing="canvas" className="bg-canvas" />
          <div data-backing="surface" className="bg-surface" />
          <div data-backing="raised" className="bg-raised" />
          {tooltip}
        </>,
      );
      const selector = '[data-slot="tooltip-content"]';
      await expect.poll(() => document.querySelector(selector)).not.toBeNull();
      const style = getComputedStyle(must(document.querySelector(selector)));
      const edge =
        Number.parseFloat(style.borderTopWidth) >= 1 ? style.borderTopColor : style.backgroundColor;
      expect(contrastOn(style.color, style.backgroundColor)).toBeGreaterThanOrEqual(4.5);
      if (edge !== style.backgroundColor) {
        expect(contrastOn(edge, style.backgroundColor)).toBeGreaterThanOrEqual(3);
      }
      for (const backing of host.querySelectorAll<HTMLElement>("[data-backing]")) {
        expect(
          contrastOn(edge, getComputedStyle(backing).backgroundColor),
          `tooltip edge on ${backing.dataset.backing} (${theme})`,
        ).toBeGreaterThanOrEqual(3);
      }
    });
  }

  for (const [slot, fixture] of Object.entries(forcedColourPopups)) {
    it(`gives ${slot} a visible edge in forced colours`, async () => {
      await commands.emulateForcedColors("active");
      try {
        expect(window.matchMedia("(forced-colors: active)").matches).toBe(true);
        setTheme("light");
        await mount(fixture);
        const selector = `[data-slot="${slot}"]`;
        await expect.poll(() => document.querySelector(selector)).not.toBeNull();
        const style = getComputedStyle(must(document.querySelector(selector)));
        expect(
          Number.parseFloat(style.borderTopWidth),
          `${slot} border width`,
        ).toBeGreaterThanOrEqual(1);
        expect(contrastOn(style.borderTopColor, style.backgroundColor)).toBeGreaterThanOrEqual(3);
        expect(
          contrastOn(style.borderTopColor, getComputedStyle(document.body).backgroundColor),
        ).toBeGreaterThanOrEqual(3);
      } finally {
        await commands.emulateForcedColors(null);
      }
    });
  }
});
