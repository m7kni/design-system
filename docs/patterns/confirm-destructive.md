# Destructive confirmation

Use a dialog for an action that removes, quarantines, revokes or permanently changes a target.
Name the target, the consequence and what stays safe.

## Example

**Retire 3 devices?**

These devices will stop receiving operations. Their inventory history will stay available.

Use **Cancel** and **Retire 3 devices** as the actions. Check that this wording is true for the
product. Show any exclusions or hidden selections before the user acts. Use the destructive
button style for the affected action.

## Behaviour

Start focus on Cancel. Keep Tab inside the dialog. Escape and Cancel leave the selection and data
intact. Return focus to the trigger or a meaningful surviving control. Show a failed action in
the dialog and preserve the scope for a retry. Require typed confirmation only when data will
be lost permanently.
