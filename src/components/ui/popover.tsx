import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "cn";
import { callout } from "./callout";

export function Popover(props: PopoverPrimitive.Root.Props) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

export function PopoverTrigger(props: PopoverPrimitive.Trigger.Props) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

export function PopoverTitle(props: PopoverPrimitive.Title.Props) {
  return <PopoverPrimitive.Title data-slot="popover-title" {...props} />;
}

export function PopoverDescription(props: PopoverPrimitive.Description.Props) {
  return <PopoverPrimitive.Description data-slot="popover-description" {...props} />;
}

const looks = {
  /** Raised like the children's keys, with an arrow. */
  callout: callout.box,
  /** A short text for teachers, flat like their menus. */
  note: "max-w-(--available-width) rounded-lg border border-input bg-card px-3.5 py-3 type-small shadow-dialog",
};

export function PopoverContent({
  look = "callout",
  className,
  children,
  container,
  anchor,
  side = "top",
  sideOffset = look === "callout" ? 14 : 4,
  ...props
}: PopoverPrimitive.Popup.Props &
  Pick<PopoverPrimitive.Portal.Props, "container"> &
  Pick<PopoverPrimitive.Positioner.Props, "side" | "sideOffset" | "anchor"> & {
    look?: keyof typeof looks;
  }) {
  return (
    <PopoverPrimitive.Portal container={container}>
      <PopoverPrimitive.Positioner
        // Without a trigger, the popover needs something else to point at.
        anchor={anchor}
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
            looks[look],
            "transition-opacity duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none",
            className,
          )}
          {...props}
        >
          {children}
          {look === "callout" && <PopoverPrimitive.Arrow className={callout.arrow} />}
        </PopoverPrimitive.Popup>
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}
