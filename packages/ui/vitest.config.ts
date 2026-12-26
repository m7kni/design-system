import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import type { BrowserCommand } from "vitest/node";

const emulateForcedColors: BrowserCommand<[forcedColors: "active" | "none" | null]> = async (
  ctx,
  forcedColors,
) => {
  if (ctx.provider.name === "playwright") {
    await ctx.page.emulateMedia({ forcedColors });
    return;
  }
  throw new Error(`provider ${ctx.provider.name} is not supported`);
};

// Component behaviour tests run in a real Chromium: overflow, focus, keyboard
// and axe's scrollable-region rule all need real layout, which jsdom fakes.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  // Pre-bundle every runtime dependency up front: a mid-run optimisation
  // reload loads a second React copy and fails hooks spuriously.
  optimizeDeps: {
    include: [
      "react",
      "react/jsx-dev-runtime",
      "react-dom/client",
      "@base-ui/react/button",
      "@base-ui/react/checkbox",
      "@base-ui/react/dialog",
      "@base-ui/react/input",
      "@base-ui/react/radio",
      "@base-ui/react/radio-group",
      "@base-ui/react/select",
      "@base-ui/react/separator",
      "@base-ui/react/switch",
      "@base-ui/react/tabs",
      "@phosphor-icons/react",
      "axe-core",
      "class-variance-authority",
      "clsx",
      "cmdk",
      "tailwind-merge",
    ],
  },
  test: {
    include: ["test/**/*.test.tsx"],
    testTimeout: 15_000,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }],
      viewport: { width: 1024, height: 768 },
      commands: { emulateForcedColors },
    },
  },
});
