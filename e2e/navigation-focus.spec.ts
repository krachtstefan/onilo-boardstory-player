import { expect, test } from "@playwright/test";

test("Back restores visible focus to the teacher link at 200% zoom", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await page.goto("/");
  const editor = page.getByRole("link", { name: "Boardstory vorbereiten" });
  await editor.focus();
  await expect(page.getByRole("heading", { level: 1 })).not.toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Boardstory vorbereiten" })).toBeFocused();

  await page.goBack();
  await expect(editor).toBeFocused();
  await expect(editor).toBeInViewport({ ratio: 1 });
});
