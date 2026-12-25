import "../player/default-layout.css";
import { createFileRoute } from "@tanstack/react-router";
import { MediaPlayer, MediaProvider } from "@vidstack/react";
import { DefaultVideoLayout, defaultLayoutIcons } from "@vidstack/react/player/layouts/default";
import { StoryCredit } from "../components/story-credit";
import { t } from "../i18n";
import { playbackSpeeds } from "../playback-speed";
import { playerShortcuts } from "../player/player-shortcuts";
import { exampleId, loadActiveStory } from "../story-library";
import { useMediaUrl } from "../use-media-url";

export const Route = createFileRoute("/player")({
  // Reads the active story once per visit, so edits in another tab don't interrupt a child.
  loader: { handler: () => loadActiveStory(), staleReloadMode: "blocking" },
  head: ({ loaderData }) => ({
    meta: loaderData ? [{ title: t("app.pageTitle", { page: loaderData.title }) }] : [],
  }),
  component: Player,
});

// Vidstack derives the slider minimum, maximum and step from ascending rates.
const speeds = playbackSpeeds.map(({ value }) => value).toSorted((a, b) => a - b);

function Player() {
  const { id, title, video } = Route.useLoaderData();
  const videoUrl = useMediaUrl(video);
  return (
    <main>
      <h1>{title}</h1>
      {videoUrl && (
        <MediaPlayer
          title={title}
          src={{ src: videoUrl, type: "video/mp4" }}
          keyShortcuts={playerShortcuts}
        >
          <MediaProvider />
          <DefaultVideoLayout icons={defaultLayoutIcons} playbackRates={speeds} />
        </MediaPlayer>
      )}
      {id === exampleId && <StoryCredit />}
    </main>
  );
}
