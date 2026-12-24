import type { KeyboardEvent } from "react";

/** Vidstack's sliders only handle the arrow keys. This adds the other two keys people expect. */
export function homeAndEnd(toStart: () => void, toEnd: () => void) {
  return (event: KeyboardEvent) => {
    if (event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    if (event.key === "Home") toStart();
    else toEnd();
  };
}
