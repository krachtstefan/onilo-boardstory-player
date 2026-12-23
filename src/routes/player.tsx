import "@vidstack/react/player/styles/default/theme.css";
import "@vidstack/react/player/styles/default/layouts/video.css";
import { createFileRoute } from "@tanstack/react-router";
import { MEDIA_KEY_SHORTCUTS, MediaPlayer, MediaProvider } from "@vidstack/react";
import { DefaultVideoLayout, defaultLayoutIcons } from "@vidstack/react/player/layouts/default";
import { useState } from "react";
import { exampleStory } from "../example-story";

export const Route = createFileRoute("/player")({ component: Player });

const speeds = [0.75, 1];
// Vidstack's < and > shortcuts otherwise bypass the two available speeds.
const shortcuts = { ...MEDIA_KEY_SHORTCUTS, slowDown: [], speedUp: [] };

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
        keyShortcuts={shortcuts}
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
      <p>
        „{exampleStory.title}“ · Onilo · Illustration: Blue Carrot ·{" "}
        <a href={exampleStory.pageUrl}>digital-esd.eu</a> ·{" "}
        <a href={exampleStory.licenseUrl}>CC BY-NC-SA 4.0</a>
      </p>
    </main>
  );
}
