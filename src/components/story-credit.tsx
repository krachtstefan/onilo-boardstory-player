import { exampleStory } from "@/example-story";
import { t } from "@/i18n";

/**
 * The credit the example's license asks for. It keeps the original title when a teacher renames the
 * example, because it names the work. The editor doesn't show it.
 */
export function StoryCredit() {
  return (
    <p>
      {t("story.credit", { title: exampleStory.title })} ·{" "}
      <a href={exampleStory.pageUrl}>digital-esd.eu</a> ·{" "}
      <a href={exampleStory.licenseUrl}>CC BY-NC-SA 4.0</a>
    </p>
  );
}
