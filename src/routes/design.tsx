import { DesignSystemScreen } from "@/design/design-system-screen";
import { ScreenSwitcher } from "@/design/screen-switcher";
import { type Screen, screens } from "@/design/screens";
import { StudentScreen } from "@/design/student-screen";
import { TeacherScreen, useDemoSubmissions } from "@/design/teacher-screen";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useState } from "react";

/** Temporary home of the approved screens. Later tickets move their parts into the real routes. */
export const Route = createFileRoute("/design")({
  validateSearch: (search): { screen: Screen } => ({
    screen: screens.find(({ id }) => id === search["screen"])?.id ?? "listening",
  }),
  component: Design,
});

function Design() {
  const { screen } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [note, setNote] = useState("");
  const submissions = useDemoSubmissions();
  const show = useCallback(
    (next: Screen) => {
      setNote("");
      void navigate({ search: { screen: next }, replace: true });
    },
    [navigate],
  );
  return (
    <>
      {screen === "design-system" ? (
        <DesignSystemScreen />
      ) : screen === "dashboard" || screen === "assessment" ? (
        <TeacherScreen
          {...submissions}
          dialogOpen={screen === "assessment"}
          onDialogOpenChange={(open) => show(open ? "assessment" : "dashboard")}
        />
      ) : (
        <StudentScreen phase={screen} onPhaseChange={show} onNote={setNote} />
      )}
      <ScreenSwitcher screen={screen} note={note} />
    </>
  );
}
