import type { Meta, StoryObj } from "@storybook/react-vite";

import { Separator } from "./separator";

const meta = {
  title: "Components/Separator",
  component: Separator,
} satisfies Meta<typeof Separator>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <div className="w-72 text-sm">
      <p className="text-ink">Saved views</p>
      <Separator className="my-2" />
      <p className="text-ink-muted">Outdated &gt; 5 · Offline 24h+ · Sequoia holdouts</p>
    </div>
  ),
};
