import { raised } from "@/components/ui/raised";
import { Button } from "@base-ui/react/button";
import { cn } from "cn";
import { LoaderCircleIcon, PauseIcon, PlayIcon, XIcon } from "lucide-react";
import type { Ref } from "react";
import { FilledMicIcon } from "./icons";

const actions = {
  record: {
    tone: "record",
    icon: <FilledMicIcon className="size-10.5" />,
  },
  cancel: {
    tone: "default",
    icon: <XIcon strokeWidth={3} className="size-10" />,
  },
  /** Also cancels, but nothing has gone wrong: the take is about to start. */
  wait: {
    tone: "default",
    icon: (
      <LoaderCircleIcon
        strokeWidth={3}
        className="size-10 animate-spin motion-reduce:animate-none"
      />
    ),
  },
  stop: {
    tone: "stop",
    icon: (
      <span className="flex size-15.5 items-center justify-center rounded-full bg-record raised-hover:bg-record-depth @max-[745px]/console:size-10.5">
        <span className="size-6.5 rounded-[5px] bg-card @max-[745px]/console:size-4.5" />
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
  disabled,
  count = null,
  ref,
}: {
  action: keyof typeof actions;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  /** A number instead of the icon, for the countdown. */
  count?: number | null;
  ref?: Ref<HTMLButtonElement>;
}) {
  const { tone, icon } = actions[action];
  return (
    <Button
      ref={ref}
      type="button"
      focusableWhenDisabled
      disabled={disabled ?? false}
      onClick={onClick}
      className="group/raised flex flex-col items-center gap-1.5 type-control whitespace-nowrap focus-visible:outline-none @max-[745px]/console:w-33 @max-[745px]/console:text-base/5 @max-[745px]/console:whitespace-normal"
    >
      <span
        aria-hidden="true"
        className={cn(
          raised({ shape: "disc", tone }),
          "@max-[745px]/console:size-14 @max-[745px]/console:[&_svg]:size-8",
        )}
      >
        {count === null ? (
          icon
        ) : (
          <span className="text-5xl font-black tabular-nums @max-[745px]/console:text-3xl">
            {count}
          </span>
        )}
      </span>
      {label}
    </Button>
  );
}
