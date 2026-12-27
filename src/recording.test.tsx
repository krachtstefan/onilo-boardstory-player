import "fake-indexeddb/auto";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { Dexie } from "dexie";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { recordings, submissions } from "./database";
import { countDown } from "./player/countdown";
import * as store from "./submission-store";
import { fakeMedia } from "./test/fake-media";
import { fakeMicrophone } from "./test/fake-microphone";
import { fillDisk } from "./test/break-store";
import { objectUrls } from "./test/object-urls";
import { stubLayout, visit } from "./test/visit";

vi.mock("./player/countdown", { spy: true });

let media: ReturnType<typeof fakeMedia>;
let microphone: ReturnType<typeof fakeMicrophone>;

beforeEach(async () => {
  // Three seconds for every take would add up.
  vi.mocked(countDown).mockResolvedValue();
  sessionStorage.clear();
  await Promise.all([submissions.clear(), recordings.clear()]);
  stubLayout({ visible: true });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, addListener() {} }));
  objectUrls.stub();
  media = fakeMedia({ ticks: true });
  media.file.duration = 178.5;
  microphone = fakeMicrophone();
});

afterEach(() => {
  cleanup();
  microphone.restore();
  media.restore();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const button = (name: string | RegExp) => screen.findByRole("button", { name });
const press = async (name: string | RegExp) => fireEvent.click(await button(name));

function story() {
  const video = document.querySelector("video");
  if (!video) throw new Error("There is no video");
  return video;
}

/** The hidden text screen readers announce. */
const announced = () =>
  [...document.querySelectorAll("output")].map(({ textContent }) => textContent).join(" ");

async function openPlayer() {
  const page = await visit("/player");
  const start = await button("Vorlesen und aufnehmen");
  await waitFor(() => expect(start.getAttribute("aria-disabled")).not.toBe("true"));
  return page;
}

async function seek(time: number) {
  await act(async () => {
    story().currentTime = time;
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
}

/** Only the visible status has a timer. The text is also in the announcement. */
const isRecording = () => screen.findByRole("timer");

const playTo = (time: number) => act(async () => media.playTo(story(), time));

async function record(from: number, to: number) {
  await seek(from);
  await press("Vorlesen und aufnehmen");
  await isRecording();
  await playTo(to);
}

async function recordAndStop(from = 60, to = 90) {
  await record(from, to);
  await press("Aufnahme stoppen");
  await button("Aufnahme anhören");
}

const isListening = () => button("Vorlesen und aufnehmen");
const times = () => [...document.querySelectorAll("time")].map(({ textContent }) => textContent);

describe("starting", () => {
  test("the browser's question is explained first, and only then asked", async () => {
    microphone.permission = "prompt";
    await openPlayer();
    await seek(60);
    await press("Vorlesen und aufnehmen");
    const callout = await screen.findByRole("dialog", { name: "Darf Onilo dich hören?" });
    expect(callout.textContent).toContain("Gleich fragt dein Browser nach dem Mikrofon.");
    expect(microphone.questions).toBe(0);
    expect(await button("Abbrechen")).toBeTruthy();
    fireEvent.click(within(callout).getByRole("button", { name: "Weiter" }));
    await isRecording();
    expect(microphone.questions).toBe(1);
    expect(announced()).toContain("Du nimmst auf");
  });

  test("a browser that doesn't say whether it asks gets the explanation too", async () => {
    microphone.permission = "unknown";
    await openPlayer();
    await press("Vorlesen und aufnehmen");
    expect(await screen.findByRole("dialog", { name: "Darf Onilo dich hören?" })).toBeTruthy();
  });

  test("the round button counts down, and “Abbrechen” still works", async () => {
    vi.mocked(countDown).mockImplementation((show) => {
      show(3);
      return new Promise(() => {});
    });
    await openPlayer();
    await seek(60);
    await press("Vorlesen und aufnehmen");
    expect(await screen.findByText("3", { selector: "button *" })).toBeTruthy();
    expect(announced()).toContain("3");
    expect(story().paused).toBe(true);
    await press("Abbrechen");
    await isListening();
    expect(announced()).not.toContain("3");
    expect(microphone.live()).toBe(0);
    expect(story().currentTime).toBe(60);
  });

  test("while the browser asks, nothing plays or sounds as if it was recording", async () => {
    const answer = microphone.holdBack();
    await openPlayer();
    await seek(60);
    await press("Vorlesen und aufnehmen");
    await button("Abbrechen");
    expect(story().paused).toBe(true);
    expect(announced()).not.toContain("Du nimmst auf");
    expect((await button("Abspielen")).getAttribute("aria-disabled")).toBe("true");
    await press("Abbrechen");
    await isListening();
    await act(async () => answer());
    expect(microphone.live()).toBe(0);
    expect(story().currentTime).toBe(60);
  });

  test("in the last second, reading starts from the beginning", async () => {
    await openPlayer();
    await seek(178);
    await press("Vorlesen und aufnehmen");
    await isRecording();
    expect(story().currentTime).toBeCloseTo(0);
  });

  test.each([
    ["NotAllowedError", "Das Mikrofon ist gesperrt."],
    ["NotFoundError", "Ich finde kein Mikrofon."],
    ["NotReadableError", "Das Mikrofon geht gerade nicht."],
    ["UnknownError", "Die Aufnahme hat nicht geklappt."],
  ])("%s is explained, and the next try can work", async (refusal, title) => {
    microphone.refusal = refusal;
    await openPlayer();
    await seek(60);
    await press("Vorlesen und aufnehmen");
    const callout = await screen.findByRole("dialog", { name: title });
    await isListening();
    expect(story().currentTime).toBe(60);
    microphone.refusal = undefined;
    fireEvent.click(within(callout).getByRole("button", { name: "Nochmal versuchen" }));
    await isRecording();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("recording", () => {
  test("only stop, sound and fullscreen work", async () => {
    await openPlayer();
    await record(60, 65);
    expect(screen.queryByRole("button", { name: /^(Zurück|Vor|Pause|Abspielen)/ })).toBeNull();
    expect(screen.queryByRole("slider", { name: "Zeitleiste" })).toBeNull();
    expect(await button(/Mehr: .* gesperrt/)).toBeTruthy();
    const host = document.querySelector("[data-media-player]");
    for (const type of ["media-pause-request", "media-play-request"]) {
      host?.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
    }
    for (const key of ["k", " ", "ArrowLeft", "j", "l"]) {
      fireEvent.keyDown(host ?? document.body, { key });
      fireEvent.keyUp(host ?? document.body, { key });
    }
    expect(story().paused).toBe(false);
    expect(story().currentTime).toBeCloseTo(65);
  });

  test("the story is muted, and the listening settings come back", async () => {
    await openPlayer();
    const mute = await button("Ton aus");
    expect(mute.getAttribute("aria-pressed")).toBe("false");
    await record(60, 65);
    await waitFor(() => expect(story().muted).toBe(true));
    expect((await button("Ton aus")).getAttribute("aria-pressed")).toBe("true");
    await press("Aufnahme stoppen");
    await button("Aufnahme anhören");
    // Now it is about the voice, which starts with sound.
    expect(story().muted).toBe(true);
    expect((await button("Ton aus")).getAttribute("aria-pressed")).toBe("false");
    await press("Löschen");
    const question = within(await screen.findByRole("dialog", { name: "Aufnahme löschen?" }));
    fireEvent.click(question.getByRole("button", { name: "Löschen" }));
    await isListening();
    await waitFor(() => expect(story().muted).toBe(false));
  });

  test("the hint about headphones shows once per take, when the sound comes on", async () => {
    const hint = "Mit Kopfhörern hört man nur deine Stimme.";
    await openPlayer();
    await record(60, 65);
    expect(screen.queryByText(hint)).toBeNull();
    const mute = await button("Ton aus");
    mute.focus();
    fireEvent.click(mute);
    await screen.findByText(hint);
    expect(document.activeElement).toBe(mute);
    fireEvent.click(mute);
    await waitFor(() => expect(screen.queryByText(hint)).toBeNull());
    fireEvent.click(mute);
    await waitFor(() => expect(mute.getAttribute("aria-pressed")).toBe("false"));
    expect(screen.queryByText(hint)).toBeNull();
  });

  test("the end of the story opens the review", async () => {
    await openPlayer();
    await record(170, 178.5);
    await button("Aufnahme anhören");
    await waitFor(() => expect(times()).toEqual(["0:00", "0:08"]));
    expect(announced()).toContain("Die Aufnahme ist fertig.");
  });

  test("an interruption keeps the part up to there and says why", async () => {
    await openPlayer();
    await record(60, 72);
    act(() => microphone.unplug());
    await button("Aufnahme anhören");
    const why = "weil das Mikrofon nicht mehr verbunden ist. Du kannst den Teil bis dahin anhören.";
    expect(screen.getByRole("dialog").textContent).toContain(why);
    expect(announced()).toContain(why);
    await waitFor(() => expect(times()).toEqual(["0:00", "0:12"]));
    // The next press belongs to the review.
    await press("Aufnahme anhören");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  test("a take under one second is dropped", async () => {
    await openPlayer();
    await record(60, 60.5);
    await press("Aufnahme stoppen");
    await isListening();
    expect(announced()).toContain("Die Aufnahme war zu kurz.");
    await waitFor(() => expect(story().currentTime).toBe(60));
  });

  test("a silent take says so and can still be submitted", async () => {
    microphone.peak = 0;
    await openPlayer();
    await record(60, 65);
    await act(() => new Promise((resolve) => setTimeout(resolve, 150)));
    await press("Aufnahme stoppen");
    await screen.findByText(/^Wir konnten dich nicht hören\./);
    await press("Abgeben");
    expect(await screen.findByRole("dialog", { name: "Wer bist du?" })).toBeTruthy();
  });
});

describe("reviewing", () => {
  test("a cancelled retry reopens the old voice only with a live URL", async () => {
    const expired: string[] = [];
    vi.stubGlobal(
      "Audio",
      class extends Audio {
        constructor(url?: string) {
          super(url);
          if (url && !objectUrls.open().includes(url)) expired.push(url);
        }
      },
    );
    await openPlayer();
    await recordAndStop();
    await waitFor(() => expect(objectUrls.open()).toHaveLength(1));
    const answer = microphone.holdBack();
    await press("Nochmal vorlesen");
    await button("Abbrechen");
    expect(objectUrls.open()).toEqual([]);
    await press("Abbrechen");
    await act(async () => answer());
    await button("Aufnahme anhören");
    await waitFor(() => expect(objectUrls.open()).toHaveLength(1));
    expect(expired).toEqual([]);
    await press("Löschen");
    fireEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", { name: "Löschen" }),
    );
    await isListening();
    expect(objectUrls.open()).toEqual([]);
  });

  test("the timeline counts recording time and maps to the story", async () => {
    sessionStorage.setItem("onilo.listening", JSON.stringify({ speed: 0.75 }));
    await openPlayer();
    await recordAndStop(60, 90);
    await waitFor(() => expect(times()).toEqual(["0:00", "0:40"]));
    await waitFor(() => expect(story().currentTime).toBe(60));
    expect(story().playbackRate).toBe(0.75);
    const timeline = screen.getByRole("slider", { name: "Zeitleiste deiner Aufnahme" });
    fireEvent.keyDown(timeline, { key: "End" });
    await waitFor(() => expect(story().currentTime).toBe(90));
    fireEvent.keyDown(timeline, { key: "Home" });
    await waitFor(() => expect(story().currentTime).toBe(60));
  });

  test("“Löschen” asks first", async () => {
    await openPlayer();
    await recordAndStop();
    await press("Löschen");
    const question = await screen.findByRole("dialog", { name: "Aufnahme löschen?" });
    fireEvent.click(within(question).getByRole("button", { name: "Abbrechen" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await press("Löschen");
    const again = await screen.findByRole("dialog", { name: "Aufnahme löschen?" });
    fireEvent.click(within(again).getByRole("button", { name: "Löschen" }));
    await isListening();
    await waitFor(() => expect(story().currentTime).toBe(60));
  });

  test("“Nochmal” reads the same passage again and keeps the old take if that fails", async () => {
    await openPlayer();
    await recordAndStop(60, 90);
    await seek(80);
    await press("Nochmal vorlesen");
    await isRecording();
    expect(story().currentTime).toBeCloseTo(60);
    await playTo(60.5);
    await press("Aufnahme stoppen");
    await button("Aufnahme anhören");
    await waitFor(() => expect(times()[1]).toBe("0:30"));
    expect(announced()).toContain("Deine letzte Aufnahme ist noch da.");

    microphone.refusal = "NotReadableError";
    await press("Nochmal vorlesen");
    await screen.findByRole("dialog", { name: "Das Mikrofon geht gerade nicht." });
    await waitFor(() => expect(times()[1]).toBe("0:30"));
    expect(announced()).not.toContain("fertig");

    microphone.refusal = undefined;
    await press("Nochmal versuchen");
    await isRecording();
    await playTo(70);
    await press("Aufnahme stoppen");
    await button("Aufnahme anhören");
    await waitFor(() => expect(times()[1]).toBe("0:10"));
  });
});

async function fillIn(name: string, animal: string) {
  const dialog = within(await screen.findByRole("dialog", { name: "Wer bist du?" }));
  fireEvent.click(dialog.getByRole("radio", { name: animal }));
  fireEvent.change(dialog.getByRole("textbox", { name: "Dein Name" }), {
    target: { value: name },
  });
  fireEvent.click(dialog.getByRole("button", { name: "Abgeben" }));
}

describe("submitting", () => {
  test("animal and name are required, and nothing is preselected", async () => {
    await openPlayer();
    await recordAndStop();
    await press("Abgeben");
    const dialog = within(await screen.findByRole("dialog", { name: "Wer bist du?" }));
    expect(dialog.getAllByRole("radio")).toHaveLength(6);
    expect(dialog.queryByRole("radio", { checked: true })).toBeNull();
    fireEvent.click(dialog.getByRole("button", { name: "Abgeben" }));
    await dialog.findByText("Wähle zuerst ein Tier.");
    await dialog.findByText("Schreibe hier deinen Namen.");
    expect(document.activeElement).toBe(dialog.getByRole("radio", { name: "Vogel" }));
    fireEvent.click(dialog.getByRole("radio", { name: "Hase" }));
    fireEvent.change(dialog.getByRole("textbox"), { target: { value: "   " } });
    fireEvent.click(dialog.getByRole("button", { name: "Abgeben" }));
    await dialog.findByText("Schreibe hier deinen Namen.");
    expect(document.activeElement).toBe(dialog.getByRole("textbox"));
    expect(await submissions.count()).toBe(0);
  });

  test("a submission is saved once, and the child is back where the passage starts", async () => {
    await openPlayer();
    await recordAndStop(60, 90);
    await press("Abgeben");
    const dialog = within(await screen.findByRole("dialog", { name: "Wer bist du?" }));
    fireEvent.click(dialog.getByRole("radio", { name: "Hase" }));
    fireEvent.change(dialog.getByRole("textbox"), { target: { value: " Leni " } });
    const submit = dialog.getByRole("button", { name: "Abgeben" });
    fireEvent.click(submit);
    fireEvent.click(submit);
    await isListening();
    await screen.findByText("Deine Aufnahme ist abgegeben.");
    expect(screen.queryByRole("dialog", { name: "Wer bist du?" })).toBeNull();
    expect(story().paused).toBe(true);
    await waitFor(() => expect(story().currentTime).toBe(60));
    const [saved, ...others] = await submissions.toArray();
    expect(others).toEqual([]);
    expect(saved).toMatchObject({
      storyId: "example",
      storyTitle: "Der Mond macht Pause",
      animal: "rabbit",
      name: "Leni",
      start: 60,
      end: 90,
      speed: 1,
      audioType: "audio/webm;codecs=opus",
    });
    expect(saved?.levels).toHaveLength(60);
    expect(await recordings.count()).toBe(1);
  });

  test("the passage keeps its label while the video loads again", async () => {
    await openPlayer();
    await record(170, 178.5);
    await button("Aufnahme anhören");
    const release = media.holdBack();
    const broken = story();
    Object.defineProperty(broken, "error", { value: { code: 2, message: "Connection lost" } });
    fireEvent.error(broken);
    await press("Nochmal versuchen");
    await press("Abgeben");
    const dialog = within(await screen.findByRole("dialog", { name: "Wer bist du?" }));
    fireEvent.click(dialog.getByRole("radio", { name: "Hase" }));
    fireEvent.change(dialog.getByRole("textbox"), { target: { value: "Leni" } });
    fireEvent.click(dialog.getByRole("button", { name: "Abgeben" }));
    await waitFor(async () => expect(await submissions.count()).toBe(1));
    const [saved] = await submissions.toArray();
    expect(saved?.passageLabel).toBe("Abschnitte 79–80");
    release();
  });

  test("the next time, the same child only has to say yes, and another one starts empty", async () => {
    await openPlayer();
    await recordAndStop();
    await press("Abgeben");
    await fillIn("Leni", "Hase");
    await isListening();

    await recordAndStop();
    await press("Abgeben");
    await screen.findByRole("dialog", { name: "Bist du Leni?" });
    await press("Ja, abgeben");
    await isListening();
    await waitFor(async () => expect(await submissions.count()).toBe(2));

    await recordAndStop();
    await press("Abgeben");
    await screen.findByRole("dialog", { name: "Bist du Leni?" });
    await press("Nein, jemand anderes");
    const form = within(await screen.findByRole("dialog", { name: "Wer bist du?" }));
    expect(form.queryByRole("radio", { checked: true })).toBeNull();
    expect(form.getByRole("textbox")).toHaveProperty("value", "");
    expect(document.activeElement).toBe(form.getByRole("radio", { name: "Vogel" }));
    await fillIn("Emil", "Fisch");
    await isListening();
    const names = (await submissions.toArray()).map(({ name }) => name);
    expect(names.filter((name) => name === "Leni")).toHaveLength(2);
    expect(names).toContain("Emil");
  });

  test("the child keeps the same name, animal and focus while a save is pending", async () => {
    let finish!: () => void;
    const pending = new Dexie.Promise<void>((resolve) => {
      finish = resolve;
    });
    const save = store.saveSubmission;
    vi.spyOn(store, "saveSubmission").mockImplementationOnce((submission) =>
      pending.then(() => save(submission)),
    );
    await openPlayer();
    await recordAndStop();
    await press("Abgeben");
    const dialog = within(await screen.findByRole("dialog", { name: "Wer bist du?" }));
    const name = dialog.getByRole("textbox");
    fireEvent.click(dialog.getByRole("radio", { name: "Hase" }));
    fireEvent.change(name, { target: { value: "Leni" } });
    name.focus();
    fireEvent.click(dialog.getByRole("button", { name: "Abgeben" }));
    expect(document.activeElement).toBe(name);
    expect(name).toHaveProperty("readOnly", true);
    fireEvent.click(dialog.getByRole("radio", { name: "Fisch" }));
    expect(dialog.getByRole("radio", { checked: true })).toBe(
      dialog.getByRole("radio", { name: "Hase" }),
    );
    expect(name).toHaveProperty("value", "Leni");
    finish();
    await isListening();
    expect(await submissions.toArray()).toMatchObject([{ animal: "rabbit", name: "Leni" }]);
  });

  test("a failed save keeps dialog and take, and the next try works", async () => {
    await openPlayer();
    await recordAndStop();
    await press("Abgeben");
    fillDisk("recordings");
    await fillIn("Leni", "Hase");
    await screen.findByText(/^Das Abgeben hat nicht geklappt\./);
    expect(screen.getByRole("textbox")).toHaveProperty("value", "Leni");
    expect(screen.getByRole("textbox")).toHaveProperty("readOnly", false);
    expect(await submissions.count()).toBe(0);
    vi.restoreAllMocks();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Abgeben" }));
    await isListening();
    expect(await submissions.count()).toBe(1);
  });
});

const home = () => screen.findByRole("heading", { level: 1, name: "Hör zu und lies selbst vor!" });

// Memory history has neither Back nor a reload to block, so e2e/recording.spec.ts covers those.
describe("leaving", () => {
  const leaveQuestion = { name: "Deine Aufnahme ist noch nicht abgegeben." };
  test("without a take, the child leaves right away", async () => {
    await openPlayer();
    fireEvent.click(screen.getByRole("link", { name: "Startseite" }));
    expect(await home()).toBeTruthy();
  });

  test("with a take, “Startseite” asks, and both answers work", async () => {
    await openPlayer();
    await recordAndStop();
    fireEvent.click(screen.getByRole("link", { name: "Startseite" }));
    let question = within(await screen.findByRole("dialog", leaveQuestion));
    fireEvent.click(question.getByRole("button", { name: "Hier bleiben" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await button("Aufnahme anhören");
    fireEvent.click(screen.getByRole("link", { name: "Startseite" }));
    question = within(await screen.findByRole("dialog", leaveQuestion));
    fireEvent.click(question.getByRole("button", { name: "Löschen und gehen" }));
    await home();
    expect(microphone.live()).toBe(0);
  });

  test("during a take, leaving stops it first and then asks", async () => {
    await openPlayer();
    await record(60, 70);
    fireEvent.click(screen.getByRole("link", { name: "Startseite" }));
    await screen.findByRole("dialog", leaveQuestion);
    expect(microphone.live()).toBe(0);
    expect(story().paused).toBe(true);
    await press("Hier bleiben");
    await button("Aufnahme anhören");
    await waitFor(() => expect(times()[1]).toBe("0:10"));
  });

  test("a take too short to keep doesn't hold anyone back", async () => {
    await openPlayer();
    await record(60, 60.5);
    fireEvent.click(screen.getByRole("link", { name: "Startseite" }));
    expect(await home()).toBeTruthy();
  });
});
