import "../player/default-layout.css";
import { createFileRoute } from "@tanstack/react-router";
import { MediaPlayer, MediaProvider } from "@vidstack/react";
import { DefaultVideoLayout, defaultLayoutIcons } from "@vidstack/react/player/layouts/default";
import { useState } from "react";
import { StoryCredit } from "../components/story-credit";
import { exampleStory } from "../example-story";
import { playerShortcuts } from "../player/playback-speed";

export const Route = createFileRoute("/player")({ component: Player });

const speeds = [0.75, 1];

function Player() {
  const [speed, setSpeed] = useState(1);
  return (
    <main>
      <h1>{exampleStory.title}</h1>
      <MediaPlayer
        title={exampleStory.title}
        src={{ src: exampleStory.videoUrl, type: "video/mp4" }}
        playbackRate={speed}
        onRateChange={setSpeed}
        keyShortcuts={playerShortcuts}
      >
        <MediaProvider />
        <DefaultVideoLayout icons={defaultLayoutIcons} playbackRates={speeds} />
      </MediaPlayer>
      <fieldset style={{ border: 0, font: "1.125rem system-ui" }}>
        <legend>Tempo</legend>
        {speeds.map((rate) => (
          <label
            key={rate}
            style={{
              display: "inline-flex",
              alignItems: "center",
              minHeight: 48,
              paddingRight: 20,
            }}
          >
            <input
              type="radio"
              name="tempo"
              checked={speed === rate}
              onChange={() => setSpeed(rate)}
            />
            {rate === 1 ? "Normal (1×)" : "Langsamer (0,75×)"}
          </label>
        ))}
      </fieldset>
      <StoryCredit />
    </main>
  );
}
