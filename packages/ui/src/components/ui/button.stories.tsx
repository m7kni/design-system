import { ArrowsClockwiseIcon, DownloadSimpleIcon } from "@phosphor-icons/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";

const meta = {
  title: "Components/Button",
  component: Button,
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: { children: "Run brew update" },
};

export const Variants: Story = {
  render: () => (
    <div className="flex max-w-[calc(100vw-2rem)] flex-wrap items-center gap-2">
      <Button>
        <ArrowsClockwiseIcon weight="duotone" aria-hidden="true" data-family="phosphor" /> Run brew
        update
      </Button>
      <Button variant="outline">
        <DownloadSimpleIcon weight="duotone" aria-hidden="true" data-family="phosphor" /> Export CSV
      </Button>
      <Button variant="secondary">Force check-in</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="destructive">Quarantine</Button>
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex max-w-[calc(100vw-2rem)] flex-wrap items-center gap-2">
      <Button size="sm">Save view</Button>
      <Button size="default">Save view</Button>
      <Button size="lg">Save view</Button>
    </div>
  ),
};

export const States: Story = {
  render: () => (
    <div className="flex max-w-[calc(100vw-2rem)] flex-wrap items-center gap-2">
      <Button disabled>Run brew update</Button>
      <Button busy>Quarantining</Button>
      <Button variant="destructive" busy>
        Quarantining
      </Button>
    </div>
  ),
};
