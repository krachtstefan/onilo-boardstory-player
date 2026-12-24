import { t } from "@/i18n";
import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { HouseIcon } from "lucide-react";
import { raised } from "./ui/raised";

/** The way back to the start page, as a raised key. */
export function HomeLink() {
  return (
    <Link to="/" className="group/raised type-control whitespace-nowrap focus-visible:outline-none">
      <span className={cn(raised(), "gap-2 pr-3 pl-2.5")}>
        <HouseIcon aria-hidden="true" className="size-5.5" />
        <span className="text-foreground">{t("nav.home")}</span>
      </span>
    </Link>
  );
}
