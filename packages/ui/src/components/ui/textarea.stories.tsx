import type { Meta, StoryObj } from "@storybook/react-vite";

import { Label } from "./label";
import { Textarea } from "./textarea";

const meta = {
  title: "Components/Textarea",
  component: Textarea,
} satisfies Meta<typeof Textarea>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <div className="grid w-96 max-w-[calc(100vw-2rem)] gap-1.5">
      <Label htmlFor="note">Quarantine note</Label>
      <Textarea
        id="note"
        placeholder="Why this device is quarantined. Operators see this on the device page."
      />
    </div>
  ),
};
