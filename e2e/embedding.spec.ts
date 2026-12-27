import { expect, test } from "@playwright/test";

test("no page can show the app in a frame", async ({ page }) => {
  // The page with the frame has the app's own address, because Chrome blocks other sites from
  // framing a local server anyway.
  await page.route("/frame", (route) =>
    route.fulfill({ contentType: "text/html", body: `<iframe src="/" title="Onilo"></iframe>` }),
  );
  const answer = page.waitForEvent("requestfailed");
  await page.goto("/frame");
  expect((await answer).failure()?.errorText).toBe("net::ERR_BLOCKED_BY_RESPONSE");
});
