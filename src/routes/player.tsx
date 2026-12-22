import "@vidstack/react/player/styles/default/theme.css";
import "@vidstack/react/player/styles/default/layouts/video.css";
import { createFileRoute } from "@tanstack/react-router";
import { MediaPlayer, MediaProvider } from "@vidstack/react";
import { DefaultVideoLayout, defaultLayoutIcons } from "@vidstack/react/player/layouts/default";
import { exampleStory } from "../example-story";

export const Route = createFileRoute("/player")({ component: Player });

function Player() {
  return (
    <main>
      <h1>{exampleStory.title}</h1>
      <MediaPlayer
        title={exampleStory.title}
        src={{ src: exampleStory.videoUrl, type: "video/mp4" }}
      >
        <MediaProvider />
        <DefaultVideoLayout icons={defaultLayoutIcons} />
      </MediaPlayer>
      <p>
        „{exampleStory.title}“ · Onilo · Illustration: Blue Carrot ·{" "}
        <a href={exampleStory.pageUrl}>digital-esd.eu</a> ·{" "}
        <a href={exampleStory.licenseUrl}>CC BY-NC-SA 4.0</a>
      </p>
    </main>
  );
}
