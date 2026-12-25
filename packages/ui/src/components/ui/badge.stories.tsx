import type { Meta, StoryObj } from "@storybook/react-vite";

import { Badge } from "./badge";

const meta = {
  title: "Components/Badge",
  component: Badge,
} satisfies Meta<typeof Badge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Variants: Story = {
  render: () => (
    <div className="flex max-w-[calc(100vw-2rem)] flex-wrap items-center gap-2">
      <Badge>macOS</Badge>
      <Badge variant="secondary">shared</Badge>
      <Badge variant="outline">ci-runner</Badge>
      <Badge variant="destructive">quarantined</Badge>
    </div>
  ),
};
