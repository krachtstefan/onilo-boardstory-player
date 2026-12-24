import { OniloLogo } from "@/components/onilo-logo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { exampleStory } from "@/example-story";
import { MainAction } from "@/player/main-action";
import { PlaybackSettings } from "@/player/playback-settings";
import type { PlaybackSpeed } from "@/player/playback-speed";
import { PlayerKey } from "@/player/player-key";
import { RecordingStatus } from "@/player/recording-status";
import { TransportKeys } from "@/player/transport-keys";
import { RecordingTimeline } from "@/player/recording-timeline";
import { StoryPlayer, StoryVideo } from "@/player/story-player";
import { StoryTimeline } from "@/player/story-timeline";
import { VolumeSlider } from "@/player/volume-slider";
import { positionAt } from "@/sections";
import { AssessmentBadge } from "@/teacher/assessment-badge";
import { StudentAvatar } from "@/teacher/student-avatar";
import { assessmentLevels } from "@/teacher/submissions";
import { useMediaState } from "@vidstack/react";
import {
  MicIcon,
  PlayIcon,
  SendHorizontalIcon,
  SkipForwardIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  VolumeXIcon,
  XIcon,
} from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { microphoneLevels, voiceLevels } from "./fixtures";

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
      <TeacherButtons />
      <FormFields />
      <TeacherParts />
      <Foundations />
    </main>
  );
}

function Section({
  title,
  source,
  surface = "page",
  children,
}: {
  title: string;
  /** Where the part lives in `src`. */
  source?: string;
  surface?: "player" | "page";
  children: ReactNode;
}) {
  return (
    <section
      className={`min-w-0 rounded-2xl border p-6 ${surface === "player" ? "bg-background" : "bg-card"}`}
    >
      <div className="mb-5 flex flex-wrap items-baseline gap-x-3">
        <h2 className="type-section-title">{title}</h2>
        {source && <code className="type-caption text-muted-foreground">{source}</code>}
      </div>
      {children}
    </section>
  );
}

function Samples({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-end gap-x-8 gap-y-6">{children}</div>;
}

function Sample({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <p className="mb-2 type-caption text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

const muteIcon = <VolumeXIcon className="[&>path:first-child]:fill-current" />;
const nothing = () => undefined;

function PlayerKeyStates() {
  return (
    <>
      <Section title="Taste" source="player/player-key.tsx" surface="player">
        <Samples>
          <Sample label="default">
            <PlayerKey icon={<SkipForwardIcon className="fill-current" />} label="Vor" />
          </Sample>
          <Sample label="primary">
            <PlayerKey
              tone="primary"
              icon={<PlayIcon className="fill-current" />}
              label="Abspielen"
            />
          </Sample>
          <Sample label="destructive">
            <PlayerKey tone="destructive" icon={<Trash2Icon />} label="Löschen" />
          </Sample>
          <Sample label="record">
            <PlayerKey
              tone="record"
              icon={<MicIcon className="[&_rect]:fill-current" />}
              label="Nochmal"
            />
          </Sample>
          <Sample label="submit">
            <PlayerKey
              tone="submit"
              icon={<SendHorizontalIcon className="fill-current stroke-none" />}
              label="Abgeben"
            />
          </Sample>
        </Samples>
        <div className="mt-8">
          <Samples>
            <Sample label="Fokus">
              <PlayerKey
                icon={muteIcon}
                label="Ton aus"
                className="[&>span]:outline-3 [&>span]:outline-offset-4 [&>span]:outline-ring"
              />
            </Sample>
            <Sample label="Eingeschaltet">
              <PlayerKey icon={muteIcon} label="Ton aus" aria-pressed />
            </Sample>
            <Sample label="Geöffnet">
              <PlayerKey icon={<SlidersHorizontalIcon />} label="Mehr" aria-expanded />
            </Sample>
            <Sample label="Gesperrt">
              <PlayerKey icon={<SkipForwardIcon className="fill-current" />} label="Vor" disabled />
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
          {(["record", "stop", "play", "pause"] as const).map((action) => (
            <Sample key={action} label={action}>
              <MainAction action={action} label="Beschriftung" onClick={nothing} />
            </Sample>
          ))}
        </Samples>
      </Section>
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
  const duration = useMediaState("duration") || 337;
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
        <Sample label="StoryTimeline, nur Anzeige (während der Aufnahme)">
          <StoryTimeline
            readOnly
            position={positionAt(sections, 120, duration)}
            videoUrl={videoUrl}
          />
        </Sample>
        <Sample label="StoryTimeline ohne Abschnitte">
          <StoryTimeline readOnly position={positionAt([], 120, duration)} videoUrl={videoUrl} />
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
        <div className="flex flex-wrap items-center gap-x-10 gap-y-4 rounded-xl bg-card p-4">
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

function TeacherButtons() {
  return (
    <Section title="Button für Lehrkräfte" source="components/ui/button.tsx">
      <div className="flex flex-col gap-6">
        {[false, true].map((disabled) => (
          <Samples key={String(disabled)}>
            {(["default", "outline", "ghost", "destructive"] as const).map((variant) => (
              <Sample key={variant} label={disabled ? `${variant}, gesperrt` : variant}>
                <Button variant={variant} disabled={disabled}>
                  Speichern
                </Button>
              </Sample>
            ))}
            <Sample label={disabled ? "compact, gesperrt" : "compact"}>
              <Button variant="outline" size="compact" disabled={disabled}>
                <PlayIcon />
                Abspielen
              </Button>
            </Sample>
            <Sample label={disabled ? "sm, gesperrt" : "sm"}>
              <Button variant="outline" size="sm" disabled={disabled}>
                <PlayIcon />
                Öffnen
              </Button>
            </Sample>
            <Sample label={disabled ? "icon, gesperrt" : "icon"}>
              <Button variant="ghost" size="icon" aria-label="Schließen" disabled={disabled}>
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

function FormFields() {
  return (
    <Section title="Formularfelder" source="components/ui/">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-x-6 gap-y-5">
        {fieldStates.map(({ label, props }) => (
          <Sample key={label} label={`Input: ${label}`}>
            <Input aria-label={`Name, ${label}`} placeholder="Name oder Boardstory" {...props} />
          </Sample>
        ))}
        {fieldStates.map(({ label, props }) => (
          <Sample key={label} label={`NativeSelect: ${label}`}>
            <NativeSelect aria-label={`Auswahl, ${label}`} {...props}>
              <option value="">Alle</option>
              <option>Leni</option>
            </NativeSelect>
          </Sample>
        ))}
        {fieldStates.map(({ label, props }) => (
          <Sample key={label} label={`Textarea: ${label}`}>
            <Textarea
              aria-label={`Notiz, ${label}`}
              placeholder="Interne Notiz"
              rows={2}
              {...props}
            />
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
                <label key={value} className="flex items-center gap-2.5 type-action">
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
    <Section title="Status, Avatar und Dialog" source="teacher/, components/ui/dialog.tsx">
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
            {(["bird", "cat", "fish", "rabbit", "squirrel", "turtle"] as const).map((animal) => (
              <StudentAvatar key={animal} animal={animal} />
            ))}
          </div>
        </Sample>
        <Sample label="Dialog">
          <ExampleDialog />
        </Sample>
      </Samples>
    </Section>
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

const colors = {
  "Onilo-Farben": ["heaven", "sky", "fire", "honey", "ink"],
  "Flächen und Text": [
    "background",
    "card",
    "foreground",
    "muted-foreground",
    "placeholder",
    "border",
    "divider",
    "input",
    "ring",
    "scrim",
  ],
  Aktionen: [
    "primary",
    "primary-hover",
    "accent",
    "accent-strong",
    "destructive",
    "destructive-soft",
    "disabled-foreground",
    "disabled-icon",
    "disabled-border",
  ],
  Player: [
    "key-depth",
    "key-pressed",
    "progress",
    "chapter",
    "chapter-preview",
    "record",
    "record-depth",
    "submit",
    "submit-hover",
    "wave-idle",
  ],
  Lehrkräfte: ["row-hover", "pending", "pending-border"],
};

const typeStyles = [
  "type-title",
  "type-chapter",
  "type-control",
  "type-time",
  "type-timer",
  "type-heading",
  "type-dialog-title",
  "type-section-title",
  "type-body",
  "type-action",
  "type-small",
  "type-small-strong",
  "type-caption",
];

const radii = [
  "rounded-sm",
  "rounded-md",
  "rounded-lg",
  "rounded-xl",
  "rounded-2xl",
  "rounded-3xl",
];

const shadows = [
  "shadow-key",
  "shadow-key-pressed",
  "shadow-key-record",
  "shadow-popover",
  "shadow-frame",
  "shadow-dialog",
];

function Foundations() {
  return (
    <>
      <Section title="Farben" source="styles.css">
        <div className="flex flex-col gap-6">
          {Object.entries(colors).map(([group, names]) => (
            <Sample key={group} label={group}>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
                {names.map((name) => (
                  <li key={name}>
                    <Swatch name={name} />
                  </li>
                ))}
              </ul>
            </Sample>
          ))}
        </div>
      </Section>
      <Section title="Schrift" source="styles.css">
        <dl className="grid grid-cols-[max-content_1fr] items-baseline gap-x-8 gap-y-3">
          {typeStyles.map((style) => (
            <div key={style} className="contents">
              <dt className="type-caption text-muted-foreground">{style}</dt>
              <dd className={style}>Abschnitt 3 von 46, 2:58</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section title="Ecken und Schatten" source="styles.css">
        <div className="flex flex-col gap-8">
          <Samples>
            {radii.map((radius) => (
              <Sample key={radius} label={radius}>
                <div className={`h-16 w-24 border-2 border-primary bg-accent ${radius}`} />
              </Sample>
            ))}
          </Samples>
          <Samples>
            {shadows.map((shadow) => (
              <Sample key={shadow} label={shadow}>
                <div className={`h-16 w-24 rounded-lg border bg-card ${shadow}`} />
              </Sample>
            ))}
          </Samples>
        </div>
      </Section>
    </>
  );
}

/** Reads the value from the stylesheet, so it can't go out of date. */
function Swatch({ name }: { name: string }) {
  return (
    <>
      <span
        className="mb-1 block h-12 rounded-md border border-input"
        style={{ background: `var(--${name})` }}
      />
      <span className="block type-small-strong">{name}</span>
      <code
        className="type-caption text-muted-foreground"
        ref={(element) => {
          if (element)
            element.textContent = getComputedStyle(element).getPropertyValue(`--${name}`);
        }}
      />
    </>
  );
}
