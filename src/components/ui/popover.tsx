import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "cn";
import { callout } from "./callout";

export function Popover(props: PopoverPrimitive.Root.Props) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

export function PopoverTrigger(props: PopoverPrimitive.Trigger.Props) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

export function PopoverContent({
  className,
  children,
  container,
  side = "top",
  sideOffset = 14,
  ...props
}: PopoverPrimitive.Popup.Props &
  Pick<PopoverPrimitive.Portal.Props, "container"> &
  Pick<PopoverPrimitive.Positioner.Props, "side" | "sideOffset">) {
  return (
    <PopoverPrimitive.Portal container={container}>
      <PopoverPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        // Base UI measures the first position as fixed. Applied as absolute inside the player, it is off
        // for a frame, and Chrome scrolls there because the focus moves in.
        positionMethod="fixed"
        // Above or below, never beside the trigger: the arrow only points up or down.
        collisionAvoidance={{ fallbackAxisSide: "none" }}
        className="z-40"
      >
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          className={cn(
            callout.box,
            "transition-opacity duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none",
            className,
          )}
          {...props}
        >
          {children}
          <PopoverPrimitive.Arrow className={callout.arrow} />
        </PopoverPrimitive.Popup>
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}
