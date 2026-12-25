# Adopt Orbit in an app or site

Choose one source for the components. Use npm for versioned updates or the registry for source
you maintain in your app. Static pages can use the styles and artwork alone.

## Upgrade to v3

Upgrade both packages together if you use both. A mixed installation can leave buttons, headers
and status labels without their colours. Remove old font imports and local overrides for
colours, type, radii and row heights. Keep any saved v2 screens as historical references.

- Use `--color-bg-action` with `--color-fg-on-action` for the main action. The teal
  `--color-bg-accent` still serves links on the workspace. Use `--color-bg-nav-selected`
  and `--color-fg-on-nav-selected` for the current destination.
- Keep the seven state keys in your data. `statusWords` supplies sentence-case defaults.
  Give `StatusWord` a product `label` and an optional `note`. Use `warning="age"` only for
  age. Code that compares rendered uppercase labels must compare state keys instead.
- Let the record header inherit the light text on Deep teal. Use a workspace backing for
  the status and a visible focus outline on the header. Omit the shell title when the record
  supplies its own heading.
- Check lists, records and forms after updating your CSS. Give rows room to wrap and retain
  keyboard access to every destination. Keep the filter and selection when opening a record.

## React with Tailwind v4

In a React 19 project with the Tailwind v4 build step configured, install the UI library.

```sh
npm install @m7kni/ui@3
```

Import its theme once from your CSS entry point. The package includes the tokens, Space Grotesk
and a source directive for the compiled components.

```css
@import "@m7kni/ui/theme.css";
```

```tsx
import { Button, StatusWord } from "@m7kni/ui";

export function CheckIn({ refresh }: { refresh: () => void }) {
  return (
    <div className="flex items-center gap-3">
      <StatusWord status="warn" warning="age" label="Stale check-in" note="Last seen 3 days ago" />
      <Button onClick={refresh}>Refresh</Button>
    </div>
  );
}
```

Set `data-theme="dark"` on the document root for dark mode, including menus and dialogs.
The default is light. If you only need variables, install `@m7kni/tokens@3` and import
`@m7kni/tokens/tokens.css`. Both packages expose the same CSS variables.

## Copy components from the registry

Use a shadcn project with the Base UI style, Phosphor icons, `@` mapped to `src` and
`@/components/ui` as the UI alias. Install the [theme and components](https://design.m7kni.io/r/registry.json)
by their full URLs. Bare names fetch the default registry's components.

```sh
npx shadcn add https://design.m7kni.io/r/theme.json
npx shadcn add https://design.m7kni.io/r/list-page.json https://design.m7kni.io/r/status-word.json
```

Import the installed `src/theme.css` in the app entry. Host the fonts alongside it as below.
Review differences against any local edits before replacing existing files.

## Static pages and fonts

Copy these files into your public directory. Keep the font paths relative to the stylesheet
and distribute the licence with the files.

```sh
base=https://design.m7kni.io
mkdir -p fonts
for file in tokens.css fonts.css fonts/space-grotesk-latin.woff2 fonts/space-grotesk-latin-ext.woff2 fonts/space-grotesk-vietnamese.woff2 fonts/space-grotesk-LICENCE.txt
do
  curl -fsSL "$base/$file" -o "$file"
done
```

Load the font and token stylesheets before your own styles. Use the variables for text,
backgrounds, links and focus. A registry app already loads the tokens through its theme.
Pick [Signal artwork](https://design.m7kni.io/brand/construction.md) for each surface.

## SwiftUI

Use the files under `@m7kni/tokens/swift/` for the light and dark palettes and scales.
Map them to the app's colour scheme and keep native controls.

## Design a screen

Use the [app shell](patterns/app-shell.md), [list](patterns/list-page.md),
[record](patterns/detail-page.md), [settings](patterns/settings.md),
[destructive confirmation](patterns/confirm-destructive.md) and [state](patterns/states.md)
patterns. Build the screen in the product repo. Keep routes, permissions, data and wording there.
Check both themes with the same fixtures, keyboard navigation, zoom and reduced motion.

For agent-assisted work, copy the [skill](https://design.m7kni.io/SKILL.md) and
[generated summary](https://design.m7kni.io/DESIGN.md) into the product repo.
Refresh these snapshots when updating the system.
