import type { Meta, StoryObj } from "@storybook/react-vite";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

const meta = {
  title: "Components/Tabs",
  component: Tabs,
} satisfies Meta<typeof Tabs>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Tabs defaultValue="inventory" className="w-96 max-w-[calc(100vw-2rem)]">
      <TabsList aria-label="Device management">
        <TabsTrigger value="inventory">Inventory</TabsTrigger>
        <TabsTrigger value="operations">Operations</TabsTrigger>
        <TabsTrigger value="policies">Policies</TabsTrigger>
      </TabsList>
      <TabsContent value="inventory" className="text-sm text-ink-soft">
        612 packages across 248 devices.
      </TabsContent>
      <TabsContent value="operations" className="text-sm text-ink-soft">
        6 queued, 2 running.
      </TabsContent>
      <TabsContent value="policies" className="text-sm text-ink-soft">
        17 policies, all evaluated within the last hour.
      </TabsContent>
    </Tabs>
  ),
};
