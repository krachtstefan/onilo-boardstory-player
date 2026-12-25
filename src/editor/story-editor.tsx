import type { Library } from "@/story-library";
import { useMediaUrl } from "@/use-media-url";
import { useEffect, useState } from "react";
import { StoryDetails } from "./story-details";
import { StoryPicker } from "./story-picker";
import { noUpload, watchUpload } from "./upload";
import { useStoryVideo } from "./use-story-video";
import { VideoUpload } from "./video-upload";

/** Pick or upload a story, then divide it into sections. Every valid change is stored at once. */
export function StoryEditor({ library }: { library: Library }) {
  const { id } = library.active;
  const video = useStoryVideo(id);
  const videoUrl = useMediaUrl(video.status === "ready" ? video.source : undefined);
  const [upload, setUpload] = useState(noUpload);
  useEffect(() => watchUpload(setUpload), []);
  const videoMissing = video.status === "missing";
  const [announcement, setAnnouncement] = useState({ message: "", count: 0 });
  const announce = (message: string) =>
    setAnnouncement(({ count }) => ({ message, count: count + 1 }));
  return (
    <>
      {/* One row of controls. Messages take the lines below it, so no control has to move. */}
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-divider pb-4">
        <StoryPicker library={library} videoMissing={videoMissing} onAnnounce={announce} />
        <VideoUpload upload={upload} />
      </div>
      {!videoMissing && (
        <StoryDetails
          key={id}
          story={library.active}
          videoUrl={videoUrl}
          isNew={upload.status === "saved" && upload.id === id}
          onTitleSelected={() => setUpload(noUpload)}
          onAnnounce={announce}
        />
      )}
      <output className="sr-only">
        {/* A new element each time, or screen readers would skip a message that repeats. */}
        <span key={announcement.count}>{announcement.message}</span>
      </output>
    </>
  );
}
