import type { Page } from "@playwright/test";

/** The timeline's preview has a video too. */
export const video = (page: Page) => page.locator("video").first();

export const videoReady = (page: Page) =>
  page.waitForFunction(() => {
    const element = document.querySelector("video");
    return element && element.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !element.seeking;
  });
