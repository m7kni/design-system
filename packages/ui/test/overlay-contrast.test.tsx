import { describe, expect, it } from "vitest";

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
  }
});
