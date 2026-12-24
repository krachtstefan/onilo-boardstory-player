import { expect, test } from "vite-plus/test";
import { t } from "@/i18n";

test("`pnpm check` catches a key that isn't in the catalogue", () => {
  // Each directive fails the type check if i18next accepts the typo.
  // @ts-expect-error Missing key
  expect(t("nav.hoem")).toBe("nav.hoem");
  // @ts-expect-error Missing key with a positional fallback
  expect(t("nav.hoem", "Fallback")).toBe("Fallback");
  // @ts-expect-error Missing key with a fallback in the options
  expect(t("nav.hoem", { defaultValue: "Fallback" })).toBe("Fallback");
});
