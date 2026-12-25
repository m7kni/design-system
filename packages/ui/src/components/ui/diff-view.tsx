import type * as React from "react";

import { cn } from "@/lib/utils";

export interface DiffPart {
  value: string;
  kind: "same" | "added" | "removed";
}

/**
 * Presentational inline revision diff. Callers retain diff calculation and
 * source ordering; colour is reinforced by underline / strike-through.
 */
function DiffView({
  parts,
  className,
  ...props
}: React.ComponentProps<"span"> & { parts: DiffPart[] }) {
  return (
    <span
      data-slot="diff-view"
      className={cn(
        "font-sans text-base leading-relaxed tabular-nums text-ink wrap-break-word",
        className,
      )}
      {...props}
    >
      {parts.map((part, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: diff chunks are positional and static
          key={`${part.kind}-${index}-${part.value}`}
          data-kind={part.kind}
          className={cn(
            part.kind === "added" &&
              "bg-diff-add decoration-ink underline decoration-1 underline-offset-2",
            part.kind === "removed" && "bg-diff-remove decoration-ink line-through",
          )}
        >
          {part.kind !== "same" ? <span className="sr-only">{part.kind}: </span> : null}
          {part.value}
        </span>
      ))}
    </span>
  );
}

export { DiffView };
