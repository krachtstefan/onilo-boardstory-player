import { ConfirmDialog } from "@/components/confirm-dialog";
import { StudentAvatar } from "@/components/student-avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field-error";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { formatTime } from "@/format-time";
import { t } from "@/i18n";
import { passageDuration } from "@/passage";
import { speedLabel } from "@/playback-speed";
import type { Assessment, AssessmentLevel, StoredSubmission } from "@/submission-store";
import { Trash2Icon, XIcon } from "lucide-react";
import {
  type ComponentProps,
  type RefObject,
  useEffect,
  useEffectEvent,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Trans } from "react-i18next";
import { SubmissionPlayer } from "./submission-player";
import { levelLabel, levelOptions, recordedOn, recordingTitle } from "./submissions";
import { useRecordedVoice } from "./use-recorded-voice";
import { useUnsavedChanges } from "./use-unsaved-changes";

type ReviewProps = {
  submission: StoredSubmission;
  open: boolean;
  /** Closes the dialog without asking again. */
  onClose: () => void;
  /** Rejects if nothing was stored. */
  onSave: (assessment: Assessment) => Promise<void>;
  /** Rejects if nothing was deleted. */
  onDelete: () => Promise<void>;
};

type ReviewHandle = { requestClose: () => void };

/** Listen to one submission and assess it. Asks before it drops changes nobody has saved. */
export function AssessmentDialog({
  finalFocus,
  ...props
}: ReviewProps & { finalFocus: ComponentProps<typeof DialogContent>["finalFocus"] }) {
  const { id } = props.submission;
  const review = useRef<ReviewHandle>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const shownId = useRef(id);
  useEffect(() => {
    if (shownId.current === id) return;
    shownId.current = id;
    // Everything that could have the focus belonged to the submission before.
    playButton.current?.focus();
  }, [id]);
  return (
    <Dialog open={props.open} onOpenChange={(next) => !next && review.current?.requestClose()}>
      <DialogContent
        initialFocus={playButton}
        finalFocus={finalFocus}
        className="max-w-270 [@media(max-height:480px)]:overflow-auto"
      >
        {/* Each submission starts with its own assessment and player, even if the dialog stays open. */}
        <Review key={id} {...props} ref={review} playButton={playButton} />
      </DialogContent>
    </Dialog>
  );
}

/** What the teacher has changed. Everything else follows what is stored. */
type Draft = { level?: AssessmentLevel; note?: string };

const unchanged: Draft = {};

/** A change on its way to the database. */
type Write = "idle" | "running" | "failed" | "done";

function Review({
  ref,
  submission,
  open,
  onClose,
  onSave,
  onDelete,
  playButton,
}: ReviewProps & {
  ref: RefObject<ReviewHandle | null>;
  playButton: RefObject<HTMLButtonElement | null>;
}) {
  const saved = submission.assessment;
  const [draft, setDraft] = useState(unchanged);
  const level = draft.level ?? saved?.level ?? null;
  const note = draft.note ?? saved?.note ?? "";
  const isDirty = level !== (saved?.level ?? null) || note.trim() !== (saved?.note ?? "");
  const [missingLevel, setMissingLevel] = useState(false);
  const [question, setQuestion] = useState<"discard" | "delete" | null>(null);
  const [saving, setSaving] = useState<Write>("idle");
  const [deletion, setDeletion] = useState<Write>("idle");
  const isBusy = saving === "running" || deletion === "running";
  const isDone = saving === "done" || deletion === "done";
  const voice = useRecordedVoice(submission.id);
  // Nobody can assess what they can't hear.
  const isLocked = voice.status !== "ready";
  const voiceFailed = voice.status === "failed";
  const unsaved = useUnsavedChanges(open && (isDirty || isBusy));
  const latestUnsaved = useRef(unsaved);
  useEffect(() => {
    latestUnsaved.current = unsaved;
  });

  const id = useId();
  const levelGroup = useRef<HTMLDivElement>(null);
  const noteField = useRef<HTMLTextAreaElement>(null);
  const deleteButton = useRef<HTMLButtonElement>(null);
  const isClosing = useRef(false);
  const title = recordingTitle(submission);

  function close() {
    isClosing.current = true;
    onClose();
  }

  function leave() {
    isClosing.current = true;
    unsaved.leave();
  }

  useImperativeHandle(ref, () => ({
    requestClose() {
      if (isBusy) return;
      if (isDirty) setQuestion("discard");
      else close();
    },
  }));

  // The teacher can press Back while a change is being stored. Go there instead of to the list.
  const finish = useEffectEvent(() => {
    if (unsaved.isLeaving) leave();
    else if (isDone) close();
  });
  const isFinished = isDone || (unsaved.isLeaving && !isBusy && !isDirty);
  useEffect(() => {
    if (isFinished) finish();
  }, [isFinished]);

  const asksToDiscard = !isBusy && !isDone && (question === "discard" || unsaved.isLeaving);
  useEffect(() => {
    // The question would be invisible behind the picture.
    if (asksToDiscard && document.fullscreenElement) void document.exitFullscreen();
  }, [asksToDiscard]);

  async function save() {
    if (isLocked || isBusy) return;
    if (!level) {
      setMissingLevel(true);
      levelGroup.current?.querySelector<HTMLElement>('[role="radio"]')?.focus();
      return;
    }
    setSaving("running");
    try {
      await onSave({ level, note: note.trim() });
      setSaving("done");
    } catch {
      setSaving("failed");
    }
  }

  async function remove() {
    if (isBusy) return;
    setDeletion("running");
    try {
      await onDelete();
      setDeletion("done");
    } catch {
      setDeletion("failed");
      // The teacher may have pressed Back in the meantime. They would miss that it didn't work.
      latestUnsaved.current.stay();
    }
  }

  return (
    <>
      <ReviewHeader submission={submission} />
      <div className="grid min-h-0 grid-cols-[minmax(0,660fr)_minmax(280px,340fr)] gap-8 overflow-auto px-6 py-5 max-[799px]:grid-cols-1 max-[799px]:gap-6 [@media(max-height:480px)]:shrink-0 [@media(max-height:480px)]:overflow-visible">
        <div className="self-start">
          <SubmissionPlayer
            submission={submission}
            voice={voice}
            active={open}
            playRef={playButton}
          />
        </div>
        <form
          id={`${id}-form`}
          className="flex min-w-0 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <h3 id={`${id}-level`} className="type-section-title">
            {t("assessment.label")}
          </h3>
          <p id={`${id}-saved`} className="mt-0.5 mb-3 type-small text-muted-foreground">
            {saved ? (
              <Trans
                i18nKey={voiceFailed ? "assessment.savedLocked" : "assessment.saved"}
                values={{ level: levelLabel(saved.level) }}
                components={{ b: <b className="text-foreground" /> }}
              />
            ) : (
              t("assessment.notYet")
            )}
            {voiceFailed && ` ${t("assessment.locked")}`}
          </p>
          <RadioGroup
            ref={levelGroup}
            aria-labelledby={`${id}-level`}
            aria-describedby={`${id}-saved ${id}-private ${id}-missing`}
            aria-invalid={missingLevel}
            readOnly={isLocked || isBusy}
            value={level}
            onValueChange={(next) => {
              if (next) setDraft({ ...draft, level: next });
              setMissingLevel(false);
            }}
            className="group/level flex flex-col gap-2"
          >
            {levelOptions.map(({ value, label }) => (
              <label
                key={value}
                className="flex h-12 cursor-pointer items-center gap-3 rounded-md border border-input px-3.5 type-action group-aria-invalid/level:border-destructive hover:bg-accent has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-data-checked:border-primary has-data-checked:bg-accent has-data-checked:font-extrabold has-data-checked:inset-ring has-data-checked:inset-ring-primary has-data-readonly:cursor-default has-data-readonly:bg-disabled has-data-readonly:*:cursor-default"
              >
                <RadioGroupItem value={value} className="focus-visible:outline-none" />
                {label}
              </label>
            ))}
          </RadioGroup>
          <FieldError id={`${id}-missing`}>
            {missingLevel && t("assessment.missingLevel")}
          </FieldError>
          <label htmlFor={`${id}-note`} className="mt-6 type-section-title">
            {t("assessment.note")}{" "}
            <span className="text-sm font-semibold text-muted-foreground">
              {t("assessment.optional")}
            </span>
          </label>
          <Textarea
            ref={noteField}
            id={`${id}-note`}
            aria-describedby={`${id}-private`}
            readOnly={isLocked || isBusy}
            value={note}
            onChange={(event) => setDraft({ ...draft, note: event.target.value })}
            className="mt-2 min-h-24 flex-1 resize-none read-only:bg-disabled"
          />
          <p id={`${id}-private`} className="mt-3 type-small text-muted-foreground">
            {t("assessment.private")}
          </p>
        </form>
      </div>
      <footer className="flex shrink-0 flex-wrap items-center gap-3 border-t border-divider px-6 py-4">
        <Button
          ref={deleteButton}
          variant="destructive"
          aria-haspopup="dialog"
          disabled={isBusy}
          focusableWhenDisabled
          onClick={() => setQuestion("delete")}
        >
          <Trash2Icon />
          {t("assessment.deleteRecording")}
        </Button>
        <FieldError id={`${id}-notSaved`} className="mt-0 flex-1 basis-64 justify-end text-balance">
          {saving === "failed" && t("assessment.notSaved")}
        </FieldError>
        <div className="ml-auto flex flex-wrap gap-3">
          <Button variant="outline" disabled={isBusy} focusableWhenDisabled onClick={close}>
            {t("dialog.cancel")}
          </Button>
          <Button
            type="submit"
            form={`${id}-form`}
            disabled={isLocked || isBusy}
            focusableWhenDisabled
            aria-describedby={isLocked ? `${id}-saved` : `${id}-notSaved`}
          >
            {t("assessment.save")}
          </Button>
        </div>
      </footer>
      <ConfirmDialog
        open={open && asksToDiscard}
        onCancel={() => {
          setQuestion(null);
          unsaved.stay();
        }}
        title={t("assessment.discardQuestion")}
        description={t("assessment.discardWarning")}
        action={t("assessment.discard")}
        cancel={t("assessment.keepEditing")}
        onConfirm={() => {
          setQuestion(null);
          if (unsaved.isLeaving) leave();
          else close();
        }}
        finalFocus={() => !isClosing.current && noteField.current}
      />
      <ConfirmDialog
        open={open && question === "delete" && !asksToDiscard}
        onCancel={() => {
          setQuestion(null);
          setDeletion("idle");
        }}
        title={t("assessment.deleteQuestion", { recording: title })}
        description={t("assessment.deleteWarning")}
        action={t("assessment.delete")}
        busy={deletion === "running"}
        error={deletion === "failed" ? t("assessment.notDeleted") : undefined}
        onConfirm={() => void remove()}
        finalFocus={() => !isClosing.current && deleteButton.current}
      />
    </>
  );
}

function ReviewHeader({ submission }: { submission: StoredSubmission }) {
  const { animal, storyTitle, passageLabel, speed } = submission;
  const { date, time } = recordedOn(submission);
  return (
    <header className="flex shrink-0 items-center gap-3 border-b border-divider py-4 pr-4 pl-6 max-[960px]:flex-wrap max-[960px]:gap-y-1.5">
      <StudentAvatar animal={animal} className="size-11 [&_svg]:size-6" />
      <div className="min-w-0 flex-1 wrap-anywhere">
        <DialogTitle>{recordingTitle(submission)}</DialogTitle>
        <DialogDescription className="font-extrabold text-primary italic">
          {storyTitle}
        </DialogDescription>
      </div>
      <dl className="mr-5 flex shrink-0 gap-7 max-[960px]:order-1 max-[960px]:mr-0 max-[960px]:w-full max-[960px]:flex-wrap max-[960px]:gap-y-1.5">
        <Fact term={t("recordings.section")}>
          {/* It contains the title of a section, which can be long. */}
          <span className="block w-max max-w-48 wrap-anywhere whitespace-normal max-[960px]:max-w-full">
            {passageLabel}
          </span>
        </Fact>
        <Fact term={t("recordings.duration")}>
          {t("time.duration", { time: formatTime(passageDuration(submission)) })}
        </Fact>
        <Fact term={t("recordings.recordedOn")}>
          {date}, {time}
        </Fact>
        <Fact term={t("player.speed")}>
          {speedLabel(speed)} · {speed.toLocaleString("de-DE")}×
        </Fact>
      </dl>
      <DialogClose
        aria-label={t("dialog.close")}
        render={
          <Button variant="ghost" size="icon">
            <XIcon />
          </Button>
        }
      />
    </header>
  );
}

function Fact({ term, children }: { term: string; children: ComponentProps<"dd">["children"] }) {
  return (
    <div>
      <dt className="type-caption text-muted-foreground">{term}</dt>
      <dd className="mt-0.5 type-action whitespace-nowrap tabular-nums">{children}</dd>
    </div>
  );
}
