import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { exampleStory } from "../src/example-story";
import { pages } from "./pages";

// A retry would hide an error that depends on load timing.
test.describe.configure({ retries: 0 });

const videoFixture = fileURLToPath(new URL("./fixtures/silent-video.mp4", import.meta.url));

for (const { path, ready } of pages) {
  test(`${path} loads without page errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", ({ message }) => errors.push(message));
    // Let the player decode a real frame without making startup depend on the CDN.
    await page.route(exampleStory.videoUrl, (route) =>
      route.fulfill({ path: videoFixture, headers: { "access-control-allow-origin": "*" } }),
    );
    await page.goto(path);
    await ready(page);
    expect(errors).toEqual([]);
  });
}
