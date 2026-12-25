import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "./command";

const meta = {
  title: "Components/Command",
  component: Command,
} satisfies Meta<typeof Command>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Palette: Story = {
  render: () => (
    <Command
      label="Search devices, packages and actions"
      className="w-96 max-w-[calc(100vw-2rem)] border border-strong bg-raised"
    >
      <CommandInput placeholder="Search devices, packages, actions…" />
      <CommandList>
        <CommandEmpty>No results. Check the spelling or try a hostname.</CommandEmpty>
        <CommandGroup heading="Actions">
          <CommandItem>
            Run brew update <CommandShortcut>⌘U</CommandShortcut>
          </CommandItem>
          <CommandItem>Force check-in</CommandItem>
          <CommandItem>Export CSV</CommandItem>
        </CommandGroup>
        <CommandGroup heading="Devices">
          <CommandItem className="font-medium tabular-nums">mac-eng-0142</CommandItem>
          <CommandItem className="font-medium tabular-nums">mac-eng-0155</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  ),
};
