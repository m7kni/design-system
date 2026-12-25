import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";
import { Input } from "./input";
import { Label } from "./label";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./sheet";

const meta = {
  title: "Components/Sheet",
  component: Sheet,
} satisfies Meta<typeof Sheet>;
export default meta;
type Story = StoryObj<typeof meta>;

export const SaveView: Story = {
  render: () => (
    <Sheet>
      <SheetTrigger render={<Button variant="outline">Save view</Button>} />
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Save current view</SheetTitle>
          <SheetDescription>
            Saved views appear in the sidebar. Saving keeps your filters and sort order. It clears
            the selection.
          </SheetDescription>
        </SheetHeader>
        <div className="grid gap-1.5 px-4">
          <Label htmlFor="view-name">Name</Label>
          <Input id="view-name" placeholder="Outdated &gt; 5" />
        </div>
        <SheetFooter>
          <SheetClose render={<Button />}>Save view</SheetClose>
          <SheetClose render={<Button variant="ghost" />}>Cancel</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

export const Open: Story = {
  render: () => (
    <Sheet defaultOpen>
      <SheetTrigger render={<Button variant="outline">Save view</Button>} />
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Save current view</SheetTitle>
          <SheetDescription>
            Saved views appear in the sidebar. Saving keeps your filters and sort order. It clears
            the selection.
          </SheetDescription>
        </SheetHeader>
        <div className="grid gap-1.5 px-4">
          <Label htmlFor="view-name-open">Name</Label>
          <Input id="view-name-open" placeholder="Outdated &gt; 5" />
        </div>
        <SheetFooter>
          <SheetClose render={<Button />}>Save view</SheetClose>
          <SheetClose render={<Button variant="ghost" />}>Cancel</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};
