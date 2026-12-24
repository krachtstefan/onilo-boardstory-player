import "../player/default-layout.css";
import { createFileRoute } from "@tanstack/react-router";
import { MediaPlayer, MediaProvider } from "@vidstack/react";
import { DefaultVideoLayout, defaultLayoutIcons } from "@vidstack/react/player/layouts/default";
import { StoryCredit } from "../components/story-credit";
import { exampleStory } from "../example-story";
import { t } from "../i18n";
import { playbackSpeeds } from "../playback-speed";
import { playerShortcuts } from "../player/player-shortcuts";

export const Route = createFileRoute("/player")({
  head: () => ({ meta: [{ title: t("app.pageTitle", { page: exampleStory.title }) }] }),
  component: Player,
});

// Vidstack derives the slider minimum, maximum and step from ascending rates.
const speeds = playbackSpeeds.map(({ value }) => value).toSorted((a, b) => a - b);

function Player() {
  return (
    <main>
      <h1>{exampleStory.title}</h1>
      <MediaPlayer
        title={exampleStory.title}
        src={{ src: exampleStory.videoUrl, type: "video/mp4" }}
        keyShortcuts={playerShortcuts}
      >
        <MediaProvider />
        <DefaultVideoLayout icons={defaultLayoutIcons} playbackRates={speeds} />
      </MediaPlayer>
      <StoryCredit />
    </main>
  );
}
