import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { interact, mount, must, runAxe, setTheme, settle } from "./harness";

const COLUMNS = Array.from({ length: 14 }, (_, i) => `Column ${i + 1}`);

function WideTable({ width }: { width: number }) {
  return (
    <div data-testid="frame" style={{ width }}>
      <Table>
        <TableHeader>
          <TableRow>
            {COLUMNS.map((c) => (
              <TableHead key={c}>{c}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {[1, 2, 3].map((r) => (
            <TableRow key={r}>
              {COLUMNS.map((c) => (
                <TableCell key={c}>
                  host-{r}.example.internal {c}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function container(host: HTMLElement) {
  const el = host.querySelector<HTMLElement>('[data-slot="table-container"]');
  if (!el) throw new Error("table container not rendered");
  return el;
}

function edgeCues(el: HTMLElement) {
  const frame = must(el.parentElement, "scroll frame");
  return (["::before", "::after"] as const).map((pseudo) => {
    const style = getComputedStyle(frame, pseudo);
    return (
      style.content !== "none" &&
      style.display !== "none" &&
      style.backgroundImage.startsWith("linear-gradient(") &&
      Number.parseFloat(style.width) > 0 &&
      Number.parseFloat(style.height) > 0 &&
      style.pointerEvents === "none" &&
      (pseudo === "::before" ? style.left : style.right) === "0px"
    );
  });
}

const PROSE = "Move this device to the replacement group before the next scheduled sync";

function expectProseToWrap(cell: HTMLElement) {
  const text = must(cell.firstChild, "cell text");
  const bounds = cell.getBoundingClientRect();
  const range = document.createRange();
  const lineTops = new Set<number>();
  let offset = 0;
  for (const word of PROSE.split(" ")) {
    range.setStart(text, offset);
    range.setEnd(text, offset + word.length);
    const rects = Array.from(range.getClientRects());
    expect(rects, `keep ${word} on one line`).toHaveLength(1);
    const rect = must(rects[0]);
    expect(rect.left).toBeGreaterThanOrEqual(bounds.left);
    expect(rect.right).toBeLessThanOrEqual(bounds.right);
    lineTops.add(rect.top);
    offset += word.length + 1;
  }
  expect(lineTops.size, "prose should occupy more than one line").toBeGreaterThan(1);
}

describe("Table scroll container", () => {
  it("passes axe scrollable-region-focusable when the table overflows", async () => {
    const host = await mount(<WideTable width={320} />);
    await settle();
    const el = container(host);
    // Guard against a vacuous pass: the region must really overflow.
    expect(el.scrollWidth).toBeGreaterThan(el.clientWidth);

    const results = await runAxe(host, ["scrollable-region-focusable"]);
    expect(results.violations).toEqual([]);
    expect(results.passes.map((r) => r.id)).toContain("scrollable-region-focusable");
  });

  it("is reachable with Tab and scrolls with the arrow keys", async () => {
    const before = document.createElement("button");
    before.textContent = "before";
    document.body.prepend(before);
    try {
      const host = await mount(<WideTable width={320} />);
      await settle();
      const el = container(host);
      before.focus();
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(el);
      await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
      await settle(200);
      expect(el.scrollLeft).toBeGreaterThan(0);
    } finally {
      before.remove();
    }
  });

  it("adds no tab stop while the table fits", async () => {
    const host = await mount(<WideTable width={4000} />);
    await settle();
    const el = container(host);
    expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth);
    expect(el.hasAttribute("tabindex")).toBe(false);
  });

  it("becomes focusable when a resize makes it overflow", async () => {
    const host = await mount(<WideTable width={4000} />);
    await settle();
    const el = container(host);
    expect(el.hasAttribute("tabindex")).toBe(false);
    const frame = must(host.querySelector<HTMLElement>('[data-testid="frame"]'), "table frame");
    await interact(() => {
      frame.style.width = "320px";
    });
    await settle(100);
    expect(el.tabIndex).toBe(0);
    const results = await runAxe(host, ["scrollable-region-focusable"]);
    expect(results.violations).toEqual([]);
  });
});

describe("Table overflow and wrapping", () => {
  for (const theme of ["light", "dark"] as const) {
    it(`shows cues only for hidden horizontal content in ${theme}`, async () => {
      setTheme(theme);
      const host = await mount(<WideTable width={320} />);
      const el = container(host);
      const max = el.scrollWidth - el.clientWidth;
      expect(max).toBeGreaterThan(el.clientWidth);
      expect(el.scrollLeft).toBe(0);
      await expect
        .poll(() => edgeCues(el), { message: "right cue at the start" })
        .toEqual([false, true]);

      el.scrollLeft = max / 2;
      await expect.poll(() => edgeCues(el)).toEqual([true, true]);
      el.scrollLeft = max;
      await expect.poll(() => edgeCues(el)).toEqual([true, false]);

      const frame = must(host.querySelector<HTMLElement>('[data-testid="frame"]'), "table frame");
      frame.style.width = "4000px";
      await expect.poll(() => el.scrollWidth - el.clientWidth).toBe(0);
      await expect.poll(() => edgeCues(el)).toEqual([false, false]);
      expect(el.hasAttribute("tabindex")).toBe(false);
      frame.style.width = "320px";
      await expect.poll(() => edgeCues(el)).toEqual([false, true]);
      expect(el.tabIndex).toBe(0);
    });

    it(`updates cues when cell content changes without resizing the table in ${theme}`, async () => {
      setTheme(theme);
      const host = await mount(
        <div style={{ width: 320 }}>
          <Table style={{ tableLayout: "fixed" }}>
            <TableBody>
              <TableRow>
                <TableCell>
                  <span data-testid="content" style={{ display: "block", width: 80 }}>
                    Details
                  </span>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>,
      );
      const el = container(host);
      const table = must(host.querySelector("table"));
      const content = must(host.querySelector<HTMLElement>('[data-testid="content"]'));
      const width = table.getBoundingClientRect().width;
      expect(el.scrollWidth).toBe(el.clientWidth);
      expect(edgeCues(el)).toEqual([false, false]);

      content.style.width = "640px";
      expect(table.getBoundingClientRect().width).toBe(width);
      expect(el.scrollWidth).toBeGreaterThan(el.clientWidth);
      await expect
        .poll(() => edgeCues(el), { message: "right cue after content grows" })
        .toEqual([false, true]);
      expect(el.tabIndex).toBe(0);

      el.scrollLeft = el.scrollWidth - el.clientWidth;
      await expect.poll(() => edgeCues(el)).toEqual([true, false]);
      content.style.width = "80px";
      await expect.poll(() => edgeCues(el)).toEqual([false, false]);
      expect(el.scrollWidth).toBe(el.clientWidth);
      expect(el.hasAttribute("tabindex")).toBe(false);
    });

    it(`shows right-to-left cues only for hidden horizontal content in ${theme}`, async () => {
      setTheme(theme);
      const host = await mount(
        <div dir="rtl">
          <WideTable width={320} />
        </div>,
      );
      const el = container(host);
      const max = el.scrollWidth - el.clientWidth;
      expect(max).toBeGreaterThan(el.clientWidth);
      expect(el.scrollLeft).toBe(0);
      await expect
        .poll(() => edgeCues(el), { message: "left cue at the RTL start" })
        .toEqual([true, false]);

      el.scrollLeft = -max / 2;
      await expect.poll(() => edgeCues(el)).toEqual([true, true]);
      el.scrollLeft = -max;
      await expect.poll(() => edgeCues(el)).toEqual([false, true]);
    });

    it.each(["merged cell", "prose cell"] as const)(`wraps a %s in ${theme}`, async (kind) => {
      setTheme(theme);
      const merged = kind === "merged cell";
      const host = await mount(
        <div style={{ width: 240 }}>
          <Table>
            <TableBody>
              <TableRow>
                <TableCell
                  colSpan={merged ? 2 : undefined}
                  data-wrap={merged ? undefined : ""}
                  data-testid="prose"
                >
                  {PROSE}
                </TableCell>
                {!merged && <TableCell>Value</TableCell>}
              </TableRow>
              <TableRow>
                <TableCell colSpan={1} data-testid="compact">
                  Compact cell
                </TableCell>
                <TableCell>Value</TableCell>
              </TableRow>
              <TableRow>
                <TableCell colSpan={2} className="whitespace-nowrap" data-testid="override">
                  Keep together
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>,
      );
      const el = container(host);
      expectProseToWrap(must(host.querySelector<HTMLElement>('[data-testid="prose"]')));
      expect(el.scrollWidth).toBe(el.clientWidth);
      for (const id of ["compact", "override"]) {
        const cell = must(host.querySelector(`[data-testid="${id}"]`));
        expect(getComputedStyle(cell).whiteSpace).toBe("nowrap");
      }
    });
  }

  it("coalesces multiple scroll events and mutations within one frame into at most one measurement pass", async () => {
    const subHost = document.createElement("div");
    document.body.append(subHost);
    const root = createRoot(subHost);
    try {
      flushSync(() =>
        root.render(
          <div style={{ width: 320 }}>
            <Table style={{ tableLayout: "fixed" }}>
              <TableBody>
                <TableRow>
                  <TableCell>
                    <span data-testid="content" style={{ display: "block", width: 640 }}>
                      Details
                    </span>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>,
        ),
      );
      await settle();
      const el = container(subHost);
      const max = el.scrollWidth - el.clientWidth;
      expect(max).toBeGreaterThan(0);

      const nextFrame = () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );

      const scrollWidthSpy = vi.spyOn(el, "scrollWidth", "get");

      // Multiple scroll events within one frame run at most one measurement pass.
      el.scrollLeft = max / 2;
      for (let i = 0; i < 5; i++) {
        el.dispatchEvent(new Event("scroll"));
      }
      await nextFrame();
      expect(scrollWidthSpy).toHaveBeenCalledTimes(1);
      await expect.poll(() => edgeCues(el)).toEqual([true, true]);

      // Multiple MutationObserver deliveries within one frame run at most one measurement pass.
      scrollWidthSpy.mockClear();
      const row = must(subHost.querySelector("tbody tr"));
      const content = must(subHost.querySelector<HTMLElement>('[data-testid="content"]'));
      row.setAttribute("data-state", "selected");
      await Promise.resolve();
      row.setAttribute("aria-selected", "true");
      await Promise.resolve();
      content.style.width = "80px";
      await Promise.resolve();
      await nextFrame();
      expect(scrollWidthSpy).toHaveBeenCalledTimes(1);
      await expect.poll(() => edgeCues(el)).toEqual([false, false]);

      // Unmounting cancels any pending measurement frame.
      scrollWidthSpy.mockClear();
      content.style.width = "640px";
      await Promise.resolve();
      root.unmount();
      await nextFrame();
      expect(scrollWidthSpy).toHaveBeenCalledTimes(0);
    } finally {
      root.unmount();
      subHost.remove();
    }
  });
});

describe("Table row rules", () => {
  for (const theme of ["light", "dark"] as const) {
    it(`uses the hairline colour, not the text colour, in ${theme}`, async () => {
      setTheme(theme);
      const host = await mount(
        <>
          <WideTable width={800} />
          <hr data-testid="hairline" style={{ borderColor: "var(--color-border-default)" }} />
        </>,
      );
      const hairline = getComputedStyle(
        must(host.querySelector('[data-testid="hairline"]'), "hairline"),
      ).borderTopColor;
      for (const row of host.querySelectorAll<HTMLElement>("thead tr, tbody tr:first-child")) {
        expect(getComputedStyle(row).borderBottomColor).toBe(hairline);
      }
    });
  }
});
