import { OniloLogo } from "@/components/onilo-logo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { exampleStory } from "@/example-story";
import { MutedIcon, NextIcon } from "@/player/icons";
import { MainAction } from "@/player/main-action";
import { PlaybackSettings } from "@/player/playback-settings";
import type { PlaybackSpeed } from "@/playback-speed";
import { PlayerKey } from "@/player/player-key";
import { RecordingStatus } from "@/player/recording-status";
import { ReviewKeys } from "@/player/review-keys";
import { TransportKeys } from "@/player/transport-keys";
import { RecordingTimeline } from "@/player/recording-timeline";
import { StoryPlayer, StoryVideo } from "@/player/story-player";
import { StoryProgress, StoryTimeline } from "@/player/story-timeline";
import { VolumeSlider } from "@/player/volume-slider";
import { positionAt } from "@/sections";
import { AssessmentBadge } from "@/teacher/assessment-badge";
import { StudentAvatar, animals } from "@/teacher/student-avatar";
import { assessmentLevels } from "@/teacher/submissions";
import { useMediaState } from "@vidstack/react";
import { PlayIcon, SlidersHorizontalIcon, Trash2Icon, XIcon } from "lucide-react";
import { useRef, useState } from "react";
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

function TeacherButtons() {
  return (
    <Section title="Button für Lehrkräfte" source="components/ui/button.tsx">
      <div className="flex flex-col gap-6">
        {[false, true].map((disabled) => (
          <Samples key={String(disabled)}>
            <Sample label={disabled ? "default, gesperrt" : "default"}>
              <Button disabled={disabled}>Bewertung speichern</Button>
            </Sample>
            <Sample label={disabled ? "outline, gesperrt" : "outline"}>
              <Button variant="outline" disabled={disabled}>
                Abbrechen
              </Button>
            </Sample>
            <Sample label={disabled ? "destructive, gesperrt" : "destructive"}>
              <Button variant="destructive" disabled={disabled}>
                <Trash2Icon />
                Aufnahme löschen
              </Button>
            </Sample>
            <Sample label={disabled ? "compact, gesperrt" : "compact"}>
              <Button size="compact" disabled={disabled}>
                <PlayIcon className="fill-current" />
                Abspielen
              </Button>
            </Sample>
            <Sample label={disabled ? "sm, gesperrt" : "sm"}>
              <Button variant="outline" size="sm" disabled={disabled}>
                Öffnen
              </Button>
            </Sample>
            <Sample label={disabled ? "ghost, icon, gesperrt" : "ghost, icon"}>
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
            {animals.map((animal) => (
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
