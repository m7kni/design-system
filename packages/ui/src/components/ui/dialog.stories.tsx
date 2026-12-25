import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef } from "react";

import { Button } from "./button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";

const meta = {
  title: "Components/Dialog",
  component: Dialog,
} satisfies Meta<typeof Dialog>;
export default meta;
type Story = StoryObj<typeof meta>;

function QuarantineDialog({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const cancel = useRef<HTMLButtonElement>(null);
  return (
    <Dialog defaultOpen={defaultOpen}>
      <DialogTrigger render={<Button variant="destructive">Quarantine device</Button>} />
      <DialogContent initialFocus={cancel}>
        <DialogHeader>
          <DialogTitle>Quarantine mac-eng-0161?</DialogTitle>
          <DialogDescription>
            The device stops receiving operations until you release it. All software stays on the
            Mac. You keep its inventory.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose ref={cancel} render={<Button variant="outline" />}>
            Cancel
          </DialogClose>
          <DialogClose render={<Button variant="destructive" />}>Quarantine</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
export const ConfirmDestructive: Story = { render: () => <QuarantineDialog /> };
export const Open: Story = { render: () => <QuarantineDialog defaultOpen /> };
