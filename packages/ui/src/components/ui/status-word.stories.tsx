import type { Meta, StoryObj } from "@storybook/react-vite";

import { StatusWord } from "./status-word";

const meta = {
  title: "System/StatusWord",
  component: StatusWord,
} satisfies Meta<typeof StatusWord>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AllStates: Story = {
  args: { status: "ok" },
  render: () => (
    <div className="grid gap-2">
      <StatusWord status="ok" label="Compliant" />
      <StatusWord
        status="warn"
        warning="age"
        label="Stale check-in"
        note="Last result was compliant"
      />
      <StatusWord status="warn" label="Needs setup" note="Choose an alert destination" />
      <StatusWord status="fail" label="Non-compliant" note="FileVault off" />
      <StatusWord status="running" note="Upgrading 3 of 11" />
      <StatusWord status="queued" note="Waiting for a window" />
      <StatusWord status="retired" note="Unenrolled 12 Aug" />
      <StatusWord status="info" label="Not evaluated" note="Managed elsewhere" />
    </div>
  ),
};

export const Stacked: Story = {
  args: {
    status: "warn",
    label: "Needs setup",
    note: "No update ring selected",
    layout: "stacked",
  },
  render: (args) => (
    <div className="grid max-w-44 gap-2">
      <StatusWord {...args} />
      <StatusWord
        status="fail"
        label="Non-compliant"
        note="Turn on FileVault before you assign this device."
        layout="stacked"
      />
      <StatusWord status="ok" layout="stacked" />
    </div>
  ),
};
