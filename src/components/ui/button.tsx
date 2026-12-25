import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const disabledBox = "data-disabled:border-disabled-border data-disabled:bg-disabled";

// 40px controls carry a transparent margin, so the pointer target still reaches 48px.
//
// Contrast themes drop all colors and shadows, so a pressed button takes a color of theirs. Its text
// keeps the default color, because Chrome puts a background in the page's color behind it.
//
// A link that looks like a button takes these classes. As a `Button`, it would no longer be a link.
export const buttonVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center rounded-md border whitespace-nowrap transition-colors after:absolute after:-inset-y-[5px] after:inset-x-0 data-disabled:cursor-not-allowed data-disabled:text-disabled-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 data-disabled:[&_svg]:text-disabled-icon pressed:duration-0 pressed:[&_svg]:text-current forced-colors:pressed:bg-[Highlight] forced-colors:pressed:[&_svg]:text-[HighlightText]",
  {
    variants: {
      variant: {
        default: `border-primary bg-primary text-primary-foreground hover:bg-primary-hover ${disabledBox} pressed:border-primary-depth pressed:bg-primary-pressed pressed:shadow-button-primary-pressed`,
        outline: `border-input bg-card text-foreground hover:bg-accent ${disabledBox} pressed:border-primary pressed:bg-key-pressed pressed:text-foreground pressed:shadow-button-pressed`,
        ghost:
          "border-transparent text-primary hover:bg-accent data-disabled:bg-transparent pressed:bg-key-pressed",
        destructive: `border-destructive bg-card text-destructive hover:bg-destructive-soft ${disabledBox} pressed:bg-destructive-pressed pressed:shadow-button-destructive-pressed`,
      },
      size: {
        default: "h-10 gap-2 px-4 type-action [&_svg]:size-4.5",
        compact: "h-10 gap-2 px-3 type-action [&_svg]:size-4.5",
        // For table rows. Its own target is only 40px high, so let the whole row open it.
        sm: "h-8 px-2.5 type-small-strong",
        icon: "size-10 after:-inset-x-[5px] [&_svg]:size-5",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
