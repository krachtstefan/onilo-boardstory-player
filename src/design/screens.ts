/** The approved screens that aren't real yet, in the order a class would meet them, then all parts. */
export const screens = [
  { id: "listening", label: "Zuhören" },
  { id: "dashboard", label: "Aufnahmen" },
  { id: "assessment", label: "Bewertung" },
  { id: "design-system", label: "Designsystem" },
] as const;

export type Screen = (typeof screens)[number]["id"];
