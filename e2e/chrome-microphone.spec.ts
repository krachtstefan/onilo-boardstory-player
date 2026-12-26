import { expect, test } from "@playwright/test";
import process from "node:process";
import { videoReady } from "./pages";
import { button, recordAndStop, storyTime, submitAs, submitted } from "./recording";

/*
 * Chrome's own simulated microphone, which beeps once per second. It covers what the microphone in
 * recording.spec.ts replaces: opening one with our settings. It still needs the computer's audio
 * service. Without access to that, Chrome never answers, so locally it only runs on request:
 * CHROME_MICROPHONE=1 pnpm test:a11y chrome-microphone
 */
test.skip(!process.env["CI"] && !process.env["CHROME_MICROPHONE"], "Needs an audio service");

test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  },
});

test("a child records, reviews and submits twice with Chrome's simulated microphone", async ({
  page,
}) => {
  await page.goto("/player");
  await videoReady(page);
  async function review(start: number) {
    await recordAndStop(page, start, 3);
    // Playing the voice dismisses the notice.
    await expect(page.getByText("Wir konnten dich nicht hören.")).toBeHidden();
    await expect.poll(() => storyTime(page)).toBe(start);
    await button(page, "Aufnahme anhören").click();
    await expect.poll(() => storyTime(page)).toBeGreaterThan(start + 1);
    await button(page, "Abgeben").click();
  }
  await review(60);
  await submitAs(page, "Hase", "Leni");
  await expect(page.getByText("Deine Aufnahme ist abgegeben.")).toBeVisible();
  await review(90);
  await expect(page.getByRole("dialog", { name: "Bist du Leni?" })).toBeVisible();
  await button(page, "Ja, abgeben").click();
  await expect(button(page, "Vorlesen und aufnehmen")).toBeVisible();

  const takes = await submitted(page);
  expect(takes).toMatchObject([
    { start: 60, name: "Leni", animal: "rabbit", audible: true },
    { start: 90, name: "Leni", animal: "rabbit", audible: true },
  ]);
  for (const take of takes) {
    expect(Math.abs(take.seconds - (take.end - take.start))).toBeLessThan(0.3);
  }
});
