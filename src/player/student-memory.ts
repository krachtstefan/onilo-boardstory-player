import { type Animal, animals } from "@/components/student-avatar";

export type Student = { animal: Animal; name: string };

const key = "onilo.student";

/** Who submitted last in this tab. Children share devices, so it ends with the tab. */
export function lastStudent(): Student | null {
  try {
    const saved: { animal?: unknown; name?: unknown } = JSON.parse(
      sessionStorage.getItem(key) ?? "{}",
    );
    const animal = animals.find((known) => known === saved.animal);
    return animal && typeof saved.name === "string" ? { animal, name: saved.name } : null;
  } catch {
    return null;
  }
}

export function rememberStudent({ animal, name }: Student) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ animal, name }));
  } catch {
    // Without storage, the next child just fills in the form again.
  }
}
