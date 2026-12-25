import type { Meta, StoryObj } from "@storybook/react-vite";

import { Meter } from "./meter";

const meta = {
  title: "System/Meter",
  component: Meter,
} satisfies Meta<typeof Meter>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Bands: Story = {
  args: { value: 7 },
  render: (args) => (
    <div className="grid w-40 gap-2 text-sm">
      <Meter value={0} className="justify-self-end" />
      <Meter value={args.value} className="justify-self-end" />
      <Meter value={14} className="justify-self-end" />
      <Meter value={24} className="justify-self-end" />
    </div>
  ),
};
