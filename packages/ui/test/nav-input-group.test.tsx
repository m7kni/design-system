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
import { mount, must, setTheme } from "./harness";

// Composite the computed colours as sRGB, including an idle ghost's transparent fill.
function painted(...colours: string[]) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = must(canvas.getContext("2d", { willReadFrequently: true }), "2D canvas context");
  for (const colour of colours) {
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 1, 1);
  }
  return Array.from(ctx.getImageData(0, 0, 1, 1).data);
}

function luminance(rgba: number[]) {
  const [r = 0, g = 0, b = 0] = rgba.map((value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function expectReadable(element: HTMLElement, backing: string, message: string) {
  const { backgroundColor, color } = getComputedStyle(element);
  const fill = painted(backing, backgroundColor);
  const bg = luminance(fill);
  const ink = luminance(painted(backing, backgroundColor, color));
  const ratio = (Math.max(bg, ink) + 0.05) / (Math.min(bg, ink) + 0.05);
  expect.soft(ratio, message).toBeGreaterThanOrEqual(4.5);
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
      expect(painted(backing)[3], "input group has an opaque backing").toBe(255);
      expect(field.value).toBe("Example");
      expect(button.checkVisibility()).toBe(true);
      await userEvent.hover(must(host.querySelector("h2")));
      expect(button.matches(":hover")).toBe(false);
      const idle = expectReadable(button, backing, "idle ghost label contrast");
      expect(idle).toEqual(painted(backing));

      await userEvent.hover(button);
      expect(button.matches(":hover")).toBe(true);
      const hover = expectReadable(button, backing, "hovered ghost label contrast");
      expect.soft(hover, "ghost hover uses the workspace fill").toEqual(painted(workspaceHover));
      expect(hover).not.toEqual(idle);
      expectReadable(field, backing, "workspace field text contrast");
    });
  }
}
