/** The approved screens of issue #3, in the order a class would meet them, then their parts. */
export const screens = [
  { id: "listening", label: "Zuhören" },
  { id: "recording", label: "Aufnehmen" },
  { id: "review", label: "Anhören" },
  { id: "dashboard", label: "Aufnahmen" },
  { id: "assessment", label: "Bewertung" },
  { id: "components", label: "Bausteine" },
] as const;

export type Screen = (typeof screens)[number]["id"];
