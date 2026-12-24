import { MEDIA_KEY_SHORTCUTS } from "@vidstack/react";

/** Vidstack's < and > shortcuts otherwise bypass the two available speeds. */
export const playerShortcuts = { ...MEDIA_KEY_SHORTCUTS, slowDown: [], speedUp: [] };
