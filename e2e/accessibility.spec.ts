import { AxeBuilder } from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";
import { exampleStory } from "../src/example-story";
import { databaseName, loseVideos } from "../src/test/lose-videos";
import { provideMicrophone } from "./microphone";
import {
  type PageCase,
  animationsDone,
  bufferStory,
  heading,
  holdUploads,
  moveTo,
  openNewStory,
  openStoryList,
  pages,
  sectionFile,
  uploadStory,
  videoReady,
} from "./pages";
import {
  breakStore,
  emil,
  leni,
  loseVoice,
  openLeni,
  reviewOf,
  reviewReady,
  seed,
} from "./submissions";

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
    name: "player explaining the browser's question for the microphone",
    path: "/",
    ready: async (page) => {
      await startTake(page, { permission: "prompt" });
      await expect(page.getByRole("dialog", { name: "Darf Onilo dich hören?" })).toBeVisible();
    },
  },
  ...[
    { refusal: "NotAllowedError", title: "Das Mikrofon ist gesperrt." },
    { refusal: "NotFoundError", title: "Ich finde kein Mikrofon." },
    { refusal: "NotReadableError", title: "Das Mikrofon geht gerade nicht." },
    { refusal: "UnknownError", title: "Die Aufnahme hat nicht geklappt." },
  ].map(({ refusal, title }): PageCase => ({
    name: `player saying “${title}”`,
    path: "/",
    ready: async (page) => {
      await startTake(page, { refusal });
      await expect(page.getByRole("dialog", { name: title })).toBeVisible();
    },
  })),
  {
    name: "player waiting for the microphone",
    path: "/",
    ready: async (page) => {
      await startTake(page, { waits: true });
      await expect(page.getByRole("button", { name: "Abbrechen" })).toBeVisible();
    },
  },
  {
    name: "player counting down",
    path: "/",
    ready: async (page) => {
      // Stays at 3 while axe looks.
      await page.addInitScript(() => {
        const run = window.setInterval.bind(window);
        Object.assign(window, {
          setInterval: (handler: () => void, ms?: number) => (ms === 1000 ? 0 : run(handler, ms)),
        });
      });
      await startTake(page);
      await expect(page.getByRole("button", { name: "Abbrechen" })).toContainText("3");
    },
  },
  { name: "player recording", path: "/", ready: (page) => record(page) },
  {
    name: "player recording with the hint about headphones",
    path: "/",
    ready: async (page) => {
      await record(page);
      await page.getByRole("button", { name: "Ton aus" }).click();
      await expect(page.getByText("Mit Kopfhörern hört man nur deine Stimme.")).toBeVisible();
    },
  },
  {
    name: "player recording with “Mehr” open",
    path: "/",
    ready: async (page) => {
      await record(page);
      await page.getByRole("button", { name: /^Mehr/ }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
    },
  },
  {
    name: "player recording from a silent microphone",
    path: "/",
    ready: async (page) => {
      await record(page, { volume: 0 });
      const status = page.getByRole("region", { name: "Steuerung" });
      await expect(status.getByText("Ich höre dich nicht").first()).toBeVisible({ timeout: 8000 });
    },
  },
  { name: "player reviewing a take", path: "/", ready: (page) => review(page) },
  {
    name: "player reviewing a take with “Mehr” open",
    path: "/",
    ready: async (page) => {
      await review(page);
      await page.getByRole("button", { name: /^Mehr/ }).click();
      await expect(page.getByRole("slider", { name: "Lautstärke" })).toBeVisible();
    },
  },
  {
    name: "player reviewing a take that was interrupted",
    path: "/",
    ready: async (page) => {
      await record(page);
      await page.evaluate(() => window.testMicrophone.unplug());
      await expect(page.getByRole("dialog")).toContainText("nicht mehr verbunden");
    },
  },
  {
    name: "player reviewing a silent take",
    path: "/",
    ready: async (page) => {
      await review(page, { volume: 0 });
      await expect(page.getByRole("dialog")).toContainText("Wir konnten dich nicht hören.");
    },
  },
  {
    name: "player asking before it deletes a take",
    path: "/",
    ready: async (page) => {
      await review(page);
      await page.getByRole("button", { name: "Löschen" }).click();
      await expect(page.getByRole("dialog", { name: "Aufnahme löschen?" })).toBeVisible();
    },
  },
  {
    name: "player asking before a take is lost",
    path: "/",
    ready: async (page) => {
      await review(page);
      await page.getByRole("link", { name: "Startseite" }).click();
      await expect(page.getByRole("button", { name: "Hier bleiben" })).toBeVisible();
    },
  },
  {
    name: "submitting a take",
    path: "/",
    ready: async (page) => {
      await openSubmitDialog(page);
    },
  },
  {
    name: "submitting a take without animal and name",
    path: "/",
    ready: async (page) => {
      const dialog = await openSubmitDialog(page);
      await dialog.getByRole("button", { name: "Abgeben" }).click();
      await expect(dialog.getByText("Schreibe hier deinen Namen.")).toBeVisible();
    },
  },
  {
    name: "submitting a take that couldn't be saved",
    path: "/",
    ready: async (page) => {
      await page.addInitScript(() => {
        IDBObjectStore.prototype.put = () => {
          throw new DOMException("Disk full", "QuotaExceededError");
        };
      });
      await submitAsLeni(page);
      await expect(page.getByText(/^Das Abgeben hat nicht geklappt/)).toBeInViewport({ ratio: 1 });
    },
  },
  {
    name: "player after a submission",
    path: "/",
    ready: async (page) => {
      // The size before this one has left its student.
      await page.evaluate(() => sessionStorage.clear());
      await submitAsLeni(page);
      await expect(page.getByText("Deine Aufnahme ist abgegeben.")).toBeVisible();
    },
  },
  {
    name: "submitting a second take as the same child",
    path: "/",
    ready: async (page) => {
      await page.addInitScript(() => {
        sessionStorage.setItem("onilo.student", JSON.stringify({ animal: "rabbit", name: "Leni" }));
      });
      await review(page);
      await page.getByRole("button", { name: "Abgeben" }).click();
      await expect(page.getByRole("dialog", { name: "Bist du Leni?" })).toBeVisible();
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
  {
    name: "recordings with an open and an assessed one",
    path: "/recordings",
    ready: async (page) => {
      await seed(page, [emil, leni]);
      await expect(page.getByText("2 Aufnahmen · 1 offen")).toBeVisible();
    },
  },
  {
    name: "recordings with a search that finds none",
    path: "/recordings",
    ready: async (page) => {
      await seed(page, [emil, leni]);
      await page.getByRole("searchbox").fill("Einhorn");
      await expect(page.getByRole("button", { name: "Filter zurücksetzen" })).toBeVisible();
    },
  },
  {
    name: "recordings with an old bookmark",
    path: "/recordings",
    ready: async (page) => {
      await seed(page, [emil, leni], "/recordings?submission=gone");
      await expect(page.getByText(/^Diese Aufnahme ist in diesem Browser nicht/)).toBeVisible();
    },
  },
  {
    name: "recordings that can't be loaded",
    path: "/",
    ready: async (page) => {
      await page.addInitScript(() => {
        IDBFactory.prototype.open = () => {
          throw new DOMException("Not allowed", "InvalidStateError");
        };
      });
      await page.goto("/recordings");
      await expect(page.getByText(/^Die Aufnahmen konnten nicht geladen werden/)).toBeVisible();
    },
  },
  {
    name: "assessment saved without a level",
    path: "/recordings",
    ready: async (page) => {
      await openEmil(page);
      await page.getByRole("button", { name: "Bewertung speichern" }).click();
      await expect(page.getByText(/^Wählen Sie eine Bewertung aus/)).toBeVisible();
    },
  },
  {
    name: "assessment that couldn't be saved",
    path: "/recordings",
    ready: async (page) => {
      await openLeni(page);
      await reviewOf(page, "Leni").getByText("Sehr gut").click();
      await breakStore(page, "put");
      await page.getByRole("button", { name: "Bewertung speichern" }).click();
      await expect(page.getByText(/^Die Bewertung konnte nicht gespeichert/)).toBeVisible();
    },
  },
  {
    name: "assessment without its video",
    path: "/",
    ready: async (page) => {
      await page.route(exampleStory.videoUrl, (route) => route.abort());
      await seed(page, [emil], "/recordings?submission=emil");
      await expect(page.getByText("Das Video ist nicht verfügbar.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Abspielen" })).toBeEnabled();
    },
  },
  {
    name: "assessment without its voice",
    path: "/recordings",
    ready: async (page) => {
      await seed(page, [leni]);
      await loseVoice(page);
      await page.goto("/recordings?submission=leni");
      await expect(page.getByRole("button", { name: "Erneut versuchen" })).toBeVisible();
    },
  },
  {
    name: "assessment asking before it drops changes",
    path: "/recordings",
    ready: async (page) => {
      await openEmil(page);
      await reviewOf(page, "Emil").getByRole("textbox").fill("Entwurf");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Änderungen verwerfen?" })).toBeVisible();
      // Otherwise the browser's own warning would stop the next page.
      await page.evaluate(() => {
        window.addEventListener("beforeunload", (event) => event.stopImmediatePropagation(), true);
      });
    },
  },
  {
    name: "assessment asking before it deletes a recording",
    path: "/recordings",
    ready: async (page) => {
      await openEmil(page);
      await askToDelete(page);
    },
  },
  {
    name: "assessment after a deletion that failed",
    path: "/recordings",
    ready: async (page) => {
      await openEmil(page);
      await breakStore(page, "delete");
      const question = await askToDelete(page);
      await question.getByRole("button", { name: "Löschen" }).click();
      await expect(question.getByRole("alert")).toBeInViewport({ ratio: 1 });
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
    name: "design system with the question for the microphone",
    path: "/design?screen=design-system",
    ready: async (page) => {
      await page.getByRole("button", { name: "Frage zeigen" }).click();
      await expect(page.getByRole("dialog", { name: "Darf Onilo dich hören?" })).toBeVisible();
    },
  },
  {
    name: "design system with a submission that couldn't be saved",
    path: "/design?screen=design-system",
    ready: async (page) => {
      await page.getByRole("button", { name: "Fehler beim Speichern" }).click();
      await expect(page.getByRole("dialog", { name: "Bist du Leni?" })).toBeVisible();
    },
  },
  {
    name: "design system with the example menu open",
    path: "/design?screen=design-system",
    ready: async (page) => {
      const open = page.getByRole("button", { name: "Menü öffnen" });
      // An open menu leaves a hole for its button in the layer over the page. To find open dialogs,
      // axe looks at five fixed points near the corners and in the middle of the window. If the hole
      // is at one of them, axe misses the menu and reports its focus guards.
      await open.evaluate((button) => button.scrollIntoView({ block: "center" }));
      await open.click();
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
      await expect(page.getByRole("button", { name: "Wird geprüft …" })).toBeDisabled();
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
    path: "/recordings",
    ready: async (page) => {
      await openLeni(page);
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

/** Opens the player with a microphone and starts a take at 1:00. */
async function startTake(page: Page, microphone?: Parameters<typeof provideMicrophone>[1]) {
  await provideMicrophone(page, microphone);
  await page.goto("/player");
  await videoReady(page);
  await moveTo(page, 60);
  await page.getByRole("button", { name: "Vorlesen und aufnehmen" }).click();
}

async function record(page: Page, microphone?: Parameters<typeof provideMicrophone>[1]) {
  await startTake(page, microphone);
  await expect(page.getByRole("timer")).toBeVisible();
  await page.waitForFunction(() => (document.querySelector("video")?.currentTime ?? 0) > 61.2);
}

async function review(page: Page, microphone?: Parameters<typeof provideMicrophone>[1]) {
  await record(page, microphone);
  await page.getByRole("button", { name: "Aufnahme stoppen" }).click();
  await expect(page.getByRole("button", { name: "Aufnahme anhören" })).toBeVisible();
}

async function openSubmitDialog(page: Page) {
  await review(page);
  await page.getByRole("button", { name: "Abgeben" }).click();
  const dialog = page.getByRole("dialog", { name: "Wer bist du?" });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function submitAsLeni(page: Page) {
  const dialog = await openSubmitDialog(page);
  await dialog.getByText("Hase").click();
  await dialog.getByRole("textbox").fill("Leni");
  await dialog.getByRole("button", { name: "Abgeben" }).click();
}

async function openEmil(page: Page) {
  await seed(page, [emil], "/recordings?submission=emil");
  await reviewReady(page, "Emil");
}

async function askToDelete(page: Page) {
  await page.getByRole("button", { name: "Aufnahme löschen" }).click();
  const question = page.getByRole("dialog", { name: "Aufnahme von Emil löschen?" });
  await expect(question).toBeVisible();
  return question;
}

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
