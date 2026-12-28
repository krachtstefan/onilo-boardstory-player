import { vi } from "vite-plus/test";

/** Nothing about the file is known before it is `loaded`. */
type Playback = {
  time: number;
  paused: boolean;
  /** Whether the clock stands still, although the video plays. */
  stuck: boolean;
  /** Seconds the clock has moved since `time`. */
  ticks: number;
  loaded: boolean;
  error: object | null;
};

const playbacks = new WeakMap<HTMLMediaElement, Playback>();

function playbackOf(element: HTMLMediaElement) {
  const playback = playbacks.get(element) ?? {
    time: 0,
    paused: true,
    stuck: false,
    ticks: 0,
    loaded: false,
    error: null,
  };
  playbacks.set(element, playback);
  return playback;
}

function send(element: HTMLElement, ...types: string[]) {
  for (const type of types) element.dispatchEvent(new Event(type));
}

/** What the next video turns out to be. */
type File = { duration: number; width: number; playable: boolean };

/**
 * jsdom can't decode media. This does it for every video and audio element, with the events and in
 * the order a browser sends them. Playback only moves on with `playTo`. With `ticks`, the clock of a
 * playing video also moves by a hair whenever someone looks at it. Call `restore` after the test.
 */
export function fakeMedia({ ticks = false } = {}) {
  const file: File = { duration: 40, width: 1280, playable: true };
  /** While set, videos stay in the state before their first frame. */
  let hold: Promise<void> | undefined;

  const ranges = (element: HTMLMediaElement) => ({
    length: playbackOf(element).loaded ? 1 : 0,
    start: () => 0,
    end: () => file.duration,
  });

  const properties: Record<string, PropertyDescriptor & ThisType<HTMLMediaElement>> = {
    src: {
      get() {
        return this.getAttribute("src") ?? "";
      },
      set(url: string) {
        this.setAttribute("src", url);
        this.load();
      },
    },
    currentTime: {
      get() {
        const playback = playbackOf(this);
        if (playback.paused) return playback.time;
        if (ticks && !playback.stuck) playback.ticks += 1e-9;
        return playback.time + playback.ticks;
      },
      set(time: number) {
        // As in Chrome. WebKit accepts it, and its player then never recovers.
        if (!Number.isFinite(time)) throw new TypeError("The provided double value is non-finite.");
        // A jump can't go past the end. Not for videos, because a test can make `file` the voice's.
        const isVoice = this instanceof HTMLAudioElement && playbackOf(this).loaded;
        const reached = isVoice ? Math.min(time, file.duration) : time;
        Object.assign(playbackOf(this), { time: reached, ticks: 0 });
        setTimeout(() => send(this, "seeking", "timeupdate", "seeked"));
      },
    },
    duration: {
      get() {
        return playbackOf(this).loaded ? file.duration : Number.NaN;
      },
    },
    videoWidth: {
      get() {
        return playbackOf(this).loaded ? file.width : 0;
      },
    },
    videoHeight: {
      get() {
        return playbackOf(this).loaded ? (file.width * 9) / 16 : 0;
      },
    },
    canPlayType: { value: () => "probably" },
    seekable: {
      get() {
        return ranges(this);
      },
    },
    buffered: {
      get() {
        return ranges(this);
      },
    },
    readyState: {
      get() {
        return playbackOf(this).loaded ? 4 : 0;
      },
    },
    error: {
      get() {
        return playbackOf(this).error;
      },
    },
    paused: {
      get() {
        return playbackOf(this).paused;
      },
    },
    ended: {
      get() {
        return playbackOf(this).time >= file.duration;
      },
    },
    load: {
      value(this: HTMLMediaElement) {
        const playback = playbackOf(this);
        Object.assign(playback, { loaded: false, error: null });
        const source = this.querySelector<HTMLSourceElement>("source[src]");
        if (!this.getAttribute("src") && !source) return;
        setTimeout(() => send(this, "loadstart"));
        void Promise.resolve(hold).then(() =>
          setTimeout(() => {
            if (!file.playable) {
              // Only a video with its own `src` says so itself. This event doesn't bubble.
              if (!this.getAttribute("src") && source) return send(source, "error");
              playback.error = { code: 4, message: "Not supported" };
              return send(this, "error");
            }
            playback.loaded = true;
            return send(
              this,
              "durationchange",
              "loadedmetadata",
              "loadeddata",
              "canplay",
              "canplaythrough",
            );
          }),
        );
      },
    },
    play: {
      async value(this: HTMLMediaElement) {
        playbackOf(this).paused = false;
        send(this, "play", "playing");
      },
    },
    pause: {
      value(this: HTMLMediaElement) {
        if (playbackOf(this).paused) return;
        playbackOf(this).paused = true;
        setTimeout(() => send(this, "pause"));
      },
    },
  };
  const prototypes = [HTMLVideoElement.prototype, HTMLAudioElement.prototype];
  for (const prototype of prototypes) {
    for (const [name, descriptor] of Object.entries(properties)) {
      Object.defineProperty(prototype, name, { configurable: true, ...descriptor });
    }
  }

  // Unlike `src`, jsdom's constructor only sets the attribute. A browser starts to load.
  const NativeAudio = window.Audio;
  let last: (() => HTMLAudioElement) | undefined;
  window.Audio = class extends NativeAudio {
    constructor(url?: string) {
      super(url);
      last = () => this;
      if (url) this.load();
    }
  };

  let drawn = Number.NaN;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    // @ts-expect-error Only what the app draws with.
    { drawImage: (video: HTMLVideoElement) => void (drawn = video.currentTime) },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done, type) =>
    done(new Blob([`frame at ${drawn}`], type === undefined ? {} : { type })),
  );

  return {
    file,
    /** The last voice the page has loaded. It is never part of the document. */
    voice() {
      if (!last) throw new Error("Missing voice");
      return last();
    },
    /** The file breaks off, as a browser reports it for an element with its own `src`. */
    breakOff(element: HTMLMediaElement) {
      playbackOf(element).error = { code: 3, message: "Can't be decoded" };
      send(element, "error");
    },
    /** Plays on to this moment. At the end of the file, playback ends as it does in a browser. */
    playTo(element: HTMLMediaElement, time: number) {
      const playback = playbackOf(element);
      Object.assign(playback, { time: Math.min(time, file.duration), ticks: 0 });
      send(element, "timeupdate");
      if (playback.time < file.duration) return;
      playback.paused = true;
      send(element, "pause", "ended");
    },
    /** The video waits for data without saying so, until the returned function brings some. */
    getStuck(element: HTMLMediaElement) {
      playbackOf(element).stuck = true;
      return () => {
        playbackOf(element).stuck = false;
      };
    },
    /** Videos wait for the returned function before they show anything. */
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
    restore() {
      window.Audio = NativeAudio;
      for (const prototype of prototypes) {
        for (const name of Object.keys(properties)) Reflect.deleteProperty(prototype, name);
      }
    },
  };
}
