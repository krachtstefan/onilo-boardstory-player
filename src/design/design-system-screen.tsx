import { OniloLogo } from "@/components/onilo-logo";
import { Button } from "@/components/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@/components/ui/combobox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { RaisedButton } from "@/components/ui/raised-button";
import { Textarea } from "@/components/ui/textarea";
import { Toaster, createToastManager } from "@/components/ui/toast";
import { exampleStory } from "@/example-story";
import { t } from "@/i18n";
import { MutedIcon, NextIcon } from "@/player/icons";
import { HeadphoneHint } from "@/player/headphone-hint";
import { MainAction } from "@/player/main-action";
import { MainCallout } from "@/player/main-callout";
import { PlaybackSettings } from "@/player/playback-settings";
import type { PlaybackSpeed } from "@/playback-speed";
import { PlayerKey } from "@/player/player-key";
import { RecordingStatus } from "@/player/recording-status";
import { ReviewKeys } from "@/player/review-keys";
import { TransportKeys } from "@/player/transport-keys";
import { RecordingTimeline } from "@/player/recording-timeline";
import type { Student } from "@/player/student-memory";
import { SubmitDialog } from "@/player/submit-dialog";
import { StoryPlayer, StoryVideo } from "@/player/story-player";
import { StoryProgress, StoryTimeline } from "@/player/story-timeline";
import { VolumeSlider } from "@/player/volume-slider";
import { positionAt } from "@/sections";
import { AssessmentBadge } from "@/teacher/assessment-badge";
import { KeyButton } from "@/teacher/key-button";
import { StudentAvatar, animals } from "@/components/student-avatar";
import { assessmentLevels } from "@/teacher/submissions";
import { useMediaState } from "@vidstack/react";
import {
  FileUpIcon,
  PlayIcon,
  SlidersHorizontalIcon,
  StepForwardIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { type ComponentProps, useRef, useState } from "react";
import { microphoneLevels, voiceLevels } from "./fixtures";
import { Foundations } from "./foundations";
import { Sample, Samples, Section } from "./sample";

/** Every shared part in every state. Goes away with the design route. */
export function DesignSystemScreen() {
  return (
    <main className="mx-auto flex max-w-300 flex-col gap-5 px-4 py-6 min-[1201px]:pl-36">
      <header>
        <OniloLogo />
        <h1 className="mt-4 type-heading text-primary">Designsystem</h1>
        <p className="text-muted-foreground">
          Alle gemeinsamen Teile mit ihren Zuständen. Hover, Klick und Fokus zeigen sich mit Maus
          und Tabulatortaste.
        </p>
      </header>
      <PlayerKeyStates />
      <PlayerParts />
      <RecordingParts />
      <TeacherButtons />
      <FormFields />
      <TeacherParts />
      <Foundations />
    </main>
  );
}

const nothing = () => undefined;

const mainActions = [
  { action: "record", label: "Vorlesen und aufnehmen" },
  { action: "cancel", label: "Abbrechen" },
  { action: "wait", label: "Abbrechen" },
  { action: "stop", label: "Aufnahme stoppen" },
  { action: "play", label: "Aufnahme anhören" },
  { action: "pause", label: "Pause" },
] as const;

function PlayerKeyStates() {
  return (
    <>
      <Section title="Taste" source="player/player-key.tsx" surface="player">
        <Samples>
          <Sample label="default">
            <PlayerKey icon={<NextIcon />} label="Vor" />
          </Sample>
          <Sample label="primary">
            <PlayerKey
              tone="primary"
              icon={<PlayIcon className="fill-current" />}
              label="Abspielen"
            />
          </Sample>
          <Sample label="destructive, record, submit (ReviewKeys)">
            <ReviewKeys onDelete={nothing} onRetry={nothing} onSubmit={nothing} />
          </Sample>
        </Samples>
        <div className="mt-8">
          <Samples>
            <Sample label="Fokus">
              <PlayerKey
                icon={<MutedIcon />}
                label="Ton aus"
                className="[&>span]:outline-3 [&>span]:outline-offset-4 [&>span]:outline-ring"
              />
            </Sample>
            <Sample label="Eingeschaltet">
              <PlayerKey icon={<MutedIcon />} label="Ton aus" aria-pressed />
            </Sample>
            <Sample label="Geöffnet">
              <PlayerKey icon={<SlidersHorizontalIcon />} label="Mehr" aria-expanded />
            </Sample>
            <Sample label="Gesperrt">
              <PlayerKey icon={<NextIcon />} label="Vor" disabled />
            </Sample>
            <Sample label="Gesperrt, primary">
              <PlayerKey
                tone="primary"
                icon={<PlayIcon className="fill-current" />}
                label="Abspielen"
                disabled
              />
            </Sample>
          </Samples>
        </div>
      </Section>
      <Section title="Hauptaktion" source="player/main-action.tsx" surface="player">
        <Samples>
          {mainActions.map(({ action, label }) => (
            <Sample key={action} label={action}>
              <MainAction action={action} label={label} onClick={nothing} />
            </Sample>
          ))}
          <Sample label="wait, mit Countdown">
            <MainAction action="wait" count={3} label="Abbrechen" onClick={nothing} />
          </Sample>
        </Samples>
      </Section>
    </>
  );
}

const textButtonTones = [
  { tone: "default", label: "Abbrechen" },
  { tone: "primary", label: "Weiter" },
  { tone: "submit", label: "Abgeben" },
  { tone: "destructive", label: "Löschen" },
] as const;

/** What children see around a recording. */
function RecordingParts() {
  return (
    <Section title="Hinweise und Abgeben" source="player/, components/ui/" surface="player">
      <div className="flex flex-col gap-8">
        <Samples>
          {textButtonTones.map(({ tone, label }) => (
            <Sample key={tone} label={`RaisedButton, ${tone}`}>
              <RaisedButton tone={tone}>{label}</RaisedButton>
            </Sample>
          ))}
          <Sample label="RaisedButton, gesperrt">
            <RaisedButton tone="submit" disabled>
              Abgeben
            </RaisedButton>
          </Sample>
        </Samples>
        <Samples>
          <Sample label="MainCallout, mit Frage">
            <ExampleCallout
              label="Frage zeigen"
              title={t("player.askTitle")}
              text={t("player.askText")}
              actionLabel={t("player.askNext")}
            />
          </Sample>
          <Sample label="MainCallout, nur Text">
            <ExampleCallout label="Hinweis zeigen" text={t("player.notHeard")} />
          </Sample>
          <Sample label="HeadphoneHint" className="pt-16">
            <div className="relative ml-20 w-fit">
              <HeadphoneHint visible />
              <PlayerKey icon={<MutedIcon />} label="Ton aus" />
            </div>
          </Sample>
        </Samples>
        <Samples>
          <Sample label="SubmitDialog, erstes Mal">
            <ExampleSubmitDialog label="Wer bist du?" known={null} />
          </Sample>
          <Sample label="SubmitDialog, danach">
            <ExampleSubmitDialog label="Bist du Leni?" known={{ animal: "rabbit", name: "Leni" }} />
          </Sample>
          <Sample label="SubmitDialog, nicht gespeichert">
            <ExampleSubmitDialog
              failed
              label="Fehler beim Speichern"
              known={{ animal: "rabbit", name: "Leni" }}
            />
          </Sample>
        </Samples>
      </div>
    </Section>
  );
}

function ExampleCallout({
  label,
  title,
  text,
  actionLabel,
}: {
  label: string;
  title?: string;
  text: string;
  actionLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);
  return (
    <div ref={box}>
      <RaisedButton ref={button} onClick={() => setOpen(!open)}>
        {label}
      </RaisedButton>
      {open && (
        <MainCallout
          title={title}
          text={text}
          action={actionLabel ? { label: actionLabel, onClick: close } : undefined}
          onClose={close}
          anchor={button}
          container={box}
        />
      )}
    </div>
  );
}

function ExampleSubmitDialog({
  label,
  known,
  failed = false,
}: {
  label: string;
  known: Student | null;
  failed?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <>
      <RaisedButton ref={button} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {label}
      </RaisedButton>
      <SubmitDialog
        open={open}
        onClose={() => setOpen(false)}
        known={known}
        saving={false}
        failed={failed}
        onSubmit={() => setOpen(false)}
        finalFocus={button}
      />
    </>
  );
}

function PlayerParts() {
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [settingsOpen, setSettingsOpen] = useState(false);
  return (
    <Section title="Zeitleisten, Lautstärke und Einstellungen" source="player/" surface="player">
      <StoryPlayer
        title={exampleStory.title}
        videoUrl={exampleStory.videoUrl}
        policy={{ phase: "listening", speed }}
        settingsOpen={settingsOpen}
        className="gap-6"
      >
        <MediaParts speed={speed} onSpeedChange={setSpeed} onSettingsOpenChange={setSettingsOpen} />
      </StoryPlayer>
    </Section>
  );
}

/** These parts read Vidstack's state, so they need a real player around them. */
function MediaParts({
  speed,
  onSpeedChange,
  onSettingsOpenChange,
}: {
  speed: PlaybackSpeed;
  onSpeedChange: (speed: PlaybackSpeed) => void;
  onSettingsOpenChange: (open: boolean) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const currentTime = useMediaState("currentTime");
  // The two fixed samples need a length before the video has loaded.
  const duration = useMediaState("duration") || 178.5;
  const [elapsed, setElapsed] = useState(14);
  const { sections, videoUrl } = exampleStory;
  return (
    // The popover opens in the outer box, where it adds no gap.
    <div ref={box}>
      <div className="flex flex-col gap-6">
        <Sample label="StoryTimeline">
          <StoryTimeline
            position={positionAt(sections, currentTime, duration)}
            videoUrl={videoUrl}
          />
        </Sample>
        <Sample label="StoryProgress (während der Aufnahme)">
          <StoryProgress position={positionAt(sections, 120, duration)} />
        </Sample>
        <Sample label="StoryProgress ohne Abschnitte">
          <StoryProgress position={positionAt([], 120, duration)} />
        </Sample>
        <Sample label="TransportKeys ohne Abschnitte">
          <TransportKeys position={positionAt([], currentTime, duration)} />
        </Sample>
        <Sample label="RecordingTimeline">
          <RecordingTimeline
            label="Zeitleiste einer Aufnahme"
            levels={voiceLevels.slice(0, 58)}
            elapsed={elapsed}
            duration={42}
            onSeek={setElapsed}
          />
        </Sample>
        <div className="flex flex-wrap items-end gap-x-10 gap-y-6">
          <Sample label="StoryVideo" className="w-60">
            <StoryVideo className="rounded-xl" />
          </Sample>
          <Sample label="RecordingStatus">
            <RecordingStatus levels={microphoneLevels} elapsed={22} />
          </Sample>
          <Sample label="RecordingStatus, stilles Mikrofon">
            <RecordingStatus silent levels={microphoneLevels} elapsed={22} />
          </Sample>
          <Sample label="PlaybackSettings">
            <PlaybackSettings
              speed={speed}
              onSpeedChange={onSpeedChange}
              onOpenChange={onSettingsOpenChange}
              container={box}
            />
          </Sample>
          <Sample label="Tempo gesperrt">
            <PlaybackSettings speed={0.75} onOpenChange={onSettingsOpenChange} container={box} />
          </Sample>
          <Sample label="VolumeSlider" className="w-50">
            <VolumeSlider />
          </Sample>
        </div>
        <div className="flex flex-wrap items-center gap-x-10 gap-y-6">
          <Sample label="RecordingTimeline, compact" className="min-w-80 flex-1">
            <RecordingTimeline
              compact
              label="Kompakte Zeitleiste einer Aufnahme"
              levels={voiceLevels}
              elapsed={elapsed}
              duration={42}
              onSeek={setElapsed}
            />
          </Sample>
          <Sample label="VolumeSlider, compact" className="w-30">
            <VolumeSlider compact />
          </Sample>
        </div>
      </div>
    </div>
  );
}

const buttonStates = [
  { suffix: "", props: {} },
  { suffix: ", gesperrt", props: { disabled: true } },
  { suffix: ", gedrückt", props: { "data-pressed": "" } },
];

function TeacherButtons() {
  return (
    <Section
      title="Button für Lehrkräfte"
      source="components/ui/button.tsx, teacher/key-button.tsx"
    >
      <div className="flex flex-col gap-6">
        {buttonStates.map(({ suffix, props }) => (
          <Samples key={suffix}>
            <Sample label={`default${suffix}`}>
              <Button {...props}>Bewertung speichern</Button>
            </Sample>
            <Sample label={`outline${suffix}`}>
              <Button variant="outline" {...props}>
                Abbrechen
              </Button>
            </Sample>
            <Sample label={`destructive${suffix}`}>
              <Button variant="destructive" {...props}>
                <Trash2Icon />
                Aufnahme löschen
              </Button>
            </Sample>
            <Sample label={`compact${suffix}`}>
              <Button size="compact" {...props}>
                <PlayIcon className="fill-current" />
                Abspielen
              </Button>
            </Sample>
            <Sample label={`KeyButton${suffix}`}>
              <KeyButton
                shortcut="ArrowRight"
                variant="outline"
                size="compact"
                className="gap-1.5 px-2"
                {...props}
              >
                <StepForwardIcon />
                Bild vor
              </KeyButton>
            </Sample>
            <Sample label={`sm${suffix}`}>
              <Button variant="outline" size="sm" {...props}>
                Öffnen
              </Button>
            </Sample>
            <Sample label={`ghost, icon${suffix}`}>
              <Button variant="ghost" size="icon" aria-label="Schließen" {...props}>
                <XIcon />
              </Button>
            </Sample>
          </Samples>
        ))}
      </div>
    </Section>
  );
}

const fieldStates = [
  { label: "Leer", props: {} },
  { label: "Ausgefüllt", props: { defaultValue: "Leni" } },
  { label: "Gesperrt", props: { defaultValue: "Leni", disabled: true } },
  { label: "Fehler", props: { defaultValue: "Leni", "aria-invalid": true } },
];

const comboboxStates = [
  { label: "Leer", choice: null, props: {} },
  { label: "Ausgefüllt", choice: "Leni", props: {} },
  { label: "Gesperrt", choice: "Leni", props: { disabled: true } },
  { label: "Fehler", choice: "Leni", props: { "aria-invalid": true } },
];

function ExampleCombobox({
  choice,
  ...trigger
}: { choice: string | null } & ComponentProps<typeof ComboboxTrigger>) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box}>
      <Combobox
        items={["Emil", "Leni", "Mila, die gern lange Geschichten liest"]}
        defaultValue={choice}
      >
        <ComboboxTrigger placeholder="Kind auswählen" {...trigger} />
        <ComboboxContent container={box} aria-label="Kinder">
          <ComboboxInput aria-label="Kind suchen" placeholder="Kind suchen" />
          <ComboboxEmpty>Kein Kind passt zur Suche.</ComboboxEmpty>
          <ComboboxList aria-label="Kinder">
            {(name: string) => (
              <ComboboxItem key={name} value={name}>
                {name}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}

function FormFields() {
  return (
    <Section title="Formularfelder" source="components/ui/">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-x-6 gap-y-5">
        {fieldStates.map(({ label, props }) => (
          <Sample key={label} label={`Input: ${label}`}>
            <Input
              aria-label={`Name, ${label}`}
              aria-describedby={label === "Fehler" ? "name-error" : undefined}
              placeholder="Name oder Boardstory"
              {...props}
            />
            {label === "Fehler" && (
              <FieldError id="name-error">Diesen Namen gibt es schon.</FieldError>
            )}
          </Sample>
        ))}
        {fieldStates.map(({ label, props }) => (
          <Sample key={label} label={`NativeSelect: ${label}`}>
            <NativeSelect
              aria-label={`Auswahl, ${label}`}
              aria-describedby={label === "Fehler" ? "select-error" : undefined}
              {...props}
            >
              <option value="">Alle</option>
              <option>Leni</option>
            </NativeSelect>
            {label === "Fehler" && (
              <FieldError id="select-error">Für Leni gibt es keine Aufnahme.</FieldError>
            )}
          </Sample>
        ))}
        {comboboxStates.map(({ label, choice, props }) => (
          <Sample key={label} label={`Combobox: ${label}`}>
            <ExampleCombobox
              choice={choice}
              aria-label={`Kind, ${label}`}
              aria-describedby={label === "Fehler" ? "combobox-error" : undefined}
              {...props}
            />
            {label === "Fehler" && (
              <FieldError id="combobox-error">Für Leni gibt es keine Aufnahme.</FieldError>
            )}
          </Sample>
        ))}
        {fieldStates.map(({ label, props }) => (
          <Sample key={label} label={`Textarea: ${label}`}>
            <Textarea
              aria-label={`Notiz, ${label}`}
              aria-describedby={label === "Fehler" ? "note-error" : undefined}
              placeholder="Interne Notiz"
              rows={2}
              {...props}
            />
            {label === "Fehler" && <FieldError id="note-error">Die Notiz ist zu lang.</FieldError>}
          </Sample>
        ))}
        {[false, true].map((disabled) => (
          <Sample key={String(disabled)} label={`RadioGroup${disabled ? ": Gesperrt" : ""}`}>
            <RadioGroup
              aria-label="Bewertung"
              defaultValue="good"
              disabled={disabled}
              className="flex flex-col gap-2"
            >
              {assessmentLevels.map(({ value, label }) => (
                <label
                  key={value}
                  className="flex items-center gap-2.5 type-action has-data-disabled:cursor-not-allowed has-data-disabled:text-disabled-foreground"
                >
                  <RadioGroupItem value={value} />
                  {label}
                </label>
              ))}
            </RadioGroup>
          </Sample>
        ))}
      </div>
    </Section>
  );
}

function TeacherParts() {
  return (
    <Section title="Status, Avatar, Dialog, Menü und Toast" source="teacher/, components/ui/">
      <Samples>
        <Sample label="AssessmentBadge">
          <div className="flex gap-2">
            <AssessmentBadge level={undefined} />
            {assessmentLevels.map(({ value }) => (
              <AssessmentBadge key={value} level={value} />
            ))}
          </div>
        </Sample>
        <Sample label="StudentAvatar">
          <div className="flex gap-2">
            {animals.map((animal) => (
              <StudentAvatar key={animal} animal={animal} />
            ))}
          </div>
        </Sample>
        <Sample label="Dialog">
          <ExampleDialog />
        </Sample>
        <Sample label="DropdownMenu">
          <ExampleMenu />
        </Sample>
        <Sample label="Toast">
          <ExampleToast />
        </Sample>
      </Samples>
    </Section>
  );
}

function ExampleToast() {
  const [toast] = useState(createToastManager);
  return (
    <>
      <Button
        variant="outline"
        onClick={() =>
          toast.add({
            id: "example",
            title: t("editor.sectionStarts", { number: 6, time: "0:37,00" }),
          })
        }
      >
        Meldung anzeigen
      </Button>
      <Toaster
        manager={toast}
        label={t("editor.notifications")}
        className="fixed bottom-4 left-4 z-50"
      />
    </>
  );
}

function ExampleDialog() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        Dialog öffnen
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-110 gap-4 p-6">
          <DialogTitle>Beispiel</DialogTitle>
          <DialogDescription>So sieht ein leerer Dialog aus.</DialogDescription>
          <DialogClose render={<Button className="self-end">Schließen</Button>} />
        </DialogContent>
      </Dialog>
    </>
  );
}

function ExampleMenu() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box}>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline">Menü öffnen</Button>} />
        <DropdownMenuContent container={box}>
          <DropdownMenuGroup>
            <DropdownMenuLabel>Gruppe</DropdownMenuLabel>
            <DropdownMenuItem>
              <FileUpIcon />
              default
            </DropdownMenuItem>
            <DropdownMenuItem disabled>
              <FileUpIcon />
              default, gesperrt
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive">
            <Trash2Icon />
            destructive
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
