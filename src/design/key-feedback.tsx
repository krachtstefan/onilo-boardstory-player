import { MainAction } from "@/player/main-action";
import { PlayerKey, PlayerKeys } from "@/player/player-key";
import { PlayIcon, SendHorizontalIcon, SkipBackIcon, Trash2Icon, VolumeXIcon } from "lucide-react";
import { cn } from "cn";
import { type ComponentProps, useState } from "react";

/**
 * Proposal for hover and press, for comparison only. The player doesn't use it yet. Pressing sinks
 * a key the way "Ton aus" already does, but it springs back and keeps its colour.
 */
const live = {
  light: "[&:hover:not([aria-pressed=true])>span]:bg-accent-strong",
  primary: "[&:hover>span]:bg-primary-hover",
  submit: "[&:hover>span]:bg-[#f2b50c]",
  press:
    "[&:active>span]:-mb-1 [&:active>span]:h-14 [&:active>span]:pt-1 [&:active>span]:shadow-key-pressed",
  recordDisc: "[&>button:hover>span]:bg-accent-strong",
  pressDisc: "[&>button:active>span]:translate-y-1 [&>button:active>span]:shadow-none",
};

type Look = Partial<Record<keyof typeof live | "stopDisc" | "playDisc", string>>;

/** The same looks without the mouse, so they can be compared side by side. */
const hovered: Look = {
  light: "[&>span]:bg-accent-strong",
  primary: "[&>span]:bg-primary-hover",
  submit: "[&>span]:bg-[#f2b50c]",
  recordDisc: "[&>button>span]:bg-accent-strong",
  // The other two discs already darken today.
  stopDisc: "[&>button>span>span]:bg-record-depth",
  playDisc: "[&>button>span]:bg-primary-hover",
};
const pressed: Look = {
  press: "[&>span]:-mb-1 [&>span]:h-14 [&>span]:pt-1 [&>span]:shadow-key-pressed",
  pressDisc: "[&>button>span]:translate-y-1 [&>button>span]:shadow-none",
};

const rows: { label: string; look: Look; frozen?: boolean }[] = [
  { label: "Heute", look: {} },
  { label: "Vorschlag", look: live },
  { label: "Maus darüber", look: hovered, frozen: true },
  { label: "Gedrückt", look: pressed, frozen: true },
];

const keys: (ComponentProps<typeof PlayerKey> & { hover: "light" | "primary" | "submit" })[] = [
  { hover: "light", label: "Zurück", icon: <SkipBackIcon className="fill-current" /> },
  {
    hover: "primary",
    tone: "primary",
    label: "Abspielen",
    icon: <PlayIcon className="fill-current" />,
  },
  { hover: "light", tone: "destructive", label: "Löschen", icon: <Trash2Icon /> },
  {
    hover: "submit",
    tone: "submit",
    label: "Abgeben",
    icon: <SendHorizontalIcon className="fill-current stroke-none" />,
  },
];

const discs = [
  { action: "record", label: "Aufnehmen", look: "recordDisc" },
  { action: "stop", label: "Stoppen", look: "stopDisc" },
  { action: "play", label: "Anhören", look: "playDisc" },
] as const;

export function KeyFeedback() {
  return (
    <div className="flex flex-col gap-6 overflow-x-auto pb-1">
      {rows.map(({ label, look, frozen }) => (
        <div key={label} className="flex min-w-max items-center gap-7" inert={frozen}>
          <p className="w-28 shrink-0 type-action">
            {label}
            <span className="block type-caption text-muted-foreground">
              {frozen ? "Standbild" : "Zum Ausprobieren"}
            </span>
          </p>
          <Keys look={look} />
        </div>
      ))}
    </div>
  );
}

function Keys({ look }: { look: Look }) {
  const [muted, setMuted] = useState(false);
  return (
    <>
      <PlayerKeys>
        {keys.map(({ hover, ...key }) => (
          <PlayerKey key={key.label} {...key} className={cn(look[hover], look.press)} />
        ))}
        <PlayerKey
          icon={<VolumeXIcon className="[&>path:first-child]:fill-current" />}
          label="Ton aus"
          aria-pressed={muted}
          onClick={() => setMuted(!muted)}
          className={cn(look.light, look.press)}
        />
      </PlayerKeys>
      {discs.map(({ action, label, look: disc }) => (
        <div key={action} className={cn(look[disc], look.pressDisc)}>
          <MainAction action={action} label={label} onClick={() => undefined} />
        </div>
      ))}
    </>
  );
}
