import { cn } from "cn";
import type { ComponentProps } from "react";
import { field } from "./field";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(field, "block px-3 py-2.5", className)}
      {...props}
    />
  );
}
