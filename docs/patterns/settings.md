# Settings form

Use `SettingsPage` for a related set of changes. The form fills its pane up to a reading width
of 42rem. A [list](list-page.md) can use the full pane beside it.

Give the page one heading. Explain who or what the change affects in the description.
Use a visible label for every field. Use `NativeSelect` for text choices and `Select` for
richer options. Link help and error text to the field.

Pass the submit handler and the actions to the form. Make the submit button explicit and
give other buttons `type="button"`. The product owns validation, permissions, persistence and
unsaved changes. Preserve edits after a failed save. Explain how to recover. Keep destructive
actions separate and [confirm the effect](confirm-destructive.md).
