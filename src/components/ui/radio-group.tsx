import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";
import { cn } from "cn";

export function RadioGroup<Value>(props: RadioGroupPrimitive.Props<Value>) {
  return <RadioGroupPrimitive data-slot="radio-group" {...props} />;
}

/** A bare radio. Callers style the whole option, so the label and the dot act as one target. */
export function RadioGroupItem<Value>({ className, ...props }: RadioPrimitive.Root.Props<Value>) {
  return (
    <RadioPrimitive.Root
      data-slot="radio-group-item"
      className={cn(
        "size-5 shrink-0 cursor-pointer rounded-full border-2 border-input bg-card data-checked:border-6 data-checked:border-primary data-disabled:cursor-not-allowed data-disabled:border-disabled-border data-disabled:data-checked:border-disabled-icon",
        className,
      )}
      {...props}
    />
  );
}
