import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "./input-group";
import { Kbd } from "./kbd";

const meta = {
  title: "Components/InputGroup",
  component: InputGroup,
} satisfies Meta<typeof InputGroup>;
export default meta;
type Story = StoryObj<typeof meta>;

function SerialFilter() {
  const [serial, setSerial] = useState("C02XK1");
  return (
    <InputGroup>
      <InputGroupAddon>
        <InputGroupText>serial:</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        value={serial}
        onChange={(e) => setSerial(e.target.value)}
        className="tabular-nums"
        aria-label="Serial filter"
      />
      {serial && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon-xs" aria-label="Clear filter" onClick={() => setSerial("")}>
            <XIcon weight="bold" aria-hidden="true" />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}

export const Search: Story = {
  render: () => (
    <div className="grid w-80 max-w-full gap-3">
      <InputGroup>
        <InputGroupAddon>
          <MagnifyingGlassIcon weight="duotone" aria-hidden="true" data-family="phosphor" />
        </InputGroupAddon>
        <InputGroupInput placeholder="Search devices" aria-label="Search devices" />
        <InputGroupAddon align="inline-end">
          <Kbd>/</Kbd>
        </InputGroupAddon>
      </InputGroup>
      <SerialFilter />
    </div>
  ),
};
