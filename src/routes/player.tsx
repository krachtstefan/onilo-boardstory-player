import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { t } from "../i18n";
import { MainAction } from "../player/main-action";
import { PlayerControls, PlayerFrame } from "../player/player-frame";
import { SoundKeys } from "../player/sound-keys";
import { StoryTimeline } from "../player/story-timeline";
import { TransportKeys } from "../player/transport-keys";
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
  const controls = useRef<HTMLElement>(null);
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
        <section ref={controls} aria-label={t("player.controls")} className="@container/listening">
          <StoryTimeline position={position} videoUrl={videoUrl} disabled={!ready} />
          <PlayerControls
            singleRow
            start={
              <TransportKeys
                position={position}
                disabled={!ready}
                shortcuts={!settingsOpen}
                focusPlay={retries > 0}
              />
            }
            main={
              <MainAction
                action="record"
                label={t("player.record")}
                disabled={!ready}
                onClick={() => {}}
              />
            }
            end={
              <SoundKeys
                speed={speed}
                onSpeedChange={setSpeed}
                onOpenChange={setSettingsOpen}
                container={controls}
              />
            }
          />
        </section>
      )}
    </PlayerFrame>
  );
}
