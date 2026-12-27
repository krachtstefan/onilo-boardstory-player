import { loadVideo } from "@/story-library";
import { useEffect, useState } from "react";

type LoadedVideo =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "ready"; source: string | Blob };

/** The video of the open story. An answer that arrives after a switch is ignored. */
export function useStoryVideo(id: string): LoadedVideo {
  const [loaded, setLoaded] = useState<{ id: string; video: string | Blob | undefined }>();
  useEffect(() => {
    let current = true;
    const settle = (video?: string | Blob) => {
      if (current) setLoaded({ id, video });
    };
    loadVideo(id).then(settle, () => settle());
    return () => {
      current = false;
    };
  }, [id]);
  if (loaded?.id !== id) return { status: "loading" };
  return loaded.video ? { status: "ready", source: loaded.video } : { status: "missing" };
}
