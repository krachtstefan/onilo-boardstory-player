import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { t } from "@/i18n";
import { editorTask } from "@/teacher/tasks";
import { TeacherLayout } from "@/teacher/teacher-layout";
import { Link, createFileRoute } from "@tanstack/react-router";
import { HammerIcon } from "lucide-react";

export const Route = createFileRoute("/editor")({
  head: () => ({ meta: [{ title: t("app.pageTitle", { page: editorTask.label }) }] }),
  component: Editor,
});

function Editor() {
  return (
    <TeacherLayout current={editorTask} intro={t("editor.intro")}>
      {/* Goes away with #5, so this copy isn't in the catalogue. */}
      <Empty>
        <EmptyHeader>
          <EmptyMedia>
            <HammerIcon />
          </EmptyMedia>
          <EmptyTitle>Dieser Bereich ist noch in Arbeit.</EmptyTitle>
          <EmptyDescription>
            Die Beispiel-Boardstory können Sie schon im <Link to="/player">Player</Link> ansehen.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </TeacherLayout>
  );
}
