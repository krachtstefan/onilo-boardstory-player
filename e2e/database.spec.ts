import { type Page, expect, test } from "@playwright/test";
import { databaseName } from "../src/test/lose-videos";
import { transactions } from "./database";

/** Fails if a connection is still open. The app closes its own as soon as it is asked to. */
const deleteDatabase = (page: Page) =>
  page.evaluate(
    (name) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.deleteDatabase(name);
        request.addEventListener("success", () => resolve());
        request.addEventListener("error", () => reject(new Error("Not deleted")));
        request.addEventListener("blocked", () => reject(new Error("Still open")));
      }),
    databaseName,
  );

test("a failed write to the test database says why and closes the connection", async ({ page }) => {
  await page.goto("/recordings");
  await expect(page.getByText("Noch keine Aufnahmen abgegeben.")).toBeVisible();
  const transact = await transactions(page);
  const twice = transact.evaluate((run) =>
    run(["submissions"], "readwrite", (transaction) => {
      for (const id of ["emil", "emil"]) transaction.objectStore("submissions").add({ id });
    }),
  );
  await expect(twice).rejects.toThrow(/ConstraintError: \S/);
  const aborted = transact.evaluate((run) =>
    run(["submissions"], "readwrite", (transaction) => transaction.abort()),
  );
  await expect(aborted).rejects.toThrow("Transaction aborted");
  const missing = transact.evaluate((run) => run(["gone"], "readonly", () => {}));
  await expect(missing).rejects.toThrow(/NotFoundError: \S/);
  await deleteDatabase(page);
});
