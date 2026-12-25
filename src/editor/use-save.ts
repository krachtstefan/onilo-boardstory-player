import { t } from "@/i18n";
import { useState } from "react";

/**
 * The message below a control, and a way to store a change that sets it if the browser can't.
 * `save` resolves to what the change returns, or to undefined after a failure.
 */
export function useSave() {
  const [problem, setProblem] = useState("");

  async function save<Result>(change: () => PromiseLike<Result>) {
    setProblem("");
    try {
      return await change();
    } catch {
      setProblem(t("editor.notSaved"));
      return undefined;
    }
  }

  return { problem, setProblem, save };
}
