import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { t } from "@/i18n";
import type { ComponentProps } from "react";

/** Asks before something is lost. The focus starts on “Abbrechen”. */
export function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  action,
  onConfirm,
  finalFocus,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  /** The verb on the button that goes ahead. */
  action: string;
  onConfirm: () => void;
  /** Safari doesn't focus a clicked button, so the dialog can't find its way back alone. */
  finalFocus: ComponentProps<typeof DialogContent>["finalFocus"];
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent finalFocus={finalFocus} className="max-w-110 gap-4 overflow-auto p-6">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className="wrap-anywhere">{description}</DialogDescription>
        <div className="mt-1 flex flex-wrap justify-end gap-3">
          <DialogClose render={<Button variant="outline">{t("dialog.cancel")}</Button>} />
          <Button
            variant="destructive"
            onClick={() => {
              onClose();
              onConfirm();
            }}
          >
            {action}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
