import { InfoIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { DetailPage } from "@/components/blocks/detail-page";
import { FactStrip } from "@/components/blocks/fact-strip";
import { HealthBanner } from "@/components/blocks/health-banner";
import { SettingsPage } from "@/components/blocks/settings-page";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusWord } from "@/components/ui/status-word";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { composite, contrastOn, ringColour } from "./contrast";
import { mount, must, setTheme } from "./harness";

const statuses = ["ok", "warn", "fail", "running", "queued", "info", "retired"] as const;
const alertVariants = ["default", "ok", "warn", "destructive"] as const;

// These fixtures use solid or alpha fills. Follow the real ancestry so a transparent
// label is measured on its cell, badge, or selection rather than a presumed canvas.
function surface(element: Element | null, ...overlays: string[]): string {
  const layers = [...overlays];
  for (let node = element; node; node = node.parentElement) {
    layers.unshift(getComputedStyle(node).backgroundColor);
  }
  const [r, g, b] = composite("#fff", ...layers);
  return `rgb(${r}, ${g}, ${b})`;
}

function expectText(element: Element, name: string, pseudo?: "::placeholder") {
  expect(element.checkVisibility({ checkOpacity: true }), `${name} is visible`).toBe(true);
  const style = getComputedStyle(element, pseudo);
  const size = Number.parseFloat(style.fontSize);
  const large = size >= 24 || (size >= 56 / 3 && Number(style.fontWeight) >= 700);
  expect
    .soft(contrastOn(style.color, surface(element)), `${name} text contrast`)
    .toBeGreaterThanOrEqual(large ? 3 : 4.5);
}

function expectInk(ink: string, backing: string, name: string) {
  expect.soft(contrastOn(ink, backing), name).toBeGreaterThanOrEqual(3);
}

function border(element: Element, name: string, side = "top") {
  const style = getComputedStyle(element);
  expect(Number.parseFloat(style.getPropertyValue(`border-${side}-width`)), name).toBeGreaterThan(
    0,
  );
  return style.getPropertyValue(`border-${side}-color`);
}

function expectEdge(element: Element, name: string) {
  expectInk(border(element, name), surface(element.parentElement), `${name} boundary contrast`);
}

function expectActionEdge(element: Element, name: string) {
  // A filled action can identify its boundary by its fill even with a transparent edge.
  const outside = surface(element.parentElement);
  const style = getComputedStyle(element);
  const edge = Number.parseFloat(style.borderTopWidth) > 0 ? style.borderTopColor : "transparent";
  expect
    .soft(
      Math.max(contrastOn(surface(element), outside), contrastOn(edge, outside)),
      `${name} boundary contrast`,
    )
    .toBeGreaterThanOrEqual(3);
}

function expectFocus(element: Element, name: string, ring?: { on: Element; spread: number }) {
  expect(document.activeElement, `${name} receives keyboard focus`).toBe(element);
  expect(element.matches(":focus-visible"), `${name} is focus-visible`).toBe(true);
  const indicator = ring?.on ?? element;
  const style = getComputedStyle(indicator);
  let colour: string;
  if (ring) {
    colour = ringColour(style, ring.spread);
  } else {
    expect(style.outlineStyle, `${name} focus outline`).toBe("solid");
    expect(Number.parseFloat(style.outlineWidth), `${name} focus outline width`).toBeGreaterThan(0);
    colour = style.outlineColor;
  }
  expectInk(colour, surface(indicator.parentElement), `${name} focus contrast`);
}

function expectStatus(badge: Element, name: string) {
  const icon = must(badge.querySelector("svg"), `${name} symbol`);
  const label = must(icon.parentElement, `${name} label`);
  expectText(label, name);
  expectInk(getComputedStyle(icon).fill, surface(label), `${name} symbol contrast`);
}

function Palette() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open commands</Button>
      <CommandDialog title="Find commands" open={open} onOpenChange={setOpen}>
        <Command label="Commands">
          <CommandInput placeholder="Search commands" />
          <CommandList>
            <CommandGroup heading="Actions">
              <CommandItem>
                Inspect <CommandShortcut>I</CommandShortcut>
              </CommandItem>
              <CommandItem>
                Export <CommandShortcut>E</CommandShortcut>
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}

for (const theme of ["light", "dark"] as const) {
  it(`keeps HealthBanner, FactStrip and Alert readable (${theme})`, async () => {
    setTheme(theme);
    const host = await mount(
      <div className="grid gap-2 p-4">
        {statuses.map((status) => (
          <HealthBanner
            key={status}
            status={status}
            actions={status === "warn" ? <Button variant="outline">Retry check</Button> : null}
          >
            <p>Review the latest result.</p>
          </HealthBanner>
        ))}
        <FactStrip facts={[{ label: "Version", value: "One", note: "Verified on import" }]} />
        {alertVariants.map((variant) => (
          <Alert variant={variant} key={variant}>
            <InfoIcon aria-hidden="true" />
            <AlertTitle>Check the report</AlertTitle>
            <AlertDescription>Some results may have changed.</AlertDescription>
          </Alert>
        ))}
      </div>,
    );
    const banners = host.querySelectorAll('[data-slot="health-banner"]');
    expect(banners).toHaveLength(statuses.length);
    for (const banner of banners) {
      const badge = must(banner.querySelector('[data-slot="status-word"]'));
      const name = `HealthBanner ${badge.getAttribute("data-status")}`;
      expectStatus(badge, name);
      expectText(must(banner.querySelector("p")), `${name} message`);
      const rule = border(banner, `${name} marker`, "left");
      expectInk(rule, surface(banner), `${name} marker contrast`);
    }
    const retry = page.getByRole("button", { name: "Retry check" }).element();
    expectText(retry, "HealthBanner action");
    expectEdge(retry, "HealthBanner action");
    await userEvent.tab();
    expectFocus(retry, "HealthBanner action");

    const fact = must(host.querySelector("dl"));
    expectText(must(fact.querySelector("dt")), "FactStrip label");
    expectText(must(fact.querySelector("p")), "FactStrip note");
    const value = page.getByRole("button", { name: "Copy Version: One" }).element();
    expectText(value, "FactStrip value");
    await userEvent.tab();
    expectFocus(value, "FactStrip copy button");

    const alerts = host.querySelectorAll('[role="alert"]');
    expect(alerts).toHaveLength(alertVariants.length);
    for (const [index, alert] of [...alerts].entries()) {
      const name = `Alert ${alertVariants[index]}`;
      expectText(must(alert.querySelector('[data-slot="alert-title"]')), `${name} title`);
      expectText(
        must(alert.querySelector('[data-slot="alert-description"]')),
        `${name} description`,
      );
      expectInk(
        getComputedStyle(must(alert.querySelector("svg"))).fill,
        surface(alert),
        `${name} symbol contrast`,
      );
    }
  });

  it(`keeps SettingsPage fields, state indicators and keyboard focus readable (${theme})`, async () => {
    setTheme(theme);
    const host = await mount(
      <div className="p-4">
        <SettingsPage
          description={<p>Choose how to receive updates.</p>}
          actions={<Button type="submit">Save settings</Button>}
        >
          <Input aria-label="Name" placeholder="Example name" />
          <Textarea aria-label="Notes" placeholder="Optional notes" />
          <div className="flex items-center gap-2">
            <Checkbox aria-labelledby="offline-label" />
            <span id="offline-label">Include offline items</span>
          </div>
          <div className="flex items-center gap-2">
            <Switch aria-labelledby="refresh-label" />
            <span id="refresh-label">Refresh automatically</span>
          </div>
          <Select items={{ daily: "Daily" }}>
            <SelectTrigger aria-label="Frequency">
              <SelectValue placeholder="Choose a frequency" />
            </SelectTrigger>
          </Select>
          <RadioGroup aria-label="Delivery" defaultValue="manual">
            <div className="flex items-center gap-2">
              <RadioGroupItem aria-labelledby="manual-label" value="manual" />
              <span id="manual-label">Manual</span>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem aria-labelledby="scheduled-label" value="scheduled" />
              <span id="scheduled-label">Scheduled</span>
            </div>
          </RadioGroup>
        </SettingsPage>
      </div>,
    );
    expectText(must(host.querySelector("form p")), "SettingsPage description");
    for (const label of host.querySelectorAll("span[id$='-label']")) {
      expectText(label, label.textContent ?? "SettingsPage label");
    }

    for (const [roleName, component] of [
      ["Name", "Input"],
      ["Notes", "Textarea"],
    ] as const) {
      const field = page.getByRole("textbox", { name: roleName });
      expectEdge(field.element(), component);
      expect(field.element().matches(":placeholder-shown")).toBe(true);
      expectText(field.element(), `${component} placeholder`, "::placeholder");
      await userEvent.tab();
      expectFocus(field.element(), component, { on: field.element(), spread: 4 });
      await userEvent.keyboard("Example");
      await expect.element(field).toHaveValue("Example");
      expectText(field.element(), `${component} value`);
    }

    const checkbox = page.getByRole("checkbox", { name: "Include offline items" });
    const toggle = page.getByRole("switch", { name: "Refresh automatically" });
    const thumb = must(toggle.element().querySelector('[data-slot="switch-thumb"]'));
    for (const [control, name] of [
      [checkbox, "Checkbox"],
      [toggle, "Switch"],
    ] as const) {
      expectEdge(control.element(), `unchecked ${name}`);
      if (control === toggle)
        expectInk(
          getComputedStyle(thumb).backgroundColor,
          surface(control.element()),
          "unchecked Switch thumb contrast",
        );
      await userEvent.tab();
      expectFocus(control.element(), name, { on: control.element(), spread: 4 });
      await userEvent.keyboard("{Space}");
      await expect.element(control).toBeChecked();
      expectActionEdge(control.element(), `checked ${name}`);
      const mark =
        control === checkbox
          ? getComputedStyle(
              must(
                [...control.element().querySelectorAll("svg")].find((icon) =>
                  icon.checkVisibility(),
                ),
              ),
            ).fill
          : getComputedStyle(thumb).backgroundColor;
      expectInk(mark, surface(control.element()), `checked ${name} indicator contrast`);
    }

    const trigger = page.getByRole("combobox", { name: "Frequency" }).element();
    expectText(
      must(trigger.querySelector('[data-slot="select-value"]')),
      "Select trigger placeholder",
    );
    expectInk(
      getComputedStyle(must(trigger.querySelector("svg"))).fill,
      surface(trigger),
      "Select trigger caret contrast",
    );
    expectEdge(trigger, "Select trigger");
    await userEvent.tab();
    expectFocus(trigger, "Select trigger", { on: trigger, spread: 4 });

    const manual = page.getByRole("radio", { name: "Manual" });
    const scheduled = page.getByRole("radio", { name: "Scheduled" });
    expectEdge(scheduled.element(), "unchecked RadioGroup item");
    await userEvent.tab();
    expectFocus(manual.element(), "RadioGroup", { on: manual.element(), spread: 4 });
    await userEvent.keyboard("{ArrowDown}");
    await expect.element(scheduled).toBeChecked();
    expectFocus(scheduled.element(), "selected RadioGroup item", {
      on: scheduled.element(),
      spread: 4,
    });
    expectActionEdge(scheduled.element(), "checked RadioGroup item");
    const dot = must(scheduled.element().querySelector('[data-slot="radio-group-indicator"] span'));
    expectInk(
      getComputedStyle(dot).backgroundColor,
      surface(scheduled.element()),
      "checked RadioGroup dot contrast",
    );

    const save = page.getByRole("button", { name: "Save settings" }).element();
    expectText(save, "SettingsPage action");
    expectActionEdge(save, "SettingsPage action");
    await userEvent.tab();
    expectFocus(save, "SettingsPage action");
  });

  it(`keeps DetailPage header actions and backed statuses readable (${theme})`, async () => {
    setTheme(theme);
    const host = await mount(
      <DetailPage
        header={
          <div className="grid justify-items-start gap-3">
            <h1 className="text-2xl font-bold">Example record</h1>
            {statuses.slice(0, 5).map((status) => (
              <StatusWord key={status} status={status} />
            ))}
            <a href="#records" className={buttonVariants()}>
              Back to records
            </a>
            <Button variant="secondary">Show activity</Button>
            <Button variant="destructive">Retire record</Button>
          </div>
        }
      />,
    );
    expectText(must(host.querySelector("h1")), "DetailPage heading");
    const badges = host.querySelectorAll('[data-slot="status-word"]');
    expect(badges).toHaveLength(5);
    for (const status of badges) {
      expectStatus(status, `DetailPage ${status.getAttribute("data-status")}`);
    }
    for (const [locator, filled] of [
      [page.getByRole("link", { name: "Back to records" }), true],
      [page.getByRole("button", { name: "Show activity" }), false],
      [page.getByRole("button", { name: "Retire record" }), true],
    ] as const) {
      const action = locator.element();
      const name = `DetailPage ${action.textContent}`;
      expectText(action, name);
      if (filled) expectActionEdge(action, name);
      await userEvent.hover(action);
      expectText(action, `${name} on hover`);
      await userEvent.tab();
      expectFocus(action, name);
    }
  });

  it(`keeps DetailPage filled controls readable (${theme})`, async () => {
    setTheme(theme);
    const host = await mount(
      <DetailPage
        header={
          <div className="grid gap-3">
            <Input aria-label="Name" defaultValue="Example" />
            <Textarea aria-label="Notes" defaultValue="Verified on import" />
            <Select defaultValue="stable" items={{ stable: "Stable" }}>
              <SelectTrigger aria-label="Version">
                <SelectValue />
              </SelectTrigger>
            </Select>
          </div>
        }
      />,
    );
    const fields = [
      [must(host.querySelector("input")), "DetailPage Input value"],
      [must(host.querySelector("textarea")), "DetailPage Textarea value"],
      [must(host.querySelector('[data-slot="select-value"]')), "DetailPage Select value"],
    ] as const;
    expect(fields[0][0].value).toBe("Example");
    expect(fields[1][0].value).toBe("Verified on import");
    expect(fields[2][0].textContent).toBe("Stable");
    for (const [field, name] of fields) expectText(field, name);
  });

  it(`keeps the CommandDialog edge, search and keyboard selection readable (${theme})`, async () => {
    setTheme(theme);
    await mount(<Palette />);
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    const dialog = page.getByRole("dialog", { name: "Find commands" });
    await expect.element(dialog).toBeVisible();
    const backdrop = must(document.querySelector('[data-slot="dialog-overlay"]'));
    await expect.poll(() => getComputedStyle(backdrop).opacity).toBe("1");
    const popup = dialog.element();
    const edge = ringColour(getComputedStyle(popup));
    expectInk(edge, surface(popup), "CommandDialog edge against panel");
    expectInk(edge, surface(backdrop), "CommandDialog edge against scrim");

    const search = dialog.getByRole("combobox");
    await expect.element(search).toHaveFocus();
    const group = must(search.element().closest('[data-slot="input-group"]'));
    expectEdge(group, "CommandDialog search field");
    expectFocus(search.element(), "CommandDialog search", { on: group, spread: 2 });
    expectText(search.element(), "CommandDialog search placeholder", "::placeholder");
    expectText(must(popup.querySelector("[cmdk-group-heading]")), "CommandDialog group heading");
    const exportOption = dialog.getByRole("option", { name: "Export E" });
    const checkOption = (name: string) => {
      expectText(exportOption.element(), `${name} option`);
      expectText(
        must(exportOption.element().querySelector('[data-slot="command-shortcut"]')),
        `${name} shortcut`,
      );
    };
    await expect.element(exportOption).toHaveAttribute("aria-selected", "false");
    checkOption("idle CommandDialog");
    await userEvent.keyboard("{ArrowDown}");
    await expect.element(exportOption).toHaveAttribute("aria-selected", "true");
    checkOption("selected CommandDialog");
    const selection = ringColour(getComputedStyle(exportOption.element()), 1, true);
    expectInk(
      selection,
      surface(exportOption.element()),
      "CommandDialog selection against selected fill",
    );
    expectInk(
      selection,
      surface(exportOption.element().parentElement),
      "CommandDialog selection against list",
    );
    await userEvent.keyboard("Exp");
    await expect.element(search).toHaveValue("Exp");
    expectText(search.element(), "CommandDialog search value");
  });
}
