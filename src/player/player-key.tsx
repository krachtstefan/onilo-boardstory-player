import { Button } from "@base-ui/react/button";
import { type VariantProps, cva } from "class-variance-authority";
import { cn } from "cn";
import type { ReactNode } from "react";

const face = cva(
  "flex h-13 w-17 items-center justify-center rounded-lg border-2 border-primary shadow-key group-focus-visible/key:outline-3 group-focus-visible/key:outline-offset-4 group-focus-visible/key:outline-ring group-data-disabled/key:border-disabled-border group-data-disabled/key:bg-transparent group-data-disabled/key:text-disabled-icon group-data-disabled/key:shadow-none [&_svg]:size-7",
  {
    variants: {
      tone: {
        default: "bg-card text-primary group-aria-expanded/key:bg-key-pressed",
        primary: "bg-primary text-primary-foreground",
        submit: "bg-submit text-primary",
        record: "bg-card text-record",
        destructive: "bg-card text-destructive",
      },
      // Pressed keys sink into the space their shadow took, so the row stays level.
      pressed: { true: "-mb-1 h-14 bg-key-pressed pt-1 shadow-key-pressed" },
    },
    defaultVariants: { tone: "default" },
  },
);

type PlayerKeyProps = Omit<Button.Props, "children"> &
  Pick<VariantProps<typeof face>, "tone"> & {
    icon: ReactNode;
    label: string;
  };

/** A raised key with its label underneath, used for every secondary control in the student player. */
export function PlayerKey({ icon, label, tone, className, ...props }: PlayerKeyProps) {
  return (
    <Button
      // Disabled keys stay focusable, so focus isn't lost when "Vor" reaches the last section.
      focusableWhenDisabled
      className={cn(
        "group/key flex w-17 flex-col items-center gap-1.5 type-control whitespace-nowrap focus-visible:outline-none data-disabled:cursor-not-allowed data-disabled:text-disabled-foreground",
        tone === "destructive" && "text-destructive",
        className,
      )}
      {...props}
    >
      <span className={face({ tone, pressed: props["aria-pressed"] === true })}>{icon}</span>
      {label}
    </Button>
  );
}

export function PlayerKeys({ children }: { children: ReactNode }) {
  return <div className="flex items-end gap-6">{children}</div>;
}
