import { expect, it } from "vitest";

import { StatusWord } from "@/components/ui/status-word";

import { mount, must } from "./harness";

it("keeps a stale check-in distinct from the last verdict in a row's accessible name", async () => {
  const host = await mount(
    <button type="button">
      <StatusWord
        status="warn"
        warning="age"
        label="Stale check-in"
        note="Last result was compliant"
      />
    </button>,
  );
  const button = must(host.querySelector("button"));
  await expect.element(button).toHaveAccessibleName("Stale check-in Last result was compliant");
  expect(must(button.querySelector("svg")).getAttribute("aria-hidden")).toBe("true");
});
