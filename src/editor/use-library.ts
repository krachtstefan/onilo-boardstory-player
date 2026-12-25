import { type Library, watchLibrary } from "@/story-library";
import { useEffect, useState } from "react";

/** The stories as they are stored right now. Undefined until the first answer. */
export function useLibrary() {
  const [library, setLibrary] = useState<Library>();
  useEffect(() => watchLibrary(setLibrary), []);
  return library;
}
