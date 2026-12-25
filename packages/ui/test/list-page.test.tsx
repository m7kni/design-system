import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { BulkActionBar } from "@/components/blocks/app-shell";
import { FactStrip } from "@/components/blocks/fact-strip";
import { ListPage, type ListRow, StatStrip } from "@/components/blocks/list-page";
import { FactCell } from "@/components/ui/fact-cell";
import { StatusWord } from "@/components/ui/status-word";

import { interact, mount, must, runAxe, setTheme } from "./harness";

const base = { online: true, owner: "D. Okafor", outdated: 2, outdatedMax: 32, lastSeen: "2m" };
const rows: ListRow[] = [
  {
    ...base,
    id: "a",
    identifier: "mac-eng-0161",
    status: "fail",
    facts: {
      filevault: { value: "Off", status: "fail" },
      packages: { value: "24", status: "warn" },
    },
  },
  {
    ...base,
    id: "b",
    identifier: "mac-sup-0052",
    status: "warn",
    facts: { filevault: { value: "On" }, packages: { value: "8" } },
  },
  {
    ...base,
    id: "c",
    identifier: "mac-eng-0137",
    status: "ok",
    facts: { filevault: { value: "On" }, packages: { value: "0" } },
  },
];
const factColumns = [
  { key: "filevault", label: "FileVault" },
  { key: "packages", label: "Outdated", align: "right" as const },
];
const cause = {
  status: "fail" as const,
  cause: "FileVault off",
  summary: "1 device. Since Tue 16:48",
};

function rowOf(host: HTMLElement, text: string) {
  const row = [...host.querySelectorAll("tbody tr")].find((r) => r.textContent?.includes(text));
  if (!row) throw new Error(`no row for ${text}`);
  return row as HTMLElement;
}

describe("wrapping strips", () => {
  const cells = ["Devices", "Groups", "Packages"].map((label) => ({ label, value: "8" }));
  for (const [name, strip] of [
    ["statistics", <StatStrip key="stats" stats={cells} />],
    ["facts", <FactStrip key="facts" facts={cells} />],
  ] as const) {
    it(`fills the last row of ${name} without exposing the divider background`, async () => {
      const host = await mount(<div style={{ width: "31rem" }}>{strip}</div>);
      const row = must(host.querySelector("[data-slot]"));
      const [first, second, last] = [...row.children].map((cell) => cell.getBoundingClientRect());
      expect(must(first).top).toBe(must(second).top);
      expect(must(last).top).toBeGreaterThan(must(first).top);
      expect(must(last).width).toBeCloseTo(row.getBoundingClientRect().width, 0);
    });
  }
});

describe("StatStrip", () => {
  it("reports presses on a cause cell and reflects the caller's pressed state", async () => {
    const presses: boolean[] = [];
    const host = await mount(
      <StatStrip
        stats={[
          { ...cause, pressed: false, onPressedChange: (next) => presses.push(next) },
          {
            ...cause,
            cause: "Not checking in",
            pressed: true,
            onPressedChange: (next) => presses.push(next),
          },
        ]}
      />,
    );
    const buttons = [...host.querySelectorAll("button")];
    const off = must(buttons[0], "first cause button");
    const on = must(buttons[1], "second cause button");
    expect([off, on].map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "true"]);
    off.focus();
    await userEvent.keyboard("{Enter}");
    await interact(() => on.click());
    expect(presses).toEqual([true, false]);
    expect(off.textContent).toContain("Failure");
  });

  it("renders a cause cell with a destination as a link and keeps figure cells", async () => {
    const host = await mount(
      <StatStrip
        stats={[
          { ...cause, href: "#filevault" },
          { label: "Devices", value: "148" },
        ]}
      />,
    );
    expect(host.querySelector('a[href="#filevault"]')?.textContent).toContain("FileVault off");
    expect(host.textContent).toContain("148");
    expect(host.querySelector("button")).toBeNull();
  });
});

function ControlledSelectionHarness({
  rows: harnessRows,
  matchesSegment,
}: {
  rows: ListRow[];
  matchesSegment: (row: ListRow, segment: string) => boolean;
}) {
  const [selected, setSelected] = React.useState<Set<string>>(() => new Set(["b"]));
  return (
    <ListPage
      stats={[]}
      rows={harnessRows}
      factColumns={factColumns}
      matchesSegment={matchesSegment}
      selected={selected}
      onSelectedChange={setSelected}
      plan={{
        heading: "If you run brew upgrade now",
        lines: {
          a: { text: "14:24, 24 packages", applies: true },
          b: { text: "Left out, disk 96% full", applies: false },
          c: { text: "14:25, 4 packages", applies: true },
        },
      }}
    />
  );
}

describe("ListPage", () => {
  it("keeps selection outside the current search when checking or clearing visible rows", async () => {
    const host = await mount(<ListPage stats={[]} rows={rows} />);
    const rowCheckbox = (id: string) =>
      must(rowOf(host, id).querySelector<HTMLElement>('[role="checkbox"]'));
    const all = must(host.querySelector<HTMLElement>('thead [role="checkbox"]'));
    const search = must(host.querySelector<HTMLInputElement>('[data-slot="input"]'));
    await userEvent.click(rowCheckbox("0161"));
    await userEvent.fill(search, "0052");
    expect(host.querySelector("tbody")?.textContent).not.toContain("0161");
    await userEvent.click(all);
    expect(rowCheckbox("0052").getAttribute("aria-checked")).toBe("true");
    await userEvent.fill(search, "");
    expect(rowCheckbox("0161").getAttribute("aria-checked")).toBe("true");
    expect(all.getAttribute("aria-checked")).toBe("mixed");
    await userEvent.fill(search, "0052");
    await userEvent.click(all);
    await userEvent.fill(search, "");
    expect(rowCheckbox("0052").getAttribute("aria-checked")).toBe("false");
    expect(rowCheckbox("0161").getAttribute("aria-checked")).toBe("true");
  });

  it("marks every failed fact in words, not only the worst", async () => {
    const host = await mount(<ListPage stats={[]} rows={rows} factColumns={factColumns} />);
    const failed = [
      ...rowOf(host, "0161").querySelectorAll('[data-slot="fact-cell"][data-status]'),
    ];
    expect(failed.map((c) => c.textContent)).toEqual(["Failure Off", "Warning 24"]);
    expect(rowOf(host, "0137").querySelector('[data-slot="fact-cell"][data-status]')).toBeNull();
    expect(host.querySelector("thead")?.textContent).toContain("FileVault");
  });

  it("shrinks only rows with nothing wrong, and only when asked", async () => {
    const dense = await mount(<ListPage stats={[]} rows={rows} quietRows />);
    const height = (host: HTMLElement, id: string) =>
      Math.round(rowOf(host, id).getBoundingClientRect().height);
    expect(height(dense, "0137")).toBeLessThanOrEqual(29);
    expect(height(dense, "0161")).toBeGreaterThanOrEqual(36);
    const facts = await mount(
      <ListPage stats={[]} rows={rows} factColumns={factColumns} quietRows />,
    );
    expect(height(facts, "0161")).toBeLessThanOrEqual(37);
    const plain = await mount(<ListPage stats={[]} rows={rows} />);
    expect(height(plain, "0137")).toBeGreaterThanOrEqual(36);
  });

  it("plans only the selected rows and names the ones left out", async () => {
    const host = await mount(
      <ListPage
        stats={[]}
        rows={rows}
        selected={new Set(["a", "b"])}
        plan={{
          heading: "If you run brew upgrade now",
          lines: {
            a: { text: "14:24, 24 packages", applies: true },
            b: { text: "Left out, disk 96% full", applies: false },
            c: { text: "14:25, 4 packages", applies: true },
          },
        }}
      />,
    );
    const plan = (id: string) => rowOf(host, id).querySelector('[data-slot="plan-cell"]');
    expect(host.querySelector("thead")?.textContent).toContain("If you run brew upgrade now");
    expect(plan("0161")?.textContent).toContain("14:24, 24 packages");
    expect(plan("0052")?.textContent).toContain("Left out, disk 96% full");
    expect(plan("0161")?.hasAttribute("data-applies")).toBe(true);
    expect(plan("0052")?.hasAttribute("data-applies")).toBe(false);
    expect(plan("0137")?.textContent).toBe("");
  });

  it("leaves the count blank when a row reports none", async () => {
    const host = await mount(
      <ListPage
        stats={[]}
        rows={[
          { id: "d", identifier: "mac-fin-0041", online: true, owner: "H. Strand", status: "info" },
        ]}
      />,
    );
    expect(host.querySelector('[data-slot="meter"]')).toBeNull();
  });

  for (const theme of ["light", "dark"] as const) {
    it(`has no axe violations with facts, quiet rows and a plan in ${theme}`, async () => {
      setTheme(theme);
      const host = await mount(
        <div className="bg-canvas text-ink">
          <ListPage
            stats={[{ ...cause, pressed: true, onPressedChange: () => {} }]}
            rows={rows}
            factColumns={factColumns}
            quietRows
            selected={new Set(["a", "b", "c"])}
            plan={{
              heading: "If you quarantine now",
              lines: {
                a: { text: "Held from now", applies: true },
                b: { text: "Left out, no agent", applies: false },
              },
            }}
          />
        </div>,
      );
      const results = await runAxe(host, ["color-contrast", "button-name", "aria-allowed-attr"]);
      expect(results.violations).toEqual([]);
      expect(results.passes.map((r) => r.id)).toContain("color-contrast");
    });
  }

  it("skips matchesSegment and unaffected row work when toggling selection", async () => {
    let unaffectedRowReads = 0;
    const rowA = must(rows[0], "row a");
    const rowB = must(rows[1], "row b");
    const rowC = must(rows[2], "row c");
    const probeRows: ListRow[] = [
      rowA,
      {
        ...rowB,
        get owner() {
          unaffectedRowReads++;
          return rowB.owner;
        },
        get facts() {
          unaffectedRowReads++;
          return rowB.facts;
        },
      },
      rowC,
    ];
    const matchesSegment = vi.fn(
      (row: ListRow, segment: string) =>
        segment !== "Issues" || row.status === "warn" || row.status === "fail",
    );

    const host = await mount(
      <ControlledSelectionHarness rows={probeRows} matchesSegment={matchesSegment} />,
    );
    const issuesTab = must(
      [...host.querySelectorAll<HTMLElement>('[role="tab"]')].find(
        (tab) => tab.textContent === "Issues",
      ),
      "Issues tab",
    );
    const search = must(host.querySelector<HTMLInputElement>('[data-slot="input"]'));
    await userEvent.click(issuesTab);
    await userEvent.fill(search, "mac-");

    matchesSegment.mockClear();
    unaffectedRowReads = 0;

    const firstCheckbox = must(rowOf(host, "0161").querySelector<HTMLElement>('[role="checkbox"]'));
    await userEvent.click(firstCheckbox);

    expect(firstCheckbox.getAttribute("aria-checked")).toBe("true");
    expect(rowOf(host, "0161").querySelector('[data-slot="plan-cell"]')?.textContent).toContain(
      "14:24, 24 packages",
    );
    expect(matchesSegment).not.toHaveBeenCalled();
    expect(unaffectedRowReads).toBe(0);
  });

  it("keeps the same table element when switching between non-empty segments", async () => {
    const host = await mount(<ListPage stats={[]} rows={rows} />);
    const table = must(host.querySelector("table"), "initial table");
    const tabs = [...host.querySelectorAll<HTMLElement>('[role="tab"]')];
    const allTab = must(
      tabs.find((tab) => tab.textContent === "All"),
      "All tab",
    );
    const issuesTab = must(
      tabs.find((tab) => tab.textContent === "Issues"),
      "Issues tab",
    );

    await userEvent.click(issuesTab);
    expect(host.querySelector("tbody")?.textContent).not.toContain("0137");
    expect(host.querySelector("tbody")?.textContent).toContain("0161");
    expect(host.querySelector("table")).toBe(table);
    expect(document.activeElement).toBe(issuesTab);

    const panel = must(host.querySelector('[role="tabpanel"]'), "active tabpanel");
    expect(issuesTab.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.getAttribute("aria-labelledby")).toBe(issuesTab.id);

    await userEvent.click(allTab);
    expect(host.querySelector("tbody")?.textContent).toContain("0137");
    expect(host.querySelector("table")).toBe(table);

    const results = await runAxe(host);
    expect(results.violations).toEqual([]);
  });

  it("restores search focus when clearing filters from an empty segment match", async () => {
    const host = await mount(<ListPage stats={[]} rows={rows} />);
    const search = must(host.querySelector<HTMLInputElement>('[data-slot="input"]'));
    await userEvent.fill(search, "no-such-host");
    const clear = must(
      [...host.querySelectorAll("button")].find((button) =>
        button.textContent?.includes("Clear filters"),
      ),
      "Clear filters button",
    );
    await userEvent.click(clear);
    expect(document.activeElement).toBe(search);
    expect(host.querySelector("tbody")?.textContent).toContain("0137");
  });
});

describe("BulkActionBar", () => {
  it("states what is safe beside the consequence", async () => {
    const host = await mount(
      <BulkActionBar
        count="2 selected"
        consequence="Upgrades 24 packages on 1 device."
        safe="Nothing is uninstalled."
      />,
    );
    expect(host.textContent).toContain("Nothing is uninstalled.");
  });
});

describe("quiet status", () => {
  it("mutes OK and never a failure", async () => {
    const host = await mount(
      <>
        <StatusWord status="ok" quiet />
        <StatusWord status="ok" />
        <StatusWord status="fail" quiet />
        <StatusWord status="fail" />
      </>,
    );
    const colour = [...host.querySelectorAll('[data-slot="status-word"] > span:first-child')].map(
      (el) => getComputedStyle(el).color,
    );
    expect(colour[0]).not.toBe(colour[1]);
    expect(colour[2]).toBe(colour[3]);
    expect(host.textContent).toContain("Success");
  });
});

describe("FactCell", () => {
  it("leaves a normal value unmarked", async () => {
    const host = await mount(<FactCell>26.5</FactCell>);
    expect(host.textContent).toBe("26.5");
  });
});
