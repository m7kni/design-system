import {
  CheckCircleIcon,
  MinusCircleIcon,
  SpinnerIcon,
  WarningIcon,
  WarningOctagonIcon,
} from "@phosphor-icons/react";
import * as React from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

// Apps set the theme with [data-theme] on <html> (see theme.css). Sonner wants
// the theme as a prop, so observe the attribute — no next-themes dependency.
function useDocumentTheme(): "light" | "dark" {
  const [theme, setTheme] = React.useState<"light" | "dark">(() =>
    typeof document !== "undefined" && document.documentElement.dataset.theme === "dark"
      ? "dark"
      : "light",
  );
  React.useEffect(() => {
    const root = document.documentElement;
    const update = () => setTheme(root.dataset.theme === "dark" ? "dark" : "light");
    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    update();
    return () => observer.disconnect();
  }, []);
  return theme;
}

const Toaster = ({ ...props }: ToasterProps) => {
  const theme = useDocumentTheme();

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      icons={{
        success: (
          <CheckCircleIcon
            weight="duotone"
            aria-hidden="true"
            data-family="phosphor"
            className="size-4"
          />
        ),
        info: (
          <MinusCircleIcon
            weight="duotone"
            aria-hidden="true"
            data-family="phosphor"
            className="size-4"
          />
        ),
        warning: (
          <WarningIcon
            weight="duotone"
            aria-hidden="true"
            data-family="phosphor"
            className="size-4"
          />
        ),
        error: (
          <WarningOctagonIcon
            weight="duotone"
            aria-hidden="true"
            data-family="phosphor"
            className="size-4"
          />
        ),
        loading: (
          <SpinnerIcon
            weight="duotone"
            aria-hidden="true"
            data-family="phosphor"
            className="size-4 animate-spin"
          />
        ),
      }}
      style={
        {
          // theme.css uses @theme inline, so the bridge names never exist as
          // runtime custom properties — reference the tokens directly.
          "--normal-bg": "var(--color-bg-raised)",
          "--normal-text": "var(--color-fg-default)",
          "--normal-border": "var(--color-border-default)",
          "--border-radius": "var(--radius-overlay)",
          fontFamily: "var(--font-family-sans)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast font-sans",
          title: "text-base font-bold",
          description: "text-sm text-ink-soft",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
