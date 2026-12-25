import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { commands, userEvent } from "vitest/browser";

import { FactStrip } from "@/components/blocks/fact-strip";
import { ListPage, type ListRow } from "@/components/blocks/list-page";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableGroupRow } from "@/components/ui/table-group-row";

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

function expectForcedFocusOutline(element: Element, label: string) {
  expect(document.activeElement, `${label} is focused`).toBe(element);
  expect(element.matches(":focus-visible"), `${label} matches :focus-visible`).toBe(true);
  const style = getComputedStyle(element);
  expect(style.outlineStyle, `${label} outlineStyle`).toBe("solid");
  expect(Number.parseFloat(style.outlineWidth), `${label} outlineWidth`).toBeGreaterThanOrEqual(2);
  expect(style.outlineColor, `${label} outlineColor`).not.toBe("rgba(0, 0, 0, 0)");
  expect(style.outlineColor, `${label} outlineColor`).not.toBe("transparent");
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
});
