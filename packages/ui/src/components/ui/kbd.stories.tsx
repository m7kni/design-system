import type { Meta, StoryObj } from "@storybook/react-vite";

import { Kbd } from "./kbd";

const meta = {
  title: "System/Kbd",
  component: Kbd,
} satisfies Meta<typeof Kbd>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Shortcuts: Story = {
  args: { children: "⌘K" },
  render: () => (
    <div className="flex items-center gap-2 text-sm">
      <span>Search</span>
      <Kbd>⌘K</Kbd>
      <Kbd>Ctrl+Enter</Kbd>
      <Kbd>Shift+Option+P</Kbd>
    </div>
  ),
};
