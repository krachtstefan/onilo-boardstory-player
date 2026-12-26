import { useState } from "react";
import type { PlaybackSpeed } from "@/playback-speed";

type Sound = { volume: number; muted: boolean };
type Settings = Sound & { speed: PlaybackSpeed };
const key = "onilo.listening";

function read(): Settings {
  try {
    const saved: Partial<Settings> = JSON.parse(sessionStorage.getItem(key) ?? "{}");
    const { volume, muted, speed } = saved;
    return {
      volume: typeof volume === "number" && volume >= 0 && volume <= 1 ? volume : 1,
      muted: muted === true,
      speed: speed === 0.75 ? speed : 1,
    };
  } catch {
    return { volume: 1, muted: false, speed: 1 };
  }
}

/** Only the student's listening controls persist. Each visit still starts paused at zero. */
export function useListeningSettings() {
  const [settings, setSettings] = useState(read);
  function change(next: Settings) {
    setSettings(next);
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Playback still works if the browser blocks storage.
    }
  }
  return {
    speed: settings.speed,
    setSpeed: (speed: PlaybackSpeed) => change({ ...settings, speed }),
    sound: {
      volume: settings.volume,
      muted: settings.muted,
      // A reload can beat the asynchronous volumechange event.
      onMediaMuteRequest: () => change({ ...settings, muted: true }),
      onMediaUnmuteRequest: () => change({ ...settings, muted: false }),
      onVolumeChange: ({ volume, muted }: Sound) => change({ ...settings, volume, muted }),
    },
  };
}
