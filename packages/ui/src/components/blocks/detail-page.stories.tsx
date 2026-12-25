import type { Meta, StoryObj } from "@storybook/react-vite";
import { Workbench } from "./app-shell.stories";
import { DetailPage } from "./detail-page";

const meta = {
  title: "Blocks/DetailPage",
  component: DetailPage,
  parameters: { layout: "fullscreen" },
  args: { header: null },
} satisfies Meta<typeof DetailPage>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Standard: Story = {
  name: "Report",
  render: () => <Workbench analytics start="overview" />,
};
export const WithAttentionAside: Story = {
  name: "Device record",
  render: () => <Workbench start="device-0" />,
};
