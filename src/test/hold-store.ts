/** Runs this while every write to the store has to wait, as it does during a large upload. */
export async function whileHeld(databaseName: string, storeName: string, run: () => Promise<void>) {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseName);
    request.addEventListener("success", () => resolve(request.result));
    request.addEventListener("error", () => reject(request.error));
  });
  const store = database.transaction(storeName, "readonly").objectStore(storeName);
  let isHeld = true;
  // A transaction lasts as long as there is always another request.
  const hold = () => {
    if (isHeld) store.count().addEventListener("success", hold);
  };
  hold();
  try {
    await run();
  } finally {
    isHeld = false;
    database.close();
  }
}
