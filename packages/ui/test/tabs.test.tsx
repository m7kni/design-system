import { describe, expect, it } from "vitest";

import { userEvent } from "vitest/browser";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { contrast, contrastOn, painted, ringColour } from "./contrast";
import { mount, must, runAxe, setTheme, settle } from "./harness";

/** The colour actually painted behind `el`: the nearest opaque ancestor background. */
function backdrop(el: Element): [number, number, number] {
  const layers: string[] = [];
  for (let node: Element | null = el; node; node = node.parentElement) {
    const bg = getComputedStyle(node).backgroundColor;
    layers.push(bg);
    if (painted(bg, "#000").join() === painted(bg, "#fff").join()) break;
  }
  return layers.reduceRight<[number, number, number]>(
    (under, layer) => painted(layer, `rgb(${under.join(",")})`),
    [255, 255, 255],
  );
}

const AA_TEXT = 4.5;

describe("Tabs inactive trigger contrast", () => {
  for (const theme of ["light", "dark"] as const) {
    for (const variant of ["default", "line"] as const) {
      it(`meets WCAG AA ${AA_TEXT}:1 against the real list background (${theme}, ${variant})`, async () => {
        setTheme(theme);
        const host = await mount(
          <Tabs defaultValue="active">
            <TabsList variant={variant}>
              <TabsTrigger value="active">Active</TabsTrigger>
              <TabsTrigger value="inactive">Inactive</TabsTrigger>
            </TabsList>
          </Tabs>,
        );
        const trigger = [...host.querySelectorAll('[data-slot="tabs-trigger"]')].find(
          (el) => el.textContent === "Inactive",
        );
        if (!trigger) throw new Error("no inactive trigger");
        expect(trigger.hasAttribute("data-active")).toBe(false);

        const under = backdrop(trigger);
        const ink = painted(getComputedStyle(trigger).color, `rgb(${under.join(",")})`);
        const ratio = contrast(ink, under);
        expect(
          ratio,
          `ink [${ink}] on [${under}] measures ${ratio.toFixed(2)}:1`,
        ).toBeGreaterThanOrEqual(AA_TEXT);
      });
    }
  }
});

describe("surface and action contrast: tabs", () => {
  for (const theme of ["light", "dark"] as const) {
    it(`separates workspace surfaces and selected tabs (${theme})`, async () => {
      setTheme(theme);
      const host = await mount(
        <main className="bg-canvas">
          <section className="bg-surface" aria-label="Filters">
            <Tabs defaultValue="all">
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="recent">Recent</TabsTrigger>
              </TabsList>
            </Tabs>
          </section>
          <section className="bg-raised" aria-label="Views">
            <Tabs defaultValue="overview">
              <TabsList variant="line">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="history">History</TabsTrigger>
              </TabsList>
            </Tabs>
          </section>
        </main>,
      );
      const canvas = getComputedStyle(must(host.querySelector("main"))).backgroundColor;
      const surface = getComputedStyle(
        must(host.querySelector('[aria-label="Filters"]')),
      ).backgroundColor;
      const raised = getComputedStyle(
        must(host.querySelector('[aria-label="Views"]')),
      ).backgroundColor;
      expect(painted(canvas)).toEqual(painted(theme === "light" ? "#fff" : "#07191c"));
      expect(painted(surface), "workspace surface must differ from canvas").not.toEqual(
        painted(canvas),
      );
      expect(painted(raised), "raised surface must differ from canvas and surface").not.toEqual(
        painted(canvas),
      );
      expect(painted(raised)).not.toEqual(painted(surface));

      const pillList = must(host.querySelector('[aria-label="Filters"] [role="tablist"]'));
      const pill = must(pillList.querySelector('[data-slot="tabs-indicator"]'));
      const line = must(host.querySelector('[aria-label="Views"] [data-slot="tabs-indicator"]'));
      const pillStyle = getComputedStyle(pill);
      expect(painted(pillStyle.backgroundColor)).toEqual(painted(raised));
      expect(
        contrastOn(ringColour(pillStyle), getComputedStyle(pillList).backgroundColor),
      ).toBeGreaterThanOrEqual(3);
      expect(contrastOn(ringColour(pillStyle), raised)).toBeGreaterThanOrEqual(3);
      expect(contrastOn(getComputedStyle(line).backgroundColor, raised)).toBeGreaterThanOrEqual(3);
    });
  }
});

function trigger(host: HTMLElement, label: string): HTMLElement {
  const el = [...host.querySelectorAll<HTMLElement>('[data-slot="tabs-trigger"]')].find(
    (t) => t.textContent === label,
  );
  if (!el) throw new Error(`no trigger labelled ${label}`);
  return el;
}

// Base UI sets data-orientation on every tabs part and never data-horizontal
// or data-vertical, so the styles must key on data-orientation. No test here
// passes a data-horizontal shim: a consumer must not need one.
describe("Tabs orientation and active indicator", () => {
  it("stacks the list above the panel and sizes the list when horizontal", async () => {
    const host = await mount(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Panel A</TabsContent>
      </Tabs>,
    );
    const root = must(host.querySelector<HTMLElement>('[data-slot="tabs"]'), "tabs root");
    const list = must(host.querySelector<HTMLElement>('[data-slot="tabs-list"]'), "tabs list");
    const panel = must(
      host.querySelector<HTMLElement>('[data-slot="tabs-content"]'),
      "tabs content",
    );
    expect(root.hasAttribute("data-horizontal")).toBe(false);
    expect(root.getAttribute("data-orientation")).toBe("horizontal");
    expect(getComputedStyle(root).flexDirection).toBe("column");
    expect(getComputedStyle(list).height).toBe("36px");
    expect(panel.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      list.getBoundingClientRect().bottom,
    );
    expect(panel.getBoundingClientRect().width).toBeGreaterThan(0);
  });

  it("lays the list beside the panel and stacks triggers when vertical", async () => {
    const host = await mount(
      <Tabs defaultValue="a" orientation="vertical">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Panel A</TabsContent>
      </Tabs>,
    );
    const root = must(host.querySelector<HTMLElement>('[data-slot="tabs"]'), "tabs root");
    const list = must(host.querySelector<HTMLElement>('[data-slot="tabs-list"]'), "tabs list");
    expect(getComputedStyle(root).flexDirection).toBe("row");
    expect(getComputedStyle(list).flexDirection).toBe("column");
    // The Chromium bundled with Playwright 1.65 reports the start-aligned keyword as
    // "flow-start" where 1.63 reported "flex-start"; both mean the same packing in a flex container.
    expect(getComputedStyle(trigger(host, "A")).justifyContent).toMatch(/^(flex|flow)-start$/);
    // Layout check independent of keyword spelling: the label sits at the trigger's left edge.
    const a = trigger(host, "A");
    const range = document.createRange();
    range.selectNodeContents(a);
    expect(range.getBoundingClientRect().left - a.getBoundingClientRect().left).toBeLessThan(12);
  });

  for (const orientation of ["horizontal", "vertical"] as const) {
    it(`shows the line variant's active indicator only on the active trigger (${orientation})`, async () => {
      const host = await mount(
        <Tabs defaultValue="a" orientation={orientation}>
          <TabsList variant="line">
            <TabsTrigger value="a">A</TabsTrigger>
            <TabsTrigger value="b">B</TabsTrigger>
          </TabsList>
        </Tabs>,
      );
      const indicator = must(host.querySelector('[data-slot="tabs-indicator"]'));
      const a = trigger(host, "A");
      const b = trigger(host, "B");
      const checkPosition = (tab: HTMLElement, inactive: HTMLElement) => {
        const mark = indicator.getBoundingClientRect();
        const current = tab.getBoundingClientRect();
        const other = inactive.getBoundingClientRect();
        expect(getComputedStyle(indicator).opacity).toBe("1");
        expect(tab.getAttribute("aria-selected")).toBe("true");
        expect(inactive.getAttribute("aria-selected")).toBe("false");
        if (orientation === "horizontal") {
          expect(mark.height).toBe(2);
          expect(mark.left).toBeCloseTo(current.left, 0);
          expect(mark.width).toBeCloseTo(current.width, 0);
          expect(mark.bottom).toBeCloseTo(current.bottom, 0);
          expect(mark.left >= other.right || mark.right <= other.left).toBe(true);
        } else {
          expect(mark.width).toBe(2);
          expect(mark.top).toBeCloseTo(current.top, 0);
          expect(mark.height).toBeCloseTo(current.height, 0);
          expect(mark.right).toBeCloseTo(current.right, 0);
          expect(mark.top >= other.bottom || mark.bottom <= other.top).toBe(true);
        }
      };
      // Text can resize before any user action. Only a switch should glide.
      await document.fonts.ready;
      a.style.fontSize = "24px";
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      checkPosition(a, b);
      a.focus();
      await userEvent.keyboard(
        orientation === "horizontal" ? "{ArrowRight}{Enter}" : "{ArrowDown}{Enter}",
      );
      await settle(220);
      checkPosition(b, a);
      expect(document.activeElement).toBe(b);
    });
  }
});

describe("TabsContent id", () => {
  it("points the active trigger's aria-controls at a supplied panel id", async () => {
    const host = await mount(
      <Tabs defaultValue="people">
        <TabsList aria-label="Sections">
          <TabsTrigger value="people">People</TabsTrigger>
          <TabsTrigger value="roles">Roles</TabsTrigger>
        </TabsList>
        <TabsContent value="people" id="panel-people">
          People panel
        </TabsContent>
        <TabsContent value="roles" id="panel-roles">
          Roles panel
        </TabsContent>
      </Tabs>,
    );
    const people = trigger(host, "People");
    expect(people.getAttribute("aria-controls")).toBe("panel-people");
    const panel = document.getElementById("panel-people");
    expect(panel?.getAttribute("role")).toBe("tabpanel");
    expect(panel?.getAttribute("aria-labelledby")).toBe(people.id);
    // An unmounted panel's trigger must not reference a missing element.
    const roles = trigger(host, "Roles");
    const rolesControls = roles.getAttribute("aria-controls");
    if (rolesControls !== null) expect(document.getElementById(rolesControls)).not.toBeNull();

    await userEvent.click(roles);
    await settle();
    expect(trigger(host, "Roles").getAttribute("aria-controls")).toBe("panel-roles");
    expect(document.getElementById("panel-roles")?.getAttribute("role")).toBe("tabpanel");

    const results = await runAxe(host);
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });

  it("drops aria-controls once a panel without keepMounted unmounts", async () => {
    const host = await mount(
      <Tabs defaultValue="a">
        <TabsList aria-label="Sections">
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a" id="gone-a">
          Panel A
        </TabsContent>
        <TabsContent value="b" id="gone-b">
          Panel B
        </TabsContent>
      </Tabs>,
    );
    expect(trigger(host, "A").getAttribute("aria-controls")).toBe("gone-a");
    await userEvent.click(trigger(host, "B"));
    await settle();
    expect(document.getElementById("gone-a")).toBeNull();
    expect(trigger(host, "A").hasAttribute("aria-controls")).toBe(false);
    expect(trigger(host, "B").getAttribute("aria-controls")).toBe("gone-b");
  });

  it("keeps generated wiring when no id is supplied", async () => {
    const host = await mount(
      <Tabs defaultValue="a">
        <TabsList aria-label="Sections">
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Panel A</TabsContent>
      </Tabs>,
    );
    const controls = must(trigger(host, "A").getAttribute("aria-controls"), "aria-controls");
    expect(document.getElementById(controls)?.getAttribute("role")).toBe("tabpanel");
  });

  it("honours a supplied id on a keepMounted hidden panel", async () => {
    const host = await mount(
      <Tabs defaultValue="a">
        <TabsList aria-label="Sections">
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a" id="kept-a">
          Panel A
        </TabsContent>
        <TabsContent value="b" id="kept-b" keepMounted>
          Panel B
        </TabsContent>
      </Tabs>,
    );
    expect(trigger(host, "B").getAttribute("aria-controls")).toBe("kept-b");
    expect(document.getElementById("kept-b")?.hidden).toBe(true);
  });
});
