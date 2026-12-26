import { useVoiceElement } from "@/player/use-voice";
import { loadRecording } from "@/submission-store";
import { useEffect, useState } from "react";

export type RecordedVoice = {
  status: "loading" | "ready" | "failed";
  element: HTMLAudioElement | undefined;
  /** Reads it from the database again. */
  retry: () => void;
};

/** The voice of one submission. It counts as failed if it's missing or the browser can't play it. */
export function useRecordedVoice(id: string): RecordedVoice {
  const [attempt, setAttempt] = useState(0);
  const [read, setRead] = useState<{ id: string; attempt: number; audio: Blob | undefined }>();
  useEffect(() => {
    let current = true;
    const settle = (audio?: Blob) => {
      if (current) setRead({ id, attempt, audio });
    };
    loadRecording(id).then(settle, () => settle());
    return () => {
      current = false;
    };
  }, [id, attempt]);
  const isRead = read?.id === id && read.attempt === attempt;
  const voice = useVoiceElement(isRead ? read.audio : undefined);
  return {
    status: isRead && !read.audio ? "failed" : (voice?.status ?? "loading"),
    element: voice?.element,
    retry: () => setAttempt((count) => count + 1),
  };
}
