import { Button } from "@base-ui/react/button";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { raised } from "./raised";

/** A raised key with its text inside, for the children's callouts and dialogs. */
export function RaisedButton({
  tone,
  children,
  className,
  ...props
}: Omit<Button.Props, "className"> &
  Pick<VariantProps<typeof raised>, "tone"> & { className?: string }) {
  return (
    <Button
      data-slot="raised-button"
      className={cn(
        "group/raised type-control whitespace-nowrap focus-visible:outline-none data-disabled:cursor-not-allowed data-disabled:text-disabled-foreground",
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          raised({ tone }),
          "gap-2 px-4",
          // Words are easier to read in black, except for red ones that warn. Icons keep the color of the key.
          tone !== "primary" && tone !== "destructive" && "text-foreground [&_svg]:text-primary",
        )}
      >
        {children}
      </span>
    </Button>
  );
}
