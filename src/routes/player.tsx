import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { t } from "../i18n";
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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [retries, setRetries] = useState(0);
  return (
    <PlayerFrame
      key={retries}
      listening={{
        sound,
        onRetry: () => {
          setSettingsOpen(false);
          setRetries(retries + 1);
        },
      }}
      story={{ title, videoUrl: videoUrl ?? "", sections }}
      policy={{ phase: "listening", speed }}
      settingsOpen={settingsOpen}
    >
      {(position, ready) => (
        <PlayerConsole
          view={{
            phase: "listening",
            position,
            videoUrl,
            ready,
            focusPlay: retries > 0,
            onRecord: () => {},
            onSpeedChange: setSpeed,
          }}
          speed={speed}
          settingsOpen={settingsOpen}
          onSettingsOpenChange={setSettingsOpen}
        />
      )}
    </PlayerFrame>
  );
}
