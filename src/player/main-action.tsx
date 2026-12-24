import { raised } from "@/components/ui/raised";
import { cn } from "cn";
import { PauseIcon, PlayIcon } from "lucide-react";
import type { Ref } from "react";
import { FilledMicIcon } from "./icons";

const actions = {
  record: {
    tone: "record",
    icon: <FilledMicIcon className="size-10.5" />,
  },
  stop: {
    tone: "stop",
    icon: (
      <span className="flex size-15.5 items-center justify-center rounded-full bg-record raised-hover:bg-record-depth">
        <span className="size-6.5 rounded-[5px] bg-card" />
      </span>
    ),
  },
  play: {
    tone: "primary",
    icon: <PlayIcon className="ml-1 size-10 fill-current" />,
  },
  pause: {
    tone: "primary",
    icon: <PauseIcon className="size-10 fill-current" />,
  },
} as const;

/**
 * The one next step, always in the same place. Keep a single instance mounted while the action
 * changes: the button element stays the same, so keyboard focus survives the switch.
 */
export function MainAction({
  action,
  label,
  onClick,
  ref,
}: {
  action: keyof typeof actions;
  label: string;
  onClick: () => void;
  ref?: Ref<HTMLButtonElement>;
}) {
  const { tone, icon } = actions[action];
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      className="group/raised flex flex-col items-center gap-1.5 type-control whitespace-nowrap focus-visible:outline-none"
    >
      <span aria-hidden="true" className={cn(raised({ shape: "disc", tone }))}>
        {icon}
      </span>
      {label}
    </button>
  );
}
