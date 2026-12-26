import { cn } from "cn";
import {
  type LucideProps,
  MicIcon,
  SendHorizontalIcon,
  SkipBackIcon,
  SkipForwardIcon,
  VolumeXIcon,
} from "lucide-react";

// Lucide draws outlines. The player fills some of them, so they read well on large keys.

export function FilledMicIcon({ className, ...props }: LucideProps) {
  return <MicIcon className={cn("[&_rect]:fill-current", className)} {...props} />;
}

export function FilledSendIcon({ className, ...props }: LucideProps) {
  return <SendHorizontalIcon className={cn("fill-current stroke-none", className)} {...props} />;
}

export function MutedIcon() {
  return <VolumeXIcon className="[&>path:first-child]:fill-current" />;
}

export function PreviousIcon() {
  return <SkipBackIcon className="size-6.5! fill-current" strokeWidth={2.5} />;
}

export function NextIcon() {
  return <SkipForwardIcon className="size-6.5! fill-current" strokeWidth={2.5} />;
}
