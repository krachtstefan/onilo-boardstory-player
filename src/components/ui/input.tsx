import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "cn";

export function Input({ className, ...props }: InputPrimitive.Props) {
  return (
    <InputPrimitive
      data-slot="input"
      className={cn(
        "h-10 w-full rounded-md border border-input bg-card px-3 type-body placeholder:text-placeholder",
        className,
      )}
      {...props}
    />
  );
}
