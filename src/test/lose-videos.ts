export const databaseName = "onilo-boardstories";

/**
 * Browsers can lose data. No function of the library removes videos alone. Playwright runs this in
 * the page, where it can't use anything from this file.
 */
export const loseVideos = (name: string) =>
  new Promise<void>((resolve, reject) => {
    const opening = indexedDB.open(name);
    opening.addEventListener("error", reject);
    opening.addEventListener("success", () => {
      const database = opening.result;
      const transaction = database.transaction("videos", "readwrite");
      transaction.objectStore("videos").clear();
      transaction.addEventListener("complete", () => {
        database.close();
        resolve();
      });
    });
  });
