# List page

Use `ListPage` to scan records and act on a working set. Give the list the full workspace width.
Keep the toolbar close to the first row.

## Controls

Use `stats` for useful counts and causes. Pass an empty array when the table tells the whole
story. Keep the first segment for all rows. Supply `matchesSegment` for product-specific subsets.
Keep `filter` and `onFilterChange` together when the route needs to retain the query and segment.
Use the same rules for a saved view and its matching filter. Distinguish a filtered result from
an [empty or unavailable collection](states.md).

## Rows

- Use a link for the identifier. Keep names prominent and values aligned with tabular digits.
  Allow 36 px per desktop row and 44 px in a narrow pane. Let translated text and zoom increase
  the height. The optional quiet mode compacts routine rows.
- Pair the status symbol with a sentence-case label and a reason. A clock warns about the age of
  evidence. Keep the last verdict and its time in the [record](detail-page.md). A stale device
  may have no verdict. Preserve both fields in exports.
- Give each failed fact an explicit cue. Use `Meter` with a measured value. Distinguish zero
  from an unavailable measurement. Use relative time in a list and precise time in a record.
- Supply the intended sort order. For severity, put failures and warnings first. A retired
  item carries no current verdict.

## Selection

Use the visible checkboxes and the selected row edge together. The header checkbox acts on the
visible rows. A filter can hide selected rows. Include those rows in the affected count or ask
the user to narrow the scope. For controlled selection pass `selected` and `onSelectedChange`.
Keep stable row IDs. Use the plan column to explain exclusions and waiting items.

Show the scope and the action together in `BulkActionBar`. Follow the
[confirmation pattern](confirm-destructive.md) for destructive changes.
