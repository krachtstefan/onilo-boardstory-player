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
import { speedLabel } from "@/playback-speed";
import { passageDuration } from "@/passage";
import { Trash2Icon, XIcon } from "lucide-react";
import { type ComponentProps, useId, useRef, useState } from "react";
import { Trans } from "react-i18next";
import { StudentAvatar } from "@/components/student-avatar";
import { SubmissionPlayer } from "./submission-player";
import {
  type Assessment,
  type AssessmentLevel,
  type Submission,
  assessmentLevels,
  levelLabel,
  recordedOn,
  recordingTitle,
} from "./submissions";

type AssessmentDialogProps = {
  submission: Submission;
  onSave: (assessment: Assessment) => void;
  onDelete: () => void;
};

/** Listen to one submission and assess it. Closing without saving drops the changes. */
export function AssessmentDialog({
  open,
  onClose,
  finalFocus,
  ...props
}: AssessmentDialogProps & {
  open: boolean;
  onClose: () => void;
  finalFocus: ComponentProps<typeof DialogContent>["finalFocus"];
}) {
  const playButton = useRef<HTMLButtonElement>(null);
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        initialFocus={playButton}
        finalFocus={finalFocus}
        className="max-w-270 [@media(max-height:480px)]:overflow-auto"
      >
        {/* Each submission starts with its own saved assessment, even if the dialog stays open. */}
        <DialogForm key={props.submission.id} {...props} playButton={playButton} />
      </DialogContent>
    </Dialog>
  );
}

function DialogForm({
  submission,
  onSave,
  onDelete,
  playButton,
}: AssessmentDialogProps & { playButton: ComponentProps<typeof SubmissionPlayer>["playRef"] }) {
  const { avatar, story, passage, passageLabel, levels, assessment } = submission;
  const [level, setLevel] = useState<AssessmentLevel | null>(assessment?.level ?? null);
  const [note, setNote] = useState(assessment?.note ?? "");
  const [missingLevel, setMissingLevel] = useState(false);
  const id = useId();
  const levelGroup = useRef<HTMLDivElement>(null);
  const { date, time } = recordedOn(submission);

  const save = () => {
    if (level) {
      onSave({ level, note: note.trim() });
      return;
    }
    setMissingLevel(true);
    levelGroup.current?.querySelector<HTMLElement>('[role="radio"]')?.focus();
  };

  return (
    <>
      <header className="flex shrink-0 items-center gap-3 border-b border-divider py-4 pr-4 pl-6 max-[960px]:flex-wrap max-[960px]:gap-y-1.5">
        <StudentAvatar animal={avatar} className="size-11 [&_svg]:size-6" />
        <div className="max-[960px]:min-w-0 max-[960px]:flex-1">
          <DialogTitle>{recordingTitle(submission)}</DialogTitle>
          <DialogDescription className="font-extrabold text-primary italic">
            {story.title}
          </DialogDescription>
        </div>
        <dl className="mr-5 ml-auto flex gap-7 max-[960px]:order-1 max-[960px]:mx-0 max-[960px]:w-full max-[960px]:flex-wrap max-[960px]:gap-y-1.5">
          <Fact term={t("recordings.section")}>{passageLabel}</Fact>
          <Fact term={t("recordings.duration")}>
            {t("time.duration", { time: formatTime(passageDuration(passage)) })}
          </Fact>
          <Fact term={t("recordings.recordedOn")}>
            {date}, {time}
          </Fact>
          <Fact term={t("player.speed")}>
            {speedLabel(passage.speed)}
            {passage.speed !== 1 && ` · ${passage.speed.toLocaleString("de-DE")}×`}
          </Fact>
        </dl>
        <DialogClose
          aria-label={t("assessment.close")}
          render={
            <Button variant="ghost" size="icon">
              <XIcon />
            </Button>
          }
        />
      </header>
      <div className="grid min-h-0 grid-cols-[minmax(0,660fr)_minmax(280px,340fr)] gap-8 overflow-auto px-6 py-5 max-[799px]:grid-cols-1 max-[799px]:gap-6 [@media(max-height:480px)]:shrink-0 [@media(max-height:480px)]:overflow-visible">
        <div className="self-start">
          <SubmissionPlayer
            title={story.title}
            videoUrl={story.videoUrl}
            passage={passage}
            levels={levels}
            playRef={playButton}
          />
        </div>
        <form
          id={`${id}-form`}
          className="flex min-w-0 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <h3 id={`${id}-level`} className="type-section-title">
            {t("assessment.label")}
          </h3>
          <p id={`${id}-saved`} className="mt-0.5 mb-3 type-small text-muted-foreground">
            {assessment ? (
              <Trans
                i18nKey="assessment.saved"
                values={{ level: levelLabel(assessment.level) }}
                components={{ b: <b className="text-foreground" /> }}
              />
            ) : (
              t("assessment.notYet")
            )}
          </p>
          <RadioGroup
            ref={levelGroup}
            aria-labelledby={`${id}-level`}
            aria-describedby={`${id}-saved ${id}-private ${id}-missing`}
            aria-invalid={missingLevel}
            value={level}
            onValueChange={(next) => {
              setLevel(next);
              setMissingLevel(false);
            }}
            className="group/level flex flex-col gap-2"
          >
            {assessmentLevels.map(({ value, label }) => (
              <label
                key={value}
                className="flex h-12 cursor-pointer items-center gap-3 rounded-md border border-input px-3.5 type-action group-aria-invalid/level:border-destructive hover:bg-accent has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-data-checked:border-primary has-data-checked:bg-accent has-data-checked:font-extrabold has-data-checked:inset-ring has-data-checked:inset-ring-primary"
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
            id={`${id}-note`}
            aria-describedby={`${id}-private`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className="mt-2 min-h-24 flex-1 resize-none"
          />
          <p id={`${id}-private`} className="mt-3 type-small text-muted-foreground">
            {t("assessment.private")}
          </p>
        </form>
      </div>
      <footer className="flex shrink-0 flex-wrap items-center gap-3 border-t border-divider px-6 py-4">
        <Button variant="destructive" className="mr-auto" onClick={onDelete}>
          <Trash2Icon />
          {t("assessment.deleteRecording")}
        </Button>
        <DialogClose render={<Button variant="outline">{t("dialog.cancel")}</Button>} />
        <Button type="submit" form={`${id}-form`}>
          {t("assessment.save")}
        </Button>
      </footer>
    </>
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
