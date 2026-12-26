import { Button } from "@/components/ui/button";
import { type ComponentProps, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";

/** A button that asks before it does something that can't be undone. */
export function ConfirmButton({
  question,
  warning,
  action,
  onConfirm,
  ...button
}: Omit<ComponentProps<typeof Button>, "ref" | "onClick"> & {
  question: string;
  warning: string;
  /** The verb on the button that goes ahead. */
  action: string;
  onConfirm: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button {...button} ref={ref} aria-haspopup="dialog" onClick={() => setAsking(true)} />
      <ConfirmDialog
        open={asking}
        onCancel={() => setAsking(false)}
        title={question}
        description={warning}
        action={action}
        onConfirm={() => {
          setAsking(false);
          onConfirm();
        }}
        finalFocus={ref}
      />
    </>
  );
}
