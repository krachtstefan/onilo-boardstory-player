import { exampleStory } from "@/example-story";

/** The licence asks for this credit wherever the example story appears. */
export function StoryCredit() {
  return (
    <p>
      „{exampleStory.title}“ · Onilo · Illustration: Blue Carrot ·{" "}
      <a href={exampleStory.pageUrl}>digital-esd.eu</a> ·{" "}
      <a href={exampleStory.licenseUrl}>CC BY-NC-SA 4.0</a>
    </p>
  );
}
