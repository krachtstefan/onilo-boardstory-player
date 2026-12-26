import { createContext } from "react";

/** The sound of a recorded voice, where the story itself stays muted. */
export type VoiceSound = {
  volume: number;
  muted: boolean;
  change: (sound: { volume: number; muted: boolean }) => void;
};

/** While a voice plays, mute and volume belong to it instead of the video. */
export const VoiceSoundContext = createContext<VoiceSound | null>(null);
