import { t } from "@/i18n";
import { SendHorizontalIcon, Trash2Icon } from "lucide-react";
import type { Ref } from "react";
import { FilledMicIcon } from "./icons";
import { PlayerKey, PlayerKeys } from "./player-key";

/** What a student can do with a finished recording: delete it, read again or submit it. */
export function ReviewKeys({
  onDelete,
  onRetry,
  onSubmit,
  submitKey,
}: {
  onDelete: () => void;
  onRetry: () => void;
  onSubmit: () => void;
  submitKey?: Ref<HTMLButtonElement>;
}) {
  return (
    <PlayerKeys>
      <PlayerKey
        tone="destructive"
        aria-haspopup="dialog"
        icon={<Trash2Icon />}
        label={t("player.delete")}
        onClick={onDelete}
      />
      <PlayerKey
        tone="record"
        icon={<FilledMicIcon />}
        label={t("player.retry")}
        aria-label={t("player.retryName")}
        onClick={onRetry}
      />
      <PlayerKey
        ref={submitKey}
        tone="submit"
        aria-haspopup="dialog"
        icon={<SendHorizontalIcon className="fill-current stroke-none" />}
        label={t("player.submit")}
        onClick={onSubmit}
      />
    </PlayerKeys>
  );
}
