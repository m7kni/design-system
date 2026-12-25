import type { Meta, StoryObj } from "@storybook/react-vite";

import { DiffView } from "./diff-view";

const meta = {
  title: "System/DiffView",
  component: DiffView,
} satisfies Meta<typeof DiffView>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Mixed: Story = {
  args: {
    role: "group",
    "aria-label": "Revision diff",
    parts: [
      { kind: "same", value: "Archive after " },
      { kind: "removed", value: "30 days" },
      { kind: "added", value: " 90 days" },
      { kind: "same", value: " of verified inactivity." },
    ],
  },
};

export const Wrapped: Story = {
  args: {
    role: "group",
    "aria-label": "Long revision diff",
    parts: [
      { kind: "same", value: "Devices can check for updates " },
      { kind: "added", value: "every two hours" },
      { kind: "removed", value: " once a day" },
      { kind: "same", value: " when connected to power." },
    ],
  },
};
