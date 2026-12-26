"use client";

import { CheckIcon, CopyIcon, WarningOctagonIcon } from "@phosphor-icons/react";
import * as React from "react";

import { cn } from "@/lib/utils";

export interface Fact {
  label: string;
  value: string;
  note?: string;
}

export interface FactStripProps extends React.ComponentProps<"dl"> {
  facts: Fact[];
  onCopyError?: (error: unknown, fact: Fact) => void;
}

const FEEDBACK_TIMEOUT_MS = 2000;

/** Hairline-divided detail metadata. Values remain source-ordered and copyable. */
function FactStrip({ facts, onCopyError, className, ...props }: FactStripProps) {
  const [status, setStatus] = React.useState("");
  const [feedback, setFeedback] = React.useState<{ label: string; kind: "ok" | "fail" } | null>(
    null,
  );
  const frame = React.useRef<number | null>(null);
  const feedbackTimer = React.useRef<number | null>(null);

  React.useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current);
    },
    [],
  );

  const showFeedback = (label: string, kind: "ok" | "fail") => {
    if (feedbackTimer.current !== null) {
      window.clearTimeout(feedbackTimer.current);
    }
    setFeedback({ label, kind });
    feedbackTimer.current = window.setTimeout(() => {
      feedbackTimer.current = null;
      setFeedback(null);
    }, FEEDBACK_TIMEOUT_MS);
  };

  const announce = (message: string) => {
    if (frame.current !== null) {
      cancelAnimationFrame(frame.current);
      frame.current = null;
    }
    setStatus((prev) => {
      if (prev === message) {
        frame.current = requestAnimationFrame(() => {
          frame.current = null;
          setStatus(message);
        });
        return "";
      }
      return message;
    });
  };

  const copy = async (fact: Fact) => {
    try {
      if (!navigator.clipboard) {
        throw new Error("clipboard API is unavailable");
      }
      await navigator.clipboard.writeText(fact.value);
      showFeedback(fact.label, "ok");
      announce(`Copied ${fact.label}.`);
    } catch (error) {
      showFeedback(fact.label, "fail");
      announce(`Could not copy ${fact.label}.`);
      onCopyError?.(error, fact);
    }
  };

  return (
    <>
      <dl
        data-slot="fact-strip"
        className={cn("flex flex-wrap gap-px overflow-hidden rounded-lg bg-border", className)}
        {...props}
      >
        {facts.map((fact) => {
          const itemKind = feedback?.label === fact.label ? feedback.kind : null;
          return (
            <div key={fact.label} className="min-w-0 flex-[1_1_11rem] bg-hover px-4 py-3">
              <dt className="flex items-baseline justify-between gap-2 text-sm font-medium text-ink-muted">
                <span className="min-w-0 wrap-anywhere">{fact.label}</span>
                {itemKind ? (
                  <span
                    data-slot="fact-copy-feedback"
                    data-status={itemKind}
                    aria-hidden="true"
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 text-xs font-medium",
                      itemKind === "ok" ? "text-ok" : "text-fail",
                    )}
                  >
                    {itemKind === "ok" ? (
                      <>
                        <CheckIcon weight="bold" aria-hidden="true" className="size-3.5 shrink-0" />
                        Copied
                      </>
                    ) : (
                      <>
                        <WarningOctagonIcon
                          weight="duotone"
                          data-family="phosphor"
                          aria-hidden="true"
                          className="size-3.5 shrink-0"
                        />
                        Copy failed
                      </>
                    )}
                  </span>
                ) : null}
              </dt>
              <dd className="min-w-0">
                <button
                  type="button"
                  title={`Copy ${fact.label}`}
                  aria-label={`Copy ${fact.label}: ${fact.value}`}
                  onClick={() => void copy(fact)}
                  className="flex w-full items-center justify-between gap-2 text-left text-lg font-semibold wrap-anywhere text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring"
                >
                  <span className="min-w-0 wrap-anywhere">{fact.value}</span>
                  <CopyIcon
                    weight="duotone"
                    data-family="phosphor"
                    aria-hidden="true"
                    className="size-4 shrink-0 text-ink-muted"
                  />
                </button>
                {fact.note ? (
                  <p className="mt-1 text-sm wrap-anywhere text-ink-muted">{fact.note}</p>
                ) : null}
              </dd>
            </div>
          );
        })}
      </dl>
      <span role="status" aria-atomic="true" className="sr-only">
        {status}
      </span>
    </>
  );
}

export { FactStrip };
