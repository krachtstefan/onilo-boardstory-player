import sections from "./assets/mond-chapters.json" with { type: "json" };
import type { Story } from "./sections";

export const exampleStory = {
  title: "Der Mond macht Pause",
  videoUrl: "/assets/der-mond-macht-pause.mp4",
  sections,
} satisfies Story;
