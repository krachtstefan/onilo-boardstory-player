import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { cn } from "cn";

export function Dialog(props: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

export function DialogClose(props: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

export function DialogContent({
  className,
  container,
  ...props
}: DialogPrimitive.Popup.Props & {
  /** An element inside the player, or the dialog would be invisible in fullscreen. */
  container?: DialogPrimitive.Portal.Props["container"];
}) {
  return (
    // Inside a flex container the portal would otherwise add a gap.
    <DialogPrimitive.Portal container={container} data-slot="dialog-portal" className="contents">
      <DialogPrimitive.Backdrop
        data-slot="dialog-overlay"
        // A question over an open dialog dims that one too.
        forceRender
        className="fixed inset-0 z-50 bg-scrim transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
      />
      <DialogPrimitive.Viewport className="fixed inset-0 z-50 grid place-items-center">
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          className={cn(
            "flex max-h-[calc(100dvh-48px)] w-[calc(100vw-48px)] flex-col overflow-hidden rounded-2xl bg-card text-foreground shadow-dialog transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none",
            className,
          )}
          {...props}
        />
      </DialogPrimitive.Viewport>
    </DialogPrimitive.Portal>
  );
}

export function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("type-dialog-title", className)}
      {...props}
    />
  );
}

export function DialogDescription({ className, ...props }: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-muted-foreground", className)}
      {...props}
    />
  );
}
