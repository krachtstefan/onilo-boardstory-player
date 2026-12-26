/** The approved listening screen, then all parts. */
export const screens = [
  { id: "listening", label: "Zuhören" },
  { id: "design-system", label: "Designsystem" },
] as const;

export type Screen = (typeof screens)[number]["id"];
