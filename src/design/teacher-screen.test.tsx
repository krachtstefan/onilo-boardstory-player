import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { TeacherScreen, useDemoSubmissions } from "./teacher-screen";

// jsdom can't play media. These tests cover the assessment around the player.
vi.mock("@/teacher/submission-player", () => ({ SubmissionPlayer: () => null }));

function Page() {
  const [open, setOpen] = useState(false);
  const [teacher, setTeacher] = useState(true);
  const submissions = useDemoSubmissions();
  return (
    <>
      <button type="button" onClick={() => setTeacher(!teacher)}>
        Ansicht wechseln
      </button>
      {teacher && <TeacherScreen {...submissions} dialogOpen={open} onDialogOpenChange={setOpen} />}
    </>
  );
}

beforeEach(async () => {
  const router = createRouter({
    // The app's own root route renders <html>, which can't live inside a test container.
    routeTree: createRootRoute({ component: Page }),
    history: createMemoryHistory(),
  });
  render(<RouterProvider router={router} />);
  await screen.findByRole("heading", { level: 1, name: "Aufnahmen" });
});

afterEach(cleanup);

async function openEmil() {
  const [button] = screen.getAllByRole("button", { name: /Aufnahme von Emil/ });
  if (!button) throw new Error("Emil's recording is missing");
  fireEvent.click(button);
  return within(await screen.findByRole("dialog"));
}

test("saving needs a level, updates the row and returns focus to it", async () => {
  const dialog = await openEmil();
  fireEvent.click(dialog.getByRole("button", { name: "Bewertung speichern" }));
  expect(dialog.getByRole("alert").textContent).toContain("Wählen Sie eine Bewertung");
  const levels = dialog.getByRole("radiogroup", { name: "Bewertung" });
  expect(levels.getAttribute("aria-invalid")).toBe("true");

  fireEvent.click(dialog.getByRole("radio", { name: "Sehr gut" }));
  expect(levels.getAttribute("aria-invalid")).toBe("false");
  fireEvent.click(dialog.getByRole("button", { name: "Bewertung speichern" }));

  await waitFor(() => expect(document.activeElement?.id).toBe("open-emil-2"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByText("10 Aufnahmen · 3 offen")).toBeTruthy();

  const toggle = screen.getByRole("button", { name: "Ansicht wechseln" });
  fireEvent.click(toggle);
  expect(screen.queryByRole("table")).toBeNull();
  fireEvent.click(toggle);
  expect(screen.getByText("10 Aufnahmen · 3 offen")).toBeTruthy();
});

test("focus moves to the search when the saved row no longer matches the filter", async () => {
  fireEvent.change(screen.getByRole("combobox", { name: "Bewertung" }), {
    target: { value: "open" },
  });
  const dialog = await openEmil();
  fireEvent.click(dialog.getByRole("radio", { name: "Gut" }));
  fireEvent.click(dialog.getByRole("button", { name: "Bewertung speichern" }));

  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("searchbox")));
  expect(screen.getByText("3 Aufnahmen · 3 offen")).toBeTruthy();
});

test("switching submissions in an open dialog drops the unsaved note", async () => {
  const dialog = await openEmil();
  fireEvent.change(dialog.getByRole("textbox"), { target: { value: "Nur für Emil" } });

  // The open dialog hides the table, but a link to a submission will switch the same way.
  const [leni] = screen.getAllByRole("button", { name: /Aufnahme von Leni/, hidden: true });
  if (!leni) throw new Error("Leni's recording is missing");
  fireEvent.click(leni);

  await dialog.findByRole("heading", { name: "Aufnahme von Leni" });
  expect(dialog.getByRole<HTMLTextAreaElement>("textbox").value).toBe("");
});
