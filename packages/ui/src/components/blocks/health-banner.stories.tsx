import type { Meta, StoryObj } from "@storybook/react-vite";

import { HealthBanner } from "./health-banner";

const meta = {
  title: "Blocks/HealthBanner",
  component: HealthBanner,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof HealthBanner>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Warning: Story = {
  args: {
    status: "warn",
    children: "One source remains outside the approved revision range.",
    actions: (
      <button type="button" className="text-sm text-primary underline">
        Review source
      </button>
    ),
  },
};

export const StateVocabulary: Story = {
  args: { status: "ok", children: "All checks are current." },
  render: () => (
    <div className="grid gap-2 p-4">
      <HealthBanner status="ok">All checks are current.</HealthBanner>
      <HealthBanner status="warn">One source needs attention.</HealthBanner>
      <HealthBanner status="fail">Publication is blocked.</HealthBanner>
      <HealthBanner status="running">Verification is running.</HealthBanner>
      <HealthBanner status="queued">Verification is queued.</HealthBanner>
      <HealthBanner status="info">The source has no verdict yet.</HealthBanner>
      <HealthBanner status="retired">This source no longer sends reports.</HealthBanner>
    </div>
  ),
};
