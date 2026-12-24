import { expect, test } from "@playwright/test";

for (const path of ["/", "/editor", "/player", "/recordings", "/design"]) {
  test(`${path} loads without page errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", ({ message }) => errors.push(message));
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(errors).toEqual([]);
  });
}
