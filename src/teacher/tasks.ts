import { t } from "@/i18n";
import { BookOpenIcon, MicIcon } from "lucide-react";

export const editorTask = {
  to: "/editor",
  label: t("nav.editor"),
  description: t("home.editorTask"),
  icon: BookOpenIcon,
} as const;

export const recordingsTask = {
  to: "/recordings",
  label: t("nav.recordings"),
  description: t("home.recordingsTask"),
  icon: MicIcon,
} as const;

/** Display order on the start page and in the teacher sidebar. */
export const teacherTasks = [editorTask, recordingsTask] as const;
