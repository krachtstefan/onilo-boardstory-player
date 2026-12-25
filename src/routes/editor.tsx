import { StoryEditor } from "@/editor/story-editor";
import { useLibrary } from "@/editor/use-library";
import { t } from "@/i18n";
import { editorTask } from "@/teacher/tasks";
import { TeacherLayout } from "@/teacher/teacher-layout";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/editor")({
  head: () => ({ meta: [{ title: t("app.pageTitle", { page: editorTask.label }) }] }),
  component: Editor,
});

function Editor() {
  const library = useLibrary();
  return (
    <TeacherLayout current={editorTask} intro={t("editor.intro")}>
      {library && <StoryEditor library={library} />}
    </TeacherLayout>
  );
}
