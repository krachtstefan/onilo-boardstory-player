import { Popover, PopoverContent, PopoverDescription, PopoverTitle } from "@/components/ui/popover";
import { RaisedButton } from "@/components/ui/raised-button";
import type { RefObject } from "react";

/**
 * Says something at the round button: what the browser is about to ask, why a take couldn't start or
 * why it ended. With an action it takes the focus, otherwise it leaves the focus where it is.
 */
export function MainCallout({
  title,
  text,
  action,
  onClose,
  anchor,
  container,
}: {
  title?: string | undefined;
  text: string;
  action?: { label: string; onClick: () => void } | undefined;
  onClose: () => void;
  anchor: RefObject<HTMLButtonElement | null>;
  container: RefObject<HTMLElement | null>;
}) {
  return (
    <Popover
      open
      onOpenChange={(_, { reason, event }) => {
        // The round button does something of its own, which also replaces the callout.
        const onButton = event.target instanceof Node && anchor.current?.contains(event.target);
        if (reason === "outside-press" && !onButton) onClose();
        if (reason !== "escape-key") return;
        onClose();
        if (action) anchor.current?.focus();
      }}
    >
      <PopoverContent
        container={container}
        anchor={anchor}
        {...(!action && { initialFocus: false, finalFocus: false })}
        className="flex w-88 max-w-(--available-width) flex-col items-center gap-3 px-4 pt-3 pb-4 text-center"
      >
        <div>
          {title && <PopoverTitle className="type-control">{title}</PopoverTitle>}
          <PopoverDescription className="text-base/6 font-bold text-balance">
            {text}
          </PopoverDescription>
        </div>
        {action && (
          <RaisedButton tone="primary" onClick={action.onClick}>
            {action.label}
          </RaisedButton>
        )}
      </PopoverContent>
    </Popover>
  );
}
