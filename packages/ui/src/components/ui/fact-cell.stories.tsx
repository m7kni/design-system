import type { Meta, StoryObj } from "@storybook/react-vite";

import { FactCell } from "./fact-cell";

const meta = {
  title: "System/FactCell",
  component: FactCell,
} satisfies Meta<typeof FactCell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  render: () => (
    <div className="grid justify-items-start gap-2">
      <FactCell>26.5</FactCell>
      <FactCell status="warn">24</FactCell>
      <FactCell status="fail">Off</FactCell>
    </div>
  ),
};
