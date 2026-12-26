import { expect, test } from "@playwright/test";
import process from "node:process";
import { moveTo, video, videoReady } from "./pages";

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

test("a take with Chrome's simulated microphone can be submitted", async ({ page }) => {
  await page.goto("/player");
  await videoReady(page);
  await moveTo(page, 60);
  await page.getByRole("button", { name: "Vorlesen und aufnehmen" }).click();
  // Access is already granted, so nothing has to be explained.
  await expect(page.getByRole("timer")).toBeVisible();
  await expect
    .poll(() => video(page).evaluate((element: HTMLVideoElement) => element.currentTime))
    .toBeGreaterThan(63);
  await page.getByRole("button", { name: "Aufnahme stoppen" }).click();
  await page.getByRole("button", { name: "Aufnahme anhören" }).click();
  await expect(page.getByText("Wir konnten dich nicht hören.")).toBeHidden();
  await page.getByRole("button", { name: "Abgeben" }).click();
  const dialog = page.getByRole("dialog", { name: "Wer bist du?" });
  await dialog.getByText("Hase").click();
  await dialog.getByRole("textbox", { name: "Dein Name" }).fill("Leni");
  await dialog.getByRole("button", { name: "Abgeben" }).click();
  await expect(page.getByText("Deine Aufnahme ist abgegeben.")).toBeVisible();
});
