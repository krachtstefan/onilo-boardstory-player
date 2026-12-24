import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { routeTree } from "./routeTree.gen";

beforeEach(() => {
  // jsdom has no layout. Keep Vidstack's visibility-based loading idle on /player.
  class Observer {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("ResizeObserver", Observer);
  vi.stubGlobal("scrollTo", () => {});
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Opens the app at an address, like a first visit. */
async function visit(path: string) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  // The root route renders <html>.
  render(<RouterProvider router={router} />, { container: document });
  return { router, heading: await screen.findByRole("heading", { level: 1 }) };
}

test("the story card is one link that opens the player", async () => {
  const { heading } = await visit("/");
  expect(heading.textContent).toBe("Hör zu und lies selbst vor!");

  const card = screen.getByRole("link", {
    name: "SDG 13: Maßnahmen zum Klimaschutz Geschichte ansehen",
  });
  // A control inside the link would be a second Tab stop.
  expect(within(card).queryAllByRole("link")).toEqual([]);
  expect(within(card).queryAllByRole("button")).toEqual([]);

  fireEvent.click(card);
  await screen.findByRole("heading", { level: 1, name: "SDG 13: Maßnahmen zum Klimaschutz" });
});

test("the start page credits the story outside the card", async () => {
  await visit("/");
  const card = screen.getByRole("link", { name: /Geschichte ansehen/ });
  const license = screen.getByRole("link", { name: "CC BY-NC-SA 4.0" });
  expect(card.contains(license)).toBe(false);
});

test.each([
  { name: "Boardstory vorbereiten", description: "Video auswählen und in Abschnitte teilen" },
  { name: "Aufnahmen", description: "Leseaufnahmen anhören und bewerten" },
])("teachers get from the start page to “$name”", async ({ name, description }) => {
  await visit("/");
  const teachers = within(screen.getByRole("region", { name: "Für Lehrkräfte" }));
  fireEvent.click(teachers.getByRole("link", { name, description }));
  expect(await screen.findByRole("heading", { level: 1, name })).toBeTruthy();
});

test.each([
  {
    path: "/editor",
    name: "Boardstory vorbereiten",
    copy: [
      "Wählen Sie ein Video aus und teilen Sie es in Abschnitte.",
      "Dieser Bereich ist noch in Arbeit.",
      "Die Beispiel-Boardstory können Sie schon im Player ansehen.",
    ],
  },
  {
    path: "/recordings",
    name: "Aufnahmen",
    copy: [
      "Hören Sie die Leseaufnahmen Ihrer Schülerinnen und Schüler an und bewerten Sie sie.",
      "Noch keine Aufnahmen abgegeben.",
    ],
  },
])("$path has the teacher sidebar and says what it is for", async ({ path, name, copy }) => {
  const { heading } = await visit(path);
  expect(heading.textContent).toBe(name);
  for (const sentence of copy) {
    expect(screen.getByRole("main").textContent).toContain(sentence);
  }
  const sidebar = within(screen.getByRole("navigation", { name: "Hauptnavigation" }));
  expect(sidebar.getByRole("link", { current: "page" }).textContent).toBe(name);
});

test("an unknown address leads back to the start page", async () => {
  const { heading } = await visit("/gibt-es-nicht");
  expect(heading.textContent).toBe("Diese Seite gibt es nicht.");

  fireEvent.click(screen.getByRole("link", { name: "Startseite" }));
  await screen.findByRole("heading", { level: 1, name: "Hör zu und lies selbst vor!" });
  await waitFor(() => expect(document.title).toBe("Onilo Boardstory Player"));
});

test.each([
  ["/", "Onilo Boardstory Player"],
  ["/editor", "Boardstory vorbereiten · Onilo"],
  ["/recordings", "Aufnahmen · Onilo"],
  ["/player", "SDG 13: Maßnahmen zum Klimaschutz · Onilo"],
  ["/gibt-es-nicht", "Diese Seite gibt es nicht. · Onilo"],
])("%s has its own browser title", async (path, title) => {
  await visit(path);
  await waitFor(() => expect(document.title).toBe(title));
});

test("following a link moves the focus to the new page's heading", async () => {
  await visit("/");
  fireEvent.click(screen.getByRole("link", { name: "Aufnahmen" }));
  const heading = await screen.findByRole("heading", { level: 1, name: "Aufnahmen" });
  await waitFor(() => expect(document.activeElement).toBe(heading));
});

test("the first page leaves the focus where the browser starts", async () => {
  const { router } = await visit("/recordings");
  await waitFor(() => expect(router.state.resolvedLocation?.pathname).toBe("/recordings"));
  expect(document.activeElement).toBe(document.body);
});

test("new search params leave the focus where it is", async () => {
  const { router } = await visit("/recordings");
  await waitFor(() => expect(router.state.resolvedLocation?.pathname).toBe("/recordings"));
  const link = screen.getByRole("link", { name: "Startseite" });
  link.focus();
  act(() => router.history.push("/recordings?suche=leni"));
  await waitFor(() => expect(router.state.resolvedLocation?.search).toEqual({ suche: "leni" }));
  expect(document.activeElement).toBe(link);
});
