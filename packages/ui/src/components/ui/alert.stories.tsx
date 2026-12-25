import {
  CheckCircleIcon,
  MinusCircleIcon,
  WarningIcon,
  WarningOctagonIcon,
} from "@phosphor-icons/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { Alert, AlertDescription, AlertTitle } from "./alert";

const meta = {
  title: "Components/Alert",
  component: Alert,
} satisfies Meta<typeof Alert>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AllVariants: Story = {
  render: () => (
    <div className="grid max-w-lg gap-3">
      <Alert>
        <MinusCircleIcon weight="duotone" aria-hidden="true" data-family="phosphor" />
        <AlertTitle>Agent 2.4 is rolling out</AlertTitle>
        <AlertDescription>
          14 of 148 devices updated so far. Existing agents keep checking in.
        </AlertDescription>
      </Alert>
      <Alert variant="ok">
        <CheckCircleIcon weight="duotone" aria-hidden="true" data-family="phosphor" />
        <AlertTitle>Policy applied</AlertTitle>
        <AlertDescription>All 12 selected devices confirmed within 40 seconds.</AlertDescription>
      </Alert>
      <Alert variant="warn">
        <WarningIcon weight="duotone" aria-hidden="true" data-family="phosphor" />
        <AlertTitle>Check-ins degraded</AlertTitle>
        <AlertDescription>
          9 devices have not checked in for over 24 hours. Their state may be stale.
        </AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <WarningOctagonIcon weight="duotone" aria-hidden="true" data-family="phosphor" />
        <AlertTitle>Sync failed</AlertTitle>
        <AlertDescription>
          The control plane could not reach the package mirror. Retrying every 60 seconds.
        </AlertDescription>
      </Alert>
    </div>
  ),
};
