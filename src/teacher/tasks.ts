import { t } from "@/i18n";
import { BookOpenIcon, MicIcon } from "lucide-react";

/** What teachers do here, for the start page and the teacher sidebar. */
export const teacherTasks = [
  {
    to: "/editor",
    label: t("nav.editor"),
    description: t("home.editorTask"),
    icon: BookOpenIcon,
  },
  {
    to: "/recordings",
    label: t("nav.recordings"),
    description: t("home.recordingsTask"),
    icon: MicIcon,
  },
] as const;
