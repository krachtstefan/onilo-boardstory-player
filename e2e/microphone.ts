import type { Page } from "@playwright/test";

/** What the page's microphone does. */
type Microphone = {
  /** What the browser knows about the permission. With "prompt" it is going to ask. */
  permission?: PermissionState;
  /** The name of the error the browser refuses with. */
  refusal?: string;
  /** The browser never answers. */
  waits?: boolean;
  /** How loud the voice is, from 0 for a muted microphone to 1. */
  volume?: number;
};

declare global {
  interface Window {
    testMicrophone: {
      change: (change: Microphone) => void;
      unplug: () => void;
      /** How many microphones the page has left on. */
      live: () => number;
    };
  }
}

/**
 * Gives the page a microphone made with Web Audio, which hums like a voice. Everything behind it is
 * real: the recorder, the level and the playback. Chrome's own simulated microphone needs the
 * computer's audio service, and it can't refuse, fall silent or be pulled out.
 */
export async function provideMicrophone(page: Page, options: Microphone = {}) {
  await page.addInitScript((initial: Microphone) => {
    const microphone: Microphone & { permission: PermissionState; volume: number } = {
      permission: "granted",
      volume: 0.3,
      ...initial,
    };
    const open: MediaStreamTrack[] = [];
    let voice: GainNode | undefined;
    navigator.permissions.query = async () =>
      Object.assign(new EventTarget(), {
        name: "microphone",
        state: microphone.permission,
        onchange: null,
      });
    navigator.mediaDevices.getUserMedia = async () => {
      if (microphone.waits) await new Promise(() => {});
      if (microphone.refusal) throw new DOMException("No microphone", microphone.refusal);
      microphone.permission = "granted";
      const context = new AudioContext();
      await context.resume();
      const hum = context.createOscillator();
      hum.type = "sawtooth";
      hum.frequency.value = 180;
      // Rises and falls about as often as syllables do.
      const syllables = context.createOscillator();
      syllables.frequency.value = 3;
      const depth = context.createGain();
      depth.gain.value = 0.5;
      const envelope = context.createGain();
      envelope.gain.value = 0.5;
      voice = context.createGain();
      voice.gain.value = microphone.volume;
      const output = context.createMediaStreamDestination();
      syllables.connect(depth).connect(envelope.gain);
      hum.connect(envelope).connect(voice).connect(output);
      hum.start();
      syllables.start();
      open.push(...output.stream.getAudioTracks());
      return output.stream;
    };
    const live = () => open.filter(({ readyState }) => readyState === "live");
    window.testMicrophone = {
      change(change) {
        Object.assign(microphone, change);
        if (voice) voice.gain.value = microphone.volume;
      },
      unplug() {
        for (const track of live()) {
          track.stop();
          // The page only stops it itself without an event.
          track.dispatchEvent(new Event("ended"));
        }
      },
      live: () => live().length,
    };
  }, options);
}
