import { FieldError } from "@/components/ui/field-error";
import { t } from "@/i18n";
import { useDuration, usePlayerValue } from "./player-context";

/** The id of the text in place of the picture. It describes every control that has to wait. */
export const videoStatusId = "video-status";

/** Stands where the picture will be until the video has loaded, or says why it can't. */
export function VideoStatus({ isExample }: { isExample: boolean }) {
  const isLoaded = useDuration() > 0;
  const hasFailed = usePlayerValue(readFailure);
  return (
    <div
      id={videoStatusId}
      className="pointer-events-none absolute inset-0 grid place-content-center p-4"
    >
      <FieldError className="mt-0 max-w-110 rounded-md bg-card px-4 py-3">
        {hasFailed && t(isExample ? "editor.exampleNotLoaded" : "editor.uploadNotLoaded")}
      </FieldError>
      {!hasFailed && !isLoaded && (
        <p className="type-action text-muted-foreground">{t("playback.videoLoading")}</p>
      )}
    </div>
  );
}

const readFailure = ({ error }: { error: object | null }) => error !== null;
