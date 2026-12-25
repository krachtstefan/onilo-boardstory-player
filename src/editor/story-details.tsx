import type { LibraryStory } from "@/story-library";
import type { MediaPlayerInstance } from "@vidstack/react";
import { useState } from "react";
import { EditorPlayer } from "./editor-player";
import { PlayerContext } from "./player-context";
import { StorySections } from "./story-sections";
import { StoryTitle } from "./story-title";

/** Everything about one story. Give it the story's id as key, so another one starts afresh. */
export function StoryDetails({
  story,
  videoUrl,
  isNew,
  onTitleSelected,
  onAnnounce,
}: {
  story: LibraryStory;
  /** Undefined while the video is being read from the browser's storage. */
  videoUrl: string | undefined;
  isNew: boolean;
  onTitleSelected: () => void;
  onAnnounce: (message: string) => void;
}) {
  const [player, setPlayer] = useState<MediaPlayerInstance | null>(null);
  return (
    <PlayerContext value={player}>
      <div className="-mx-6 grid gap-x-5 gap-y-6 px-6 pt-4 pb-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(320px,38%)] lg:overflow-auto">
        <div className="min-w-0">
          <EditorPlayer
            story={story}
            videoUrl={videoUrl}
            onPlayer={setPlayer}
            onAnnounce={onAnnounce}
          />
        </div>
        {/* Drop drafts in every tab without restarting playback or moving focus off Reset. */}
        <div key={story.resetId} className="flex min-w-0 flex-col lg:min-h-0">
          <StoryTitle
            story={story}
            isNew={isNew}
            onSelected={onTitleSelected}
            onAnnounce={onAnnounce}
          />
          <StorySections story={story} onAnnounce={onAnnounce} />
        </div>
      </div>
    </PlayerContext>
  );
}
