import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

const meta = {
  title: "Components/Tooltip",
  component: Tooltip,
} satisfies Meta<typeof Tooltip>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger render={<Button variant="outline">Last poll 00:42</Button>} />
        <TooltipContent>Polled 29 Aug 2026, 21:32. Devices report every 15 minutes.</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ),
};

/** Open, with headroom so the default top placement has room and does not flip. */
export const Open: Story = {
  render: () => (
    <div className="pt-12">
      <TooltipProvider>
        <Tooltip defaultOpen>
          <TooltipTrigger render={<Button variant="outline">Last poll 00:42</Button>} />
          <TooltipContent>
            Polled 29 Aug 2026, 21:32. Devices report every 15 minutes.
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  ),
};
