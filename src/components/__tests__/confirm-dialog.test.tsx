import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { ConfirmDialog } from "../confirm-dialog";

afterEach(cleanup);

test.each(["Löschen", "Abbrechen"])("“%s” gives just one answer", async (answer) => {
  const confirm = vi.fn<() => void>();
  const cancel = vi.fn<() => void>();
  render(
    <ConfirmDialog
      open
      title="Aufnahme löschen?"
      description="Die Aufnahme geht verloren."
      action="Löschen"
      cancel="Abbrechen"
      onConfirm={confirm}
      onCancel={cancel}
      finalFocus={false}
    />,
  );
  fireEvent.click(await screen.findByRole("button", { name: answer }));
  expect(confirm).toHaveBeenCalledTimes(answer === "Löschen" ? 1 : 0);
  expect(cancel).toHaveBeenCalledTimes(answer === "Abbrechen" ? 1 : 0);
});
