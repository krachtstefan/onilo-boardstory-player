import { raised } from "@/components/ui/raised";
import { Button } from "@base-ui/react/button";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type { ReactNode } from "react";

type PlayerKeyProps = Omit<Button.Props, "children"> &
  Pick<VariantProps<typeof raised>, "tone"> & {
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
        "group/raised flex w-20 flex-col items-center gap-1.5 type-control whitespace-nowrap focus-visible:outline-none data-disabled:cursor-not-allowed data-disabled:text-disabled-foreground",
        "@max-[745px]/listening:w-16 @max-[745px]/listening:text-base",
        tone === "destructive" && "text-destructive",
        className,
      )}
      {...props}
    >
      {/* The size excludes padding and border, so the icon's own size can't change the key's. */}
      <span
        className={cn(
          raised({ tone }),
          "box-content h-7 w-19 @max-[745px]/listening:w-15 [&_svg]:size-7",
        )}
      >
        {icon}
      </span>
      {label}
    </Button>
  );
}

/** A key is wide enough for its word, so the gap between the boxes is the gap a child sees. */
export function PlayerKeys({ children }: { children: ReactNode }) {
  return <div className="flex items-end gap-3 @max-[745px]/listening:gap-2">{children}</div>;
}
