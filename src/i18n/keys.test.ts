import { expect, test } from "vite-plus/test";
import { t } from "@/i18n";

test("a key that isn't in the catalogue fails the type check", () => {
  // At runtime the page would show the key. `pnpm check` catches it first: without a type error
  // on the next line, the comment itself becomes one.
  // @ts-expect-error
  expect(t("nav.hoem")).toBe("nav.hoem");
});
