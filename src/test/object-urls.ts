import { Blob as NodeBlob, File as NodeFile } from "node:buffer";
import { vi } from "vite-plus/test";

const blobs = new Map<string, Blob>();
let count = 0;

/** jsdom has no object URLs, and fake-indexeddb can't copy its blobs, only Node's. */
export const objectUrls = {
  stub() {
    blobs.clear();
    vi.stubGlobal("Blob", NodeBlob);
    vi.stubGlobal("File", NodeFile);
    URL.createObjectURL = (source) => {
      if (!(source instanceof Blob)) throw new TypeError("Only blobs are supported");
      count += 1;
      const url = `blob:test/${count}`;
      blobs.set(url, source);
      return url;
    };
    URL.revokeObjectURL = (url) => void blobs.delete(url);
  },
  /** The URLs nobody has released yet. */
  open: () => [...blobs.keys()],
  read: async (url: string | null | undefined) => blobs.get(url ?? "")?.text(),
};
