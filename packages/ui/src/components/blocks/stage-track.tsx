import type * as React from "react";
import { cn } from "@/lib/utils";

export interface Stage {
  label: string;
  state: "complete" | "current" | "pending" | "terminal";
}

const STAGE_TONES = {
  complete: "border-ok",
  current: "border-primary font-bold text-primary",
  pending: "border-dashed border-strong",
  terminal: "border-double border-strong",
} as const;

/** Keep the step and its state legible even when the track wraps. */
function StageTrack({
  stages,
  className,
  ...props
}: React.ComponentProps<"ol"> & { stages: Stage[] }) {
  return (
    <ol
      data-slot="stage-track"
      className={cn(
        "grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2",
        className,
      )}
      {...props}
    >
      {stages.map((stage) => (
        <li
          key={stage.label}
          aria-current={stage.state === "current" ? "step" : undefined}
          className={cn(
            "min-w-0 border-t-4 pt-2 text-md font-medium text-ink wrap-anywhere",
            STAGE_TONES[stage.state],
          )}
        >
          {stage.label}
          <span className="block text-sm font-normal text-ink-muted first-letter:uppercase">
            {stage.state}
          </span>
        </li>
      ))}
    </ol>
  );
}

export { StageTrack };
