import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field-error";
import { RaisedButton } from "@/components/ui/raised-button";
import { t } from "@/i18n";
import type { ComponentProps } from "react";

/** Asks before something is lost. The focus starts on the button that keeps it. */
export function ConfirmDialog({
  open,
  onCancel,
  title,
  description,
  action,
  cancel = t("dialog.cancel"),
  onConfirm,
  finalFocus,
  container,
  raised = false,
  busy = false,
  error,
}: {
  open: boolean;
  onCancel: () => void;
  title: string;
  description: string;
  /** The verb on the button that goes ahead. */
  action: string;
  /** What keeping it is called. */
  cancel?: string;
  onConfirm: () => void;
  /** Safari doesn't focus a clicked button, so the dialog can't find its way back alone. */
  finalFocus: ComponentProps<typeof DialogContent>["finalFocus"];
  container?: ComponentProps<typeof DialogContent>["container"];
  /** The children's big keys instead of the teachers' buttons. */
  raised?: boolean;
  /** While it goes ahead, the dialog stays open and takes no other answer. */
  busy?: boolean;
  /** Why it didn't work. The same button tries again. */
  error?: string | undefined;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && onCancel()}>
      <DialogContent
        finalFocus={finalFocus}
        container={container}
        className="max-w-110 gap-4 overflow-auto p-6"
      >
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className="wrap-anywhere">{description}</DialogDescription>
        <FieldError className="mt-0">{error}</FieldError>
        <div className="mt-1 flex flex-wrap justify-end gap-3">
          {raised ? (
            <>
              <DialogClose render={<RaisedButton>{cancel}</RaisedButton>} />
              <RaisedButton
                tone="destructive"
                disabled={busy}
                focusableWhenDisabled
                onClick={onConfirm}
              >
                {action}
              </RaisedButton>
            </>
          ) : (
            <>
              <DialogClose render={<Button variant="outline">{cancel}</Button>} />
              <Button
                variant="destructive"
                disabled={busy}
                focusableWhenDisabled
                onClick={onConfirm}
              >
                {action}
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
