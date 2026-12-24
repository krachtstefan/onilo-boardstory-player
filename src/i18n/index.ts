import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import { de } from "./de";

// With bundled copy i18next is ready as soon as this module has run, so `t` also works outside
// components: in constants, route heads and helpers.
void i18next.use(initReactI18next).init({
  lng: "de",
  resources: { de: { translation: de } },
  initAsync: false,
  // React already escapes text.
  interpolation: { escapeValue: false },
});

declare module "i18next" {
  interface CustomTypeOptions {
    strictKeyChecks: true;
    resources: { translation: typeof de };
  }
}

/** German only, so no component has to wait for or react to another language. */
export const { t } = i18next;
