import type { Meta, StoryObj } from "@storybook/react-vite";

import { Input } from "./input";
import { Label } from "./label";

const meta = {
  title: "Components/Input",
  component: Input,
} satisfies Meta<typeof Input>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <div className="grid w-72 gap-1.5">
      <Label htmlFor="hostname">Hostname</Label>
      <Input id="hostname" placeholder="mac-eng-0142" className="tabular-nums" />
    </div>
  ),
};

export const Invalid: Story = {
  render: () => (
    <div className="grid w-72 gap-1.5">
      <Label htmlFor="tag">Group tag</Label>
      <Input id="tag" aria-invalid defaultValue="fleet//west" aria-describedby="tag-error" />
      <p id="tag-error" className="text-xs text-fail">
        Tags use letters, numbers and single hyphens.
      </p>
    </div>
  ),
};
