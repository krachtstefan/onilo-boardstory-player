import "fake-indexeddb/auto";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { addStory, deleteStory, loadActiveStory, renameStory, resetExample } from "./story-library";
import { objectUrls } from "./test/object-urls";
import { stubLayout, visit } from "./test/visit";

beforeEach(() => {
  stubLayout({ visible: false });
  objectUrls.stub();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const blob = (content: string) => new Blob([content]);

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

describe("with a renamed example", () => {
  beforeEach(async () => renameStory(await loadActiveStory(), "Unser Klima"));
  afterEach(() => resetExample());

  /** The license credit names the work, so its title never changes. */
  const credit = "„SDG 13: Maßnahmen zum Klimaschutz“ · Onilo · Illustration: Blue Carrot";

  test("the start page shows the new title and still credits the original", async () => {
    await visit("/");
    expect(screen.getByRole("link", { name: "Unser Klima Geschichte ansehen" })).toBeTruthy();
    expect(screen.getByRole("main").textContent).toContain(credit);
  });

  test("the player shows the new title and still credits the original", async () => {
    const { heading } = await visit("/player");
    expect(heading.textContent).toBe("Unser Klima");
    await waitFor(() => expect(document.title).toBe("Unser Klima · Onilo"));
    expect(screen.getByRole("main").textContent).toContain(credit);
  });
});

describe("with an uploaded story", () => {
  let id: string;
  beforeEach(async () => {
    id = await addStory({ title: "Der Drache", video: blob("video"), still: blob("still") });
  });
  afterEach(() => deleteStory(id));

  test("the start page shows its title and still, without Onilo's credit", async () => {
    await visit("/");
    const card = screen.getByRole("link", { name: "Der Drache Geschichte ansehen" });
    const still = within(card).getByRole("presentation");
    await waitFor(async () => {
      expect(await objectUrls.read(still.getAttribute("src"))).toBe("still");
    });
    expect(screen.queryByText(/Illustration: Blue Carrot/)).toBeNull();
  });

  test("the player opens its video and title, without Onilo's credit", async () => {
    const { heading } = await visit("/player");
    expect(heading.textContent).toBe("Der Drache");
    await waitFor(() => expect(document.title).toBe("Der Drache · Onilo"));
    await waitFor(() => expect(objectUrls.open()).toHaveLength(1));
    expect(await objectUrls.read(objectUrls.open()[0])).toBe("video");
    expect(screen.queryByText(/Illustration: Blue Carrot/)).toBeNull();
  });

  test("a running player ignores edits from another tab", async () => {
    const { heading } = await visit("/player");
    await renameStory({ id }, "Der kleine Drache");
    await deleteStory(id);
    await act(async () => {});
    expect(heading.textContent).toBe("Der Drache");
    expect(objectUrls.open()).toHaveLength(1);
  });

  test("leaving a page releases its picture or video", async () => {
    const { router } = await visit("/");
    await waitFor(() => expect(objectUrls.open()).toHaveLength(1));
    act(() => router.history.push("/player"));
    await screen.findByRole("heading", { level: 1, name: "Der Drache" });
    await waitFor(async () => {
      expect(await Promise.all(objectUrls.open().map(objectUrls.read))).toEqual(["video"]);
    });
    act(() => router.history.push("/recordings"));
    await screen.findByRole("heading", { level: 1, name: "Aufnahmen" });
    await waitFor(() => expect(objectUrls.open()).toEqual([]));
  });

  test("coming back never shows the story from the last visit first", async () => {
    const { router } = await visit("/");
    act(() => router.history.push("/recordings"));
    await screen.findByRole("heading", { level: 1, name: "Aufnahmen" });
    await renameStory({ id }, "Der kleine Drache");
    const seen: (string | null)[] = [];
    const observer = new MutationObserver(() => {
      seen.push(document.querySelector("h2")?.textContent ?? null);
    });
    observer.observe(document, { childList: true, subtree: true, characterData: true });
    act(() => router.history.push("/"));
    await screen.findByRole("heading", { level: 2, name: "Der kleine Drache" });
    observer.disconnect();
    expect(seen).not.toContain("Der Drache");
  });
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
