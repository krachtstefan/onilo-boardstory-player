import { AxeBuilder } from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";
import { exampleStory } from "../src/example-story";
import { databaseName, loseVideos } from "../src/test/lose-videos";
import {
  type PageCase,
  animationsDone,
  bufferStory,
  heading,
  holdUploads,
  openNewStory,
  openStoryList,
  pages,
  sectionFile,
  uploadStory,
  videoReady,
} from "./pages";

// The last size is what 200% zoom leaves of a 1280 × 800 window.
const sizes = [
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 1024, height: 768 },
  { width: 640, height: 400 },
];

const states: PageCase[] = [
  ...pages,
  {
    name: "player playing after a click on the picture",
    path: "/player",
    ready: async (page) => {
      await videoReady(page);
      await page.locator("video").first().click();
      await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    },
  },
  {
    name: "fullscreen player",
    path: "/player",
    ready: async (page) => {
      await videoReady(page);
      const fullscreen = page.getByRole("button", { name: "Vollbild", exact: true });
      await fullscreen.click();
      await expect(fullscreen).toHaveAttribute("aria-pressed", "true");
    },
  },
  {
    name: "player with volume and slower speed selected",
    path: "/player",
    ready: async (page) => {
      await videoReady(page);
      await page.getByRole("button", { name: /^Mehr/ }).click();
      await page.getByRole("radio", { name: "Langsamer" }).click();
    },
  },
  ...[false, true].map((missing): PageCase => ({
    name: `player with keyboard preview${missing ? " without thumbnail" : ""}`,
    path: "/player",
    ready: async (page) => {
      await videoReady(page);
      const slider = page.getByRole("slider", { name: "Zeitleiste" });
      await slider.press("Shift+ArrowRight");
      if (missing) {
        await slider.locator("video").evaluate((video: HTMLVideoElement) => {
          video.src = "/assets/missing.mp4";
        });
        await expect(slider.locator("video")).toBeHidden();
      }
      await expect(slider.getByText("Abschnitt 2")).toBeVisible();
      await expect(slider.getByText("0:02,37")).toBeVisible();
    },
  })),
  {
    name: "player at the end",
    path: "/player",
    ready: async (page) => {
      await videoReady(page);
      await page.getByRole("slider", { name: "Zeitleiste" }).press("End");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: "Nochmal" })).toBeVisible();
    },
  },
  {
    name: "player loading",
    path: "/",
    ready: async (page) => {
      await page.route(exampleStory.videoUrl, () => {});
      await page.goto("/player", { waitUntil: "domcontentloaded" });
      await expect(page.getByText("Deine Geschichte wird geladen …")).toBeVisible();
    },
  },
  {
    name: "player after a playback error",
    path: "/",
    ready: async (page) => {
      await page.route(exampleStory.videoUrl, (route) => route.abort());
      await page.goto("/player");
      await expect(page.getByRole("button", { name: "Nochmal versuchen" })).toBeVisible();
    },
  },
  {
    name: "player buffering",
    path: "/",
    ready: async (page) => {
      await bufferStory(page);
      await expect(page.getByText("Die Geschichte lädt weiter …")).toBeVisible();
    },
  },
  {
    name: "listening with “Mehr” open",
    path: "/design?screen=listening",
    ready: async (page) => {
      await videoReady(page);
      await page.getByRole("button", { name: /^Mehr/ }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
    },
  },
  {
    name: "listening after a playback error",
    path: "/",
    ready: async (page) => {
      await page.route(exampleStory.videoUrl, (route) => route.abort());
      await page.goto("/design?screen=listening");
      await expect(page.getByRole("button", { name: "Nochmal versuchen" })).toBeVisible();
    },
  },
  { name: "recording", path: "/design?screen=recording", ready: videoReady },
  { name: "review", path: "/design?screen=review", ready: videoReady },
  { name: "dashboard", path: "/design?screen=dashboard", ready: heading("Aufnahmen") },
  { name: "assessment", path: "/design?screen=assessment", ready: videoReady },
  {
    name: "assessment saved without a level",
    path: "/design?screen=dashboard",
    ready: async (page) => {
      await page
        .getByRole("button", { name: /Aufnahme von Emil/ })
        .first()
        .click();
      await page.getByRole("button", { name: "Bewertung speichern" }).click();
      await expect(page.getByRole("alert")).toBeVisible();
    },
  },
  {
    name: "design system",
    path: "/design?screen=design-system",
    ready: heading("Designsystem"),
  },
  {
    name: "design system with the example dialog open",
    path: "/design?screen=design-system",
    ready: async (page) => {
      await page.getByRole("button", { name: "Dialog öffnen" }).click();
      await expect(page.getByRole("dialog", { name: "Beispiel" })).toBeVisible();
    },
  },
  {
    name: "design system with the example menu open",
    path: "/design?screen=design-system",
    ready: async (page) => {
      await page.getByRole("button", { name: "Menü öffnen" }).click();
      await expect(page.getByRole("menu")).toBeVisible();
    },
  },
  {
    name: "design system with the example toast",
    path: "/design?screen=design-system",
    ready: async (page) => {
      await page.getByRole("button", { name: "Meldung anzeigen" }).click();
      await expect(
        page.getByRole("dialog", { name: /^Abschnitt 6 beginnt jetzt bei/ }),
      ).toBeVisible();
    },
  },
  {
    name: "home with an uploaded story",
    path: "/editor",
    ready: async (page) => {
      await openNewStory(page);
      await page.goto("/");
      await expect(page.getByRole("link", { name: /^Der Drache im Schulgarten/ })).toBeVisible();
    },
  },
  {
    name: "player with an uploaded story",
    path: "/editor",
    ready: async (page) => {
      await openNewStory(page);
      await page.goto("/player");
      await heading("Der Drache im Schulgarten")(page);
      await videoReady(page);
    },
  },
  {
    name: "design system with the example combobox open",
    path: "/design?screen=design-system",
    ready: async (page) => {
      await page.getByRole("combobox", { name: "Kind, Ausgefüllt" }).click();
      await expect(page.getByRole("listbox", { name: "Kinder" })).toBeVisible();
    },
  },
  {
    name: "editor with a new story and its empty list of sections",
    path: "/editor",
    ready: async (page) => {
      await openNewStory(page);
      const button = page.getByRole("button", { name: "Abschnitte aus Datei importieren" });
      await expect(button).toBeEnabled();
      await expect(page.getByRole("link", { name: "Beispieldatei herunterladen" })).toBeVisible();
    },
  },
  {
    name: "editor with the list of stories",
    path: "/editor",
    ready: async (page) => {
      await openNewStory(page);
      await openStoryList(page);
      await expect(
        page.getByRole("option", { name: "Der Drache im Schulgarten", selected: true }).first(),
      ).toBeVisible();
    },
  },
  {
    name: "editor with a search for a story that finds none",
    path: "/editor",
    ready: async (page) => {
      await videoReady(page);
      await openStoryList(page);
      await page.keyboard.type("Einhorn");
      await expect(page.getByText("Keine Boardstory passt zu Ihrer Suche.")).toBeVisible();
    },
  },
  {
    name: "editor with a running upload",
    path: "/editor",
    ready: async (page) => {
      await videoReady(page);
      await holdUploads(page);
      await uploadStory(page);
      await expect(page.getByText(/^Das Video wird geprüft/)).toBeVisible();
    },
  },
  {
    name: "editor with a story whose video is missing",
    path: "/editor",
    ready: async (page) => {
      await openNewStory(page);
      await page.evaluate(loseVideos, databaseName);
      await page.reload();
      await expect(page.getByText(/^Das Video dieser Boardstory fehlt/)).toBeVisible();
    },
  },
  {
    name: "editor while its video loads",
    path: "/editor",
    ready: async (page) => {
      await page.route(exampleStory.videoUrl, () => {});
      await page.reload({ waitUntil: "domcontentloaded" });
      await expect(page.getByText("Das Video wird geladen …")).toBeVisible();
    },
  },
  {
    name: "editor with a video that can't be loaded",
    path: "/editor",
    ready: async (page) => {
      await page.route(exampleStory.videoUrl, (route) => route.abort());
      await page.reload();
      await expect(page.getByText(/^Das Video konnte nicht geladen werden/)).toBeVisible();
    },
  },
  {
    name: "editor with an invalid story title",
    path: "/editor",
    ready: async (page) => {
      await openNewStory(page);
      const title = page.getByRole("textbox", { name: "Titel der Boardstory" });
      await title.fill("");
      await title.press("Enter");
      await expect(page.getByText("Geben Sie einen Titel ein.")).toBeVisible();
    },
  },
  {
    name: "editor with a title, a new section and a removal that couldn't be saved",
    path: "/editor",
    ready: async (page) => {
      await openNewStory(page);
      await importSections(page);
      const remove = page.getByRole("button", { name: "Abschnitt 2 entfernen" });
      await expect(remove).toBeVisible();
      // Chrome's quota override stops a video, but still lets small edits through.
      await page.evaluate(() => {
        IDBObjectStore.prototype.put = () => {
          throw new DOMException("Disk full", "QuotaExceededError");
        };
      });
      const title = page.getByRole("textbox", { name: "Titel der Boardstory" });
      await title.fill("Der Drache");
      await title.press("Enter");
      await remove.click();
      await seek(page, 1);
      await page.getByRole("button", { name: "Neuer Abschnitt" }).click();
      await expect(page.getByText(/^Die Änderung konnte nicht gespeichert werden/)).toHaveCount(3);
    },
  },
  {
    name: "editor with a story and an invalid time",
    path: "/editor",
    ready: async (page) => {
      await openNewStory(page);
      await importSections(page);
      const time = page.getByRole("textbox", { name: "Beginn von Abschnitt 2" });
      await time.fill("0:50,00");
      await time.press("Enter");
      await expect(page.getByText(/^Die Zeit muss zwischen/)).toBeVisible();
    },
  },
  {
    name: "editor in fullscreen with a new section",
    path: "/editor",
    ready: async (page) => {
      await openNewStory(page);
      await seek(page, 2);
      await page.getByRole("button", { name: "Vollbild" }).click();
      await page.keyboard.press("n");
      await expect(page.getByText(/^Abschnitt 2 beginnt jetzt bei/)).toBeVisible();
    },
  },
  {
    name: "editor with an upload error and an import error",
    path: "/editor",
    ready: async (page) => {
      await videoReady(page);
      await uploadStory(page, "Der Drache.mov");
      await expect(page.getByText(/^Wählen Sie eine MP4-Datei/)).toBeVisible();
      await importSections(page, []);
      await expect(page.getByText(/^Die Datei konnte nicht importiert/)).toBeVisible();
    },
  },
  {
    name: "editor asking before it deletes a story",
    path: "/editor",
    ready: async (page) => {
      await openNewStory(page);
      await page.getByRole("button", { name: "Boardstory löschen" }).click();
      await expect(page.getByRole("dialog", { name: "Boardstory löschen?" })).toBeVisible();
    },
  },
  {
    name: "editor asking before it replaces sections",
    path: "/editor",
    ready: async (page) => {
      await videoReady(page);
      await importSections(page);
      await expect(page.getByRole("dialog", { name: "Abschnitte ersetzen?" })).toBeVisible();
    },
  },
  {
    name: "editor explaining what a title does",
    path: "/editor",
    ready: async (page) => {
      await videoReady(page);
      await page.getByRole("button", { name: "Wozu ein Titel?" }).click();
      await expect(page.getByRole("dialog", { name: "Wozu ein Titel?" })).toBeVisible();
    },
  },
  {
    name: "editor with the legend of its shortcuts",
    path: "/editor",
    ready: async (page) => {
      await videoReady(page);
      await openLegend(page);
    },
  },
  {
    name: "assessment with the legend of its shortcuts",
    path: "/design?screen=assessment",
    ready: async (page) => {
      await videoReady(page);
      await openLegend(page);
    },
  },
  {
    name: "editor asking before it resets the example",
    path: "/editor",
    ready: async (page) => {
      await videoReady(page);
      await page.getByRole("button", { name: "Beispiel zurücksetzen" }).click();
      await expect(page.getByRole("dialog", { name: "Beispiel zurücksetzen?" })).toBeVisible();
    },
  },
  {
    name: "editor with the menu for all sections",
    path: "/editor",
    ready: async (page) => {
      await videoReady(page);
      await openSectionMenu(page);
      await expect(page.getByRole("menuitem", { name: "Alle Abschnitte entfernen" })).toBeVisible();
    },
  },
  {
    name: "editor asking before it removes all sections",
    path: "/editor",
    ready: async (page) => {
      await openNewStory(page);
      await importSections(page);
      await openSectionMenu(page);
      await page.getByRole("menuitem", { name: "Alle Abschnitte entfernen" }).click();
      await expect(page.getByRole("dialog", { name: "Alle Abschnitte entfernen?" })).toBeVisible();
    },
  },
];

async function openLegend(page: Page) {
  await page.getByRole("button", { name: "Tastenkürzel" }).click();
  await expect(page.getByRole("dialog", { name: "Tastenkürzel" })).toBeVisible();
}

const openSectionMenu = (page: Page) =>
  page.getByRole("button", { name: "Aktionen für alle Abschnitte" }).click();

/** Moves the video to a place where a section can start. */
async function seek(page: Page, seconds: number) {
  await page.locator("video").evaluate((video: HTMLVideoElement, to) => {
    video.currentTime = to;
  }, seconds);
  await expect(page.getByRole("button", { name: "Neuer Abschnitt" })).toBeEnabled();
}

/** Chooses a file with these sections. The entry is locked until the video's length is known. */
async function importSections(page: Page, sections: unknown[] = [{ start: 2 }]) {
  const picker = page.waitForEvent("filechooser");
  await openSectionMenu(page);
  await page.getByRole("menuitem", { name: "Abschnitte aus Datei importieren" }).click();
  await (await picker).setFiles(sectionFile(sections));
}

for (const { name, path, ready } of states) {
  test(`${name} has no axe violations`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const viewport of sizes) {
      await test.step(`${viewport.width} × ${viewport.height}`, async () => {
        await page.setViewportSize(viewport);
        await page.goto(path);
        await ready(page);
        // Colors fade when a control changes, and axe would measure them halfway.
        await animationsDone(page);
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
          .analyze();
        const found = violations.map(({ help, nodes }) => ({
          help,
          elements: nodes.map(({ target }) => target.join(" ")),
        }));
        expect.soft(found).toEqual([]);
      });
    }
  });
}
