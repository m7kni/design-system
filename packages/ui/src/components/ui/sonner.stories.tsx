import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";
import { toast } from "sonner";

import { Button } from "./button";
import { Toaster } from "./sonner";

const meta = {
  title: "Components/Toast",
  component: Toaster,
} satisfies Meta<typeof Toaster>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Triggers: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Toaster />
      <Button
        variant="outline"
        onClick={() => toast.success("Policy applied", { description: "12 devices confirmed." })}
      >
        Success
      </Button>
      <Button
        variant="outline"
        onClick={() => toast.warning("Check-ins degraded", { description: "9 devices stale." })}
      >
        Warning
      </Button>
      <Button
        variant="outline"
        onClick={() => toast.error("Sync failed", { description: "Retrying every 60 seconds." })}
      >
        Error
      </Button>
    </div>
  ),
};

function ToastStack() {
  useEffect(() => {
    toast.success("Policy applied", { description: "12 devices confirmed.", duration: Infinity });
    toast.warning("Check-ins degraded", { description: "9 devices stale.", duration: Infinity });
    toast.error("Sync failed", { description: "Retrying every 60 seconds.", duration: Infinity });
    return () => {
      toast.dismiss();
    };
  }, []);
  return (
    <div className="flex flex-wrap gap-2">
      <Toaster expand />
      <Button
        variant="outline"
        onClick={() =>
          toast("Export queued", { description: "The CSV downloads when it is ready." })
        }
      >
        Export CSV
      </Button>
    </div>
  );
}

/** All three tones on screen at once. */
export const Shown: Story = {
  render: () => <ToastStack />,
};
