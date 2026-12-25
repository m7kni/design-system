import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@/components/ui/native-select";

import { mount, must, runAxe, setTheme, settle } from "./harness";

function RoleField(props: React.ComponentProps<typeof NativeSelect>) {
  return (
    <form id="role-form">
      <Label htmlFor="role">Role</Label>
      <NativeSelect id="role" name="role" defaultValue="viewer" {...props}>
        <NativeSelectOption value="owner">Owner</NativeSelectOption>
        <NativeSelectOptGroup label="Operators">
          <NativeSelectOption value="admin">Admin</NativeSelectOption>
          <NativeSelectOption value="viewer">Viewer</NativeSelectOption>
        </NativeSelectOptGroup>
      </NativeSelect>
    </form>
  );
}

function select(host: HTMLElement): HTMLSelectElement {
  const el = host.querySelector<HTMLSelectElement>('select[data-slot="native-select"]');
  if (!el) throw new Error("no native select");
  return el;
}

/** sRGB bytes of a computed colour painted over `under`, via a 1x1 canvas. */
function painted(color: string, under = "#fff"): [number, number, number] {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d canvas context");
  ctx.fillStyle = under;
  ctx.fillRect(0, 0, 1, 1);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

function contrast(a: [number, number, number], b: [number, number, number]): number {
  const lum = ([r, g, bl]: [number, number, number]) => {
    const [lr, lg, lb] = [r, g, bl]
      .map((v) => v / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * (lr ?? 0) + 0.7152 * (lg ?? 0) + 0.0722 * (lb ?? 0);
  };
  const la = lum(a);
  const lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

describe("NativeSelect", () => {
  it("is a real select: labelled, changeable and submitted with its form", async () => {
    const onChange = vi.fn();
    const host = await mount(<RoleField onChange={onChange} />);
    const el = select(host);
    expect(el.tagName).toBe("SELECT");
    expect(el.labels?.[0]?.textContent).toBe("Role");
    expect(el.value).toBe("viewer");

    await userEvent.selectOptions(el, "owner");
    await settle();
    expect(el.value).toBe("owner");
    expect(onChange).toHaveBeenCalledTimes(1);
    const form = must(host.querySelector<HTMLFormElement>("#role-form"), "role form");
    expect(new FormData(form).get("role")).toBe("owner");
  });

  it("stays valid phrasing content inside a label", async () => {
    const host = await mount(
      <label>
        Role
        <NativeSelect>
          <NativeSelectOption>Owner</NativeSelectOption>
        </NativeSelect>
      </label>,
    );
    const wrapper = must(
      host.querySelector('[data-slot="native-select-wrapper"]'),
      "native-select wrapper",
    );
    expect(wrapper.tagName).toBe("SPAN");
    expect(getComputedStyle(wrapper).display).toBe("block");
    expect(select(host).labels?.[0]?.textContent).toContain("Role");
  });

  it("sizes the whole control from className and keeps the caret inside the select", async () => {
    const host = await mount(
      <div style={{ width: 400 }}>
        <NativeSelect aria-label="Sort by" className="w-44" selectClassName="font-mono">
          <NativeSelectOption>Last seen</NativeSelectOption>
        </NativeSelect>
      </div>,
    );
    const wrapper = must(
      host.querySelector<HTMLElement>('[data-slot="native-select-wrapper"]'),
      "native-select wrapper",
    );
    const el = select(host);
    const icon = must(
      host.querySelector<SVGElement>('[data-slot="native-select-icon"]'),
      "native-select icon",
    );
    expect(wrapper.className).toContain("w-44");
    expect(el.className).not.toContain("w-44");
    expect(el.className).toContain("font-mono");
    const box = el.getBoundingClientRect();
    const caret = icon.getBoundingClientRect();
    expect(box.width).toBe(wrapper.getBoundingClientRect().width);
    expect(box.width).toBeLessThan(400);
    expect(caret.right).toBeLessThanOrEqual(box.right);
    expect(caret.left).toBeGreaterThanOrEqual(box.left);
  });

  it("draws a decorative caret that never takes the pointer or the accessibility tree", async () => {
    const host = await mount(<RoleField />);
    const icon = must(
      host.querySelector<SVGElement>('[data-slot="native-select-icon"]'),
      "native-select icon",
    );
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(getComputedStyle(icon).pointerEvents).toBe("none");
    expect(getComputedStyle(select(host)).appearance).toBe("none");
  });

  it("shows a focus ring on keyboard focus", async () => {
    const host = await mount(<RoleField />);
    const el = select(host);
    const before = getComputedStyle(el).boxShadow;
    await userEvent.tab();
    expect(document.activeElement).toBe(el);
    expect(getComputedStyle(el).boxShadow).not.toBe(before);
    expect(getComputedStyle(el).boxShadow).not.toBe("none");
  });

  it("sizes to the control heights", async () => {
    const host = await mount(
      <div>
        <NativeSelect aria-label="Default">
          <NativeSelectOption>One</NativeSelectOption>
        </NativeSelect>
        <NativeSelect aria-label="Small" size="sm">
          <NativeSelectOption>One</NativeSelectOption>
        </NativeSelect>
      </div>,
    );
    const selects = host.querySelectorAll<HTMLSelectElement>("select");
    const normal = must(selects[0], "default select");
    const small = must(selects[1], "small select");
    expect(getComputedStyle(normal).height).toBe("36px");
    expect(getComputedStyle(small).height).toBe("28px");
    expect(normal.hasAttribute("size")).toBe(false);
    expect(normal.multiple).toBe(false);
  });

  it("dims when disabled and marks an invalid value with the fail border", async () => {
    const host = await mount(
      <div>
        <NativeSelect aria-label="Off" disabled>
          <NativeSelectOption>One</NativeSelectOption>
        </NativeSelect>
        <NativeSelect aria-label="Bad" aria-invalid>
          <NativeSelectOption>One</NativeSelectOption>
        </NativeSelect>
      </div>,
    );
    const selects = host.querySelectorAll<HTMLSelectElement>("select");
    const off = must(selects[0], "disabled select");
    const bad = must(selects[1], "invalid select");
    expect(off.disabled).toBe(true);
    expect(getComputedStyle(must(off.parentElement, "disabled select wrapper")).opacity).toBe(
      "0.5",
    );
    const fail = getComputedStyle(document.documentElement)
      .getPropertyValue("--color-status-fail")
      .trim();
    const probe = document.createElement("div");
    probe.style.color = fail;
    document.body.append(probe);
    expect(getComputedStyle(bad).borderTopColor).toBe(getComputedStyle(probe).color);
    probe.remove();
  });

  for (const theme of ["light", "dark"] as const) {
    it(`passes axe and AA text contrast with the matching native colour scheme (${theme})`, async () => {
      setTheme(theme);
      const host = await mount(<RoleField />);
      const el = select(host);
      expect(getComputedStyle(el).colorScheme).toBe(theme);

      const canvas = painted(getComputedStyle(document.body).backgroundColor);
      const under = painted(getComputedStyle(el).backgroundColor, `rgb(${canvas.join(",")})`);
      const ink = painted(getComputedStyle(el).color, `rgb(${under.join(",")})`);
      expect(contrast(ink, under)).toBeGreaterThanOrEqual(4.5);

      const option = must(el.querySelector("option"), "select option");
      const optionBg = painted(getComputedStyle(option).backgroundColor);
      const optionInk = painted(getComputedStyle(option).color, `rgb(${optionBg.join(",")})`);
      expect(contrast(optionInk, optionBg)).toBeGreaterThanOrEqual(4.5);

      const results = await runAxe(host);
      expect(results.violations.map((v) => v.id)).toEqual([]);
    });
  }
});
