import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

const meta = {
  title: "Components/Popover",
  component: Popover,
} satisfies Meta<typeof Popover>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button variant="outline">Columns</Button>} />
      <PopoverContent className="w-56 text-sm">
        Choose which columns the device list shows. Hostname cannot be hidden.
      </PopoverContent>
    </Popover>
  ),
};

export const Open: Story = {
  render: () => (
    <Popover defaultOpen>
      <PopoverTrigger render={<Button variant="outline">Columns</Button>} />
      <PopoverContent className="w-56 text-sm">
        Choose which columns the device list shows. Hostname cannot be hidden.
      </PopoverContent>
    </Popover>
  ),
};
