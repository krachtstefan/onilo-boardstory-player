import { type Page, expect, test } from "@playwright/test";
import { provideMicrophone } from "./microphone";
import {
  heading,
  magentaFile,
  moveTo,
  openNewStory,
  pickStory,
  storyPicker,
  uploadStory,
  video,
  videoReady,
} from "./pages";
import {
  button,
  recordAndStop,
  storyTime,
  submitAs,
  submitted,
  voice,
  watchVoice,
} from "./recording";
import { openFromList, reviewOf } from "./submissions";

/** How much red, green and blue is in the middle of the picture on screen: "high", "low" or the exact shade. */
const pictureColor = (page: Page) =>
  video(page).evaluate((element: HTMLVideoElement) => {
    const context = document.createElement("canvas").getContext("2d");
    if (!context) throw new Error("There is no canvas");
    const { videoWidth, videoHeight } = element;
    context.drawImage(element, videoWidth / 2, videoHeight / 2, 1, 1, 0, 0, 1, 1);
    // Decoders differ by a few shades.
    return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3), (shade) =>
      shade > 200 ? "high" : shade < 55 ? "low" : shade,
    );
  });

/**
 * Waits until the voice is under way. A voice that can't play still follows the video's position, so
 * the position alone proves nothing.
 */
const hearVoice = (page: Page) =>
  expect
    .poll(
      async () => {
        const { currentTime = 0, paused } = await voice(page);
        return paused === false && currentTime > 0.5;
      },
      { intervals: [100] },
    )
    .toBe(true);

const blue = ["low", "low", "high"];
const magenta = ["high", "low", "high"];

test("a reading submitted offline is assessed with its own story, although another one is active", async ({
  page,
  context,
}) => {
  await watchVoice(page);
  await provideMicrophone(page);

  await test.step("a teacher prepares two stories and leaves the first one active", async () => {
    await page.goto("/editor");
    await uploadStory(page, "Der Ballon.mp4", magentaFile);
    await expect(storyPicker(page)).toHaveText("Der Ballon");
    await openNewStory(page);
    await expect(storyPicker(page)).toHaveText("Der Drache im Schulgarten");
    // Blue from 2 to 4 seconds.
    await moveTo(page, 2.2);
    await button(page, "Neuer Abschnitt").click();
    await expect(
      page.getByRole("textbox", { name: "Beginn von Abschnitt 2", exact: true }),
    ).toHaveValue("0:02,20");
  });

  await test.step("a child goes to a section, and the Wi-Fi drops", async () => {
    await page.getByRole("link", { name: "Im Player ansehen" }).click();
    await heading("Der Drache im Schulgarten")(page);
    await videoReady(page);
    await button(page, "Vor zu Abschnitt 2").click();
    await expect.poll(() => storyTime(page)).toBe(2.2);
    await videoReady(page);
    expect(await pictureColor(page)).toEqual(blue);
    await context.setOffline(true);
    expect(
      await page.evaluate(() =>
        fetch("/", { cache: "no-store" }).then(
          () => "online",
          () => "offline",
        ),
      ),
    ).toBe("offline");
  });

  await test.step("the child records, listens and submits offline", async () => {
    await recordAndStop(page, 2.2, 1.2);
    await button(page, "Aufnahme anhören").click();
    await hearVoice(page);
    await expect(button(page, "Aufnahme anhören")).toBeVisible();
    await button(page, "Abgeben").click();
    await submitAs(page, "Hase", "Leni");
    await expect(page.getByText("Deine Aufnahme ist abgegeben.")).toBeVisible();
  });

  await test.step("back online, the other story becomes active", async () => {
    await context.setOffline(false);
    await page.goto("/editor");
    await pickStory(page, "Der Ballon");
    await page.getByRole("link", { name: "Im Player ansehen" }).click();
    await heading("Der Ballon")(page);
    await moveTo(page, 2.2);
    expect(await pictureColor(page)).toEqual(magenta);
  });

  const review = reviewOf(page, "Leni");
  await test.step("the teacher sees the first story and hears the child", async () => {
    await page.getByRole("link", { name: "Startseite" }).click();
    await page.getByRole("link", { name: "Aufnahmen" }).click();
    await openFromList(page, "Leni");
    await expect.poll(() => storyTime(page)).toBe(2.2);
    await videoReady(page);
    expect(await pictureColor(page)).toEqual(blue);
    await button(page, "Abspielen").click();
    await hearVoice(page);
    expect(await voice(page)).toMatchObject({ muted: false, volume: 1 });
    const readings = await submitted(page);
    expect(readings).toHaveLength(1);
    expect(readings[0]).toMatchObject({ name: "Leni", start: 2.2, audible: true });
  });

  await test.step("level and note survive a reload", async () => {
    await review.getByText("Noch üben").click();
    await review.getByRole("textbox").fill("Bei „Schulgarten“ gestockt.");
    await button(page, "Bewertung speichern").click();
    await expect(review).toBeHidden();
    await page.reload();
    await openFromList(page, "Leni");
    await expect(review.getByRole("radio", { name: "Noch üben" })).toBeChecked();
    await expect(review.getByRole("textbox")).toHaveValue("Bei „Schulgarten“ gestockt.");
  });
});
