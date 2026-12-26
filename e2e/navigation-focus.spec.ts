import { expect, test } from "@playwright/test";

test("Back restores visible focus to the teacher link at 200% zoom", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await page.goto("/");
  const editor = page.getByRole("link", { name: "Boardstory vorbereiten" });
  await editor.focus();
  // The shorter home page can leave the bottom of the heading on screen.
  await expect(page.getByRole("heading", { level: 1 })).not.toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Boardstory vorbereiten" })).toBeFocused();

  await page.goBack();
  await expect(editor).toBeFocused();
  await expect(editor).toBeInViewport({ ratio: 1 });
});
