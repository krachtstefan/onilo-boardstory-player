import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { t } from "@/i18n";
import { TeacherLayout } from "@/teacher/teacher-layout";
import { createFileRoute } from "@tanstack/react-router";
import { MicIcon } from "lucide-react";

export const Route = createFileRoute("/recordings")({
  head: () => ({ meta: [{ title: t("app.pageTitle", { page: t("nav.recordings") }) }] }),
  component: Recordings,
});

function Recordings() {
  return (
    <TeacherLayout current="/recordings" title={t("nav.recordings")} intro={t("recordings.intro")}>
      <Empty>
        <EmptyHeader>
          <EmptyMedia>
            <MicIcon />
          </EmptyMedia>
          <EmptyTitle>{t("recordings.none")}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    </TeacherLayout>
  );
}
