"use client";

import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import type { HTMLProps } from "@base-ui/react/types";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { cn } from "@/lib/utils";

const TooltipDescriptionContext = React.createContext<{
  popupId: string | undefined;
  setPopupId: React.Dispatch<React.SetStateAction<string | undefined>>;
  handle: TooltipPrimitive.Root.Props["handle"];
} | null>(null);

function TooltipProvider({ delay = 0, ...props }: TooltipPrimitive.Provider.Props) {
  return <TooltipPrimitive.Provider data-slot="tooltip-provider" delay={delay} {...props} />;
}

function Tooltip(props: TooltipPrimitive.Root.Props) {
  const [popupId, setPopupId] = React.useState<string>();
  return (
    <TooltipDescriptionContext.Provider value={{ popupId, setPopupId, handle: props.handle }}>
      <TooltipPrimitive.Root data-slot="tooltip" {...props} />
    </TooltipDescriptionContext.Provider>
  );
}

function TooltipTrigger({ render, handle, ...props }: TooltipPrimitive.Trigger.Props) {
  const context = React.useContext(TooltipDescriptionContext);
  if (!context || (handle && handle !== context.handle)) {
    return (
      <TooltipPrimitive.Trigger
        data-slot="tooltip-trigger"
        handle={handle}
        render={render}
        {...props}
      />
    );
  }

  return (
    <TooltipPrimitive.Trigger
      data-slot="tooltip-trigger"
      handle={handle}
      {...props}
      render={(elementProps, state) => (
        <TooltipTriggerElement
          elementProps={elementProps}
          popupId={state.open ? context.popupId : undefined}
          render={render}
          state={state}
        />
      )}
    />
  );
}

// Use Base UI's own trigger state so controlled tooltips and cancelled events stay in sync.
function TooltipTriggerElement({
  elementProps,
  popupId,
  render,
  state,
}: {
  elementProps: HTMLProps;
  popupId: string | undefined;
  render: TooltipPrimitive.Trigger.Props["render"];
  state: TooltipPrimitive.Trigger.State;
}) {
  const child = React.isValidElement<React.AriaAttributes>(render) ? render : undefined;
  const callerDescription = child?.props["aria-describedby"] ?? elementProps["aria-describedby"];
  const description = popupId
    ? [...new Set([...(callerDescription?.match(/\S+/g) ?? []), popupId])].join(" ")
    : callerDescription;

  return useRender({
    defaultTagName: "button",
    props: { ...elementProps, "aria-describedby": description },
    render:
      child && popupId
        ? React.cloneElement(child, { "aria-describedby": description })
        : typeof render === "function"
          ? (props) => render(props, state)
          : render,
  });
}

function TooltipContent({
  className,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  children,
  id,
  render,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<TooltipPrimitive.Positioner.Props, "align" | "alignOffset" | "side" | "sideOffset">) {
  const setPopupId = React.useContext(TooltipDescriptionContext)?.setPopupId;
  const generatedId = React.useId();
  const renderId = React.isValidElement<{ id?: string }>(render) ? render.props.id : undefined;
  const popupId = renderId ?? id ?? generatedId;
  React.useLayoutEffect(() => {
    if (!setPopupId) return;
    setPopupId(popupId);
    return () => setPopupId((current) => (current === popupId ? undefined : current));
  }, [popupId, setPopupId]);

  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          id={popupId}
          role="tooltip"
          render={render}
          className={cn(
            "z-50 inline-flex w-fit max-w-xs origin-(--transform-origin) items-center gap-1.5 rounded-md bg-inverse px-3 py-2 text-sm text-on-inverse shadow-md dark:border dark:border-strong forced-colors:border forced-colors:border-[CanvasText] has-data-[slot=kbd]:pr-1.5 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-sm transition-transform duration-(--duration-base) ease-(--ease-glide) data-starting-style:-translate-y-1 data-ending-style:-translate-y-1 motion-reduce:transition-none",
            className,
          )}
          {...props}
        >
          {children}
          <TooltipPrimitive.Arrow className="z-50 size-2.5 translate-y-[calc(-50%-2px)] rotate-45 rounded-[2px] bg-inverse fill-inverse data-[side=bottom]:top-1 data-[side=inline-end]:top-1/2! data-[side=inline-end]:-left-1 data-[side=inline-end]:-translate-y-1/2 data-[side=inline-start]:top-1/2! data-[side=inline-start]:-right-1 data-[side=inline-start]:-translate-y-1/2 data-[side=left]:top-1/2! data-[side=left]:-right-1 data-[side=left]:-translate-y-1/2 data-[side=right]:top-1/2! data-[side=right]:-left-1 data-[side=right]:-translate-y-1/2 data-[side=top]:-bottom-2.5" />
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };
