import type { Meta, StoryObj } from "@storybook/react-vite";

import { FactStrip } from "./fact-strip";

const meta = {
  title: "Blocks/FactStrip",
  component: FactStrip,
} satisfies Meta<typeof FactStrip>;
export default meta;
type Story = StoryObj<typeof meta>;

export const DetailFacts: Story = {
  args: {
    facts: [
      { label: "Source", value: "event-01HZY49R", note: "Verified range" },
      { label: "Audience", value: "internal-review" },
      { label: "Revision", value: "revision-2026-09-19-operator-safe" },
      { label: "Updated", value: "2026-09-19 10:42 BST" },
      { label: "Owner", value: "Review team" },
      { label: "State", value: "approved" },
    ],
  },
};
