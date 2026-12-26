import { exampleStory } from "@/example-story";
import { listeningControls } from "@/player/listening-controls";
import type { PlaybackSpeed } from "@/playback-speed";
import { PlayerConsole } from "@/player/player-console";
import { PlayerFrame } from "@/player/player-frame";
import { useState } from "react";

/** The approved listening screen with the example's original sections. */
export function StudentScreen({ onNote }: { onNote: (note: string) => void }) {
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  return (
    <PlayerFrame story={exampleStory} policy={{ phase: "listening", speed }}>
      {(view) => {
        const { main, ...controls } = listeningControls(view);
        return (
          <PlayerConsole
            controls={{
              ...controls,
              main: { ...main, onClick: () => onNote("Aufnehmen geht im Player.") },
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
