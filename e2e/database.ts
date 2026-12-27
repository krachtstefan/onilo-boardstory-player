import type { Page } from "@playwright/test";
import { databaseName } from "../src/test/lose-videos";

/**
 * A function in the page that runs `work` in one transaction of the app's database. It returns what
 * `work` returned once everything is stored, so its requests then have their results. Use it with
 * `evaluate`, which hands it to the test's function. Playwright runs both in the page, where they
 * can't use anything from their files.
 */
export const transactions = (page: Page) =>
  page.evaluateHandle(
    (name) =>
      async <Result>(
        tables: string[],
        mode: IDBTransactionMode,
        work: (transaction: IDBTransaction) => Result,
      ) => {
        let database: IDBDatabase | undefined;
        try {
          database = await new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open(name);
            request.addEventListener("success", () => resolve(request.result));
            request.addEventListener("error", () => reject(request.error));
          });
          const transaction = database.transaction(tables, mode);
          const done = new Promise<void>((resolve, reject) => {
            transaction.addEventListener("complete", () => resolve());
            // The transaction has no error yet when one of its requests fails. If that was a Blob,
            // WebKit may never send “abort”.
            transaction.addEventListener("error", ({ target }) =>
              reject(target instanceof IDBRequest ? target.error : transaction.error),
            );
            transaction.addEventListener("abort", () => reject(transaction.error));
          });
          const result = work(transaction);
          await done;
          return result;
        } catch (error) {
          // Playwright shows some errors of WebKit without any text.
          throw new Error(
            error instanceof Error ? `${error.name}: ${error.message}` : "Transaction aborted",
            { cause: error },
          );
        } finally {
          database?.close();
        }
      },
    databaseName,
  );
