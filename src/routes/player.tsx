import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { t } from "../i18n";
import { StudentPlayer } from "../player/student-player";
import { loadActiveStory } from "../story-library";

export const Route = createFileRoute("/player")({
  // Reads the active story once per visit, so edits in another tab don't interrupt a child.
  loader: { handler: () => loadActiveStory(), staleReloadMode: "blocking" },
  head: ({ loaderData }) => ({
    meta: loaderData ? [{ title: t("app.pageTitle", { page: loaderData.title }) }] : [],
  }),
  component: Player,
});

function Player() {
  // The browser's Back button loads the story again, also when the child then decides to stay. A new copy of the video
  // would restart the player.
  const loaded = Route.useLoaderData();
  const [story] = useState(loaded);
  return <StudentPlayer story={story} />;
}
