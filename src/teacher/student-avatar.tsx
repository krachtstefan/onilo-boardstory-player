import { cn } from "cn";
import {
  BirdIcon,
  CatIcon,
  FishIcon,
  type LucideIcon,
  RabbitIcon,
  SquirrelIcon,
  TurtleIcon,
} from "lucide-react";

export const animals = ["bird", "cat", "fish", "rabbit", "squirrel", "turtle"] as const;

export type Animal = (typeof animals)[number];

const looks: Record<Animal, { icon: LucideIcon; color: string }> = {
  bird: { icon: BirdIcon, color: "bg-avatar-heaven" },
  cat: { icon: CatIcon, color: "bg-avatar-fire" },
  fish: { icon: FishIcon, color: "bg-avatar-fire" },
  rabbit: { icon: RabbitIcon, color: "bg-avatar-honey" },
  squirrel: { icon: SquirrelIcon, color: "bg-avatar-sky" },
  turtle: { icon: TurtleIcon, color: "bg-avatar-stone" },
};

export function StudentAvatar({ animal, className }: { animal: Animal; className?: string }) {
  const { icon: Icon, color } = looks[animal];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full [&_svg]:size-4.5",
        color,
        className,
      )}
    >
      <Icon />
    </span>
  );
}
