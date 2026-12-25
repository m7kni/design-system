import type { Meta, StoryObj } from "@storybook/react-vite";

import { useState } from "react";
import { Checkbox } from "./checkbox";
import { Meter } from "./meter";
import { StatusWord } from "./status-word";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";

const meta = {
  title: "Components/Table",
  component: Table,
  parameters: { layout: "padded" },
} satisfies Meta<typeof Table>;
export default meta;
type Story = StoryObj<typeof meta>;

const rows = [
  {
    host: "mac-eng-0142",
    dept: "Engineering",
    os: "15.4",
    outdated: 0,
    seen: "2m",
    status: "ok" as const,
  },
  {
    host: "mac-eng-0155",
    dept: "Engineering",
    os: "14.7",
    outdated: 11,
    seen: "18m",
    status: "warn" as const,
    note: "openssl 3.1 EOL",
  },
  {
    host: "mac-des-0209",
    dept: "Design",
    os: "15.3",
    outdated: 7,
    seen: "1h 12m",
    status: "warn" as const,
    note: "FileVault off",
  },
  {
    host: "mac-eng-0161",
    dept: "Engineering",
    os: "13.6",
    outdated: 24,
    seen: "3d 04h",
    status: "fail" as const,
    note: "Unmanaged taps",
  },
];

function DeviceListExample() {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-8">
            <Checkbox
              aria-label="Select all devices"
              checked={selected.length === rows.length}
              indeterminate={selected.length > 0 && selected.length < rows.length}
              onCheckedChange={(value) => setSelected(value ? rows.map((row) => row.host) : [])}
            />
          </TableHead>
          <TableHead>Hostname</TableHead>
          <TableHead>Department</TableHead>
          <TableHead>macOS</TableHead>
          <TableHead className="text-right">Outdated packages</TableHead>
          <TableHead className="text-right">Last check-in</TableHead>
          <TableHead>Compliance</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.host} data-state={selected.includes(r.host) ? "selected" : undefined}>
            <TableCell>
              <Checkbox
                aria-label={`Select ${r.host}`}
                checked={selected.includes(r.host)}
                onCheckedChange={(value) =>
                  setSelected((current) =>
                    value ? [...current, r.host] : current.filter((host) => host !== r.host),
                  )
                }
              />
            </TableCell>
            <TableCell className="text-lg font-semibold text-ink">{r.host}</TableCell>
            <TableCell>{r.dept}</TableCell>
            <TableCell className="text-ink-muted">{r.os}</TableCell>
            <TableCell className="text-right">
              <Meter aria-label="Outdated packages" value={r.outdated} />
            </TableCell>
            <TableCell className="text-right text-ink-muted tabular-nums">{r.seen}</TableCell>
            <TableCell>
              <StatusWord
                status={r.status}
                label={{ ok: "Compliant", warn: "Needs review", fail: "Non-compliant" }[r.status]}
                note={r.note}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export const DeviceList: Story = {
  render: () => <DeviceListExample />,
};
