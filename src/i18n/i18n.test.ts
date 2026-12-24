import { expect, test } from "vite-plus/test";
import { t } from "@/i18n";

test("copy is available without waiting for a language to load", () => {
  expect(t("app.pageTitle", { page: "A & B" })).toBe("A & B · Onilo");
  expect(t("time.minutes", { count: 1 })).toBe("1 Minute");
  expect(t("time.minutes", { count: 0 })).toBe("0 Minuten");
});

/** `pnpm check` runs these: an expected error that doesn't occur fails it too. */
export function typeTest() {
  // @ts-expect-error A key that isn't in the catalogue.
  t("nav.hoem");
  // @ts-expect-error A group of keys isn't copy.
  t("nav");
  // @ts-expect-error The copy needs a value for {{page}}.
  t("app.pageTitle");
}
