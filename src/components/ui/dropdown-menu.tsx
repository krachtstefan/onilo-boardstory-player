import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type { RefObject } from "react";

export function DropdownMenu(props: MenuPrimitive.Root.Props) {
  return <MenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
}

/** A `Button` in here looks pressed while the menu is open, because Base UI sets `data-pressed`. */
export function DropdownMenuTrigger(props: MenuPrimitive.Trigger.Props) {
  return <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />;
}

export function DropdownMenuContent({
  className,
  container,
  align = "start",
  ...props
}: MenuPrimitive.Popup.Props & {
  /** An element inside `main`. On the body, the menu would be outside of every landmark. */
  container: RefObject<HTMLElement | null>;
} & Pick<MenuPrimitive.Positioner.Props, "align">) {
  return (
    <MenuPrimitive.Portal container={container}>
      <MenuPrimitive.Positioner align={align} sideOffset={4} className="z-50">
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"
          className={cn(
            "max-h-(--available-height) max-w-(--available-width) overflow-y-auto rounded-lg border border-input bg-card p-1.5 shadow-dialog transition-opacity duration-100 outline-none data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none",
            className,
          )}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

export function DropdownMenuGroup(props: MenuPrimitive.Group.Props) {
  return <MenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />;
}

export function DropdownMenuLabel({ className, ...props }: MenuPrimitive.GroupLabel.Props) {
  return (
    <MenuPrimitive.GroupLabel
      data-slot="dropdown-menu-label"
      className={cn("px-2.5 py-1.5 type-small-strong text-muted-foreground", className)}
      {...props}
    />
  );
}

// The focus ring is inside, because the menu cuts off what sticks out. A disabled entry keeps the
// focus, so screen readers can say why it's locked.
const itemVariants = cva(
  "flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-2.5 type-body select-none focus-visible:-outline-offset-3 data-disabled:cursor-not-allowed data-disabled:text-disabled-foreground [&_svg]:size-4.5 [&_svg]:shrink-0 data-disabled:[&_svg]:text-disabled-icon",
  {
    variants: {
      variant: {
        default: "not-data-disabled:data-highlighted:bg-accent",
        destructive: "text-destructive not-data-disabled:data-highlighted:bg-destructive-soft",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function DropdownMenuItem({
  className,
  variant,
  ...props
}: MenuPrimitive.Item.Props & VariantProps<typeof itemVariants>) {
  return (
    <MenuPrimitive.Item
      data-slot="dropdown-menu-item"
      className={cn(itemVariants({ variant, className }))}
      {...props}
    />
  );
}

/** An entry that is a real link, for example to a download. */
export function DropdownMenuLinkItem({ className, ...props }: MenuPrimitive.LinkItem.Props) {
  return (
    <MenuPrimitive.LinkItem
      data-slot="dropdown-menu-link-item"
      className={cn(itemVariants({ className }))}
      {...props}
    />
  );
}

export function DropdownMenuSeparator({ className, ...props }: MenuPrimitive.Separator.Props) {
  return (
    <MenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("-mx-1.5 my-1.5 h-px bg-divider", className)}
      {...props}
    />
  );
}
