import { t } from "@/i18n";
import { RecordingsPage } from "@/teacher/recordings-page";
import { recordingsTask } from "@/teacher/tasks";
import { createFileRoute, useLocation, useRouter } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** Whether the list is the entry before this one. */
    openedFromList?: boolean;
  }
}

export const Route = createFileRoute("/recordings")({
  // Only the id belongs in a bookmark, never a name, a note or a search.
  validateSearch: ({ submission }: Record<string, unknown>): { submission?: string } =>
    typeof submission === "string" || typeof submission === "number"
      ? { submission: String(submission) }
      : {},
  head: () => ({ meta: [{ title: t("app.pageTitle", { page: recordingsTask.label }) }] }),
  component: Recordings,
});

function Recordings() {
  const { submission: selectedId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { history } = useRouter();
  const openedFromList = useLocation({ select: ({ state }) => state.openedFromList === true });
  // Going back takes a moment. A second press must not leave the page.
  const closingId = useRef<string>(undefined);
  useEffect(() => {
    if (closingId.current !== selectedId) closingId.current = undefined;
  }, [selectedId]);

  return (
    <RecordingsPage
      selectedId={selectedId}
      onOpen={(id) =>
        void navigate({
          search: { submission: id },
          // An old bookmark shows the list too, with a message nobody needs to see again.
          state: { openedFromList: selectedId === undefined },
          resetScroll: false,
        })
      }
      onClose={() => {
        if (closingId.current === selectedId) return;
        closingId.current = selectedId;
        // The dialog has already asked about unsaved changes.
        if (openedFromList) history.back({ ignoreBlocker: true });
        else void navigate({ search: {}, replace: true, ignoreBlocker: true, resetScroll: false });
      }}
    />
  );
}
