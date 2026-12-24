import { exampleStory } from "@/example-story";
import { t } from "@/i18n";

/** The licence asks for this credit wherever the example story appears. */
export function StoryCredit() {
  return (
    <p>
      {t("story.credit", { title: exampleStory.title })} ·{" "}
      <a href={exampleStory.pageUrl}>digital-esd.eu</a> ·{" "}
      <a href={exampleStory.licenseUrl}>CC BY-NC-SA 4.0</a>
    </p>
  );
}
