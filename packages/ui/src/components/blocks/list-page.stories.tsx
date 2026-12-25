import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { Workbench } from "./app-shell.stories";

import { ListPage, type ListRow } from "./list-page";

const meta = {
  title: "Blocks/ListPage",
  component: ListPage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ListPage>;
export default meta;
type Story = StoryObj<typeof meta>;

const args = { stats: [], rows: [] };
export const Devices: Story = { args, render: () => <Workbench /> };
export const Empty: Story = { args, render: () => <Workbench start="empty" /> };
export const Loading: Story = { args, render: () => <Workbench start="loading" /> };
export const ErrorState: Story = { args, render: () => <Workbench start="error" /> };

const fleet: ListRow[] = [
  {
    id: "a",
    identifier: "mac-eng-0161",
    online: true,
    owner: "Studio team",
    status: "fail" as const,
    facts: {
      filevault: { value: "Off", status: "fail" as const },
      macos: { value: "26.5" },
      packages: { value: "24", status: "warn" as const },
      seen: { value: "2m" },
    },
  },
  {
    id: "b",
    identifier: "mac-eng-0178",
    online: true,
    owner: "Studio team",
    status: "fail" as const,
    facts: {
      filevault: { value: "On" },
      macos: { value: "26.5" },
      packages: { value: "openssl@3 fails, 11", status: "fail" as const },
      seen: { value: "4m" },
    },
  },
  {
    id: "c",
    identifier: "mac-sup-0052",
    online: true,
    owner: "Studio team",
    status: "warn" as const,
    statusNote: "disk 96% full",
    facts: {
      filevault: { value: "On" },
      macos: { value: "26.5" },
      packages: { value: "8" },
      seen: { value: "1m" },
    },
  },
  {
    id: "d",
    identifier: "mac-eng-0137",
    online: true,
    owner: "Studio team",
    status: "ok" as const,
    facts: {
      filevault: { value: "On" },
      macos: { value: "26.5" },
      packages: { value: "4" },
      seen: { value: "1m" },
    },
  },
  {
    id: "e",
    identifier: "mac-fin-0041",
    online: true,
    owner: "Studio team",
    status: "info" as const,
    statusNote: "MDM only",
    facts: { filevault: { value: "On" }, macos: { value: "26.5" }, seen: { value: "3m" } },
  },
];

function FleetDemo() {
  const [only, setOnly] = React.useState(false);
  const [selected, select] = React.useState(new Set(["a", "b", "c"]));
  return (
    <div className="h-screen bg-canvas text-ink">
      <ListPage
        stats={[
          {
            status: "fail",
            cause: "FileVault off",
            summary: "1 device. Since Tue 16:48",
            pressed: only,
            onPressedChange: setOnly,
          },
          {
            status: "fail",
            cause: "openssl@3 upgrade failing",
            summary: "1 device. Since Tue 11:17",
          },
        ]}
        rows={only ? fleet.slice(0, 1) : fleet}
        factColumns={[
          { key: "filevault", label: "FileVault" },
          { key: "macos", label: "macOS" },
          { key: "packages", label: "Outdated", align: "right" },
          { key: "seen", label: "Last check-in", align: "right" },
        ]}
        quietRows
        selected={selected}
        onSelectedChange={select}
        plan={{
          heading: "If you run brew upgrade now",
          lines: {
            a: { text: "14:24, 24 packages", applies: true },
            b: { text: "14:22, 10 packages; openssl@3 fails", applies: true },
            c: { text: "Left out, disk 96% full", applies: false },
          },
        }}
      />
    </div>
  );
}

export const Fleet: Story = {
  args: { stats: [], rows: [] },
  render: () => <FleetDemo />,
};
