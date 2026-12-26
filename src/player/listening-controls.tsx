import { t } from "@/i18n";
import type { PlayerView } from "./player-frame";
import { StoryTimeline } from "./story-timeline";
import { TransportKeys } from "./transport-keys";

/** What the console holds while a child listens. The page adds what recording does. */
export function listeningControls({
  position,
  videoUrl,
  ready,
  settingsOpen,
  playKey,
}: PlayerView) {
  return {
    timeline: <StoryTimeline position={position} videoUrl={videoUrl} disabled={!ready} />,
    keys: (
      <TransportKeys
        position={position}
        disabled={!ready}
        // While "Mehr" is open, its controls keep their own arrows.
        shortcuts={!settingsOpen}
        playKey={playKey}
      />
    ),
    main: { action: "record", label: t("player.record"), disabled: !ready },
  } as const;
}
