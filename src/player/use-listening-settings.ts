import { useEffect, useState } from "react";
import { type PlaybackSpeed, playbackSpeeds } from "@/playback-speed";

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
      speed: playbackSpeeds.find(({ value }) => value === speed)?.value ?? 1,
    };
  } catch {
    return { volume: 1, muted: false, speed: 1 };
  }
}

/** Only the student's listening controls persist. Each visit still starts paused at zero. */
export function useListeningSettings() {
  const [settings, setSettings] = useState(read);
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(settings));
    } catch {
      // Playback still works if the browser blocks storage.
    }
  }, [settings]);
  // Two changes can arrive before the next render, so each one only touches its own values.
  const change = (changed: Partial<Settings>) =>
    setSettings((current) => ({ ...current, ...changed }));
  return {
    speed: settings.speed,
    setSpeed: (speed: PlaybackSpeed) => change({ speed }),
    sound: {
      volume: settings.volume,
      muted: settings.muted,
      // A reload can beat the asynchronous volumechange event.
      onMediaMuteRequest: () => change({ muted: true }),
      onMediaUnmuteRequest: () => change({ muted: false }),
      onVolumeChange: ({ volume, muted }: Sound) => change({ volume, muted }),
    },
  };
}
