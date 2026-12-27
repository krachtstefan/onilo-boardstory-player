import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { t } from "@/i18n";
import { introId } from "@/teacher/teacher-layout";
import { LoaderCircleIcon, UploadIcon } from "lucide-react";
import { type ReactNode, useId, useRef } from "react";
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
        aria-describedby={`${introId} ${id}-problem`}
      >
        {running ? (
          <LoaderCircleIcon className="animate-spin motion-reduce:animate-none" />
        ) : (
          <UploadIcon />
        )}
        {/* Both texts lie in one cell, so the button is always as wide as the longer one. */}
        <span className="grid text-left *:col-start-1 *:row-start-1">
          <ButtonText shown={!running}>{t("editor.upload")}</ButtonText>
          <ButtonText shown={running}>{t("editor.uploading")}</ButtonText>
        </span>
      </Button>
      <FileInput
        ref={input}
        label={t("editor.upload")}
        accept="video/mp4,.mp4"
        onFile={startUpload}
      />
      {/* Always there, or screen readers would miss the text. They may ignore a button's new name. */}
      <output className="sr-only">{running && t("editor.uploadStarted")}</output>
      <FieldError id={`${id}-problem`} className="order-last mt-0 basis-full justify-end">
        {upload.status === "failed" && t(`editor.uploadProblem.${upload.problem}`)}
      </FieldError>
    </>
  );
}

/** While it isn't shown, it takes its space but isn't part of the button's name. */
function ButtonText({ shown, children }: { shown: boolean; children: ReactNode }) {
  return (
    <span aria-hidden={!shown} className={shown ? undefined : "invisible"}>
      {children}
    </span>
  );
}
