import { expect, test } from "vite-plus/test";
import { t } from "@/i18n";

test("`pnpm check` catches a key that isn't in the catalogue", () => {
  // The assertion can't catch it: at runtime i18next just returns the key. The type check does.
  // Without a type error on the next line, the comment itself becomes one.
  // @ts-expect-error
  expect(t("nav.hoem")).toBe("nav.hoem");
});
