import type { Meta, StoryObj } from "@storybook/react-vite";
import { Workbench } from "./app-shell.stories";
import { SettingsPage } from "./settings-page";

const meta = {
  title: "Blocks/SettingsPage",
  component: SettingsPage,
  parameters: { layout: "fullscreen" },
  args: { actions: null },
} satisfies Meta<typeof SettingsPage>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Fleet: Story = { render: () => <Workbench start="settings" /> };
export const Analytics: Story = { render: () => <Workbench analytics start="settings" /> };
