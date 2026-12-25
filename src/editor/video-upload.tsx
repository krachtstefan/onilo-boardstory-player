import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { t } from "@/i18n";
import { introId } from "@/teacher/teacher-layout";
import { LoaderCircleIcon, UploadIcon } from "lucide-react";
import { useId, useRef } from "react";
import { FileInput } from "./file-input";
import { type Upload, startUpload } from "./upload";

/** Lets the teacher choose a video and shows what happens to it, on the right of the editor's row. */
export function VideoUpload({ upload }: { upload: Upload }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const running = upload.status === "running";
  return (
    <>
      <Button
        className="ml-auto"
        onClick={() => input.current?.click()}
        disabled={running}
        focusableWhenDisabled
        aria-describedby={`${introId} ${id}-progress ${id}-problem`}
      >
        <UploadIcon />
        {t("editor.upload")}
      </Button>
      <FileInput
        ref={input}
        label={t("editor.upload")}
        accept="video/mp4,.mp4"
        onFile={startUpload}
      />
      <output
        id={`${id}-progress`}
        className="order-last flex basis-full items-center justify-end gap-1.5 type-small-strong text-primary empty:hidden"
      >
        {running && (
          <>
            <LoaderCircleIcon
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
            {t("editor.uploading")}
          </>
        )}
      </output>
      <FieldError id={`${id}-problem`} className="order-last mt-0 basis-full justify-end">
        {upload.status === "failed" && t(`editor.uploadProblem.${upload.problem}`)}
      </FieldError>
    </>
  );
}
