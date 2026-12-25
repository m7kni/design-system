import type { Decorator, Preview } from "@storybook/react-vite";
import "../src/theme.css";
import "./fonts.css";

const withTheme: Decorator = (Story, context) => {
  const theme = context.globals.theme ?? "light";
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  document.body.style.background = "var(--color-bg-canvas)";
  document.body.style.color = "var(--color-fg-default)";
  document.body.style.fontFamily = "var(--font-family-sans)";
  return <Story />;
};

const preview: Preview = {
  decorators: [withTheme],
  globalTypes: {
    theme: {
      description: "Colour theme",
      toolbar: {
        title: "Theme",
        icon: "circlehollow",
        items: ["light", "dark"],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "light" },
  parameters: {
    options: { storySort: { order: ["Orbit", "Blocks", "UI"] } },
    layout: "centered",
    a11y: { test: "error" },
  },
};
export default preview;
