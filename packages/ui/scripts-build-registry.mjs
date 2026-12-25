// Generates registry.json from the component sources, then `npx shadcn build`
// turns it into installable registry item JSON under public/r/.
import { readdirSync, writeFileSync } from "node:fs";

const BLOCK_DESCRIPTIONS = {
  "app-shell": "Deep teal section navigation, saved views, search and a compact workspace.",
  "detail-page": "Header, facts, tabs, content, and optional attention aside detail-page pattern.",
  "fact-strip": "Record facts with aligned values and notes.",
  "health-banner": "Token-safe status banner for an AppShell subheader.",
  "list-page": "Filterable list layout with selection, evidence and status labels.",
  "settings-page": "A narrow form with a heading, description and actions.",
  "stage-track": "Lifecycle stage track with complete, current, pending, and terminal states.",
};

const COMPONENT_DESCRIPTIONS = {
  alert: "Callout banner for status notices with default, ok, warn and destructive tones.",
  badge: "Compact inline tag for counts, categories and short metadata labels.",
  button:
    "Action trigger with Marigold primary fill, secondary variants and focus-preserving busy state.",
  checkbox:
    "Base UI check box with Phosphor check and indeterminate icons for selection and forms.",
  command: "Searchable command palette and filterable action list built on cmdk.",
  dialog: "Modal confirmation and form dialog with focus management and backdrop.",
  "diff-view": "Inline token-backed text revision diff.",
  "dropdown-menu": "Action and filter menu with grouped items, shortcuts, checkboxes and submenus.",
  "fact-cell":
    "One fact behind a row's status; a failed value carries shape, weight and underline.",
  input: "Single-line text input with Orbit borders, focus ring and invalid state.",
  "input-group":
    "Input or textarea wrapper with inline leading and trailing icons, text or buttons.",
  kbd: "Compact semantic keyboard-key cap.",
  label: "Accessible form control label paired with inputs, switches and selectors.",
  meter:
    "Inline magnitude bar for table cells that omits the track at zero and escalates at failAt.",
  "native-select":
    "Styled native select for form fields and filter rows; keeps the browser's keyboard, form and type-ahead behaviour.",
  popover: "Floating anchored panel for secondary details, filters and quick forms.",
  "radio-group": "Mutually exclusive choice group backed by Base UI radio primitives.",
  select: "Accessible custom dropdown select for options that need rich labels or grouping.",
  separator: "Hairline horizontal or vertical rule separating groups and layout sections.",
  sheet: "Slide-over side or bottom drawer for saved views, editors and secondary flows.",
  skeleton: "Muted placeholder block shown while list rows or record content load.",
  sonner: "Toast notification container with Phosphor status icons and Orbit surface tokens.",
  "status-word": "Seven states with Phosphor symbols, sentence-case labels and optional notes.",
  switch: "Binary toggle control for settings and preference rows.",
  table:
    "Dense, tabular-numeral data table with sticky header support and optional wrapping cells.",
  "table-group-row": "Disclosure row for grouped records in a dense table.",
  tabs: "Segmented and line-style tab switcher with keyboard navigation and panels.",
  textarea: "Multi-line text input with Orbit focus ring and validation styling.",
  tooltip: "Floating hover and focus hint for icon buttons and truncated metadata.",
};

const GENERIC_DESCRIPTION_RE = /^m7kni design system .+ (component|block)\.$/i;

function requireDescription(descriptions, name, kind) {
  const description = descriptions[name]?.trim();
  if (!description || GENERIC_DESCRIPTION_RE.test(description)) {
    throw new Error(
      `Missing bespoke description for ${kind} "${name}" in scripts-build-registry.mjs`,
    );
  }
  return description;
}

// The registry installs tokens at src/tokens.css (see the theme item's targets),
// so the installed theme.css must import ./tokens.css, not the repo-relative path.
import { mkdirSync, readFileSync } from "node:fs";

mkdirSync("registry-src", { recursive: true });
writeFileSync(
  "registry-src/theme.css",
  readFileSync("src/theme.css", "utf8").replace(
    '@import "../../tokens/dist/tokens.css";',
    '@import "./tokens.css";',
  ),
);

const components = readdirSync("src/components/ui")
  .filter((f) => f.endsWith(".tsx") && !f.includes(".stories."))
  .map((f) => f.replace(/\.tsx$/, ""));

// A component that imports a sibling must declare it, or `shadcn add` installs
// a file with dangling imports. Derived from the source, never hand-listed.
// A bare name in registryDependencies resolves against ui.shadcn.com, which
// would install shadcn's stock component instead of ours — every dependency
// must be an absolute URL into this registry.
const registryUrl = (name) => `https://design.m7kni.io/r/${name}.json`;

const dependenciesFor = (dir, name) => {
  const src = readFileSync(`src/components/${dir}/${name}.tsx`, "utf8");
  const packages = new Set();
  const siblings = new Set(["utils"]);
  for (const [, specifier] of src.matchAll(/from "([^"]+)"/g)) {
    if (specifier.startsWith("@/components/")) {
      siblings.add(specifier.split("/").at(-1));
    } else if (!specifier.startsWith("@/") && specifier !== "react") {
      const parts = specifier.split("/");
      packages.add(parts.slice(0, specifier.startsWith("@") ? 2 : 1).join("/"));
    }
  }
  return {
    dependencies: [...packages].sort(),
    registryDependencies: [...siblings].map(registryUrl),
  };
};

const items = [
  {
    name: "theme",
    type: "registry:theme",
    title: "m7kni theme",
    description:
      "Orbit tokens and Tailwind v4 utilities. Deep teal navigation, mint selection and Marigold actions. Light default, dark via [data-theme].",
    files: [
      { path: "registry-src/theme.css", type: "registry:file", target: "src/theme.css" },
      { path: "../tokens/dist/tokens.css", type: "registry:file", target: "src/tokens.css" },
    ],
  },
  // Blocks: multi-component scaffolds implementing the pattern docs. Installed
  // to components/blocks/ in the consumer; meant to be copied and rewired.
  ...readdirSync("src/components/blocks")
    .filter((f) => f.endsWith(".tsx") && !f.includes(".stories."))
    .map((f) => f.replace(/\.tsx$/, ""))
    .map((name) => ({
      name,
      type: "registry:block",
      title: name.replace(/(^|-)(\w)/g, (_, __, c) => ` ${c.toUpperCase()}`).trim(),
      description: requireDescription(BLOCK_DESCRIPTIONS, name, "block"),
      ...dependenciesFor("blocks", name),
      files: [
        {
          path: `src/components/blocks/${name}.tsx`,
          type: "registry:component",
          target: `src/components/blocks/${name}.tsx`,
        },
      ],
    })),
  ...components.map((name) => ({
    name,
    type: "registry:ui",
    title: name.replace(/(^|-)(\w)/g, (_, __, c) => ` ${c.toUpperCase()}`).trim(),
    description: requireDescription(COMPONENT_DESCRIPTIONS, name, "component"),
    ...dependenciesFor("ui", name),
    files: [{ path: `src/components/ui/${name}.tsx`, type: "registry:ui" }],
  })),
  {
    name: "utils",
    type: "registry:lib",
    title: "cn utility",
    description: "clsx + tailwind-merge class helper.",
    dependencies: ["clsx", "tailwind-merge"],
    files: [{ path: "src/lib/utils.ts", type: "registry:lib" }],
  },
];

const registry = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "m7kni",
  homepage: "https://github.com/m7kni/design-system",
  items,
};
writeFileSync("registry.json", `${JSON.stringify(registry, null, 2)}\n`);
console.log(`registry.json: ${items.length} items`);
