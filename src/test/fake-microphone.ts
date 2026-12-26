import { vi } from "vite-plus/test";

class FakeTrack extends EventTarget {
  readyState: MediaStreamTrackState = "live";
  stop() {
    this.readyState = "ended";
  }
}

class FakeStream {
  readonly track = new FakeTrack();
  getTracks() {
    return [this.track];
  }
  getAudioTracks() {
    return [this.track];
  }
}

/**
 * A microphone, the browser's question for it and a recorder, none of which jsdom has. The sound
 * of a recording says how long the recorder ran, in milliseconds. Undone by `vi.unstubAllGlobals`,
 * apart from `navigator`, so call `restore` too.
 */
export function fakeMicrophone() {
  const streams: FakeStream[] = [];
  let hold: Promise<void> | undefined;
  let silence: Promise<void> | undefined;

  const microphone = {
    permission: "granted" as PermissionState | "unknown",
    /** The name of the error the browser refuses with. */
    refusal: undefined as string | undefined,
    /** The furthest any sample is from zero. */
    peak: 0.1,
    /** Whether the recorder keeps any sound. */
    records: true,
    questions: 0,
    recorders: [] as FakeRecorder[],
    /** How many microphones are on right now. */
    live: () => streams.filter(({ track }) => track.readyState === "live").length,
    /** Someone pulls out the microphone. */
    unplug() {
      for (const { track } of streams) {
        if (track.readyState === "ended") continue;
        track.stop();
        track.dispatchEvent(new Event("ended"));
      }
    },
    /** The browser's question stays open until the returned function answers it. */
    holdBack() {
      let release!: () => void;
      hold = new Promise((resolve) => {
        release = resolve;
      });
      return () => {
        hold = undefined;
        release();
      };
    },
    /** The microphone is open, but sends nothing until the returned function is called. */
    holdSound() {
      let release!: () => void;
      silence = new Promise((resolve) => {
        release = resolve;
      });
      return () => {
        silence = undefined;
        release();
      };
    },
    restore() {
      Reflect.deleteProperty(navigator, "mediaDevices");
      Reflect.deleteProperty(navigator, "permissions");
    },
  };

  class FakeRecorder extends EventTarget {
    state: RecordingState = "inactive";
    readonly mimeType = "audio/webm;codecs=opus";
    #ran = 0;
    #since = 0;
    constructor() {
      super();
      microphone.recorders.push(this);
    }
    start() {
      this.state = "recording";
      this.#since = performance.now();
      // As in Chrome, a recorder has only started once it gets some sound.
      const started = () => setTimeout(() => this.dispatchEvent(new Event("start")));
      if (silence) void silence.then(started);
      else started();
    }
    pause() {
      this.state = "paused";
      this.#ran += performance.now() - this.#since;
    }
    resume() {
      this.state = "recording";
      this.#since = performance.now();
      setTimeout(() => this.dispatchEvent(new Event("resume")));
    }
    stop() {
      if (this.state === "recording") this.pause();
      this.state = "inactive";
      const sound = microphone.records ? [`voice for ${Math.round(this.#ran)} ms`] : [];
      setTimeout(() => {
        this.dispatchEvent(
          Object.assign(new Event("dataavailable"), {
            data: new Blob(sound, { type: "audio/webm" }),
          }),
        );
        this.dispatchEvent(new Event("stop"));
      });
    }
  }

  class FakeAudioContext {
    state = "running";
    createAnalyser() {
      return {
        fftSize: 2048,
        getFloatTimeDomainData: (samples: Float32Array) => samples.fill(microphone.peak),
      };
    }
    createMediaStreamSource() {
      return { connect() {} };
    }
    async resume() {}
    async close() {
      this.state = "closed";
    }
  }

  vi.stubGlobal("MediaRecorder", FakeRecorder);
  vi.stubGlobal("AudioContext", FakeAudioContext);
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      async getUserMedia() {
        microphone.questions += 1;
        await hold;
        if (microphone.refusal) throw new DOMException("No microphone", microphone.refusal);
        const stream = new FakeStream();
        streams.push(stream);
        return stream;
      },
    },
  });
  Object.defineProperty(navigator, "permissions", {
    configurable: true,
    value: {
      async query() {
        if (microphone.permission === "unknown") throw new TypeError("Not supported");
        return { state: microphone.permission };
      },
    },
  });
  return microphone;
}
