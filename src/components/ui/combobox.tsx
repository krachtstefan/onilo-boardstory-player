import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react";
import type { RefObject } from "react";
import { field } from "./field";

/** The first match is highlighted while someone types, so Enter chooses it. */
export function Combobox<Value>(props: ComboboxPrimitive.Root.Props<Value>) {
  return <ComboboxPrimitive.Root autoHighlight {...props} />;
}

/**
 * A button that looks like a field. It shows the choice in one line and never grows with it. The
 * search field is in the popup, so nobody takes this one for a text field.
 */
export function ComboboxTrigger({
  className,
  placeholder,
  ...props
}: Omit<ComboboxPrimitive.Trigger.Props, "children"> & { placeholder?: string }) {
  return (
    <ComboboxPrimitive.Trigger
      data-slot="combobox-trigger"
      className={cn(
        field,
        "group/trigger flex h-10 min-w-0 items-center gap-2 px-3 text-left data-placeholder:text-placeholder",
        className,
      )}
      {...props}
    >
      <span className="min-w-0 flex-1 truncate">
        <ComboboxPrimitive.Value placeholder={placeholder} />
      </span>
      <ChevronDownIcon
        aria-hidden="true"
        className="size-4 shrink-0 text-primary group-disabled/trigger:text-disabled-icon"
      />
    </ComboboxPrimitive.Trigger>
  );
}

/** As wide as the trigger. */
export function ComboboxContent({
  className,
  container,
  ...props
}: ComboboxPrimitive.Popup.Props & {
  /** An element inside `main`. On the body, the popup would be outside of every landmark. */
  container: RefObject<HTMLElement | null>;
}) {
  return (
    <ComboboxPrimitive.Portal container={container}>
      <ComboboxPrimitive.Positioner align="start" sideOffset={4} className="z-50">
        <ComboboxPrimitive.Popup
          data-slot="combobox-content"
          className={cn(
            "flex max-h-[min(--spacing(100),var(--available-height))] w-(--anchor-width) flex-col rounded-lg border border-input bg-card shadow-dialog transition-opacity duration-100 outline-none data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none",
            className,
          )}
          {...props}
        />
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  );
}

/** Filters the list. */
export function ComboboxInput({ className, ...props }: ComboboxPrimitive.Input.Props) {
  return (
    <div className="relative p-2">
      <SearchIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-5 left-5 size-4 text-primary"
      />
      <ComboboxPrimitive.Input
        data-slot="combobox-input"
        className={cn(field, "h-10 pr-3 pl-9", className)}
        {...props}
      />
    </div>
  );
}

/** Says that nothing matches. Always render it, so screen readers announce the text. */
export function ComboboxEmpty({ className, ...props }: ComboboxPrimitive.Empty.Props) {
  return (
    <ComboboxPrimitive.Empty
      data-slot="combobox-empty"
      className={cn("px-4 pt-1.5 pb-3.5 text-muted-foreground empty:p-0", className)}
      {...props}
    />
  );
}

export function ComboboxList({ className, ...props }: ComboboxPrimitive.List.Props) {
  return (
    <ComboboxPrimitive.List
      data-slot="combobox-list"
      className={cn(
        "min-h-0 scroll-py-1.5 overflow-y-auto overscroll-contain p-1.5 pt-0 outline-none data-empty:p-0",
        className,
      )}
      {...props}
    />
  );
}

/** Long texts wrap, because the list is where they have to be told apart. */
export function ComboboxItem({ className, children, ...props }: ComboboxPrimitive.Item.Props) {
  return (
    <ComboboxPrimitive.Item
      data-slot="combobox-item"
      className={cn(
        "flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-1.5 type-body select-none data-highlighted:bg-accent",
        className,
      )}
      {...props}
    >
      <span className="min-w-0 flex-1 wrap-anywhere">{children}</span>
      <ComboboxPrimitive.ItemIndicator className="shrink-0 text-primary">
        <CheckIcon aria-hidden="true" className="size-4.5" />
      </ComboboxPrimitive.ItemIndicator>
    </ComboboxPrimitive.Item>
  );
}
