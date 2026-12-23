/** The approved screens of issue #3, in the order a class would meet them. */
export const screens = [
  { id: "listening", label: "Zuhören" },
  { id: "recording", label: "Aufnehmen" },
  { id: "review", label: "Anhören" },
  { id: "dashboard", label: "Aufnahmen" },
  { id: "assessment", label: "Bewertung" },
] as const;

export type Screen = (typeof screens)[number]["id"];
