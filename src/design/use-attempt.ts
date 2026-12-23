import type { Passage } from "@/passage";
import type { PlaybackSpeed } from "@/player/playback-speed";
import type { MediaPlayerInstance } from "@vidstack/react";
import { useEffect, useEffectEvent, useState } from "react";
import { demoPassage } from "./fixtures";

type Listening = { phase: "listening"; speed: PlaybackSpeed };
type Review = { phase: "review"; passage: Passage };
type Recording = {
  phase: "recording";
  start: number;
  speed: PlaybackSpeed;
  fallback: Listening | Review;
};
export type Attempt = Listening | Recording | Review;

/** Only explicit visits through the design switcher need example data. */
function preview(phase: Attempt["phase"]): Attempt {
  const listening: Listening = { phase: "listening", speed: 1 };
  if (phase === "listening") return listening;
  if (phase === "review") return { phase, passage: demoPassage };
  return { phase, start: demoPassage.start, speed: demoPassage.speed, fallback: listening };
}

export function useAttempt(screen: Attempt["phase"], show: (phase: Attempt["phase"]) => void) {
  const [attempt, setAttempt] = useState(() => preview(screen));
  const [previousScreen, setPreviousScreen] = useState(screen);
  if (screen !== previousScreen) {
    setPreviousScreen(screen);
    if (attempt.phase !== screen) setAttempt(preview(screen));
  }

  function change(next: Attempt) {
    setAttempt(next);
    if (next.phase !== attempt.phase) show(next.phase);
  }

  return { attempt, change };
}

type RecordingPlayer = Pick<
  MediaPlayerInstance,
  "muted" | "volume" | "currentTime" | "play" | "pause" | "addEventListener" | "removeEventListener"
>;

export function useRecording(
  player: RecordingPlayer | null,
  recording: Recording | null,
  change: (next: Attempt) => void,
  onNote: (message: string) => void,
) {
  function finish() {
    if (!recording) return;
    const { start, speed, fallback } = recording;
    const end = player?.currentTime ?? start;
    if (end <= start) {
      change(fallback);
      return;
    }
    change({ phase: "review", passage: { start, end, speed } });
  }

  const onEnded = useEffectEvent(finish);
  const onFailure = useEffectEvent((fallback: Listening | Review) => {
    change(fallback);
    onNote("Die Aufnahme konnte nicht starten. Versuche es noch einmal.");
  });
  useEffect(() => {
    if (!player || !recording) return undefined;
    return playForTake(
      player,
      recording.start,
      () => onEnded(),
      () => onFailure(recording.fallback),
    );
  }, [player, recording]);

  return finish;
}

/** Own the player's sound for the lifetime of a take, including an unsuccessful retry. */
function playForTake(
  player: RecordingPlayer,
  start: number,
  ended: () => void,
  failed: () => void,
) {
  const { muted, volume } = player;
  let active = true;
  player.addEventListener("ended", ended);
  player.currentTime = start;
  player.muted = true;
  void player.play().catch(() => {
    if (active) failed();
  });
  return () => {
    active = false;
    player.removeEventListener("ended", ended);
    void player.pause();
    player.volume = volume;
    player.muted = muted;
  };
}
