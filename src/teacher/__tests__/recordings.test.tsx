import "fake-indexeddb/auto";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { Dexie } from "dexie";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { recordings, videos } from "@/database";
import { addStory, deleteStory, editSections, renameStory } from "@/story-library";
import {
  assessSubmission,
  deleteSubmission,
  loadRecording,
  readSubmissions,
  watchSubmissions,
} from "@/submission-store";
import { fakeMedia } from "@/test/fake-media";
import { fillDisk, refuseDeletes, refuseReads } from "@/test/break-store";
import { objectUrls } from "@/test/object-urls";
import { deleteAllSubmissions, submit } from "@/test/submit";
import { stubLayout, visit } from "@/test/visit";

vi.mock("@/submission-store", { spy: true });

let media: ReturnType<typeof fakeMedia>;

beforeEach(async () => {
  await deleteAllSubmissions();
  stubLayout({ visible: true });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, addListener() {} }));
  objectUrls.stub();
  media = fakeMedia();
  media.file.duration = 178.5;
});

afterEach(() => {
  cleanup();
  media.restore();
  vi.restoreAllMocks();
  vi.mocked(readSubmissions).mockReset();
  vi.unstubAllGlobals();
});

const day = (date: number, hour = 9) => new Date(2026, 11, date, hour, 15).getTime();

const rows = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map(({ textContent }) => textContent).slice(0, -1));

const list = () => screen.findByRole("table", { name: "Abgegebene Aufnahmen, neueste zuerst" });
const openButton = (name: string) =>
  screen.findByRole("button", { name: new RegExp(`^Öffnen: Aufnahme von ${name},`) });

describe("the list", () => {
  test("shows every submission on its own row, newest first, as it was submitted", async () => {
    await submit("emil", { createdAt: day(16) });
    await submit("leni-1", {
      createdAt: day(17),
      name: "Leni",
      animal: "rabbit",
      speed: 1,
      passageLabel: "Abschnitt 3",
      assessment: { level: "good", note: "Nur für die Lehrkraft" },
    });
    await submit("leni-2", {
      createdAt: day(17, 10),
      name: "Leni",
      speed: 1,
      passageLabel: "Abschnitt 3",
    });
    await visit("/recordings");
    await list();
    const moon = "Der Mond macht Pause";
    expect(rows()).toEqual([
      ["Leni", moon, "Abschnitt 3", "0:30 Min.", "17.12.202610:15 Uhr", "Offen"],
      ["Leni", moon, "Abschnitt 3", "0:30 Min.", "17.12.202609:15 Uhr", "Gut"],
      ["Emil", moon, "Abschnitte 28–40", "0:40 Min.", "16.12.202609:15 Uhr", "Offen"],
    ]);
    expect(screen.getByText("3 Aufnahmen · 2 offen")).toBeTruthy();
    expect(screen.getByRole("main").textContent).not.toContain("Nur für die Lehrkraft");
  });

  test("reads neither voices nor videos", async () => {
    await submit("emil");
    refuseReads("recordings", "videos");
    await visit("/recordings");
    await list();
    expect(rows()).toHaveLength(1);
  });

  test("a new submission from another tab appears", async () => {
    await visit("/recordings");
    expect(await screen.findByText("Noch keine Aufnahmen abgegeben.")).toBeTruthy();
    expect(screen.queryByRole("searchbox")).toBeNull();
    await submit("emil");
    await list();
    expect(rows()).toHaveLength(1);
  });

  test("a search without a match can be reset", async () => {
    await submit("emil");
    await visit("/recordings");
    await list();
    const search = screen.getByRole("searchbox", { name: "Suche" });
    fireEvent.change(search, { target: { value: "Leni" } });
    expect(await screen.findByText("Keine Aufnahme passt zu Ihrer Suche.")).toBeTruthy();
    expect(screen.queryByText("Noch keine Aufnahmen abgegeben.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Suche und Filter zurücksetzen" }));
    await list();
    expect(document.activeElement).toBe(search);
  });

  test("says so if it can't be read, instead of claiming there is nothing", async () => {
    vi.mocked(watchSubmissions).mockImplementationOnce((_, onError) => {
      onError();
      return () => {};
    });
    await visit("/recordings");
    expect(await screen.findByText(/^Die Aufnahmen konnten nicht geladen werden/)).toBeTruthy();
    expect(screen.queryByText("Noch keine Aufnahmen abgegeben.")).toBeNull();
  });
});

/** The dialog with everything a test needs from it. */
async function review(name = "Emil") {
  const element = await screen.findByRole("dialog", { name: `Aufnahme von ${name}` });
  const dialog = within(element);
  const button = (label: string) => dialog.getByRole("button", { name: label });
  return {
    element,
    dialog,
    button,
    press: (label: string) => fireEvent.click(button(label)),
    choose: (level: string) => fireEvent.click(dialog.getByRole("radio", { name: level })),
    write: (text: string) =>
      fireEvent.change(dialog.getByRole("textbox"), { target: { value: text } }),
    note: () => dialog.getByRole<HTMLTextAreaElement>("textbox").value,
    level: () => dialog.queryByRole("radio", { checked: true })?.parentElement?.textContent,
    playable: () =>
      waitFor(() => expect(button("Abspielen").getAttribute("aria-disabled")).not.toBe("true")),
    times: () => [...element.querySelectorAll("time")].map(({ textContent }) => textContent),
    closed: () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull()),
  };
}

async function open(name = "Emil") {
  fireEvent.click(await openButton(name));
  const opened = await review(name);
  await opened.playable();
  return opened;
}

const question = async (name: string) => within(await screen.findByRole("dialog", { name }));
const focusIsOn = (element: () => Element | null) =>
  waitFor(() => expect(document.activeElement).toBe(element()));
const saved = async (id: string) =>
  (await readSubmissions()).find((submission) => submission.id === id)?.assessment;
const address = (router: Awaited<ReturnType<typeof visit>>["router"]) =>
  router.history.location.href;

describe("the address", () => {
  test("names the open submission, and closing goes back to the list", async () => {
    await submit("emil");
    const { router } = await visit("/recordings");
    const { press, closed } = await open();
    expect(address(router)).toBe("/recordings?submission=emil");
    press("Dialog schließen");
    await closed();
    expect(address(router)).toBe("/recordings");
    await focusIsOn(() => screen.getByRole("button", { name: /^Öffnen/ }));
    act(() => router.history.forward());
    await review("Emil");
  });

  test("a bookmark opens its submission, and closing stays on the page", async () => {
    await submit("emil");
    const { router } = await visit("/recordings?submission=emil");
    const { press, closed } = await review("Emil");
    press("Abbrechen");
    await closed();
    expect(address(router)).toBe("/recordings");
    expect(router.history.length).toBe(1);
    await list();
  });

  test("another id shows the other submission with its own assessment", async () => {
    await submit("emil", { assessment: { level: "good", note: "Für Emil" } });
    await submit("leni", { name: "Leni" });
    const { router } = await visit("/recordings?submission=emil");
    const emil = await review("Emil");
    expect([emil.level(), emil.note()]).toEqual(["Gut", "Für Emil"]);
    act(() => router.history.push("/recordings?submission=leni"));
    const leni = await review("Leni");
    expect([leni.level(), leni.note()]).toEqual([undefined, ""]);
    await focusIsOn(() => leni.button("Abspielen"));
  });

  test.each(["gone", "123", "true"])(
    "“%s” isn't available, and the list still works",
    async (id) => {
      await submit("emil");
      const { router } = await visit(`/recordings?submission=${id}`);
      const message = await screen.findByText(
        "Diese Aufnahme ist in diesem Browser nicht verfügbar.",
      );
      expect(screen.queryByRole("dialog")).toBeNull();
      const { press, closed } = await open();
      expect(message.isConnected).toBe(false);
      press("Abbrechen");
      await closed();
      expect(address(router)).toBe("/recordings");
      expect(screen.queryByText(/nicht verfügbar/)).toBeNull();
    },
  );

  test("an old bookmark in an empty profile shows both messages", async () => {
    await visit("/recordings?submission=gone");
    await screen.findByText("Diese Aufnahme ist in diesem Browser nicht verfügbar.");
    expect(screen.getByText("Noch keine Aufnahmen abgegeben.")).toBeTruthy();
  });
});

const video = () => document.querySelector("video");

describe("listening", () => {
  test("the dialog shows the speed and starts paused at zero", async () => {
    await submit("emil");
    await submit("leni", { name: "Leni", speed: 1 });
    await visit("/recordings?submission=emil");
    const emil = await review();
    expect(emil.element.textContent).toContain("Langsamer · 0,75×");
    await emil.playable();
    expect(emil.times()).toEqual(["0:00", "0:40"]);
    await waitFor(() => expect(video()?.currentTime).toBe(60));
    expect(video()?.paused).toBe(true);
    expect(video()?.muted).toBe(true);
    expect(video()?.playbackRate).toBe(0.75);
    emil.press("Abbrechen");
    await emil.closed();
    const leni = await open("Leni");
    expect(leni.element.textContent).toContain("Normal · 1×");
  });

  test("another active story, a new title or other sections change nothing", async () => {
    const dragon = await addStory({
      title: "Der Drache",
      video: new Blob(["dragon"]),
      still: new Blob(["still"]),
    });
    await submit("emil", { storyId: dragon, storyTitle: "Der Drache" });
    await renameStory({ id: dragon }, "Der kleine Drache");
    await editSections({ id: dragon }, () => [
      { id: "first", start: 0 },
      { id: "second", start: 70 },
    ]);
    const lantern = await addStory({
      title: "Eine Laterne",
      video: new Blob(["lantern"]),
      still: new Blob(["still"]),
    });
    await visit("/recordings?submission=emil");
    const { element, playable } = await review();
    await playable();
    expect(element.textContent).toContain("Der Drache");
    expect(element.textContent).toContain("Abschnitte 28–40");
    const contents = await Promise.all(objectUrls.open().map(objectUrls.read));
    expect(new Set(contents)).toEqual(new Set(["dragon", "voice of emil"]));
    await deleteStory(dragon);
    await deleteStory(lantern);
  });

  test("closing releases the voice and the video", async () => {
    await submit("emil");
    await visit("/recordings");
    const { press, playable, closed } = await open();
    await playable();
    expect(objectUrls.open()).toHaveLength(1);
    press("Abbrechen");
    await closed();
    await waitFor(() => expect(objectUrls.open()).toEqual([]));
  });

  test("without its video, the voice plays alone and can be assessed", async () => {
    await submit("emil", { storyId: "lost" }, new Blob(["video"]));
    await videos.delete("lost");
    await visit("/recordings?submission=emil");
    const { dialog, press, playable, times, choose, closed } = await review();
    await screen.findByText("Das Video ist nicht verfügbar.");
    expect(dialog.getByText("Sie können die Aufnahme trotzdem anhören.")).toBeTruthy();
    expect(dialog.queryByRole("button", { name: "Vollbild" })).toBeNull();
    await playable();
    expect(times()).toEqual(["0:00", "0:40"]);
    press("5 Sek. vor");
    await waitFor(() => expect(times()[0]).toBe("0:05"));
    press("5 Sek. zurück");
    await waitFor(() => expect(times()[0]).toBe("0:00"));
    press("Abspielen");
    await waitFor(() => expect(dialog.getByRole("button", { name: "Pause" })).toBeTruthy());
    press("Pause");
    await playable();
    choose("Gut");
    press("Bewertung speichern");
    await closed();
    expect(await saved("emil")).toEqual({ level: "good", note: "" });
  });

  test("without its voice, everything is read-only until a retry works", async () => {
    await submit("emil", { assessment: { level: "good", note: "Liest ruhig." } });
    const voice = await recordings.get("emil");
    await recordings.delete("emil");
    await visit("/recordings?submission=emil");
    const { dialog, press, button, level, note, choose, playable } = await review();
    await screen.findByText("Die Sprachaufnahme konnte nicht geladen werden.");
    expect([level(), note()]).toEqual(["Gut", "Liest ruhig."]);
    const field = dialog.getByRole<HTMLTextAreaElement>("textbox");
    expect(field.readOnly).toBe(true);
    choose("Sehr gut");
    expect(level()).toBe("Gut");
    for (const label of ["Abspielen", "5 Sek. vor", "Bewertung speichern"]) {
      expect(button(label).getAttribute("aria-disabled")).toBe("true");
    }
    expect(button("Aufnahme löschen").getAttribute("aria-disabled")).not.toBe("true");
    press("Erneut versuchen");
    await screen.findByText("Die Sprachaufnahme konnte nicht geladen werden.");
    if (voice) await recordings.add(voice);
    press("Erneut versuchen");
    await playable();
    expect(screen.queryByText("Die Sprachaufnahme konnte nicht geladen werden.")).toBeNull();
    await focusIsOn(() => button("Abspielen"));
    choose("Sehr gut");
    expect([level(), field.readOnly]).toEqual(["Sehr gut", false]);
  });

  test("a voice the browser can't play counts as missing", async () => {
    await submit("emil");
    media.file.playable = false;
    await visit("/recordings?submission=emil");
    expect(await screen.findByText("Die Sprachaufnahme konnte nicht geladen werden.")).toBeTruthy();
    expect(screen.queryByText("Das Video ist nicht verfügbar.")).toBeNull();
  });
});

/** Opens Emil's reading, 40 seconds of voice for the story from 1:00 to 1:30. */
async function openPlayer() {
  await submit("emil");
  await visit("/recordings");
  const opened = await open();
  const picture = video();
  if (!picture) throw new Error("Missing video");
  await waitFor(() => expect(picture.currentTime).toBe(60));
  const voice = media.voice();
  const pressed = async (label: string) => {
    opened.press(label);
    await waitFor(() => opened.button(label === "Pause" ? "Abspielen" : "Pause"));
  };
  return { ...opened, picture, voice, pressed };
}

/** Opens Emil's reading without its video. The passage takes 40 seconds, the voice `seconds`. */
async function openVoiceAlone(seconds: number) {
  await submit("emil", { storyId: "lost" }, new Blob(["video"]));
  await videos.delete("lost");
  media.file.duration = seconds;
  await visit("/recordings");
  const opened = await open();
  await screen.findByText("Das Video ist nicht verfügbar.");
  const pressed = async (label: string) => {
    opened.press(label);
    await waitFor(() => opened.button(label === "Pause" ? "Abspielen" : "Pause"));
  };
  return { ...opened, voice: media.voice(), pressed };
}

const legend = async (press: (label: string) => void) => {
  press("Tastenkürzel");
  return (await screen.findByRole("dialog", { name: "Tastenkürzel" })).textContent;
};

/** The names of what is told to pause before the dialog goes away, which would stop it anyway. */
function watchPauses(dialog: HTMLElement, players: Record<string, HTMLMediaElement>) {
  const paused = new Set<string>();
  for (const [name, player] of Object.entries(players)) {
    vi.spyOn(player, "pause").mockImplementation(() => {
      if (dialog.isConnected) paused.add(name);
    });
  }
  return paused;
}

describe("playing", () => {
  test("the click itself starts the voice, once, so that Safari lets it play later", async () => {
    const { picture, voice, press, pressed } = await openPlayer();
    const started: string[] = [];
    picture.addEventListener("play", () => started.push("picture"));
    voice.addEventListener("play", () => started.push("voice"));
    press("Abspielen");
    expect(started[0]).toBe("voice");
    await waitFor(() => expect(started).toEqual(["voice", "picture", "voice"]));
    await pressed("Pause");
    started.length = 0;
    await pressed("Abspielen");
    expect(started).toEqual(["picture", "voice"]);
  });

  test("quick steps add up before the player reports them", async () => {
    const { element, picture, press } = await openPlayer();
    for (const _ of Array(3).keys()) press("5 Sek. vor");
    expect(picture.currentTime).toBe(71.25);
    press("5 Sek. zurück");
    expect(picture.currentTime).toBe(67.5);
    fireEvent.keyDown(element.querySelector("section button") ?? element, {
      key: "ArrowRight",
      shiftKey: true,
    });
    expect(picture.currentTime).toBe(78.75);
  });

  test("a video that breaks off leaves the voice alone, at the same place", async () => {
    const { dialog, picture, voice, press, pressed, button, times } = await openPlayer();
    press("Ton ausschalten");
    expect(voice.muted).toBe(true);
    button("Abspielen").focus();
    await pressed("Abspielen");
    media.playTo(picture, 69);
    media.playTo(voice, 12);
    act(() => media.breakOff(picture));
    await dialog.findByText("Das Video ist nicht verfügbar.");
    await waitFor(() => expect(document.activeElement).toBe(button("Abspielen")));
    expect([voice.paused, voice.muted, times()[0]]).toEqual([true, true, "0:12"]);
    expect(dialog.queryByRole("button", { name: "Vollbild" })).toBeNull();
    expect(await legend(press)).not.toContain("Vollbild");
    await pressed("Abspielen");
    expect(voice.paused).toBe(false);
    press("Ton einschalten");
    expect(voice.muted).toBe(false);
    press("5 Sek. vor");
    press("5 Sek. vor");
    expect(voice.currentTime).toBe(22);
    media.playTo(voice, 40);
    await waitFor(() => expect(button("Abspielen")).toBeTruthy());
    expect([voice.paused, times()[0]]).toEqual([true, "0:40"]);
  });

  test("a voice that breaks off stops the video and can be loaded again", async () => {
    const { dialog, picture, voice, button, press, pressed, playable } = await openPlayer();
    await pressed("Abspielen");
    media.playTo(picture, 69);
    act(() => media.breakOff(voice));
    expect([picture.paused, voice.paused]).toEqual([true, true]);
    expect(dialog.getByText("Die Sprachaufnahme konnte nicht geladen werden.")).toBeTruthy();
    await waitFor(() => expect(button("Abspielen").getAttribute("aria-disabled")).toBe("true"));
    expect(button("Vollbild")).toBeTruthy();
    button("Erneut versuchen").focus();
    press("Erneut versuchen");
    expect(document.activeElement).toBe(button("Abspielen"));
    await playable();
    expect(media.voice()).not.toBe(voice);
    await waitFor(() => expect(media.voice().currentTime).toBeCloseTo(12));
    expect(await legend(press)).toContain("Vollbild");
  });

  test("closing stops the voice and the video while the dialog is still there", async () => {
    const { element, picture, voice, press, pressed, closed } = await openPlayer();
    await pressed("Abspielen");
    const pauses = watchPauses(element, { picture, voice });
    press("Abbrechen");
    await closed();
    expect(pauses).toEqual(new Set(["picture", "voice"]));
  });

  test("a jump to the end of a voice alone shows the full length, then one press starts over", async () => {
    const { dialog, press, pressed, times, voice } = await openVoiceAlone(39.7);
    // As Chrome does after a jump to the end of a recording.
    vi.spyOn(voice, "ended", "get").mockReturnValue(false);
    press("5 Sek. vor");
    await waitFor(() => expect(times()).toEqual(["0:05", "0:40"]));
    fireEvent.keyDown(dialog.getByRole("slider", { name: "Zeitleiste der Aufnahme" }), {
      key: "End",
    });
    await waitFor(() => expect(times()).toEqual(["0:40", "0:40"]));
    await pressed("Abspielen");
    expect([voice.paused, voice.currentTime]).toEqual([false, 0]);
    expect(times()).toEqual(["0:00", "0:40"]);
  });

  test("a voice alone is no longer at its end when it turns out to be longer", async () => {
    const { press, times, voice } = await openVoiceAlone(5);
    press("5 Sek. vor");
    await waitFor(() => expect(times()).toEqual(["0:40", "0:40"]));
    media.file.duration = 40;
    fireEvent(voice, new Event("durationchange"));
    expect(times()).toEqual(["0:05", "0:40"]);
  });

  test.each([NaN, Infinity])(
    "a voice alone with the length %s goes on where it is",
    async (length) => {
      const { press, pressed, times, voice } = await openVoiceAlone(length);
      press("5 Sek. vor");
      await waitFor(() => expect(times()).toEqual(["0:05", "0:40"]));
      await pressed("Abspielen");
      expect([voice.paused, voice.currentTime]).toEqual([false, 5]);
    },
  );

  test("closing stops the voice alone while the dialog is still there", async () => {
    await submit("emil", { storyId: "lost" }, new Blob(["video"]));
    await videos.delete("lost");
    await visit("/recordings");
    const { element, press, button, closed } = await open();
    await screen.findByText("Das Video ist nicht verfügbar.");
    press("Abspielen");
    await waitFor(() => expect(button("Pause")).toBeTruthy());
    const pauses = watchPauses(element, { voice: media.voice() });
    press("Abbrechen");
    await closed();
    expect(pauses).toEqual(new Set(["voice"]));
  });

  test("without voice and video, only the voice is reported, and there is no fullscreen", async () => {
    await submit("emil", { storyId: "lost" }, new Blob(["video"]));
    await videos.delete("lost");
    await recordings.delete("emil");
    await visit("/recordings?submission=emil");
    const { dialog, press } = await review();
    await screen.findByText("Die Sprachaufnahme konnte nicht geladen werden.");
    expect(dialog.queryByText("Das Video ist nicht verfügbar.")).toBeNull();
    await waitFor(() => expect(dialog.queryByRole("button", { name: "Vollbild" })).toBeNull());
    expect(await legend(press)).not.toContain("Vollbild");
  });

  test("while the video loads, the player says so and stays locked", async () => {
    const release = media.holdBack();
    await submit("emil");
    await visit("/recordings?submission=emil");
    const { dialog, button, playable } = await review();
    expect(dialog.getByText("Das Video wird geladen …")).toBeTruthy();
    expect(button("Abspielen").getAttribute("aria-disabled")).toBe("true");
    release();
    await playable();
    expect(dialog.queryByText("Das Video wird geladen …")).toBeNull();
  });
});

describe("assessing", () => {
  test("a submission can't play or be assessed until its voice has loaded", async () => {
    await submit("emil", { assessment: { level: "good", note: "Liest ruhig." } });
    let release!: (audio: Blob | undefined) => void;
    vi.mocked(loadRecording).mockReturnValueOnce(new Promise((resolve) => (release = resolve)));
    vi.mocked(assessSubmission).mockClear();
    await visit("/recordings?submission=emil");
    const { button, press, choose, dialog, level, playable } = await review();
    expect(dialog.getByRole<HTMLTextAreaElement>("textbox").readOnly).toBe(true);
    choose("Sehr gut");
    expect(level()).toBe("Gut");
    expect(button("Bewertung speichern").getAttribute("aria-disabled")).toBe("true");
    press("Bewertung speichern");
    const form = dialog.getByRole("textbox").closest("form");
    if (!form) throw new Error("Missing assessment form");
    fireEvent.submit(form);
    expect(assessSubmission).not.toHaveBeenCalled();

    await waitFor(() => expect(video()?.currentTime).toBe(60));
    const player = video()?.closest("[data-media-player]");
    if (!player) throw new Error("Missing Vidstack player");
    const playRequest = new Event("media-play-request", { cancelable: true });
    fireEvent(player, playRequest);
    expect(playRequest.defaultPrevented).toBe(true);

    const slider = dialog.getByRole("slider", { name: "Zeitleiste der Aufnahme" });
    fireEvent.keyDown(slider, { key: "End" });
    expect(video()?.currentTime).toBe(60);

    release(await loadRecording("emil"));
    await playable();
    expect(button("Bewertung speichern").getAttribute("aria-disabled")).not.toBe("true");
  });

  test("needs a level, then updates the row and says so", async () => {
    await submit("emil");
    await visit("/recordings");
    const { dialog, press, choose, write, closed } = await open();
    press("Bewertung speichern");
    expect(dialog.getByText(/^Wählen Sie eine Bewertung aus/)).toBeTruthy();
    expect(document.activeElement?.getAttribute("role")).toBe("radio");
    const levels = dialog.getByRole("radiogroup", { name: "Bewertung" });
    expect(levels.getAttribute("aria-invalid")).toBe("true");
    choose("Sehr gut");
    expect(levels.getAttribute("aria-invalid")).toBe("false");
    write("  Liest ruhig. ");
    press("Bewertung speichern");
    await closed();
    expect(await saved("emil")).toEqual({ level: "very-good", note: "Liest ruhig." });
    expect(screen.getByText("Bewertung gespeichert: Aufnahme von Emil.")).toBeTruthy();
    expect(screen.getByText("1 Aufnahme · 0 offen")).toBeTruthy();
    await focusIsOn(() => screen.getByRole("button", { name: /^Öffnen/ }));
    const again = await open();
    expect([again.level(), again.note()]).toEqual(["Sehr gut", "Liest ruhig."]);
    expect(screen.queryByText("Bewertung gespeichert: Aufnahme von Emil.")).toBeNull();
    again.choose("Noch üben");
    again.write("");
    again.press("Bewertung speichern");
    await again.closed();
    expect(await saved("emil")).toEqual({ level: "practise", note: "" });
  });

  test("keeps the filters, and moves the focus to the search if the row is gone", async () => {
    await submit("emil");
    await submit("leni", { name: "Leni" });
    await visit("/recordings");
    await list();
    const filter = screen.getByRole<HTMLSelectElement>("combobox", { name: "Bewertung" });
    fireEvent.change(filter, { target: { value: "open" } });
    const { press, choose, closed } = await open();
    choose("Gut");
    press("Bewertung speichern");
    await closed();
    await focusIsOn(() => screen.getByRole("searchbox"));
    expect(filter.value).toBe("open");
    expect(rows().map(([name]) => name)).toEqual(["Leni"]);
  });

  test("“Abbrechen” drops changes without a question", async () => {
    await submit("emil", { assessment: { level: "good", note: "Alt" } });
    await visit("/recordings");
    const { press, choose, write, closed } = await open();
    choose("Noch üben");
    write("Neu");
    press("Abbrechen");
    await closed();
    const again = await open();
    expect([again.level(), again.note()]).toEqual(["Gut", "Alt"]);
  });

  test("other ways out ask first, and staying keeps the draft", async () => {
    await submit("emil");
    const { router } = await visit("/recordings");
    const { element, press, choose, write, note, level, closed } = await open();
    write("Entwurf");
    choose("Gut");
    press("Dialog schließen");
    const first = await question("Änderungen verwerfen?");
    fireEvent.click(first.getByRole("button", { name: "Weiter bearbeiten" }));
    await waitFor(() => expect(screen.getAllByRole("dialog")).toEqual([element]));
    expect([level(), note()]).toEqual(["Gut", "Entwurf"]);
    expect(address(router)).toBe("/recordings?submission=emil");

    act(() => router.history.push("/editor"));
    const second = await question("Änderungen verwerfen?");
    fireEvent.click(second.getByRole("button", { name: "Weiter bearbeiten" }));
    await waitFor(() => expect(screen.getAllByRole("dialog")).toEqual([element]));
    expect(address(router)).toBe("/recordings?submission=emil");
    expect(note()).toBe("Entwurf");

    press("Dialog schließen");
    const third = await question("Änderungen verwerfen?");
    fireEvent.click(third.getByRole("button", { name: "Verwerfen" }));
    await closed();
    expect(address(router)).toBe("/recordings");
    expect(await saved("emil")).toBeUndefined();
  });

  test("changing something back asks nothing", async () => {
    await submit("emil", { assessment: { level: "good", note: "Alt" } });
    await visit("/recordings");
    const { press, choose, write, closed } = await open();
    choose("Noch üben");
    choose("Gut");
    write("Neu");
    write("Alt");
    press("Dialog schließen");
    await closed();
    expect(screen.queryByText("Änderungen verwerfen?")).toBeNull();
  });

  test("a failed save keeps the draft and can be tried again", async () => {
    await submit("emil");
    await visit("/recordings");
    const { dialog, press, choose, write, note, level, closed } = await open();
    choose("Gut");
    write("Eine lange Notiz");
    fillDisk("submissions");
    press("Bewertung speichern");
    await dialog.findByText(
      "Die Bewertung konnte nicht gespeichert werden. Versuchen Sie es noch einmal.",
    );
    expect([level(), note()]).toEqual(["Gut", "Eine lange Notiz"]);
    expect(screen.queryByText(/^Bewertung gespeichert/)).toBeNull();
    vi.restoreAllMocks();
    // Thinking about deleting it doesn't save anything.
    press("Aufnahme löschen");
    const asked = await question("Aufnahme von Emil löschen?");
    fireEvent.click(asked.getByRole("button", { name: "Abbrechen" }));
    await waitFor(() => expect(screen.getAllByRole("dialog")).toHaveLength(1));
    expect(
      dialog.getByText(
        "Die Bewertung konnte nicht gespeichert werden. Versuchen Sie es noch einmal.",
      ),
    ).toBeTruthy();
    press("Bewertung speichern");
    await closed();
    expect(await saved("emil")).toEqual({ level: "good", note: "Eine lange Notiz" });
  });

  test("a stored change shows and closes even if the list is never read again", async () => {
    await submit("emil");
    await submit("leni", { name: "Leni" });
    vi.mocked(watchSubmissions).mockImplementationOnce((onChange) => {
      void readSubmissions().then(onChange);
      return () => {};
    });
    await visit("/recordings");
    await list();
    vi.mocked(readSubmissions).mockReturnValue(new Promise(() => {}));
    const { press, choose, closed } = await open();
    choose("Gut");
    press("Bewertung speichern");
    await closed();
    expect(screen.getByText("Bewertung gespeichert: Aufnahme von Emil.")).toBeTruthy();
    expect(screen.getByText("2 Aufnahmen · 1 offen")).toBeTruthy();
    await openAndDelete("Emil");
    expect(rows().map(([name]) => name)).toEqual(["Leni"]);
    vi.mocked(readSubmissions).mockReset();
    expect(await readSubmissions()).toHaveLength(1);
  });

  test("a list that can't be read again keeps the draft", async () => {
    await submit("emil");
    let fail!: () => void;
    vi.mocked(watchSubmissions).mockImplementationOnce((onChange, onError) => {
      fail = onError;
      void readSubmissions().then(onChange);
      return () => {};
    });
    await visit("/recordings");
    const { write, note } = await open();
    write("Entwurf");
    act(() => fail());
    expect(await screen.findByText(/^Die Aufnahmen konnten nicht geladen werden/)).toBeTruthy();
    expect(note()).toBe("Entwurf");
  });

  test("a submission deleted in another tab closes and says so", async () => {
    await submit("emil");
    await visit("/recordings");
    const { write, closed } = await open();
    write("Entwurf");
    await act(() => deleteSubmission("emil"));
    await closed();
    expect(screen.getByText("Diese Aufnahme ist in diesem Browser nicht verfügbar.")).toBeTruthy();
  });
});

async function openAndDelete(name: string) {
  const { press, closed } = await open(name);
  press("Aufnahme löschen");
  const asked = await question(`Aufnahme von ${name} löschen?`);
  fireEvent.click(asked.getByRole("button", { name: "Löschen" }));
  await closed();
}

describe("deleting", () => {
  test("asks first, and “Abbrechen” keeps the review", async () => {
    await submit("emil");
    await visit("/recordings");
    const { element, press, button, write, note } = await open();
    write("Entwurf");
    press("Aufnahme löschen");
    const asked = await question("Aufnahme von Emil löschen?");
    expect(asked.getByText(/Sprachaufnahme, die Bewertung und die Notiz/)).toBeTruthy();
    fireEvent.click(asked.getByRole("button", { name: "Abbrechen" }));
    await waitFor(() => expect(screen.getAllByRole("dialog")).toEqual([element]));
    await focusIsOn(() => button("Aufnahme löschen"));
    expect(note()).toBe("Entwurf");
    expect(await readSubmissions()).toHaveLength(1);
  });

  test("removes the row, and the focus goes to the search or the heading", async () => {
    await submit("emil");
    await submit("leni", { name: "Leni" });
    const { router } = await visit("/recordings");
    await openAndDelete("Emil");
    expect(rows().map(([name]) => name)).toEqual(["Leni"]);
    expect(address(router)).toBe("/recordings");
    expect(screen.getByText("Aufnahme von Emil gelöscht.")).toBeTruthy();
    expect(screen.queryByText(/nicht verfügbar/)).toBeNull();
    await focusIsOn(() => screen.getByRole("searchbox"));

    await openAndDelete("Leni");
    expect(screen.getByText("Noch keine Aufnahmen abgegeben.")).toBeTruthy();
    await focusIsOn(() => screen.getByRole("heading", { level: 1 }));

    act(() => router.history.forward());
    await screen.findByText("Diese Aufnahme ist in diesem Browser nicht verfügbar.");
  });

  test("a failure keeps the question open and can be tried again", async () => {
    await submit("emil");
    await visit("/recordings");
    const { press, closed } = await open();
    press("Aufnahme löschen");
    const asked = await question("Aufnahme von Emil löschen?");
    refuseDeletes("recordings");
    fireEvent.click(asked.getByRole("button", { name: "Löschen" }));
    await asked.findByText(/^Die Aufnahme konnte nicht gelöscht werden/);
    expect(await readSubmissions()).toHaveLength(1);
    vi.restoreAllMocks();
    fireEvent.click(asked.getByRole("button", { name: "Löschen" }));
    await closed();
    expect(await readSubmissions()).toEqual([]);
  });

  test("leaving while it is deleted waits, and stays if that fails", async () => {
    await submit("emil");
    const { router } = await visit("/recordings");
    const { press } = await open();
    press("Aufnahme löschen");
    const asked = await question("Aufnahme von Emil löschen?");
    let fail!: () => void;
    vi.mocked(deleteSubmission).mockImplementationOnce(
      () =>
        new Dexie.Promise((_, reject) => {
          fail = () => reject(new Error("Disk broken"));
        }),
    );
    fireEvent.click(asked.getByRole("button", { name: "Löschen" }));
    await act(async () => router.history.push("/editor"));
    act(() => fail());
    await asked.findByText(/^Die Aufnahme konnte nicht gelöscht werden/);
    expect(address(router)).toBe("/recordings?submission=emil");
    expect(screen.queryByText("Änderungen verwerfen?")).toBeNull();
    fireEvent.click(asked.getByRole("button", { name: "Abbrechen" }));
    await waitFor(() => expect(screen.getAllByRole("dialog")).toHaveLength(1));
  });
});
