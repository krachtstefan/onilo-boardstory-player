/** A box that points at its control, for the popover and the timeline preview. */
export const callout = {
  box: "rounded-lg border-3 border-primary bg-card shadow-popover",
  // Place it in a parent that ends where the box ends. It overlaps the box's 4px edge by 1px, so no
  // gap can show. Without room above the control, the popover opens below it and the arrow turns.
  arrow:
    "absolute -bottom-3 border-9 border-b-0 border-transparent border-t-primary data-[side=bottom]:-top-2 data-[side=bottom]:bottom-auto data-[side=bottom]:rotate-180",
};
