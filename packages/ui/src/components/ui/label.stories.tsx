import type { Meta, StoryObj } from "@storybook/react-vite";

import { Checkbox } from "./checkbox";
import { Input } from "./input";
import { Label } from "./label";

const meta = {
  title: "Components/Label",
  component: Label,
} satisfies Meta<typeof Label>;
export default meta;
type Story = StoryObj<typeof meta>;

export const WithControls: Story = {
  render: () => (
    <div className="grid w-72 gap-4">
      <div className="grid gap-1.5">
        <Label htmlFor="serial">Serial number</Label>
        <Input id="serial" placeholder="C02XK1JHJGH5" className="tabular-nums" />
      </div>
      <Label>
        <Checkbox defaultChecked />
        Include retired devices
      </Label>
    </div>
  ),
};
