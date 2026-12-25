# Orbit - design system v3

Approved on 13 December 2026. These decisions stay fixed until the owner changes them.

Orbit gives people a familiar way to find a device, understand a report or follow a link across products. Put character in the navigation, typography, illustrations and marks. Leave room for the work on the page. See the [adoption guide](docs/adoption.md) for installation and upgrades.

## Layout and navigation

Eclipse is the shared layout for apps, product sites and documentation. It pairs a Deep teal navigation area with a clear workspace. Use a side rail for consoles and a horizontal header with a searchable catalogue for the docs hub. Start with desktop web. A narrow window must still offer the same destinations and actions. Use the available space to choose the layout. A split pane can be narrow on a large monitor.

In an operator console, keep sections and saved views in Deep teal navigation. Put individual devices in the list and in search results. Show where the user is, give the current section a mint highlight and keep section links visible outside search. Support a keyboard shortcut and a visible search button. Follow a filtered list into a record and back without losing the working set.

Give each page one heading. Keep the list toolbar close to the data. Keep a record's identity and main action stable while its evidence changes. Let reports lead with the metric, period and sources. Give settings a readable editing width. On a public site, use a horizontal header and a direct route into the content.

Studio is the personal layout. It opens with a portrait beside a first-person introduction, then gives the page to projects and writing. Stack the portrait and introduction when space is tight. Keep the personal monogram, portrait, original introduction, About page and existing writing. Share the type, colours and motion. A project link leads into the relevant product's identity.

## Type and spacing

Use Space Grotesk for headings, reading text, controls, labels, numbers and live wordmarks on the web. Use equal-width digits where values align. Let headings scale down with the space available.

At 1440 px the reference fleet has a 38 px heading, 15 px device names, 14 px cells and 13 px status labels. A record title reaches 54 px. The report figure reaches 76 px. The docs and personal introductions reach 95 and 103 px respectively. These are examples for those roles. At 390 px the record title is 26 px.

Compact sets the normal desktop row, main navigation item and primary control to 36 px. Use 8 px between related controls, 12 px for common padding and 16 px between sections. Allow 44 px for narrow list rows. Increase row height for wrapping, zoom and longer translations. Keep the label and action available.

Soft gives status labels 6 px corners, controls 8 px, groups 12 px and large panels 16 px. Use rules and spacing to separate ordinary content. Keep panels flat. Give the primary action a shallow edge and reserve larger shadows for floating menus and dialogs.

## Colour and emphasis

Use a white workspace in light mode and deep green-black in dark mode. The interface has three distinct signals. Deep teal anchors navigation. Mint shows the current destination. Marigold identifies the main action. Use restrained links and secondary actions to keep that hierarchy clear.

| Role | Light | Dark |
| --- | --- | --- |
| Workspace | #FFFFFF | #07191C |
| Main text | #102E2E | #F6FCF3 |
| Secondary text | #405D5D | #B4CDC8 |
| Navigation | #003F40 | #002E32 |
| Link on workspace | #00645C | #65E6CB |
| Current destination | #8CEBD2 | #8CEBD2 |
| Text on mint | #003532 | #003532 |
| Primary action | #FFBF47 | #FFBF47 |
| Text on Marigold | #332100 | #332100 |

Keep coloured light and illustration in bounded areas such as a record header. Use a quiet surface behind data. Give a chart a key and readable values. Distinguish sources independently of success or failure.

## Status and icons

Keep seven meanings. The product supplies the specific words and the reason. Show the words alongside a distinct symbol. Use a tested tint for success, warning, failure, running and queued. Information and retired items can sit directly on the row. Give every state a backing surface over artwork. Use `--color-status-<state>` on `--color-status-<state>-bg` when you need a backing. Information and retired items share the neutral pair. Running and queued items share the process pair.

| Meaning | Example | Symbol |
| --- | --- | --- |
| Success | Compliant or Configured | Tick in a circle |
| Warning | Stale check-in or Needs setup | Clock for age, triangle for setup |
| Failure | Non-compliant | Exclamation in an octagon |
| Information | Not evaluated | Minus in a circle |
| Running | Running | Play in a circle |
| Queued | Queued | Hourglass |
| Retired | Retired | Archive box |

A stale check-in describes the age of the evidence. Keep the last compliance verdict separately in the record and export. A device can be stale and still have no verdict. Use the same warning in a saved view as in the corresponding row. Reserve the ticked shield for the Compliance section.

Use Phosphor duotone across web interfaces. Give the second shade 34% opacity. Use bold arrows, chevrons, menu lines, close symbols and standalone ticks. Supply a name for each icon-only control. Hide decorative symbols from screen readers.

## Motion

Use Glide for 160 ms with a decelerating curve, cubic-bezier(.22, .74, .3, 1). Move the highlight to the new filter or tab. Make the new contents readable immediately. Keep text opaque. A second action replaces an unfinished transition. With reduced motion, switch instantly and keep the selected item and focus clear.

## Signal

The active family has four marks. Use the lifted tile for m7kni, the docs hub and products without their own mark. BrewMDM uses a cup and plus. TrustHeader uses an envelope and ring. The BrewMDM agent uses a simplified monochrome cup and plus at 18 px in the menu bar.

Use the [Signal files](brand/construction.md) for each background. Pair mint and Marigold on Deep teal. On white use #005753 and the deeper amber #B25500. Preserve the gap between the body and badge in single-colour use. Keep wordmarks as live text with the original capitalisation. Check each product mark at 16 and 24 px and in its real header. The personal monogram remains separate.

## Interaction rules

Keep the product voice calm, direct and in the second person. Use sentence case, short verb-first buttons, literal quantities and a reason for anything that needs attention. Keep the personal author's own voice. Write visible status labels in sentence case. Keep the underlying state code separate.

For an empty list, explain why it is empty and offer the next useful step. Keep existing rows visible during refresh. Give a first load a meaningful label. State which part failed and offer recovery there. Show progress as a number only when measured.

For a selection, show the affected count and scope before acting. For a destructive action, name the target, say what changes and what stays safe, and use the action's own verb. Start focus on Cancel. Return focus to the trigger or the next meaningful control after closing.

## Acceptance rules

Keep the automated WCAG AA contrast gate in both themes. Require at least 4.5 to 1 for ordinary text and 3 to 1 for large text and essential control boundaries, symbols and focus indicators. Test each status on its actual backing, including hover, focus and selection. Measure text over artwork and during motion. Keep keyboard access, visible focus, readable zoom and reduced motion in the review.

Use the shared tokens as the source of colour, spacing, type and motion. Keep CSS and Swift output. Native apps use platform controls. Web apps share components for lists, records, settings and common states. Products own their data, permissions, actions and wording. Static sites can consume the shared styles, font and marks without a component runtime.

Before committing to a new shared component interface, exercise it in two contexts such as the BrewMDM console and a representative analytics demo. Use the same fixtures across light and dark for each example. Verify the built components and their installed examples in a consumer. Check the full catalogue before a release.
