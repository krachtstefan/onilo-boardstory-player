import { createFileRoute } from "@tanstack/react-router";
import { t } from "../i18n";
import { listeningControls } from "../player/listening-controls";
import { PlayerConsole } from "../player/player-console";
import { PlayerFrame } from "../player/player-frame";
import { useListeningSettings } from "../player/use-listening-settings";
import { loadActiveStory } from "../story-library";
import { useMediaUrl } from "../use-media-url";

export const Route = createFileRoute("/player")({
  // Reads the active story once per visit, so edits in another tab don't interrupt a child.
  loader: { handler: () => loadActiveStory(), staleReloadMode: "blocking" },
  head: ({ loaderData }) => ({
    meta: loaderData ? [{ title: t("app.pageTitle", { page: loaderData.title }) }] : [],
  }),
  component: Player,
});

function Player() {
  const { title, video, sections } = Route.useLoaderData();
  const videoUrl = useMediaUrl(video);
  const { speed, setSpeed, sound } = useListeningSettings();
  return (
    <PlayerFrame
      story={{ title, videoUrl, sections }}
      policy={{ phase: "listening", speed }}
      sound={sound}
    >
      {(view) => {
        const { main, ...controls } = listeningControls(view);
        return (
          <PlayerConsole
            controls={{
              ...controls,
              // #7 connects recording.
              main: { ...main, onClick: () => {} },
              onSpeedChange: setSpeed,
            }}
            speed={speed}
            onSettingsOpenChange={view.onSettingsOpenChange}
          />
        );
      }}
    </PlayerFrame>
  );
}
