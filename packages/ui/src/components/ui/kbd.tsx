import type * as React from "react";

import { cn } from "@/lib/utils";

/** Compact semantic keyboard-key cap. Callers own the shortcut wording. */
function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "inline-flex min-h-5 items-center rounded-sm border border-strong bg-surface px-1.5 font-sans text-xs font-semibold text-ink-soft",
        className,
      )}
      {...props}
    />
  );
}

export { Kbd };
