import { DesignSystemScreen } from "@/design/design-system-screen";
import { ScreenSwitcher } from "@/design/screen-switcher";
import { type Screen, screens } from "@/design/screens";
import { StudentScreen } from "@/design/student-screen";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

/** Temporary home of the approved screens. Later tickets move their parts into the real routes. */
export const Route = createFileRoute("/design")({
  validateSearch: (search): { screen: Screen } => ({
    screen: screens.find(({ id }) => id === search["screen"])?.id ?? "listening",
  }),
  component: Design,
});

function Design() {
  const { screen } = Route.useSearch();
  const [note, setNote] = useState("");
  const [restarts, setRestarts] = useState(0);
  return (
    <>
      {screen === "design-system" ? (
        <DesignSystemScreen />
      ) : (
        // A visit from the switcher starts over.
        <StudentScreen key={restarts} onNote={setNote} />
      )}
      <ScreenSwitcher
        screen={screen}
        note={note}
        onVisit={(next) => {
          setNote("");
          // The router ignores a link to the current URL.
          if (next === screen) setRestarts(restarts + 1);
        }}
      />
    </>
  );
}
