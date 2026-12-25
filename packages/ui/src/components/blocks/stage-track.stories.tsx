import type { Meta, StoryObj } from "@storybook/react-vite";

import { StageTrack } from "./stage-track";

const meta = {
  title: "Blocks/StageTrack",
  component: StageTrack,
} satisfies Meta<typeof StageTrack>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Lifecycle: Story = {
  args: {
    "aria-label": "Publication lifecycle",
    stages: [
      { label: "Captured", state: "complete" },
      { label: "Reviewed", state: "complete" },
      { label: "Approved", state: "current" },
      { label: "Published", state: "pending" },
      { label: "Withdrawn", state: "terminal" },
    ],
  },
};

export const NarrowLabels: Story = {
  args: {
    "aria-label": "Long lifecycle labels",
    stages: [
      { label: "Source verification", state: "complete" },
      { label: "Audience revision approval", state: "current" },
      { label: "Publication window", state: "pending" },
    ],
  },
  decorators: [
    (Story) => (
      <div className="w-64">
        <Story />
      </div>
    ),
  ],
};
