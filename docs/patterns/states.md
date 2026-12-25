# Empty, loading and error states

Give every list, tab and panel a way to explain missing content. Keep the rest of the page usable.

## Empty

Distinguish an empty collection from a filtered result. Say “No devices match your filters”
and offer **Clear filters** when a search returns nothing. For a new collection, offer a useful
first action when the user can take it.

## Loading

Give the first load a meaningful label and a skeleton that fits the expected content. Keep
existing rows visible during refresh. Announce the update once. Use a phase name for work of
unknown length. Only show a percentage when you can measure it. Respect reduced motion.

## Failure and recovery

Name what failed in that region. Keep any useful data and show when it was last refreshed.
Offer **Try again** when retrying can help. Retain edits and the working set. Give a page-level
error only when the whole workspace is unavailable.

## Confirmation

Use a dismissible toast for success away from the current view. Keep errors that require
action beside the affected control until the user can resolve them.
