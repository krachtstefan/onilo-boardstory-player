import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "cn";
import { field } from "./field";

export function Input({ className, ...props }: InputPrimitive.Props) {
  return (
    <InputPrimitive data-slot="input" className={cn(field, "h-10 px-3", className)} {...props} />
  );
}
