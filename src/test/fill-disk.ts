import { vi } from "vite-plus/test";

/** The disk is full: whatever goes into this store fails, until `vi.restoreAllMocks`. */
export function fillDisk(storeName: string) {
  for (const method of ["add", "put"] as const) {
    const write = IDBObjectStore.prototype[method];
    vi.spyOn(IDBObjectStore.prototype, method).mockImplementation(function (
      this: IDBObjectStore,
      ...args
    ) {
      if (this.name === storeName) throw new DOMException("Disk full", "QuotaExceededError");
      return write.apply(this, args);
    });
  }
}
