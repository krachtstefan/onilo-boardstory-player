import { cn } from "cn";
import type { ComponentProps } from "react";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "w-full rounded-md border border-input bg-card px-3 py-2.5 type-body placeholder:text-placeholder",
        className,
      )}
      {...props}
    />
  );
}
