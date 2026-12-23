import { cn } from "cn";
import { MicIcon, PauseIcon, PlayIcon } from "lucide-react";
import type { Ref } from "react";

const actions = {
  record: {
    disc: "border-2 border-primary bg-card text-record shadow-key group-hover/action:text-record-depth",
    icon: <MicIcon className="size-10.5 [&_rect]:fill-current" />,
  },
  stop: {
    disc: "border-4 border-record bg-card shadow-key-record",
    icon: (
      <span className="flex size-15.5 items-center justify-center rounded-full bg-record group-hover/action:bg-record-depth">
        <span className="size-6.5 rounded-[5px] bg-card" />
      </span>
    ),
  },
  play: {
    disc: "bg-primary text-primary-foreground shadow-key group-hover/action:bg-primary-hover",
    icon: <PlayIcon className="ml-1 size-10 fill-current" />,
  },
  pause: {
    disc: "bg-primary text-primary-foreground shadow-key group-hover/action:bg-primary-hover",
    icon: <PauseIcon className="size-10 fill-current" />,
  },
};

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
  const { disc, icon } = actions[action];
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      className="group/action flex flex-col items-center gap-1.5 type-control whitespace-nowrap focus-visible:outline-none"
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-20 items-center justify-center rounded-full group-focus-visible/action:outline-3 group-focus-visible/action:outline-offset-4 group-focus-visible/action:outline-ring",
          disc,
        )}
      >
        {icon}
      </span>
      {label}
    </button>
  );
}
