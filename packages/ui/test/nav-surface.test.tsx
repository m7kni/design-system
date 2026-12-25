import type { ReactNode } from "react";
import { expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { AppShell } from "@/components/blocks/app-shell";
import { DetailPage } from "@/components/blocks/detail-page";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusWord } from "@/components/ui/status-word";
import { mount, must, runAxe, setTheme } from "./harness";

function swatches() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = must(canvas.getContext("2d", { willReadFrequently: true }));
  return (...colours: string[]) => {
    ctx.clearRect(0, 0, 1, 1);
    for (const colour of colours) {
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, 1, 1);
    }
    return Array.from(ctx.getImageData(0, 0, 1, 1).data);
  };
}

function luminance(rgba: number[]) {
  const [r = 0, g = 0, b = 0] = rgba.map((value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: number[], b: number[]) {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

function NavigationContent() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-ink">Record</p>
      <p className="text-ink-muted">Last checked</p>
      <a href="#history">History</a>
      <a href="#sources" className="text-primary">
        Sources
      </a>
      <Button variant="link">Show notes</Button>
      <Button variant="outline">Export</Button>
      <Button variant="ghost">Refresh</Button>
      <StatusWord status="info" label="Not evaluated" note="No result" />
      <StatusWord status="retired" />
    </div>
  );
}

async function mountNavigation(
  region: "detail header" | "sidebar footer",
  content: ReactNode,
  workspace?: ReactNode,
) {
  const host = await mount(
    region === "detail header" ? (
      <DetailPage header={content}>{workspace}</DetailPage>
    ) : (
      <div style={{ width: 960 }}>
        <AppShell
          productName="Example"
          nav={[{ label: "Work", href: "#work", active: true }]}
          sidebarFooter={content}
        >
          {workspace}
        </AppShell>
      </div>
    ),
  );
  const nav = must(
    host.querySelector(region === "detail header" ? '[data-slot="detail-page-header"]' : "aside"),
  );
  const scope =
    region === "detail header"
      ? nav
      : must(nav.querySelector('[data-slot="app-shell-sidebar-footer"]'));
  return { host, nav, scope };
}

for (const theme of ["light", "dark"] as const) {
  for (const region of ["detail header", "sidebar footer"] as const) {
    it(`keeps opaque picker ink readable in the ${region} (${theme})`, async () => {
      setTheme(theme);
      const { scope } = await mountNavigation(
        region,
        <div className="grid gap-2">
          <Select>
            <SelectTrigger aria-label="Version">
              <SelectValue placeholder="Choose a version" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="stable">Stable</SelectItem>
            </SelectContent>
          </Select>
          <NativeSelect aria-label="Sort order">
            <NativeSelectOption value="recent">Most recent</NativeSelectOption>
          </NativeSelect>
        </div>,
      );
      const trigger = must(scope.querySelector('[data-slot="select-trigger"]'));
      const placeholder = must(trigger.querySelector('[data-slot="select-value"]'));
      const native = must(scope.querySelector("select"));
      expect(placeholder.textContent).toBe("Choose a version");
      expect(native.value).toBe("recent");

      const paint = swatches();
      for (const [part, control, floor, message] of [
        [placeholder, trigger, 4.5, "Select placeholder contrast"],
        [must(trigger.querySelector("svg")), trigger, 3, "Select caret contrast"],
        [native, native, 4.5, "NativeSelect value contrast"],
        [
          must(native.parentElement?.querySelector("svg")),
          native,
          3,
          "NativeSelect sibling caret contrast",
        ],
      ] as const) {
        const fill = getComputedStyle(control).backgroundColor;
        const ink = getComputedStyle(part).color;
        expect(part.checkVisibility()).toBe(true);
        expect(paint(fill)[3], "picker fill is opaque").toBe(255);
        expect.soft(contrast(paint(fill, ink), paint(fill)), message).toBeGreaterThanOrEqual(floor);
      }
    });

    it(`keeps navigation ink and controls readable in the ${region} (${theme})`, async () => {
      setTheme(theme);
      const { host, nav, scope } = await mountNavigation(
        region,
        <NavigationContent />,
        <div data-test-workspace className="bg-canvas">
          <NavigationContent />
        </div>,
      );
      const backing = getComputedStyle(nav).backgroundColor;
      const paint = swatches();
      const surface = paint(backing);
      const work = must(host.querySelector("[data-test-workspace]"));
      const workFill = getComputedStyle(work).backgroundColor;
      const [outline, ghost] = Array.from(scope.querySelectorAll("button")).slice(1);
      const controls = [must(outline), must(ghost)];
      const expectText = (element: Element, message: string, base = backing) => {
        const { backgroundColor, color } = getComputedStyle(element);
        const fill = paint(base, backgroundColor);
        expect
          .soft(contrast(paint(base, backgroundColor, color), fill), message)
          .toBeGreaterThanOrEqual(4.5);
        return fill;
      };
      const expectBoundary = (button: HTMLButtonElement, fill: number[]) => {
        const { borderTopColor, borderTopWidth } = getComputedStyle(button);
        expect.soft(Number.parseFloat(borderTopWidth), "outline boundary width").toBeGreaterThan(0);
        expect
          .soft(
            contrast(paint(backing, borderTopColor), surface),
            "outline edge against navigation",
          )
          .toBeGreaterThanOrEqual(3);
        expect
          .soft(contrast(paint(backing, borderTopColor), fill), "outline edge against control fill")
          .toBeGreaterThanOrEqual(3);
      };

      await userEvent.hover(must(scope.querySelector("p")));
      const links = scope.querySelectorAll<HTMLAnchorElement>("a[href]");
      for (const link of links) {
        expectText(link, `${link.textContent} link contrast`);
        expect
          .soft(getComputedStyle(link).textDecorationLine, "inline link is underlined")
          .toContain("underline");
      }
      expectText(must(scope.querySelector("button")), "Show notes link button contrast");
      for (const line of scope.querySelectorAll("p"))
        expectText(line, `${line.textContent} text contrast`);

      for (const button of controls) {
        const label = button.textContent;
        const idle = expectText(button, `${label} idle label contrast`);
        expect.soft(idle, `${label} idle fill matches navigation`).toEqual(surface);
        if (button === outline) expectBoundary(button, idle);
        await userEvent.hover(button);
        const hover = expectText(button, `${label} hover label contrast`);
        expect.soft(hover, `${label} hover has a distinct fill`).not.toEqual(idle);
        if (button === outline) expectBoundary(button, hover);
      }
      await userEvent.hover(must(scope.querySelector("p")));

      for (const status of ["info", "retired"]) {
        const badge = must(scope.querySelector(`[data-status="${status}"]`));
        const label = must(must(badge.querySelector("svg")).parentElement);
        expect
          .soft(paint(getComputedStyle(label).backgroundColor)[3], `${status} has opaque backing`)
          .toBe(255);
        expectText(label, `${status} label contrast`);
        const workspaceLabel = must(
          work.querySelector(`[data-status="${status}"] svg`)?.parentElement,
        );
        expect
          .soft(
            paint(getComputedStyle(workspaceLabel).backgroundColor)[3],
            `${status} in the workspace stays unbacked`,
          )
          .toBe(0);
      }
      expectText(
        must(scope.querySelector('[data-status="info"] > span:last-child')),
        "status note contrast",
      );
      expect
        .soft(
          expectText(
            must(work.querySelectorAll("button")[1]),
            "workspace outline contrast",
            workFill,
          ),
          "workspace outline keeps its workspace fill",
        )
        .toEqual(paint(workFill));
      expectText(
        must(work.querySelector('a[href="#sources"]')),
        "workspace link contrast",
        workFill,
      );

      if (region === "sidebar footer") {
        await userEvent.tab();
        expect(document.activeElement).toBe(must(host.querySelector('a[href^="#"]')));
        await userEvent.tab();
        expect(document.activeElement).toBe(must(nav.querySelector('[aria-current="page"]')));
      }
      for (const control of [...links, must(scope.querySelector("button")), ...controls]) {
        await userEvent.tab();
        expect(document.activeElement).toBe(control);
        expect(
          control.matches(":focus-visible"),
          `${control.textContent} gets keyboard focus`,
        ).toBe(true);
        const { outlineColor, outlineOffset, outlineStyle, outlineWidth } =
          getComputedStyle(control);
        expect
          .soft(Number.parseFloat(outlineOffset), "keyboard focus outline offset")
          .toBeGreaterThanOrEqual(2);
        expect.soft(outlineStyle, "keyboard focus has an outline").not.toBe("none");
        expect
          .soft(Number.parseFloat(outlineWidth), "keyboard focus outline width")
          .toBeGreaterThanOrEqual(2);
        expect
          .soft(contrast(paint(backing, outlineColor), surface), "keyboard focus contrast")
          .toBeGreaterThanOrEqual(3);
      }

      const axe = await runAxe(scope, ["color-contrast"]);
      expect(axe.violations).toEqual([]);
    });
  }
}
