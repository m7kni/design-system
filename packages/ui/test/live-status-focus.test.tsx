import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { commands, userEvent } from "vitest/browser";

import { FactStrip } from "@/components/blocks/fact-strip";
import { ListPage, type ListRow, StatStrip } from "@/components/blocks/list-page";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Command, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupInput, InputGroupTextarea } from "@/components/ui/input-group";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableGroupRow } from "@/components/ui/table-group-row";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

import { contrastOn } from "./contrast";
import { mount, must, runAxe, setTheme, settle } from "./harness";

declare module "vitest/browser" {
  interface BrowserCommands {
    emulateForcedColors: (forcedColors: "active" | "none" | null) => Promise<void>;
  }
}

const listRows: ListRow[] = [
  { id: "a", identifier: "mac-eng-0101", online: true, owner: "S. Patel", status: "fail" },
  { id: "b", identifier: "mac-eng-0102", online: true, owner: "S. Patel", status: "ok" },
];

const wideColumns = Array.from({ length: 14 }, (_, i) => `Column ${i + 1}`);

function rowOf(host: HTMLElement, text: string) {
  const row = [...host.querySelectorAll("tbody tr")].find((r) => r.textContent?.includes(text));
  if (!row) throw new Error(`no row for ${text}`);
  return row as HTMLElement;
}

function byText(host: HTMLElement, text: string): HTMLButtonElement {
  const el = [...host.querySelectorAll("button")].find((b) => b.textContent?.includes(text));
  if (!el) throw new Error(`no button labelled ${text}`);
  return el;
}

async function tabTo(target: Element, maxTabs = 10) {
  for (let i = 0; i < maxTabs; i++) {
    await userEvent.tab();
    if (document.activeElement === target) return;
  }
  throw new Error(`did not reach ${target.tagName} via Tab within ${maxTabs} presses`);
}

function expectRestingNoOutline(element: Element, label: string) {
  const style = getComputedStyle(element);
  expect(style.outlineStyle, `${label} resting outlineStyle`).toBe("none");
}

function expectVisibleForcedOutline(element: Element, label: string) {
  const style = getComputedStyle(element);
  expect(style.outlineStyle, `${label} outlineStyle`).toBe("solid");
  expect(Number.parseFloat(style.outlineWidth), `${label} outlineWidth`).toBeGreaterThanOrEqual(2);
  expect(style.outlineColor, `${label} outlineColor`).not.toBe("rgba(0, 0, 0, 0)");
  expect(style.outlineColor, `${label} outlineColor`).not.toBe("transparent");
}

function expectForcedFocusOutline(element: Element, label: string) {
  expect(document.activeElement, `${label} is focused`).toBe(element);
  expect(element.matches(":focus-visible"), `${label} matches :focus-visible`).toBe(true);
  expectVisibleForcedOutline(element, label);
}

function expectContrastFocusOutline(element: Element, surface: string, label: string) {
  expect(document.activeElement, `${label} is focused`).toBe(element);
  expect(element.matches(":focus-visible"), `${label} matches :focus-visible`).toBe(true);
  const style = getComputedStyle(element);
  expect(style.outlineStyle, `${label} outlineStyle`).toBe("solid");
  expect(Number.parseFloat(style.outlineWidth), `${label} outlineWidth`).toBeGreaterThanOrEqual(2);
  expect(
    contrastOn(style.outlineColor, surface),
    `${label} focus outline contrast`,
  ).toBeGreaterThanOrEqual(3);
}

function SummaryHarness() {
  const [summary, setSummary] = React.useState<string | undefined>(undefined);
  return (
    <div className="bg-canvas text-ink">
      <button type="button" onClick={() => setSummary("2 devices")}>
        Show summary
      </button>
      <button type="button" onClick={() => setSummary("1 device")}>
        Update summary
      </button>
      <ListPage stats={[]} rows={listRows} quietRows resultSummary={summary} />
    </div>
  );
}

function CauseStatHarness() {
  const [pressed, setPressed] = React.useState(false);
  return (
    <div className="grid gap-4 p-4">
      <button type="button">Before</button>
      <StatStrip
        stats={[
          {
            status: "fail",
            cause: "FileVault off",
            summary: "1 device",
            pressed,
            onPressedChange: setPressed,
          },
          {
            status: "warn",
            cause: "Disk nearly full",
            summary: "2 devices",
            pressed: true,
            onPressedChange: () => {},
          },
        ]}
      />
    </div>
  );
}

describe("FactStrip copy status", () => {
  it("announces copying a FactStrip value on success, including repeated copies", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    try {
      const host = await mount(
        <FactStrip
          facts={[
            { label: "Serial", value: "SERIAL-TEST-01" },
            { label: "Owner", value: "S. Patel" },
          ]}
        />,
      );
      const status = must(host.querySelector('[role="status"]'), "FactStrip live status region");
      expect(status.textContent).toBe("");

      const mutations: string[] = [];
      const observer = new MutationObserver(() => {
        mutations.push(status.textContent ?? "");
      });
      observer.observe(status, { childList: true, characterData: true, subtree: true });

      try {
        const button = must(host.querySelector("button"), "FactStrip copy button");
        await userEvent.click(button);
        expect(writeText).toHaveBeenCalledWith("SERIAL-TEST-01");
        await expect.poll(() => status.textContent).toContain("Copied Serial");

        const afterFirst = mutations.length;
        await userEvent.click(button);
        await expect.poll(() => mutations.length).toBeGreaterThan(afterFirst);
        await expect.poll(() => status.textContent).toContain("Copied Serial");
      } finally {
        observer.disconnect();
      }

      const results = await runAxe(host);
      expect(results.violations).toEqual([]);
    } finally {
      Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  it("announces copying a FactStrip value on failure", async () => {
    const error = new Error("clipboard denied");
    const onCopyError = vi.fn();
    const writeText = vi.fn().mockRejectedValue(error);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    try {
      const host = await mount(
        <FactStrip
          facts={[{ label: "Serial", value: "SERIAL-TEST-01" }]}
          onCopyError={onCopyError}
        />,
      );
      const status = must(host.querySelector('[role="status"]'), "FactStrip live status region");
      expect(status.textContent).toBe("");

      const button = must(host.querySelector("button"), "FactStrip copy button");
      await userEvent.click(button);

      await expect.poll(() => status.textContent).toContain("Could not copy Serial");
      expect(onCopyError).toHaveBeenCalledWith(error, { label: "Serial", value: "SERIAL-TEST-01" });
    } finally {
      Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  for (const theme of ["light", "dark"] as const) {
    it(`shows visible copy success and failure feedback on FactStrip (${theme})`, async () => {
      setTheme(theme);
      let shouldFail = false;
      const writeText = vi.fn().mockImplementation(async () => {
        if (shouldFail) throw new Error("clipboard denied");
      });
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText },
      });

      try {
        const host = await mount(
          <FactStrip
            facts={[
              { label: "Serial", value: "SERIAL-TEST-01" },
              { label: "Owner", value: "S. Patel" },
            ]}
          />,
        );
        const status = must(host.querySelector('[role="status"]'), "FactStrip live status region");
        const firstFact = must(
          host.querySelector('[data-slot="fact-strip"] > div'),
          "first FactStrip item",
        );
        const firstButton = must(firstFact.querySelector("button"), "Serial copy button");
        const secondFact = must(
          host.querySelectorAll('[data-slot="fact-strip"] > div')[1],
          "second FactStrip item",
        );
        expect(host.querySelector('[data-slot="fact-copy-feedback"]')).toBeNull();

        await userEvent.click(firstButton);
        await expect
          .poll(() => firstFact.querySelector('[data-slot="fact-copy-feedback"]')?.textContent)
          .toContain("Copied");
        const okFeedback = must(
          firstFact.querySelector('[data-slot="fact-copy-feedback"]'),
          "visible success feedback",
        );
        expect(okFeedback.getAttribute("data-status")).toBe("ok");
        expect(okFeedback.checkVisibility({ checkOpacity: true })).toBe(true);
        expect(secondFact.querySelector('[data-slot="fact-copy-feedback"]')).toBeNull();
        expect(
          contrastOn(
            getComputedStyle(okFeedback).color,
            getComputedStyle(firstFact).backgroundColor,
          ),
          `FactStrip success feedback contrast (${theme})`,
        ).toBeGreaterThanOrEqual(4.5);
        await expect.poll(() => status.textContent).toContain("Copied Serial");

        shouldFail = true;
        await userEvent.click(firstButton);
        await expect
          .poll(() => firstFact.querySelector('[data-slot="fact-copy-feedback"]')?.textContent)
          .toContain("Copy failed");
        const failFeedback = must(
          firstFact.querySelector('[data-slot="fact-copy-feedback"]'),
          "visible failure feedback",
        );
        expect(failFeedback.getAttribute("data-status")).toBe("fail");
        expect(failFeedback.checkVisibility({ checkOpacity: true })).toBe(true);
        expect(
          contrastOn(
            getComputedStyle(failFeedback).color,
            getComputedStyle(firstFact).backgroundColor,
          ),
          `FactStrip failure feedback contrast (${theme})`,
        ).toBeGreaterThanOrEqual(4.5);
        await expect.poll(() => status.textContent).toContain("Could not copy Serial");

        const results = await runAxe(host);
        expect(results.violations).toEqual([]);
      } finally {
        Reflect.deleteProperty(navigator, "clipboard");
      }
    });
  }
});

describe("ListPage result summary live region", () => {
  it("updates a pre-existing live region when resultSummary changes and keeps row heights", async () => {
    const host = await mount(<SummaryHarness />);
    const liveRegion = must(
      host.querySelector('span[role="status"]'),
      "ListPage result summary live region",
    );
    expect(liveRegion.textContent).toBe("");

    await userEvent.click(byText(host, "Show summary"));
    await expect.poll(() => liveRegion.textContent).toBe("2 devices");
    expect(host.querySelector('span[role="status"]')).toBe(liveRegion);

    await userEvent.click(byText(host, "Update summary"));
    await expect.poll(() => liveRegion.textContent).toBe("1 device");
    expect(host.querySelector('span[role="status"]')).toBe(liveRegion);

    expect(Math.round(rowOf(host, "0102").getBoundingClientRect().height)).toBeLessThanOrEqual(29);
    expect(Math.round(rowOf(host, "0101").getBoundingClientRect().height)).toBeGreaterThanOrEqual(
      36,
    );
  });
});

describe("forced-colours and contrast focus outlines", () => {
  it("keeps a visible focus outline on FactStrip copy, Table scroll and TableGroupRow disclosure under forced-colours emulation", async () => {
    await commands.emulateForcedColors("active");
    try {
      expect(window.matchMedia("(forced-colors: active)").matches).toBe(true);

      const factHost = await mount(
        <div>
          <button type="button">Before</button>
          <FactStrip facts={[{ label: "Serial", value: "SERIAL-TEST-01" }]} />
        </div>,
      );
      const factBefore = must(factHost.querySelector("button"), "before FactStrip button");
      const factCopy = must(
        factHost.querySelector('[data-slot="fact-strip"] button'),
        "FactStrip copy button",
      );
      expect(getComputedStyle(factCopy).outlineStyle).toBe("none");
      factBefore.focus();
      await tabTo(factCopy);
      expectForcedFocusOutline(factCopy, "FactStrip copy button");

      const tableHost = await mount(
        <div style={{ width: 320 }}>
          <button type="button">Before</button>
          <Table>
            <TableHeader>
              <TableRow>
                {wideColumns.map((c) => (
                  <TableHead key={c}>{c}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                {wideColumns.map((c) => (
                  <TableCell key={c}>host-1.example.internal {c}</TableCell>
                ))}
              </TableRow>
            </TableBody>
          </Table>
        </div>,
      );
      await settle();
      const tableBefore = must(tableHost.querySelector("button"), "before Table button");
      const tableContainer = must(
        tableHost.querySelector<HTMLElement>('[data-slot="table-container"]'),
        "Table scroll container",
      );
      expect(tableContainer.scrollWidth).toBeGreaterThan(tableContainer.clientWidth);
      expect(getComputedStyle(tableContainer).outlineStyle).toBe("none");
      tableBefore.focus();
      await tabTo(tableContainer);
      expectForcedFocusOutline(tableContainer, "Table scroll container");

      const groupHost = await mount(
        <div>
          <button type="button">Before</button>
          <Table>
            <TableBody>
              <TableGroupRow
                label="Retention conflicts"
                summary="1 record"
                expanded={false}
                onToggle={() => undefined}
                colSpan={2}
              />
            </TableBody>
          </Table>
        </div>,
      );
      const groupBefore = must(groupHost.querySelector("button"), "before TableGroupRow button");
      const groupRow = must(
        groupHost.querySelector<HTMLElement>('[data-slot="table-group-row"]'),
        "TableGroupRow",
      );
      const disclosure = must(groupRow.querySelector("button"), "TableGroupRow disclosure button");
      const groupHeight = Math.round(groupRow.getBoundingClientRect().height);
      expect(groupHeight).toBeGreaterThanOrEqual(35);
      expect(groupHeight).toBeLessThanOrEqual(37);
      expect(getComputedStyle(disclosure).outlineStyle).toBe("none");
      groupBefore.focus();
      await tabTo(disclosure);
      expectForcedFocusOutline(disclosure, "TableGroupRow disclosure button");
    } finally {
      await commands.emulateForcedColors(null);
    }
  });

  for (const theme of ["light", "dark"] as const) {
    it(`meets 3:1 focus outline contrast on FactStrip, Table scroll and TableGroupRow (${theme})`, async () => {
      setTheme(theme);
      const host = await mount(
        <div className="grid gap-4 bg-canvas p-4">
          <button type="button">Before</button>
          <FactStrip facts={[{ label: "Serial", value: "SERIAL-TEST-01" }]} />
          <div style={{ width: 320 }}>
            <Table>
              <TableHeader>
                <TableRow>
                  {wideColumns.map((c) => (
                    <TableHead key={c}>{c}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableGroupRow
                  label="Retention conflicts"
                  summary="1 record"
                  expanded={false}
                  onToggle={() => undefined}
                  colSpan={14}
                />
                <TableRow>
                  {wideColumns.map((c) => (
                    <TableCell key={c}>host-1.example.internal {c}</TableCell>
                  ))}
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>,
      );
      await settle();

      const before = must(host.querySelector("button"), "before button");
      const factCopy = must(
        host.querySelector('[data-slot="fact-strip"] button'),
        "FactStrip copy button",
      );
      const tableContainer = must(
        host.querySelector<HTMLElement>('[data-slot="table-container"]'),
        "Table scroll container",
      );
      const groupRow = must(
        host.querySelector<HTMLElement>('[data-slot="table-group-row"]'),
        "TableGroupRow",
      );
      const disclosure = must(groupRow.querySelector("button"), "TableGroupRow disclosure button");

      before.focus();
      await tabTo(factCopy);
      expectContrastFocusOutline(
        factCopy,
        getComputedStyle(must(factCopy.closest("div"))).backgroundColor,
        `FactStrip copy (${theme})`,
      );

      await tabTo(tableContainer);
      expectContrastFocusOutline(
        tableContainer,
        getComputedStyle(document.body).backgroundColor,
        `Table scroll (${theme})`,
      );

      await tabTo(disclosure);
      expectContrastFocusOutline(
        disclosure,
        getComputedStyle(groupRow).backgroundColor,
        `TableGroupRow disclosure (${theme})`,
      );
    });
  }

  it("keeps resting outlines off and shows forced-colours focus outlines across UI primitives", async () => {
    await commands.emulateForcedColors("active");
    try {
      const host = await mount(
        <div className="grid gap-4 p-4">
          <button type="button">Before</button>
          <Button variant="outline">Action</Button>
          <Input aria-label="Device name" />
          <Textarea aria-label="Notes" />
          <NativeSelect aria-label="Platform">
            <NativeSelectOption value="macos">macOS</NativeSelectOption>
          </NativeSelect>
          <Checkbox aria-label="Include offline" />
          <Switch aria-label="Auto refresh" />
          <RadioGroup aria-label="Mode" defaultValue="manual">
            <RadioGroupItem aria-label="Manual" value="manual" />
          </RadioGroup>
          <InputGroup>
            <InputGroupInput aria-label="Search hosts" />
          </InputGroup>
          <InputGroup>
            <InputGroupTextarea aria-label="Filter expression" />
          </InputGroup>
          <Select defaultValue="daily">
            <SelectTrigger aria-label="Schedule">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
            </SelectContent>
          </Select>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline">Menu</Button>} />
            <DropdownMenuContent>
              <DropdownMenuItem>Inspect</DropdownMenuItem>
              <DropdownMenuCheckboxItem checked>Show retired</DropdownMenuCheckboxItem>
              <DropdownMenuRadioGroup value="name">
                <DropdownMenuRadioItem value="name">Sort by name</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>More</DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem>Export</DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            </DropdownMenuContent>
          </DropdownMenu>
          <Command label="Commands">
            <CommandInput placeholder="Filter commands" />
            <CommandList>
              <CommandItem>Restart</CommandItem>
              <CommandItem>Retire</CommandItem>
            </CommandList>
          </Command>
          <Tabs defaultValue="summary">
            <TabsList>
              <TabsTrigger value="summary">Summary</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>
            <TabsContent value="summary">Summary panel</TabsContent>
            <TabsContent value="history">History panel</TabsContent>
          </Tabs>
        </div>,
      );
      await settle();

      const before = must(host.querySelector("button"), "before button");
      const button = byText(host, "Action");
      const input = must(host.querySelector('[data-slot="input"]'), "Input");
      const textarea = must(host.querySelector('[data-slot="textarea"]'), "Textarea");
      const nativeSelect = must(host.querySelector('[data-slot="native-select"]'), "NativeSelect");
      const checkbox = must(host.querySelector('[data-slot="checkbox"]'), "Checkbox");
      const toggle = must(host.querySelector('[data-slot="switch"]'), "Switch");
      const radio = must(host.querySelector('[data-slot="radio-group-item"]'), "RadioGroupItem");
      const groups = [...host.querySelectorAll('[data-slot="input-group"]')];
      const groupInput = must(
        groups[0]?.querySelector('[data-slot="input-group-control"]'),
        "InputGroupInput",
      );
      const groupTextarea = must(
        groups[1]?.querySelector('[data-slot="input-group-control"]'),
        "InputGroupTextarea",
      );
      const selectTrigger = must(
        host.querySelector('[data-slot="select-trigger"]'),
        "SelectTrigger",
      );
      const menuTrigger = must(
        host.querySelector('[data-slot="dropdown-menu-trigger"]'),
        "DropdownMenuTrigger",
      );
      const commandInput = must(host.querySelector('[data-slot="command-input"]'), "CommandInput");
      const commandGroup = must(
        commandInput.closest('[data-slot="input-group"]'),
        "CommandInput group",
      );
      const commandItems = [...host.querySelectorAll('[data-slot="command-item"]')];
      const tabs = [...host.querySelectorAll('[data-slot="tabs-trigger"]')];

      for (const [el, label] of [
        [button, "Button"],
        [input, "Input"],
        [textarea, "Textarea"],
        [nativeSelect, "NativeSelect"],
        [checkbox, "Checkbox"],
        [toggle, "Switch"],
        [radio, "RadioGroupItem"],
        [must(groups[0]), "InputGroup (input)"],
        [groupInput, "InputGroupInput"],
        [must(groups[1]), "InputGroup (textarea)"],
        [groupTextarea, "InputGroupTextarea"],
        [selectTrigger, "SelectTrigger"],
        [menuTrigger, "DropdownMenuTrigger"],
        [commandGroup, "CommandInput group"],
        [commandInput, "CommandInput"],
        [must(commandItems[1]), "unselected CommandItem"],
        [must(tabs[0]), "active TabsTrigger"],
        [must(tabs[1]), "inactive TabsTrigger"],
      ] as const) {
        expectRestingNoOutline(el, label);
      }

      before.focus();
      for (const [el, label] of [
        [button, "Button"],
        [input, "Input"],
        [textarea, "Textarea"],
        [nativeSelect, "NativeSelect"],
        [checkbox, "Checkbox"],
        [toggle, "Switch"],
        [radio, "RadioGroupItem"],
      ] as const) {
        await tabTo(el);
        expectForcedFocusOutline(el, label);
      }

      await tabTo(groupInput);
      expect(document.activeElement).toBe(groupInput);
      expect(groupInput.matches(":focus-visible")).toBe(true);
      expectRestingNoOutline(groupInput, "focused InputGroupInput");
      expectVisibleForcedOutline(must(groups[0]), "InputGroup (input) on focus");

      await tabTo(groupTextarea);
      expect(document.activeElement).toBe(groupTextarea);
      expect(groupTextarea.matches(":focus-visible")).toBe(true);
      expectRestingNoOutline(groupTextarea, "focused InputGroupTextarea");
      expectVisibleForcedOutline(must(groups[1]), "InputGroup (textarea) on focus");

      await tabTo(selectTrigger);
      expectForcedFocusOutline(selectTrigger, "SelectTrigger");
      await userEvent.keyboard("{Enter}");
      await expect
        .poll(() => document.querySelectorAll('[data-slot="select-item"]').length)
        .toBe(2);
      const selectItems = [...document.querySelectorAll('[data-slot="select-item"]')];
      expectRestingNoOutline(must(selectItems[1]), "unfocused SelectItem");
      await userEvent.keyboard("{ArrowDown}");
      await expect
        .poll(() => document.activeElement?.getAttribute("data-slot"))
        .toBe("select-item");
      expectForcedFocusOutline(must(document.activeElement), "focused SelectItem");
      await userEvent.keyboard("{Escape}");

      await tabTo(menuTrigger);
      expectForcedFocusOutline(menuTrigger, "DropdownMenuTrigger");
      await userEvent.keyboard("{Enter}");
      await expect
        .poll(() => document.querySelector('[data-slot="dropdown-menu-content"]'))
        .not.toBeNull();
      const menuItems = [
        must(document.querySelector('[data-slot="dropdown-menu-item"]'), "DropdownMenuItem"),
        must(
          document.querySelector('[data-slot="dropdown-menu-checkbox-item"]'),
          "DropdownMenuCheckboxItem",
        ),
        must(
          document.querySelector('[data-slot="dropdown-menu-radio-item"]'),
          "DropdownMenuRadioItem",
        ),
        must(
          document.querySelector('[data-slot="dropdown-menu-sub-trigger"]'),
          "DropdownMenuSubTrigger",
        ),
      ];
      expectRestingNoOutline(must(menuItems[1]), "unfocused DropdownMenuCheckboxItem");
      for (const [index, item] of menuItems.entries()) {
        if (index > 0) await userEvent.keyboard("{ArrowDown}");
        await expect.poll(() => document.activeElement).toBe(item);
        expectForcedFocusOutline(item, item.getAttribute("data-slot") ?? "menu item");
      }
      await userEvent.keyboard("{Escape}");

      await tabTo(commandInput);
      expect(document.activeElement).toBe(commandInput);
      expect(commandInput.matches(":focus-visible")).toBe(true);
      expectRestingNoOutline(commandInput, "focused CommandInput");
      expectVisibleForcedOutline(commandGroup, "CommandInput group on focus");
      expect(must(commandItems[0]).getAttribute("data-selected")).toBe("true");
      expectVisibleForcedOutline(must(commandItems[0]), "selected CommandItem");
      expectRestingNoOutline(must(commandItems[1]), "unselected CommandItem");

      await tabTo(must(tabs[0]));
      expectForcedFocusOutline(must(tabs[0]), "active TabsTrigger");
      expect(Number(getComputedStyle(must(tabs[0])).fontWeight)).toBeGreaterThanOrEqual(700);
      expect(Number(getComputedStyle(must(tabs[1])).fontWeight)).toBeLessThan(700);
    } finally {
      await commands.emulateForcedColors(null);
    }
  });

  it("renders visible forced-colours borders on RadioGroup dot and Switch thumb", async () => {
    await commands.emulateForcedColors("active");
    try {
      const host = await mount(
        <div className="grid gap-4 p-4">
          <RadioGroup aria-label="Mode" defaultValue="checked">
            <RadioGroupItem aria-label="Checked" value="checked" />
            <RadioGroupItem aria-label="Unchecked" value="unchecked" />
          </RadioGroup>
          <Switch aria-label="Off switch" />
          <Switch aria-label="On switch" defaultChecked />
        </div>,
      );
      await settle();

      const dot = must(
        host.querySelector('[data-slot="radio-group-indicator"] span'),
        "checked RadioGroup dot",
      );
      const dotStyle = getComputedStyle(dot);
      expect(
        Number.parseFloat(dotStyle.borderTopWidth),
        "RadioGroup dot borderWidth",
      ).toBeGreaterThan(0);
      expect(dotStyle.borderTopStyle, "RadioGroup dot borderStyle").not.toBe("none");
      expect(dotStyle.borderTopColor, "RadioGroup dot borderColor").not.toBe("transparent");

      const thumbs = [...host.querySelectorAll('[data-slot="switch-thumb"]')];
      expect(thumbs).toHaveLength(2);
      for (const [index, thumb] of thumbs.entries()) {
        const thumbStyle = getComputedStyle(thumb);
        expect(
          Number.parseFloat(thumbStyle.borderTopWidth),
          `Switch thumb ${index} borderWidth`,
        ).toBeGreaterThan(0);
        expect(thumbStyle.borderTopStyle, `Switch thumb ${index} borderStyle`).not.toBe("none");
        expect(thumbStyle.borderTopColor, `Switch thumb ${index} borderColor`).not.toBe(
          "transparent",
        );
      }
    } finally {
      await commands.emulateForcedColors(null);
    }
  });

  it("renders a visible forced-colours pressed border on CauseStat without jitter or focus overlap", async () => {
    await commands.emulateForcedColors("active");
    let host: HTMLElement;
    try {
      host = await mount(<CauseStatHarness />);
      await settle();

      const before = must(host.querySelector("button"), "before button");
      const toggle = must(
        host.querySelector<HTMLButtonElement>(
          '[data-slot="stat-strip"] button[aria-pressed="false"]',
        ),
        "unpressed CauseStat",
      );
      const alreadyPressed = must(
        host.querySelector<HTMLButtonElement>(
          '[data-slot="stat-strip"] button[aria-pressed="true"]',
        ),
        "pressed CauseStat",
      );

      const unpressedStyle = getComputedStyle(toggle);
      const hasVisibleUnpressedBorder =
        unpressedStyle.borderBottomStyle !== "none" &&
        Number.parseFloat(unpressedStyle.borderBottomWidth) > 0 &&
        unpressedStyle.borderBottomColor !== "rgba(0, 0, 0, 0)" &&
        unpressedStyle.borderBottomColor !== "transparent";
      expect(hasVisibleUnpressedBorder, "unpressed CauseStat forced-colors border").toBe(false);

      const pressedStyle = getComputedStyle(alreadyPressed);
      expect(
        Number.parseFloat(pressedStyle.borderBottomWidth),
        "pressed CauseStat borderBottomWidth",
      ).toBeGreaterThanOrEqual(2);
      expect(pressedStyle.borderBottomStyle, "pressed CauseStat borderBottomStyle").not.toBe(
        "none",
      );
      expect(pressedStyle.borderBottomColor, "pressed CauseStat borderBottomColor").not.toBe(
        "rgba(0, 0, 0, 0)",
      );
      expect(pressedStyle.borderBottomColor, "pressed CauseStat borderBottomColor").not.toBe(
        "transparent",
      );

      const heightBefore = toggle.getBoundingClientRect().height;
      await userEvent.click(toggle);
      await settle();
      expect(toggle.getAttribute("aria-pressed")).toBe("true");
      expect(toggle.getBoundingClientRect().height, "CauseStat height stability").toBe(
        heightBefore,
      );

      const toggledStyle = getComputedStyle(toggle);
      expect(
        Number.parseFloat(toggledStyle.borderBottomWidth),
        "toggled CauseStat borderBottomWidth",
      ).toBeGreaterThanOrEqual(2);
      expect(toggledStyle.borderBottomStyle, "toggled CauseStat borderBottomStyle").not.toBe(
        "none",
      );
      expect(toggledStyle.borderBottomColor, "toggled CauseStat borderBottomColor").not.toBe(
        "rgba(0, 0, 0, 0)",
      );
      expect(toggledStyle.borderBottomColor, "toggled CauseStat borderBottomColor").not.toBe(
        "transparent",
      );

      before.focus();
      await tabTo(toggle);
      expectForcedFocusOutline(toggle, "focused pressed CauseStat");
      const focusedStyle = getComputedStyle(toggle);
      const outlineOffset = Number.parseFloat(focusedStyle.outlineOffset);
      const outlineWidth = Number.parseFloat(focusedStyle.outlineWidth);
      const borderBottomWidth = Number.parseFloat(focusedStyle.borderBottomWidth);
      if (outlineOffset < 0) {
        expect(
          Math.abs(outlineOffset) - outlineWidth,
          "forced-colors focus outline inner gap past bottom border",
        ).toBeGreaterThanOrEqual(borderBottomWidth);
      }
    } finally {
      await commands.emulateForcedColors(null);
    }

    await settle();
    const normalPressed = must(
      host.querySelector<HTMLButtonElement>('[data-slot="stat-strip"] button[aria-pressed="true"]'),
      "pressed CauseStat outside forced-colors",
    );
    expect(Number.parseFloat(getComputedStyle(normalPressed).borderBottomWidth)).toBe(0);
  });
});
