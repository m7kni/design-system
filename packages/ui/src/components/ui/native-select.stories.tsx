import type { Meta, StoryObj } from "@storybook/react-vite";

import { Label } from "./label";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "./native-select";

const meta = {
  title: "Components/NativeSelect",
  component: NativeSelect,
} satisfies Meta<typeof NativeSelect>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <div className="grid w-72 gap-1.5">
      <Label htmlFor="role">Role</Label>
      <NativeSelect id="role" defaultValue="viewer">
        <NativeSelectOption value="owner">Owner</NativeSelectOption>
        <NativeSelectOption value="admin">Admin</NativeSelectOption>
        <NativeSelectOption value="viewer">Viewer</NativeSelectOption>
      </NativeSelect>
    </div>
  ),
};

export const Grouped: Story = {
  render: () => (
    <div className="grid w-72 gap-1.5">
      <Label htmlFor="platform">Platform</Label>
      <NativeSelect id="platform" defaultValue="macos">
        <NativeSelectOption value="">Any platform</NativeSelectOption>
        <NativeSelectOptGroup label="Apple">
          <NativeSelectOption value="macos">macOS</NativeSelectOption>
          <NativeSelectOption value="ios">iOS</NativeSelectOption>
        </NativeSelectOptGroup>
      </NativeSelect>
    </div>
  ),
};

export const Small: Story = {
  render: () => (
    <NativeSelect
      size="sm"
      aria-label="Sort by"
      defaultValue="last-seen"
      className="w-44"
      selectClassName="tabular-nums"
    >
      <NativeSelectOption value="last-seen">Last seen</NativeSelectOption>
      <NativeSelectOption value="hostname">Hostname</NativeSelectOption>
    </NativeSelect>
  ),
};

export const States: Story = {
  render: () => (
    <div className="grid w-72 gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor="ring">Update ring</Label>
        <NativeSelect id="ring" disabled defaultValue="stable">
          <NativeSelectOption value="stable">Stable</NativeSelectOption>
        </NativeSelect>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="successor">Successor</Label>
        <NativeSelect
          id="successor"
          aria-invalid
          aria-describedby="successor-error"
          defaultValue=""
        >
          <NativeSelectOption value="">Choose a device</NativeSelectOption>
        </NativeSelect>
        <p id="successor-error" className="text-xs text-fail">
          Choose the device that replaces this one.
        </p>
      </div>
    </div>
  ),
};
