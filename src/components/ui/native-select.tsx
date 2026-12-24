import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { field } from "./field";

export function NativeSelect({ className, ...props }: ComponentProps<"select">) {
  return (
    <div data-slot="native-select-wrapper" className={cn("relative", className)}>
      <select
        data-slot="native-select"
        className={cn(field, "peer h-10 appearance-none pr-9 pl-3")}
        {...props}
      />
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-3 right-3 size-4 text-primary peer-disabled:text-disabled-icon"
      />
    </div>
  );
}
