import { vi } from "vite-plus/test";

/** The disk is full: whatever goes into this store fails, until `vi.restoreAllMocks`. */
export function fillDisk(storeName: string) {
  refuse([storeName], ["add", "put"], () => new DOMException("Disk full", "QuotaExceededError"));
}

/** Nothing can be deleted from this store, until `vi.restoreAllMocks`. */
export function refuseDeletes(storeName: string) {
  refuse([storeName], ["delete"], () => new DOMException("Disk broken", "UnknownError"));
}

/** Nothing can be read from these stores by its id, until `vi.restoreAllMocks`. */
export function refuseReads(...storeNames: string[]) {
  refuse(storeNames, ["get", "getAll", "openCursor"], () => {
    return new DOMException("Disk broken", "UnknownError");
  });
}

function refuse(
  storeNames: readonly string[],
  methods: readonly ("add" | "put" | "delete" | "get" | "getAll" | "openCursor")[],
  error: () => DOMException,
) {
  for (const method of methods) {
    const original = IDBObjectStore.prototype[method];
    vi.spyOn(IDBObjectStore.prototype, method).mockImplementation(function (
      this: IDBObjectStore,
      ...args: unknown[]
    ) {
      if (storeNames.includes(this.name)) throw error();
      return Reflect.apply(original, this, args);
    });
  }
}
