import type { Meta, StoryObj } from "@storybook/react-vite";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

const meta = {
  title: "Components/Select",
  component: Select,
} satisfies Meta<typeof Select>;
export default meta;
type Story = StoryObj<typeof meta>;

const versions = [
  { value: "any", label: "Any macOS" },
  { value: "15", label: "macOS 15" },
  { value: "14", label: "macOS 14" },
  { value: "13", label: "macOS 13" },
];

export const Default: Story = {
  render: () => (
    <Select items={versions} defaultValue="any">
      <SelectTrigger aria-label="Operating system" className="w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {versions.map((v) => (
          <SelectItem key={v.value} value={v.value}>
            {v.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
};

export const Open: Story = {
  render: () => (
    <Select items={versions} defaultValue="any" defaultOpen>
      <SelectTrigger aria-label="Operating system" className="w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {versions.map((v) => (
          <SelectItem key={v.value} value={v.value}>
            {v.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
};
