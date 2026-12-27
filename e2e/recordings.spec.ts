import { type Locator, type Page, expect, test } from "@playwright/test";
import { exampleStory } from "../src/example-story";
import { provideMicrophone } from "./microphone";
import {
  heading,
  moveTo,
  openNewStory,
  pickStory,
  storyPicker,
  uploadStory,
  video,
  videoReady,
} from "./pages";
import { button, record, recordAndStop, storyTime, submitAs, watchVoice } from "./recording";
import { breakStore, emil, leni, loseVoice, reviewOf, reviewReady, seed } from "./submissions";

const openButton = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^Öffnen: Aufnahme von ${name},`) });
const timeline = (page: Page) => page.getByRole("slider", { name: "Zeitleiste der Aufnahme" });
const unavailable = (page: Page) =>
  page.getByText("Diese Aufnahme ist in diesem Browser nicht verfügbar.");
const addressOf = (page: Page) => {
  const { pathname, search } = new URL(page.url());
  return pathname + search;
};

const voice = (page: Page) =>
  page.evaluate(() => {
    const { currentTime, paused, volume, muted, playbackRate } = window.testVoice ?? {};
    return { currentTime, paused, volume, muted, playbackRate };
  });

/** Plays until the voice is clearly under way. */
async function hear(page: Page) {
  await button(page, "Abspielen").click();
  await expect.poll(async () => (await voice(page)).currentTime).toBeGreaterThan(0.5);
  expect((await voice(page)).paused).toBe(false);
}

async function openFromList(page: Page, name: string) {
  await openButton(page, name).click();
  await reviewReady(page, name);
}

test("a reading submitted in the player is found, heard and assessed", async ({ page }) => {
  await watchVoice(page);
  await provideMicrophone(page);
  await page.goto("/player");
  await videoReady(page);
  await recordAndStop(page, 33, 3);
  await button(page, "Abgeben").click();
  await submitAs(page, "Hase", "Leni");
  await expect(page.getByText("Deine Aufnahme ist abgegeben.")).toBeVisible();
  await button(page, "Startseite")
    .or(page.getByRole("link", { name: "Startseite" }))
    .click();
  await page.getByRole("link", { name: "Aufnahmen" }).click();
  await expect(page.getByText("1 Aufnahme · 1 offen")).toBeVisible();
  await openFromList(page, "Leni");
  const review = reviewOf(page, "Leni");
  await expect(review).toContainText("Normal · 1×");
  await expect.poll(() => storyTime(page)).toBe(33);
  await button(page, "Abspielen").click();
  await expect.poll(async () => (await voice(page)).currentTime).toBeGreaterThan(1);
  expect((await voice(page)).paused).toBe(false);
  await expect(video(page)).toHaveJSProperty("muted", true);
  // Stops where the child did.
  await expect(button(page, "Abspielen")).toBeVisible();
  expect(await storyTime(page)).toBeLessThan(38);

  await review.getByText("Sehr gut").click();
  await review.getByRole("textbox").fill("Liest ruhig.");
  await button(page, "Bewertung speichern").click();
  await expect(review).toBeHidden();
  await expect(openButton(page, "Leni")).toBeFocused();
  await expect(page.getByRole("row", { name: /Leni/ })).toContainText("Sehr gut");
  await page.reload();
  await openFromList(page, "Leni");
  await expect(review.getByRole("radio", { name: "Sehr gut" })).toBeChecked();
  await expect(review.getByRole("textbox")).toHaveValue("Liest ruhig.");

  await page.goto("/player");
  await videoReady(page);
  await expect(page.getByText(/Sehr gut|Liest ruhig/)).toHaveCount(0);
});

test("at 0.75×, thirty seconds of story last forty, and the voice keeps its own speed", async ({
  page,
}) => {
  await watchVoice(page);
  await seed(page, [emil, leni], "/recordings?submission=emil");
  await reviewReady(page, "Emil");
  await expect(reviewOf(page, "Emil")).toContainText("Langsamer · 0,75×");
  await expect(timeline(page)).toHaveAttribute("aria-valuetext", "0 Sekunden von 40 Sekunden");
  await expect.poll(() => storyTime(page)).toBe(60);
  expect((await voice(page)).paused).toBe(true);
  // Four steps of five seconds.
  for (const _ of Array(4).keys()) await button(page, "5 Sek. vor").click();
  await expect.poll(() => storyTime(page)).toBe(75);
  await expect.poll(async () => (await voice(page)).currentTime).toBeCloseTo(20, 1);
  await expect(timeline(page)).toHaveAttribute("aria-valuetext", /^20 Sekunden/);
  await page.keyboard.press("Shift+ArrowRight");
  await expect.poll(() => storyTime(page)).toBeCloseTo(86.25, 2);
  await page.keyboard.press("Shift+ArrowLeft");
  await expect.poll(() => storyTime(page)).toBe(75);

  await button(page, "Abspielen").click();
  await expect.poll(() => storyTime(page)).toBeGreaterThan(76.5);
  const picture = await video(page).evaluate((element: HTMLVideoElement) => ({
    time: element.currentTime,
    muted: element.muted,
  }));
  const heard = await voice(page);
  expect(picture.muted).toBe(true);
  expect(heard.playbackRate).toBe(1);
  expect(Math.abs((picture.time - 60) / 0.75 - (heard.currentTime ?? 0))).toBeLessThan(0.2);

  // The end of the passage, not of the story.
  await timeline(page).press("End");
  await button(page, "5 Sek. zurück").click();
  await expect.poll(() => storyTime(page)).toBeCloseTo(86.25, 1);
  // Reaching the end has stopped the playback.
  await button(page, "Abspielen").click();
  await expect
    .poll(() => video(page).evaluate((element: HTMLVideoElement) => element.paused), {
      timeout: 10_000,
    })
    .toBe(true);
  expect(await storyTime(page)).toBeCloseTo(90, 0);
  expect((await voice(page)).paused).toBe(true);
});

test("volume and mute belong to the voice", async ({ page }) => {
  await watchVoice(page);
  await seed(page, [leni], "/recordings?submission=leni");
  await reviewReady(page, "Leni");
  const volume = page.getByRole("slider", { name: "Lautstärke" });
  await volume.press("ArrowLeft");
  await expect.poll(async () => (await voice(page)).volume).toBeCloseTo(0.95);
  await button(page, "Ton ausschalten").click();
  await expect.poll(async () => (await voice(page)).muted).toBe(true);
  await expect(video(page)).toHaveJSProperty("muted", true);
  await button(page, "Ton einschalten").click();
  await expect.poll(async () => (await voice(page)).muted).toBe(false);
  await expect(video(page)).toHaveJSProperty("muted", true);
});

test("Forward from one submission to another stops the first and plays the second", async ({
  page,
}) => {
  await watchVoice(page);
  await seed(page, [emil, leni]);
  await openFromList(page, "Emil");
  await button(page, "Abspielen").click();
  await expect.poll(async () => (await voice(page)).paused).toBe(false);
  const first = await page.evaluateHandle(() => window.testVoice);
  // As when a teacher follows a link to another submission inside the app.
  await page.evaluate(() => {
    history.pushState({ __TSR_index: 2, key: "leni", __TSR_key: "leni" }, "", "?submission=leni");
  });
  await reviewReady(page, "Leni");
  expect(await first.evaluate((element) => element?.paused)).toBe(true);
  await expect(reviewOf(page, "Leni")).toContainText("Normal · 1×");
  await expect.poll(() => storyTime(page)).toBe(98);
  await expect(video(page)).toHaveJSProperty("playbackRate", 1);
  await expect(button(page, "Abspielen")).toBeFocused();
  await hear(page);
  await expect.poll(() => storyTime(page)).toBeGreaterThan(98.4);
  await page.goBack();
  await reviewReady(page, "Emil");
  await expect.poll(() => storyTime(page)).toBe(60);
  await expect(video(page)).toHaveJSProperty("playbackRate", 0.75);
  await hear(page);
  expect(await storyTime(page)).toBeLessThan(65);
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(addressOf(page)).toBe("/recordings");
});

test("Back, Forward and a refresh follow the address", async ({ page }) => {
  await watchVoice(page);
  await seed(page, [emil, leni]);
  await openFromList(page, "Emil");
  expect(addressOf(page)).toBe("/recordings?submission=emil");
  await button(page, "Dialog schließen").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(addressOf(page)).toBe("/recordings");
  await expect(openButton(page, "Emil")).toBeFocused();
  await page.goForward();
  await reviewReady(page, "Emil");
  await page.reload();
  await reviewReady(page, "Emil");
  await hear(page);
  // The entry before is still the list, also after the refresh.
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(addressOf(page)).toBe("/recordings");
  await page.goForward();
  await reviewReady(page, "Emil");
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(addressOf(page)).toBe("/recordings");
});

test("closing a bookmark stays in the app, even with two presses", async ({ page }) => {
  await seed(page, [emil]);
  await page.goto("about:blank");
  await page.goto("/recordings?submission=emil");
  await reviewReady(page, "Emil");
  await button(page, "Abbrechen").dblclick();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(openButton(page, "Emil")).toBeFocused();
  expect(addressOf(page)).toBe("/recordings");
});

test("two quick presses on “Abbrechen” go back only once", async ({ page }) => {
  await seed(page, [emil]);
  await page.goto("/");
  await page.getByRole("link", { name: "Aufnahmen" }).click();
  await openFromList(page, "Emil");
  await button(page, "Abbrechen").evaluate((element: HTMLButtonElement) => {
    element.click();
    element.click();
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(openButton(page, "Emil")).toBeFocused();
  expect(addressOf(page)).toBe("/recordings");
});

test("an old bookmark says so above the list and in an empty profile", async ({ page }) => {
  await page.goto("/recordings?submission=gone");
  await expect(unavailable(page)).toBeVisible();
  await expect(page.getByText("Noch keine Aufnahmen abgegeben.")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await seed(page, [emil], "/recordings?submission=gone");
  await expect(unavailable(page)).toBeVisible();
  await openFromList(page, "Emil");
  await button(page, "Dialog schließen").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(unavailable(page)).toHaveCount(0);
  expect(addressOf(page)).toBe("/recordings");
});

for (const [width, height] of [
  [1280, 600],
  [640, 400],
] as const) {
  test(`${width} × ${height}: closing keeps the filters and the scroll position`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const many = Array.from({ length: 30 }, (_, index) => ({
      ...emil,
      id: `emil-${index}`,
      name: `Emil ${index}`,
      createdAt: Date.UTC(2026, 11, 1, 8, index),
    }));
    await seed(page, [...many, leni]);
    const search = page.getByRole("searchbox");
    await search.fill("Emil");
    await expect(page.getByText("30 Aufnahmen · 30 offen")).toBeVisible();
    const row = openButton(page, "Emil 9");
    await row.scrollIntoViewIfNeeded();
    const before = await row.boundingBox();
    for (const close of ["Abbrechen", "Dialog schließen", "Zurück"]) {
      await test.step(close, async () => {
        await openFromList(page, "Emil 9");
        if (close === "Zurück") await page.goBack();
        else await button(page, close).click();
        await expect(page.getByRole("dialog")).toHaveCount(0);
        await expect(search).toHaveValue("Emil");
        await expect(row).toBeFocused();
        expect(await row.boundingBox()).toEqual(before);
      });
    }
  });
}

test("a changed draft asks before Back, Escape and a click outside", async ({ page }) => {
  await seed(page, [emil]);
  await openFromList(page, "Emil");
  const review = reviewOf(page, "Emil");
  const note = review.getByRole("textbox");
  await note.fill("Entwurf");
  await review.getByText("Gut", { exact: true }).click();
  const question = page.getByRole("dialog", { name: "Änderungen verwerfen?" });
  for (const [way, leave] of [
    ["Escape", () => page.keyboard.press("Escape")],
    ["a click outside", () => page.mouse.click(5, 5)],
    ["×", () => button(page, "Dialog schließen").click()],
    ["Back", () => page.evaluate(() => history.back())],
  ] as const) {
    await test.step(way, async () => {
      await leave();
      await expect(question).toBeVisible();
      await expect(question.getByRole("button", { name: "Weiter bearbeiten" })).toBeFocused();
      // The first Escape only answers the question.
      if (way === "Escape") await page.keyboard.press("Escape");
      else await question.getByRole("button", { name: "Weiter bearbeiten" }).click();
      await expect(question).toHaveCount(0);
      await expect(review).toBeVisible();
      await expect(note).toHaveValue("Entwurf");
      await expect(note).toBeFocused();
      await expect.poll(() => addressOf(page)).toBe("/recordings?submission=emil");
    });
  }
  await page.evaluate(() => history.back());
  await question.getByRole("button", { name: "Verwerfen" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(addressOf(page)).toBe("/recordings");
  await expect(openButton(page, "Emil")).toBeFocused();
  await openFromList(page, "Emil");
  await expect(note).toHaveValue("");
});

test("Back and then Forward with a changed draft leads back to it", async ({ page }) => {
  await seed(page, [emil], "/");
  await page.getByRole("link", { name: "Aufnahmen" }).click();
  await openFromList(page, "Emil");
  const note = reviewOf(page, "Emil").getByRole("textbox");
  const question = page.getByRole("dialog", { name: "Änderungen verwerfen?" });
  await note.fill("Entwurf");
  await page.evaluate(() => history.back());
  await expect(question).toBeVisible();
  await page.evaluate(() => history.forward());
  await expect(question).toHaveCount(0);
  await expect(note).toHaveValue("Entwurf");
  expect(addressOf(page)).toBe("/recordings?submission=emil");
  // Two steps back before the answer. Staying has to make up for both.
  await page.evaluate(() => history.back());
  await expect(question).toBeVisible();
  await page.evaluate(() => history.back());
  await page.waitForFunction(() => window.location.pathname !== "/recordings");
  await question.getByRole("button", { name: "Weiter bearbeiten" }).click();
  await expect.poll(() => addressOf(page)).toBe("/recordings?submission=emil");
  await expect(note).toHaveValue("Entwurf");
  await page.evaluate(() => history.back());
  await question.getByRole("button", { name: "Verwerfen" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(addressOf(page)).toBe("/recordings");
});

test("a reload with a changed draft shows the browser's own warning", async ({ page }) => {
  await seed(page, [emil]);
  await openFromList(page, "Emil");
  const warnings: string[] = [];
  page.on("dialog", (dialog) => {
    warnings.push(dialog.type());
    void dialog.accept();
  });
  await page.reload();
  expect(warnings).toEqual([]);
  await reviewReady(page, "Emil");
  await reviewOf(page, "Emil").getByRole("textbox").pressSequentially("Neu");
  await page.reload();
  expect(warnings).toEqual(["beforeunload"]);
});

test("the note keeps its editing keys", async ({ page }) => {
  await seed(page, [emil]);
  await openFromList(page, "Emil");
  const note = reviewOf(page, "Emil").getByRole("textbox");
  await note.pressSequentially("m f k");
  await note.press("ArrowLeft");
  await note.press("Shift+ArrowLeft");
  await note.press("x");
  await expect(note).toHaveValue("m fxk");
  await note.press("Enter");
  await expect(note).toHaveValue("m fx\nk");
  expect(await storyTime(page)).toBe(60);
  await expect(button(page, "Abspielen")).toBeVisible();
});

test("without the video the voice plays alone, to the end and from the start", async ({ page }) => {
  await watchVoice(page);
  await page.route(exampleStory.videoUrl, (route) => route.abort());
  await seed(page, [{ ...emil, end: 64.5 }]);
  await openButton(page, "Emil").click();
  const review = reviewOf(page, "Emil");
  await expect(review.getByRole("status")).toHaveText(
    "Das Video ist nicht verfügbar. Sie können die Aufnahme trotzdem anhören.",
  );
  const play = button(page, "Abspielen");
  await expect(play).toBeEnabled();
  await expect(play).toBeFocused();
  await expect(button(page, "Vollbild")).toHaveCount(0);
  await page.keyboard.press("Space");
  await expect(button(page, "Pause")).toBeFocused();
  await expect(timeline(page)).toHaveAttribute("aria-valuetext", /^2 Sekunden von 6/);
  await expect(play).toBeVisible({ timeout: 8000 });
  await expect(timeline(page)).toHaveAttribute("aria-valuetext", /^6 Sekunden/);
  await play.click();
  await expect.poll(async () => (await voice(page)).currentTime).toBeLessThan(2);
  await timeline(page).press("ArrowRight");
  await expect.poll(async () => (await voice(page)).currentTime).toBeGreaterThan(5);
  await review.getByText("Gut", { exact: true }).click();
  await button(page, "Bewertung speichern").click();
  await expect(review).toHaveCount(0);
  expect((await voice(page)).paused).toBe(true);
});

test("a recording from the player also plays without its video", async ({ page }) => {
  await watchVoice(page);
  await provideMicrophone(page);
  await page.goto("/player");
  await videoReady(page);
  await recordAndStop(page, 33, 6);
  await button(page, "Abgeben").click();
  await submitAs(page, "Hase", "Leni");
  await page.route(exampleStory.videoUrl, (route) => route.abort());
  await page.goto("/recordings");
  await openButton(page, "Leni").click();
  await expect(page.getByText("Das Video ist nicht verfügbar.")).toBeVisible();
  await button(page, "5 Sek. vor").click();
  await expect(timeline(page)).toHaveAttribute("aria-valuetext", /^5 Sekunden/);
  await timeline(page).press("End");
  // As far as the whole recording.
  await expect(timeline(page)).toHaveAttribute(
    "aria-valuetext",
    /^(\d+) Sekunden von \1 Sekunden$/,
  );
  await timeline(page).press("Home");
  await button(page, "Abspielen").click();
  await expect.poll(async () => (await voice(page)).currentTime).toBeGreaterThan(1);
});

test("a missing voice locks the assessment until it can be loaded", async ({ page }) => {
  await seed(page, [leni]);
  await loseVoice(page);
  await openButton(page, "Leni").click();
  const review = reviewOf(page, "Leni");
  await expect(review.getByText("Die Sprachaufnahme konnte nicht geladen werden.")).toBeVisible();
  await expect(review.getByRole("radio", { name: "Gut", exact: true })).toBeChecked();
  await review.getByText("Noch üben").click();
  await expect(review.getByRole("radio", { name: "Gut", exact: true })).toBeChecked();
  await expect(review.getByRole("textbox")).not.toBeEditable();
  await expect(button(page, "Bewertung speichern")).toBeDisabled();
  await expect(button(page, "Aufnahme löschen")).toBeEnabled();
  // Another tab brings it back.
  const other = await page.context().newPage();
  await seed(other, [leni]);
  await other.close();
  await button(page, "Erneut versuchen").click();
  await expect(button(page, "Abspielen")).toBeEnabled();
  await expect(button(page, "Abspielen")).toBeFocused();
  await review.getByText("Noch üben").click();
  await expect(review.getByRole("radio", { name: "Noch üben" })).toBeChecked();
});

test("a failed save and a failed deletion keep everything and can be tried again", async ({
  page,
}) => {
  await seed(page, [emil, leni]);
  await openFromList(page, "Emil");
  const review = reviewOf(page, "Emil");
  await review.getByText("Gut", { exact: true }).click();
  await review.getByRole("textbox").fill("Eine Notiz");
  await breakStore(page, "put");
  await button(page, "Bewertung speichern").click();
  await expect(
    review.getByText(
      "Die Bewertung konnte nicht gespeichert werden. Versuchen Sie es noch einmal.",
    ),
  ).toBeVisible();
  await expect(review.getByRole("textbox")).toHaveValue("Eine Notiz");
  await expect(button(page, "Bewertung speichern")).toBeEnabled();

  await breakStore(page, "delete");
  await button(page, "Aufnahme löschen").click();
  const question = page.getByRole("dialog", { name: "Aufnahme von Emil löschen?" });
  await question.getByRole("button", { name: "Löschen" }).click();
  await expect(question.getByRole("alert")).toContainText("konnte nicht gelöscht werden");
  await question.getByRole("button", { name: "Abbrechen" }).click();
  await expect(button(page, "Aufnahme löschen")).toBeFocused();
  await expect(review.getByRole("textbox")).toHaveValue("Eine Notiz");
});

test("deleting moves the focus to the search, then to the heading", async ({ page }) => {
  await seed(page, [emil, leni]);
  for (const [name, next] of [
    ["Emil", page.getByRole("searchbox")],
    ["Leni", page.getByRole("heading", { level: 1 })],
  ] as readonly [string, Locator][]) {
    await openFromList(page, name);
    await button(page, "Aufnahme löschen").click();
    const question = page.getByRole("dialog", { name: `Aufnahme von ${name} löschen?` });
    await expect(question.getByRole("button", { name: "Abbrechen" })).toBeFocused();
    await question.getByRole("button", { name: "Löschen" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(openButton(page, name)).toHaveCount(0);
    await expect(next).toBeFocused();
  }
  await expect(page.getByText("Noch keine Aufnahmen abgegeben.")).toBeVisible();
  await page.goForward();
  await expect(unavailable(page)).toBeVisible();
});

test("a submission keeps its title, passage and video when the story is edited or deleted", async ({
  page,
}) => {
  await provideMicrophone(page);
  await page.goto("/editor");
  await openNewStory(page);
  await moveTo(page, 3);
  await button(page, "Neuer Abschnitt").click();
  await expect(button(page, "Abschnitt 2 entfernen")).toBeVisible();
  await page.goto("/player");
  await heading("Der Drache im Schulgarten")(page);
  await videoReady(page);
  for (const name of ["Emil", "Leni"]) {
    await record(page, 0, 3);
    await page
      .getByRole("button", { name: "Aufnahme stoppen" })
      .or(page.getByRole("button", { name: "Aufnahme anhören" }))
      .first()
      .click();
    await button(page, "Abgeben").click();
    if (name === "Leni") await button(page, "Nein, jemand anderes").click();
    await submitAs(page, "Hase", name);
  }
  await page.goto("/editor");
  await videoReady(page);
  await page.getByRole("textbox", { name: "Titel der Boardstory" }).fill("Der alte Drache");
  await page.getByRole("textbox", { name: "Titel der Boardstory" }).press("Enter");
  await button(page, "Abschnitt 2 entfernen").click();
  await expect(button(page, "Abschnitt 2 entfernen")).toHaveCount(0);
  await uploadStory(page, "Eine Laterne.mp4");
  await expect(storyPicker(page)).toHaveText("Eine Laterne");
  await pickStory(page, "Der alte Drache");
  await page.getByRole("button", { name: "Boardstory löschen" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Löschen" }).click();
  await expect(storyPicker(page)).toContainText(exampleStory.title);

  await page.goto("/recordings");
  await openFromList(page, "Emil");
  await expect(reviewOf(page, "Emil")).toContainText("Der Drache im Schulgarten");
  // The section it names doesn't end there anymore.
  await expect(reviewOf(page, "Emil").getByText("Abschnitt 1", { exact: true })).toBeVisible();
  // The uploaded video, not the example.
  await expect
    .poll(() => video(page).evaluate((element: HTMLVideoElement) => element.duration))
    .toBeLessThan(6);
  await button(page, "Aufnahme löschen").click();
  await page
    .getByRole("dialog", { name: /löschen\?$/ })
    .getByRole("button", { name: "Löschen" })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await openFromList(page, "Leni");
  await expect
    .poll(() => video(page).evaluate((element: HTMLVideoElement) => element.duration))
    .toBeLessThan(6);
  await button(page, "Abspielen").click();
  await expect.poll(() => storyTime(page)).toBeGreaterThan(0.5);
});

test("long names and titles hide neither the assessment nor the speed", async ({ page }) => {
  const words =
    "Der Drache im Schulgarten und die verschwundene Laterne, die niemand je gesehen hat";
  await page.setViewportSize({ width: 1280, height: 800 });
  await seed(page, [
    {
      ...emil,
      name: "Maximiliane-Alexandra von der Hohenlohe",
      storyTitle: words,
      passageLabel: `Abschnitt 28 „${words}“`,
    },
  ]);
  await expect(page.getByRole("cell", { name: "Offen" })).toBeInViewport({ ratio: 1 });
  await openButton(page, "Maximiliane-Alexandra von der Hohenlohe").click();
  await expect(page.getByText("Langsamer · 0,75×")).toBeInViewport({ ratio: 1 });
  await expect(button(page, "Dialog schließen")).toBeInViewport({ ratio: 1 });
  await expect(button(page, "Bewertung speichern")).toBeInViewport({ ratio: 1 });
});

test("the stacked questions fit at 640 × 400", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await seed(page, [emil]);
  await openFromList(page, "Emil");
  await reviewOf(page, "Emil").getByRole("textbox").fill("Entwurf");
  await page.keyboard.press("Escape");
  const discard = page.getByRole("dialog", { name: "Änderungen verwerfen?" });
  await expect(discard).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect(discard).toHaveCount(0);
  await breakStore(page, "delete");
  await button(page, "Aufnahme löschen").click();
  const remove = page.getByRole("dialog", { name: "Aufnahme von Emil löschen?" });
  await expect(remove.getByRole("button", { name: "Abbrechen" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(remove.getByRole("alert")).toBeInViewport({ ratio: 1 });
  await expect(remove).toBeInViewport({ ratio: 1 });
  await expect(remove.getByRole("button", { name: "Löschen" })).toBeInViewport({ ratio: 1 });
});
