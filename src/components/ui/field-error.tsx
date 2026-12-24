import { cn } from "cn";
import { CircleAlertIcon } from "lucide-react";
import type { ComponentProps } from "react";

/**
 * Says what is wrong and how to fix it. Always render it, empty while there is no error, so screen
 * readers announce the text. The field points to it with `aria-describedby`.
 */
export function FieldError({ className, children, ...props }: ComponentProps<"p">) {
  return (
    <p
      role="alert"
      data-slot="field-error"
      className={cn(
        "mt-1.5 flex gap-1.5 type-small-strong text-destructive empty:hidden",
        className,
      )}
      {...props}
    >
      {children && (
        <>
          <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{children}</span>
        </>
      )}
    </p>
  );
}
