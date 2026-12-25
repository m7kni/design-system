/// <reference types="vite/client" />
import "../src/theme.css";
import "../src/fonts.css";

import axe from "axe-core";
import type * as React from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { afterEach } from "vitest";

// These tests drive a real browser with real events, so React's act()
// bookkeeping does not apply: render synchronously and wait on real time.

const mounted: { root: Root; host: HTMLElement }[] = [];

/** Run a state-changing call and let React commit it. */
export async function interact(fn: () => void) {
  fn();
  await settle(0);
}

export async function mount(node: React.ReactNode): Promise<HTMLElement> {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(node));
  await settle(0);
  mounted.push({ root, host });
  return host;
}

export function setTheme(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
  document.body.style.background = "var(--color-bg-canvas)";
  document.body.style.color = "var(--color-fg-soft)";
}

/** Let React, Base UI transitions and observers settle. */
export async function settle(ms = 50) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/** Require a queried DOM element or item to be present, throwing with context if not. */
export function must<T>(value: T | null | undefined, description = "value"): T {
  if (value == null) throw new Error(`expected ${description} to be present`);
  return value;
}

export async function runAxe(context: axe.ElementContext, rules?: string[]) {
  return axe.run(context, {
    runOnly: rules
      ? { type: "rule", values: rules }
      : { type: "tag", values: ["wcag2a", "wcag2aa"] },
    resultTypes: ["violations", "passes"],
  });
}

afterEach(async () => {
  for (const { root, host } of mounted.splice(0)) {
    root.unmount();
    host.remove();
  }
  document.documentElement.removeAttribute("data-theme");
});
