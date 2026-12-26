import { StudentAvatar, type Animal, animals } from "@/components/student-avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { RaisedButton } from "@/components/ui/raised-button";
import { t } from "@/i18n";
import { SendHorizontalIcon, XIcon } from "lucide-react";
import { type ComponentProps, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { type Student, lastStudent } from "./student-memory";

const LONGEST_NAME = 40;

type SubmitDialogProps = {
  /** While true, nothing can be pressed twice and the dialog stays open. */
  saving: boolean;
  /** Whether the last try to save failed. */
  failed: boolean;
  onSubmit: (student: Student) => void;
};

/** Asks who has read. Whoever submitted last in this tab only has to say yes. */
export function SubmitDialog({
  open,
  onClose,
  finalFocus,
  container,
  ...props
}: SubmitDialogProps & {
  open: boolean;
  onClose: () => void;
} & Pick<ComponentProps<typeof DialogContent>, "finalFocus" | "container">) {
  const popup = useRef<HTMLDivElement>(null);
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !props.saving && onClose()}>
      <DialogContent
        ref={popup}
        container={container}
        // Not the button that closes it, which comes first.
        initialFocus={() => popup.current?.querySelector<HTMLElement>("[data-first]") ?? true}
        finalFocus={finalFocus}
        className="max-w-120"
      >
        <Question {...props} />
      </DialogContent>
    </Dialog>
  );
}

function Question(props: SubmitDialogProps) {
  // Saving remembers the student, which must not change the dialog while it closes.
  const [known, setKnown] = useState(lastStudent);
  const [switched, setSwitched] = useState(false);
  if (known) {
    return (
      <KnownStudent
        {...props}
        student={known}
        onSomeoneElse={() => {
          setKnown(null);
          setSwitched(true);
        }}
      />
    );
  }
  return <StudentForm {...props} takesFocus={switched} />;
}

function KnownStudent({
  student,
  onSomeoneElse,
  saving,
  failed,
  onSubmit,
}: SubmitDialogProps & {
  student: Student;
  onSomeoneElse: () => void;
}) {
  return (
    <>
      <Header>{t("submission.known", { name: student.name })}</Header>
      <div className="flex min-h-0 flex-col items-center gap-3 overflow-auto px-6 py-5">
        <StudentAvatar animal={student.animal} className="size-26 [&_svg]:size-15" />
        <p className="max-w-full text-center type-dialog-title wrap-anywhere">{student.name}</p>
        <NotSaved failed={failed} />
      </div>
      <Footer>
        <RaisedButton disabled={saving} onClick={onSomeoneElse}>
          <span className="text-foreground">{t("submission.no")}</span>
        </RaisedButton>
        <RaisedButton
          data-first
          tone="submit"
          disabled={saving}
          focusableWhenDisabled
          onClick={() => onSubmit(student)}
        >
          <SendIcon />
          {t("submission.yes")}
        </RaisedButton>
      </Footer>
    </>
  );
}

function focusFirstRadio(group: HTMLElement | null) {
  group?.querySelector<HTMLElement>('[role="radio"]')?.focus();
}

function StudentForm({
  takesFocus,
  saving,
  failed,
  onSubmit,
}: SubmitDialogProps & {
  /** After "Nein, jemand anderes", the button with the focus is gone. */
  takesFocus: boolean;
}) {
  const id = useId();
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [name, setName] = useState("");
  const [missing, setMissing] = useState({ animal: false, name: false });
  const animalGroup = useRef<HTMLDivElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (takesFocus) focusFirstRadio(animalGroup.current);
  }, [takesFocus]);

  function submit() {
    const student = { animal, name: name.trim() };
    if (student.animal && student.name) {
      onSubmit({ animal: student.animal, name: student.name });
      return;
    }
    setMissing({ animal: !student.animal, name: !student.name });
    if (student.animal) nameField.current?.focus();
    else focusFirstRadio(animalGroup.current);
  }

  return (
    <>
      <Header>{t("submission.who")}</Header>
      <form
        id={id}
        noValidate
        className="min-h-0 overflow-auto px-6 py-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!saving) submit();
        }}
      >
        <p id={`${id}-animal`} className="type-section-title">
          {t("submission.chooseAnimal")}
        </p>
        <RadioGroup
          ref={animalGroup}
          aria-labelledby={`${id}-animal`}
          aria-describedby={`${id}-animal-missing`}
          aria-invalid={missing.animal}
          aria-required
          value={animal}
          onValueChange={(next) => {
            setAnimal(next);
            setMissing((current) => ({ ...current, animal: false }));
          }}
          className="group/animals mt-3 grid grid-cols-3 gap-2"
        >
          {animals.map((value, index) => (
            <label
              key={value}
              className="flex cursor-pointer flex-col items-center gap-2 rounded-md border border-input px-1 py-2.5 type-action group-aria-invalid/animals:border-destructive hover:bg-accent has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-data-checked:border-primary has-data-checked:bg-accent has-data-checked:font-extrabold has-data-checked:inset-ring-2 has-data-checked:inset-ring-primary"
            >
              <RadioGroupItem
                value={value}
                data-first={index === 0 || undefined}
                className="sr-only"
              />
              <StudentAvatar animal={value} className="size-16 [&_svg]:size-9" />
              {t(`submission.animals.${value}`)}
            </label>
          ))}
        </RadioGroup>
        <FieldError id={`${id}-animal-missing`}>
          {missing.animal && t("submission.animalMissing")}
        </FieldError>
        <label htmlFor={`${id}-name`} className="mt-6 block type-section-title">
          {t("submission.name")}
        </label>
        <Input
          ref={nameField}
          id={`${id}-name`}
          aria-describedby={`${id}-name-missing`}
          aria-invalid={missing.name}
          aria-required
          autoComplete="off"
          maxLength={LONGEST_NAME}
          value={name}
          onValueChange={(next) => {
            setName(next);
            setMissing((current) => ({ ...current, name: false }));
          }}
          className="mt-2 h-12 text-base"
        />
        <FieldError id={`${id}-name-missing`}>
          {missing.name && t("submission.nameMissing")}
        </FieldError>
        <NotSaved failed={failed} />
      </form>
      <Footer>
        <DialogClose
          disabled={saving}
          render={
            <RaisedButton>
              <span className="text-foreground">{t("dialog.cancel")}</span>
            </RaisedButton>
          }
        />
        <RaisedButton type="submit" form={id} tone="submit" disabled={saving} focusableWhenDisabled>
          <SendIcon />
          {t("player.submit")}
        </RaisedButton>
      </Footer>
    </>
  );
}

function Header({ children }: { children: ReactNode }) {
  return (
    <header className="flex shrink-0 items-center gap-3 border-b border-divider py-4 pr-4 pl-6 [@media(max-height:480px)]:py-2">
      <DialogTitle className="min-w-0 flex-1 truncate">{children}</DialogTitle>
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

function Footer({ children }: { children: ReactNode }) {
  return (
    <footer className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-divider px-6 pt-4 pb-5 [@media(max-height:480px)]:pt-2 [@media(max-height:480px)]:pb-3">
      {children}
    </footer>
  );
}

function NotSaved({ failed }: { failed: boolean }) {
  return <FieldError className="mt-4">{failed && t("submission.notSaved")}</FieldError>;
}

function SendIcon() {
  return <SendHorizontalIcon aria-hidden="true" className="size-5 fill-current stroke-none" />;
}
