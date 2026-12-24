import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

// 40px controls carry a transparent margin, so the pointer target still reaches 48px.
const buttonVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center rounded-md border whitespace-nowrap transition-colors after:absolute after:-inset-y-[5px] after:inset-x-0 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "border-primary bg-primary text-primary-foreground hover:bg-primary-hover",
        outline: "border-input bg-card text-foreground hover:bg-accent",
        ghost: "border-transparent text-primary hover:bg-accent",
        destructive: "border-transparent text-destructive hover:bg-destructive-soft",
      },
      size: {
        default: "h-10 gap-2 px-4 type-action [&_svg]:size-4.5",
        compact: "h-10 gap-2 px-3 type-action [&_svg]:size-4.5",
        // For table rows. Its own target is only 40px high, so let the whole row open it.
        sm: "h-8 gap-1.5 px-2.5 type-small-strong [&_svg]:size-3.5",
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
