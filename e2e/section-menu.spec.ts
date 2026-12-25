import { type Page, expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { animationsDone, openNewStory, sectionFile } from "./pages";

const button = (page: Page) => page.getByRole("button", { name: "Aktionen für alle Abschnitte" });
const item = (page: Page, name: string) => page.getByRole("menuitem", { name });
const menu = (page: Page) => page.getByRole("menu");

/** Menus and dialogs return the focus after they have faded out. By role they are gone before. */
const fadedOut = (page: Page) =>
  expect(page.locator("[data-slot=dropdown-menu-content], [data-slot=dialog-content]")).toHaveCount(
    0,
  );

test("the menu works with the keyboard alone and always returns the focus", async ({ page }) => {
  await page.goto("/editor");
  await openNewStory(page);
  await page.getByRole("textbox", { name: "Titel der Boardstory" }).focus();
  await page.keyboard.press("Tab");
  await expect(button(page)).toBeFocused();

  await test.step("arrows and Escape", async () => {
    await page.keyboard.press("Enter");
    await expect(page.getByRole("group", { name: "Import" })).toBeVisible();
    await expect(item(page, "Abschnitte aus Datei importieren")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(item(page, "Beispieldatei herunterladen")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(item(page, "Abschnitte aus Datei importieren")).toBeFocused();
    await page.keyboard.press("Escape");
    await fadedOut(page);
    await expect(button(page)).toBeFocused();
  });

  await test.step("importing a file", async () => {
    // Playwright needs a moment before it can catch the picker, so ask for it first.
    const picker = page.waitForEvent("filechooser");
    await page.keyboard.press("ArrowDown");
    await expect(item(page, "Abschnitte aus Datei importieren")).toBeFocused();
    await page.keyboard.press("Enter");
    await (await picker).setFiles(sectionFile([{ start: 2 }]));
    await expect(page.getByRole("textbox", { name: "Beginn von Abschnitt 2" })).toBeVisible();
    await fadedOut(page);
    await expect(button(page)).toBeFocused();
  });

  await test.step("typing ahead to the sample file", async () => {
    await page.keyboard.press("Enter");
    await expect(menu(page)).toBeVisible();
    await page.keyboard.press("b");
    await expect(item(page, "Beispieldatei herunterladen")).toBeFocused();
    const download = page.waitForEvent("download");
    await page.keyboard.press("Enter");
    const sample = await download;
    expect(sample.suggestedFilename()).toBe("abschnitte-beispiel.json");
    expect(await readFile(await sample.path())).toEqual(
      await readFile(new URL("../src/assets/abschnitte-beispiel.json", import.meta.url)),
    );
    await fadedOut(page);
    await expect(button(page)).toBeFocused();
  });

  const question = page.getByRole("dialog", { name: "Alle Abschnitte entfernen?" });
  const askToRemoveAll = async () => {
    await page.keyboard.press("Enter");
    await expect(menu(page)).toBeVisible();
    await page.keyboard.type("al");
    await expect(item(page, "Alle Abschnitte entfernen")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(question.getByRole("button", { name: "Abbrechen" })).toBeFocused();
    // A dialog that is closed while it fades in is gone faster than anyone can answer it.
    await animationsDone(page);
  };

  await test.step("cancelling the question", async () => {
    await askToRemoveAll();
    await page.keyboard.press("Escape");
    await fadedOut(page);
    await expect(button(page)).toBeFocused();
  });

  await test.step("removing all sections", async () => {
    await askToRemoveAll();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page.getByText("Noch keine Abschnitte.")).toBeVisible();
    await fadedOut(page);
    await expect(page.getByRole("heading", { name: "Abschnitte" })).toBeFocused();
  });
});

test("the empty list imports a file and offers the sample with the keyboard alone", async ({
  page,
}) => {
  await page.goto("/editor");
  await openNewStory(page);
  await button(page).focus();
  await page.keyboard.press("Tab");
  const importButton = page.getByRole("button", { name: "Abschnitte aus Datei importieren" });
  await expect(importButton).toBeFocused();

  const choose = async (sections: unknown[]) => {
    const picker = page.waitForEvent("filechooser");
    await page.keyboard.press("Enter");
    await (await picker).setFiles(sectionFile(sections));
  };
  await choose([]);
  await expect(page.getByText(/^Die Datei konnte nicht importiert werden/)).toBeVisible();
  await expect(importButton).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Beispieldatei herunterladen" })).toBeFocused();
  const download = page.waitForEvent("download");
  await page.keyboard.press("Enter");
  expect((await download).suggestedFilename()).toBe("abschnitte-beispiel.json");

  await page.keyboard.press("Shift+Tab");
  await choose([{ start: 2 }]);
  await expect(page.getByRole("textbox", { name: "Beginn von Abschnitt 2" })).toBeVisible();
  await expect(page.getByText(/^Die Datei konnte nicht importiert werden/)).toBeHidden();
  await expect(page.getByRole("heading", { name: "Abschnitte" })).toBeFocused();
});
