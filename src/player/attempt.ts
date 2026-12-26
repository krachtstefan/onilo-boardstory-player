import { t } from "@/i18n";
import type { Passage } from "@/passage";
import type { PlaybackSpeed } from "@/playback-speed";

/** A finished recording that nobody has submitted yet. */
export type Take = {
  id: string;
  passage: Passage;
  audio: Blob;
  /** Loudness across the recording, from 0 to 1. */
  levels: readonly number[];
  /** Seconds the whole story lasts. After an error, the player may not know that when submitting. */
  storyDuration: number;
  /** Whether the microphone never sent a signal. */
  silent: boolean;
};

/** Why a take couldn't start. */
export type StartProblem = "blocked" | "missing" | "busy" | "failed";

/** Why a take ended without the student or the end of the story. */
type Interruption = "stalled" | "disconnected" | "paused" | "hidden";

/** What the student needs to know until they press something. */
type Notice = StartProblem | Interruption | "partKept" | "silent" | "notSaved";

type Session = {
  /** The id of the take. */
  id: string;
  /** Where the child was before. A take in the last second of the story starts at zero instead. */
  from: number;
  start: number;
  speed: PlaybackSpeed;
  /** After "Nochmal", the take to go back to if the new one doesn't work out. */
  previous: Take | null;
};

/**
 * Where a student is between listening and submitting. While requesting, `checking` finds out
 * whether the browser is going to ask for the microphone, `explaining` prepares the child for that,
 * and `opening` waits for the microphone and the video.
 */
export type Attempt =
  | {
      phase: "idle";
      /** Where the video has to go back to. */
      returnTo: number | null;
      notices: readonly Notice[];
    }
  | (Session & {
      phase: "requesting";
      step: "checking" | "explaining" | "opening";
      /** The number the child sees before the take begins, once the microphone is open. */
      countdown: number | null;
    })
  | (Session & {
      phase: "recording";
      /** Whether the microphone hasn't sent a signal for a while. */
      silent: boolean;
    })
  | (Session & { phase: "finalizing"; silent: boolean; reason: Interruption | null })
  | { phase: "reviewing"; take: Take; notices: readonly Notice[] }
  | { phase: "saving"; take: Take };

export type AttemptEvent =
  | { type: "start"; id: string; from: number; start: number; speed: PlaybackSpeed }
  | { type: "retry"; id: string }
  /** The browser is going to ask for the microphone. */
  | { type: "asking" }
  /** The browser won't ask, or the child is ready for its question. */
  | { type: "allowed" }
  | { type: "failed"; problem: StartProblem }
  | { type: "cancel" }
  | { type: "counting"; count: number }
  /** Microphone and video are both running. */
  | { type: "ready" }
  | { type: "hearing"; heard: boolean }
  /** The student pressed stop, or the story is over. */
  | { type: "stop" }
  | { type: "interrupted"; reason: Interruption }
  /** All audio has arrived. */
  | { type: "finished"; take: Take }
  | { type: "discard" }
  | { type: "submit" }
  | { type: "saved" }
  | { type: "notSaved" }
  /** The student has seen the notices. */
  | { type: "dismiss" };

/** Seconds of recording a take needs. */
const SHORTEST_TAKE = 1;

export const idle: Attempt = { phase: "idle", returnTo: null, notices: [] };

/** Back to where the child was: the previous take after "Nochmal", otherwise listening. */
function back({ previous, from }: Session, notices: readonly Notice[] = []): Attempt {
  if (previous) return { phase: "reviewing", take: previous, notices };
  return { phase: "idle", returnTo: from, notices };
}

const listenFrom = ({ passage }: Take): Attempt => ({
  phase: "idle",
  returnTo: passage.start,
  notices: [],
});

/** The attempt after an event. An event that doesn't belong to the phase changes nothing. */
export function next(attempt: Attempt, event: AttemptEvent): Attempt {
  if (event.type === "dismiss" && "notices" in attempt && attempt.notices.length > 0) {
    return attempt.phase === "idle" ? idle : { ...attempt, notices: [] };
  }
  switch (attempt.phase) {
    case "idle": {
      if (event.type === "failed") return { ...attempt, notices: [event.problem] };
      if (event.type !== "start") return attempt;
      const { type: _, ...session } = event;
      return { phase: "requesting", step: "checking", countdown: null, ...session, previous: null };
    }
    case "requesting":
      switch (event.type) {
        case "asking":
          return { ...attempt, step: "explaining" };
        case "allowed":
          return { ...attempt, step: "opening" };
        case "failed":
          return back(attempt, [event.problem]);
        case "cancel":
          return back(attempt);
        case "counting":
          return { ...attempt, countdown: event.count };
        case "ready": {
          const { step: _, countdown: __, ...session } = attempt;
          return { ...session, phase: "recording", silent: false };
        }
        default:
          return attempt;
      }
    case "recording": {
      if (event.type === "hearing") {
        return attempt.silent === !event.heard ? attempt : { ...attempt, silent: !event.heard };
      }
      if (event.type !== "stop" && event.type !== "interrupted") return attempt;
      return {
        ...attempt,
        phase: "finalizing",
        reason: event.type === "interrupted" ? event.reason : null,
      };
    }
    case "finalizing": {
      if (event.type !== "finished") return attempt;
      const { take } = event;
      const { start, end, speed } = take.passage;
      const notices: Notice[] = attempt.reason ? [attempt.reason] : [];
      if ((end - start) / speed < SHORTEST_TAKE) return back(attempt, notices);
      if (take.audio.size === 0) return back(attempt, ["failed"]);
      if (attempt.reason) notices.push("partKept");
      if (take.silent) notices.push("silent");
      return { phase: "reviewing", take, notices };
    }
    case "reviewing": {
      const { take } = attempt;
      if (event.type === "discard") return listenFrom(take);
      if (event.type === "submit") return { phase: "saving", take };
      if (event.type !== "retry") return attempt;
      const { start, speed } = take.passage;
      return {
        phase: "requesting",
        step: "checking",
        countdown: null,
        id: event.id,
        from: start,
        start,
        speed,
        previous: take,
      };
    }
    case "saving":
      if (event.type === "saved") return listenFrom(attempt.take);
      if (event.type === "notSaved")
        return { ...attempt, phase: "reviewing", notices: ["notSaved"] };
      return attempt;
    default:
      return attempt;
  }
}

/** What the callout says after a take. Empty if there is nothing to say. */
export function takeNotices(attempt: Attempt): string[] {
  if (attempt.phase !== "idle" && attempt.phase !== "reviewing") return [];
  return attempt.notices.flatMap((notice) => {
    if (isStartProblem(notice) || notice === "notSaved") return [];
    if (notice === "silent") return t("player.notHeard");
    if (notice === "partKept") return t("player.partKept");
    return t(`player.interrupted.${notice}`);
  });
}

const startProblems: Record<StartProblem, true> = {
  blocked: true,
  missing: true,
  busy: true,
  failed: true,
};

export const isStartProblem = (notice: Notice): notice is StartProblem => notice in startProblems;

/** The take a student is listening to or submitting. */
export const takeOf = (attempt: Attempt) =>
  attempt.phase === "reviewing" || attempt.phase === "saving" ? attempt.take : null;

/**
 * What screen readers hear after a transition. It depends on both phases, because a take that
 * returns to an older one must not sound finished. Problems that take the focus say it themselves,
 * and so does the toast after a submission.
 */
function announce(before: Attempt, after: Attempt) {
  if (after.phase === "recording") {
    return after.silent ? t("player.notHearing") : t("player.recording");
  }
  if (after.phase === "requesting" && after.countdown !== null) return String(after.countdown);
  if (before.phase !== "finalizing") return "";
  const kept = after.phase === "reviewing" && after.take !== before.previous;
  const texts = takeNotices(after);
  if (kept) return (before.reason ? texts : [t("player.takeReady"), ...texts]).join(" ");
  if ("notices" in after && after.notices.includes("failed")) return "";
  return [...texts, t("player.tooShort"), before.previous && t("player.previousKept")]
    .filter(Boolean)
    .join(" ");
}

export type Told = { attempt: Attempt; announcement: string };

/** The reducer: the next attempt and what to announce about the change. */
export function transition(told: Told, event: AttemptEvent): Told {
  const attempt = next(told.attempt, event);
  if (attempt === told.attempt) return told;
  return { attempt, announcement: announce(told.attempt, attempt) };
}
