import { t } from "@/i18n";
import { CheckIcon, CircleDashedIcon } from "lucide-react";
import type { AssessmentLevel } from "@/submission-store";
import { levelLabel } from "./submissions";

export function AssessmentBadge({ level }: { level: AssessmentLevel | undefined }) {
  const badge =
    "inline-flex h-6.5 items-center gap-1.5 rounded-sm border pr-2.25 pl-1.75 type-small-strong [&_svg]:size-3.5 [&_svg]:stroke-[2.5]";
  return level ? (
    <span className={`${badge} bg-card text-primary`}>
      <CheckIcon aria-hidden="true" />
      {levelLabel(level)}
    </span>
  ) : (
    <span className={`${badge} border-pending-border bg-pending`}>
      <CircleDashedIcon aria-hidden="true" />
      {t("assessment.unassessed")}
    </span>
  );
}
