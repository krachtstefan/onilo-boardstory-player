import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { exampleStory } from "./example-story";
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

test("the story card is one link to the player, with the credit outside", async () => {
  const { heading } = await visit("/");
  expect(heading.textContent).toBe("Hör zu und lies selbst vor!");

  const card = screen.getByRole("link", { name: `${exampleStory.title} Geschichte ansehen` });
  expect(card.getAttribute("href")).toBe("/player");
  expect(card.querySelector("img")).toBeTruthy();
  expect(card.querySelector("a, button, [tabindex]")).toBeNull();

  const license = screen.getByRole("link", { name: "CC BY-NC-SA 4.0" });
  expect(card.contains(license)).toBe(false);
});

test("teachers find their two tasks, named as in the sidebar", async () => {
  await visit("/");
  const teachers = within(screen.getByRole("region", { name: "Für Lehrkräfte" }));
  const tasks = teachers.getAllByRole("link").map((link) => ({
    href: link.getAttribute("href"),
    name: link.textContent,
    description: document.getElementById(link.getAttribute("aria-describedby") ?? "")?.textContent,
  }));
  expect(tasks).toEqual([
    {
      href: "/editor",
      name: "Boardstory vorbereiten",
      description: "Video auswählen und in Abschnitte teilen",
    },
    {
      href: "/recordings",
      name: "Aufnahmen",
      description: "Leseaufnahmen anhören und bewerten",
    },
  ]);
});

test.each([
  {
    path: "/editor",
    name: "Boardstory vorbereiten",
    intro: "Wählen Sie ein Video aus und teilen Sie es in Abschnitte.",
    content: [
      "Dieser Bereich ist noch in Arbeit.",
      "Die Beispiel-Boardstory können Sie schon im Player ansehen.",
    ],
  },
  {
    path: "/recordings",
    name: "Aufnahmen",
    intro: "Hören Sie die Leseaufnahmen Ihrer Schülerinnen und Schüler an und bewerten Sie sie.",
    content: ["Noch keine Aufnahmen abgegeben."],
  },
])("$path has the teacher sidebar and says what it is for", async (page) => {
  const { heading } = await visit(page.path);
  expect(heading.textContent).toBe(page.name);
  expect(screen.getByText(page.intro)).toBeTruthy();
  const content = document.querySelectorAll(
    "[data-slot=empty-title], [data-slot=empty-description]",
  );
  expect([...content].map((part) => part.textContent)).toEqual(page.content);

  const sidebar = within(screen.getByRole("navigation", { name: "Hauptnavigation" }));
  const current = sidebar.getByRole("link", { current: "page" });
  expect(current.textContent).toBe(page.name);
});

test("an unknown address leads back to the start page", async () => {
  const { heading } = await visit("/gibt-es-nicht");
  expect(heading.textContent).toBe("Diese Seite gibt es nicht.");

  fireEvent.click(screen.getByRole("link", { name: "Startseite" }));
  await screen.findByRole("heading", { level: 1, name: "Hör zu und lies selbst vor!" });
});

test.each([
  ["/", "Onilo Boardstory Player"],
  ["/editor", "Boardstory vorbereiten · Onilo"],
  ["/recordings", "Aufnahmen · Onilo"],
  ["/player", "SDG 13: Maßnahmen zum Klimaschutz · Onilo"],
])("%s has its own browser title", async (path, title) => {
  await visit(path);
  await waitFor(() => expect(document.title).toBe(title));
});

test("focus moves to the heading of a new page only", async () => {
  const { router, heading } = await visit("/");
  await waitFor(() => expect(router.state.status).toBe("idle"));
  expect(document.activeElement).not.toBe(heading);

  fireEvent.click(screen.getByRole("link", { name: "Aufnahmen" }));
  const next = await screen.findByRole("heading", { level: 1, name: "Aufnahmen" });
  await waitFor(() => expect(document.activeElement).toBe(next));

  const link = screen.getByRole("link", { name: "Startseite" });
  link.focus();
  act(() => router.history.push("/recordings?suche=leni"));
  await waitFor(() => expect(router.state.resolvedLocation?.search).toEqual({ suche: "leni" }));
  expect(document.activeElement).toBe(link);
});
