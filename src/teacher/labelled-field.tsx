import { type ReactNode, useId } from "react";

/** A field with its label above. The child gets the id that connects the two. */
export function LabelledField({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block type-small-strong">
        {label}
      </label>
      <div className="relative">{children(id)}</div>
    </div>
  );
}
