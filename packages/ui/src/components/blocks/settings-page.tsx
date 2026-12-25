import type * as React from "react";
import { cn } from "@/lib/utils";

export interface SettingsPageProps extends React.ComponentProps<"form"> {
  /** Scope and consequences of this group of changes. */
  description?: React.ReactNode;
  /** Submit, cancel and any save feedback. */
  actions: React.ReactNode;
}

/** Keep related settings at reading width. The product owns validation and persistence. */
export function SettingsPage({
  description,
  actions,
  className,
  children,
  ...props
}: SettingsPageProps) {
  return (
    <form
      data-slot="settings-page"
      className={cn("grid w-full max-w-2xl gap-4 text-md text-ink", className)}
      {...props}
    >
      {description && <div className="text-ink-muted">{description}</div>}
      {children}
      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">{actions}</div>
    </form>
  );
}
