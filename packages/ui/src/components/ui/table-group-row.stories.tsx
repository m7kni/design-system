import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";
import { TableGroupRow } from "./table-group-row";

const meta = {
  title: "System/TableGroupRow",
  component: TableGroupRow,
} satisfies Meta<typeof TableGroupRow>;
export default meta;
type Story = StoryObj<typeof meta>;

function GroupedTable() {
  const [expanded, setExpanded] = React.useState(false);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Record</TableHead>
          <TableHead>State</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableGroupRow
          label="Retention policy conflicts"
          summary="1 record"
          expanded={expanded}
          onToggle={() => setExpanded(!expanded)}
          colSpan={2}
        />
        {expanded ? (
          <TableRow>
            <TableCell className="pl-8 tabular-nums">policy-84</TableCell>
            <TableCell>Needs review</TableCell>
          </TableRow>
        ) : null}
      </TableBody>
    </Table>
  );
}

export const Disclosure: Story = {
  args: {
    label: "Retention policy conflicts",
    summary: "1 record",
    expanded: false,
    onToggle: () => undefined,
    colSpan: 2,
  },
  render: () => <GroupedTable />,
};
