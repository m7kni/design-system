import { CaretRightIcon } from "@phosphor-icons/react";
import type * as React from "react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Disclosure row for grouped records; callers render the child rows themselves. */
function TableGroupRow({
  label,
  summary,
  expanded,
  onToggle,
  colSpan,
  className,
  ...props
}: React.ComponentProps<"tr"> & {
  label: React.ReactNode;
  summary: React.ReactNode;
  expanded: boolean;
  onToggle: () => void;
  colSpan: number;
}) {
  return (
    <tr
      data-slot="table-group-row"
      className={cn("h-(--row-table) border-b border-border bg-hover hover:bg-selected", className)}
      {...props}
    >
      <td colSpan={colSpan} className="p-0">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={onToggle}
          className="flex w-full items-center gap-2 px-3 py-1 text-left text-base text-ink-soft hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring"
        >
          <CaretRightIcon
            weight="bold"
            aria-hidden="true"
            className={cn(
              "size-3.5 shrink-0 transition-transform duration-(--duration-base) ease-(--ease-glide) motion-reduce:transition-none",
              expanded && "rotate-90",
            )}
          />
          <span className="min-w-0 truncate font-medium">{label}</span>
          <Badge variant="outline" className="ml-auto">
            {summary}
          </Badge>
        </button>
      </td>
    </tr>
  );
}

export { TableGroupRow };
