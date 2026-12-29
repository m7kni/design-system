import { describe, expect, it } from "vitest";
import { commands } from "vitest/browser";

import { ListPage, type ListRow } from "@/components/blocks/list-page";
import { Meter } from "@/components/ui/meter";

import { contrastOn, ringColour } from "./contrast";
import { mount, must, runAxe, setTheme } from "./harness";

const BACKINGS = [
  ["canvas", "bg-canvas"],
  ["surface", "bg-surface"],
  ["raised", "bg-raised"],
  ["hover", "bg-hover"],
  ["selected", "bg-selected"],
  ["accent-soft", "bg-accent-soft"],
] as const;

function trackEdgeColour(track: Element): string {
  const style = getComputedStyle(track);
  if (Number.parseFloat(style.borderTopWidth) >= 1) {
    return style.borderTopColor;
  }
  return ringColour(style);
}

describe("Meter", () => {
  for (const theme of ["light", "dark"] as const) {
    it(`shows a non-colour failure cue and spoken failure text at or above failAt in ${theme}`, async () => {
      setTheme(theme);
      const host = await mount(
        <div className="bg-canvas p-4 text-ink">
          <Meter aria-label="Warning meter" value={19} max={32} failAt={20} />
          <Meter aria-label="Failing meter" value={20} max={32} failAt={20} />
        </div>,
      );

      const warn = must(host.querySelector<HTMLElement>('[aria-label="Warning meter"]'));
      const fail = must(host.querySelector<HTMLElement>('[aria-label="Failing meter"]'));

      const icon = must(fail.querySelector("svg"), "non-colour failure icon");
      expect(icon.getAttribute("aria-hidden")).toBe("true");
      const bounds = icon.getBoundingClientRect();
      expect(bounds.width).toBeGreaterThan(0);
      expect(bounds.height).toBeGreaterThan(0);
      expect(fail.getAttribute("aria-valuetext") ?? "").toMatch(/failure/i);
      expect(fail.textContent).toMatch(/failure/i);

      expect(warn.getAttribute("role")).toBe("meter");
      expect(warn.querySelector("svg")).toBeNull();
      expect(warn.getAttribute("aria-valuetext") ?? "").not.toMatch(/fail/i);
      expect(warn.textContent).not.toMatch(/fail/i);

      expect(fail.getAttribute("role")).toBe("meter");

      const results = await runAxe(host);
      expect(results.violations).toEqual([]);
    });

    it(`keeps the track edge at least 3:1 against every row backing in ${theme}`, async () => {
      setTheme(theme);
      const host = await mount(
        <div>
          {BACKINGS.map(([name, bgClass]) => (
            <div key={name} data-backing={name} className={bgClass}>
              <Meter aria-label={`Meter on ${name}`} value={12} max={32} />
            </div>
          ))}
        </div>,
      );

      for (const [name] of BACKINGS) {
        const container = must(host.querySelector<HTMLElement>(`[data-backing="${name}"]`));
        const backingBg = getComputedStyle(container).backgroundColor;
        const track = must(
          container.querySelector('[data-slot="meter"] [aria-hidden="true"]'),
          `track on ${name}`,
        );
        const edge = trackEdgeColour(track);
        expect(
          contrastOn(edge, backingBg),
          `track edge contrast on ${name} (${theme})`,
        ).toBeGreaterThanOrEqual(3);
      }
    });
  }

  it("keeps the track edge and fill distinct in forced colours", async () => {
    await commands.emulateForcedColors("active");
    try {
      expect(window.matchMedia("(forced-colors: active)").matches).toBe(true);
      const host = await mount(
        <div className="bg-canvas">
          <Meter aria-label="Warning meter" value={4} max={10} failAt={6} />
          <Meter aria-label="Failing meter" value={8} max={10} failAt={6} />
        </div>,
      );
      const backing = getComputedStyle(must(host.firstElementChild)).backgroundColor;
      for (const label of ["Warning meter", "Failing meter"]) {
        const meter = must(host.querySelector(`[aria-label="${label}"]`));
        const track = must(meter.querySelector('[data-slot="meter-track"]'));
        const fill = must(track.firstElementChild);
        const trackStyle = getComputedStyle(track);

        expect(
          Number.parseFloat(trackStyle.outlineWidth),
          `${label} track outline`,
        ).toBeGreaterThanOrEqual(1);
        expect(contrastOn(trackStyle.outlineColor, backing)).toBeGreaterThanOrEqual(3);
        expect(fill.getBoundingClientRect().width).toBeGreaterThan(0);
        expect(
          contrastOn(getComputedStyle(fill).backgroundColor, trackStyle.backgroundColor),
          `${label} fill against the track`,
        ).toBeGreaterThanOrEqual(3);
      }
    } finally {
      await commands.emulateForcedColors(null);
    }
  });

  it("exposes name, value and range in ListPage and keeps zero distinct from unavailable", async () => {
    const rows: ListRow[] = [
      {
        id: "fail-row",
        identifier: "mac-eng-0161",
        online: true,
        owner: "D. Okafor",
        status: "fail",
        outdated: 24,
        outdatedMax: 32,
        lastSeen: "2m",
      },
      {
        id: "zero-row",
        identifier: "mac-eng-0137",
        online: true,
        owner: "D. Okafor",
        status: "ok",
        outdated: 0,
        outdatedMax: 32,
        lastSeen: "1m",
      },
      {
        id: "none-row",
        identifier: "mac-fin-0041",
        online: true,
        owner: "H. Strand",
        status: "info",
        lastSeen: "3m",
      },
    ];

    for (const theme of ["light", "dark"] as const) {
      setTheme(theme);
      const host = await mount(
        <div className="bg-canvas text-ink">
          <ListPage stats={[]} rows={rows} />
        </div>,
      );

      const row = (id: string) =>
        must(
          [...host.querySelectorAll("tbody tr")].find((tr) => tr.textContent?.includes(id)),
          `row ${id}`,
        );

      const failMeter = must(
        row("mac-eng-0161").querySelector<HTMLElement>('[role="meter"]'),
        "failing row meter",
      );
      await expect.element(failMeter).toHaveAccessibleName(/outdated/i);
      expect(failMeter.getAttribute("aria-valuemin")).toBe("0");
      expect(failMeter.getAttribute("aria-valuemax")).toBe("32");
      expect(failMeter.getAttribute("aria-valuenow")).toBe("24");
      expect(failMeter.getAttribute("aria-valuetext") ?? "").toMatch(/failure/i);
      expect(failMeter.querySelector("svg")).not.toBeNull();

      const zeroMeter = must(
        row("mac-eng-0137").querySelector<HTMLElement>('[role="meter"]'),
        "zero row meter",
      );
      await expect.element(zeroMeter).toHaveAccessibleName(/outdated/i);
      expect(zeroMeter.getAttribute("aria-valuemin")).toBe("0");
      expect(zeroMeter.getAttribute("aria-valuemax")).toBe("32");
      expect(zeroMeter.getAttribute("aria-valuenow")).toBe("0");
      expect(zeroMeter.textContent).toBe("0");
      expect(zeroMeter.querySelector('[aria-hidden="true"]')).toBeNull();

      expect(row("mac-fin-0041").querySelector('[role="meter"]')).toBeNull();
      expect(row("mac-fin-0041").querySelector('[data-slot="meter"]')).toBeNull();

      const results = await runAxe(host);
      expect(results.violations).toEqual([]);
    }
  });
});
