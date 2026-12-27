import { expect, test } from "@playwright/test";

test("even a same-origin page cannot frame the app", async ({ page, baseURL }) => {
  // A same-origin parent distinguishes frame-ancestors 'none' from 'self'.
  await page.route("/frame", (route) =>
    route.fulfill({ contentType: "text/html", body: `<iframe src="/" title="Onilo"></iframe>` }),
  );
  const home = new URL("/", baseURL).href;
  const [navigation] = await Promise.all([
    page.waitForEvent(
      "requestfailed",
      (request) => request.isNavigationRequest() && request.url() === home,
    ),
    page.goto("/frame"),
  ]);
  expect(navigation.failure()?.errorText).toBe("net::ERR_BLOCKED_BY_RESPONSE");
});
