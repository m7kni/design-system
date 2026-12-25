import { expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { AppShell } from "@/components/blocks/app-shell";
import { DetailPage } from "@/components/blocks/detail-page";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { composite, contrast } from "./contrast";
import { mount, must, setTheme } from "./harness";

function expectReadable(element: HTMLElement, backing: string, message: string) {
  const { backgroundColor, color } = getComputedStyle(element);
  const fill = composite(backing, backgroundColor);
  expect
    .soft(contrast(fill, composite(backing, backgroundColor, color)), message)
    .toBeGreaterThanOrEqual(4.5);
  return fill;
}

function Filter() {
  return (
    <div>
      <h2>Filters</h2>
      <InputGroup aria-label="Filters">
        <InputGroupInput aria-label="Name" defaultValue="Example" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton>Clear filter</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
}

for (const theme of ["light", "dark"] as const) {
  for (const region of ["sidebar footer", "detail header"] as const) {
    it(`keeps the workspace field and ghost action legible in the ${region} (${theme})`, async () => {
      setTheme(theme);
      const host = await mount(
        region === "detail header" ? (
          <DetailPage header={<Filter />} />
        ) : (
          <div style={{ width: 960 }}>
            <AppShell
              productName="Example"
              nav={[{ label: "Work", href: "#work" }]}
              sidebarFooter={<Filter />}
            />
          </div>
        ),
      );
      const group = must(host.querySelector<HTMLElement>('[role="group"][aria-label="Filters"]'));
      const field = must(group.querySelector("input"));
      const button = must(group.querySelector("button"));
      const backing = getComputedStyle(group).backgroundColor;
      const workspaceHover = getComputedStyle(document.documentElement)
        .getPropertyValue("--color-bg-hover")
        .trim();
      expect(composite(backing)[3], "input group has an opaque backing").toBe(255);
      expect(field.value).toBe("Example");
      expect(button.checkVisibility()).toBe(true);
      await userEvent.hover(must(host.querySelector("h2")));
      expect(button.matches(":hover")).toBe(false);
      const idle = expectReadable(button, backing, "idle ghost label contrast");
      expect(idle).toEqual(composite(backing));

      await userEvent.hover(button);
      expect(button.matches(":hover")).toBe(true);
      const hover = expectReadable(button, backing, "hovered ghost label contrast");
      expect.soft(hover, "ghost hover uses the workspace fill").toEqual(composite(workspaceHover));
      expect(hover).not.toEqual(idle);
      expectReadable(field, backing, "workspace field text contrast");
    });
  }
}
