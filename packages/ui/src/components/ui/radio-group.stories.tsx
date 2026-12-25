import type { Meta, StoryObj } from "@storybook/react-vite";

import { Label } from "./label";
import { RadioGroup, RadioGroupItem } from "./radio-group";

const meta = {
  title: "Components/RadioGroup",
  component: RadioGroup,
} satisfies Meta<typeof RadioGroup>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <RadioGroup aria-label="Apply to" defaultValue="all" className="w-64">
      <div className="flex items-center gap-2">
        <RadioGroupItem value="all" id="scope-all" />
        <Label htmlFor="scope-all">All devices</Label>
      </div>
      <div className="flex items-center gap-2">
        <RadioGroupItem value="selected" id="scope-selected" />
        <Label htmlFor="scope-selected">Selected devices only</Label>
      </div>
      <div className="flex items-center gap-2">
        <RadioGroupItem value="group" id="scope-group" />
        <Label htmlFor="scope-group">One group</Label>
      </div>
    </RadioGroup>
  ),
};
