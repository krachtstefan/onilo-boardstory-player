import { type Locator, type Page, expect, test } from "@playwright/test";
import { exampleStory } from "../src/example-story";
import { animationsDone, serveExample, videoReady } from "./pages";

const editor = {
  name: "editor",
  path: "/editor",
  timeline: "Zeitleiste",
  back: "Bild zurück",
  forward: "Bild vor",
  action: "Neuer Abschnitt",
  /** Seconds one step takes, and one with Shift. */
  step: 0.04,
  bigStep: 1,
  legend: [
    "← →: Bild zurück oder vor",
    "Umschalt + ← →: 1 Sek. zurück oder vor",
    "Leertaste: Abspielen oder anhalten",
    "N: Neuer Abschnitt",
    "↑ ↓: Lauter oder leiser",
    "M: Ton aus oder an",
    "F: Vollbild an oder aus",
  ],
  /** Rows of controls in windows of these widths. */
  rows: { 1920: 1, 1653: 1, 1652: 1, 1440: 1, 1366: 1, 1240: 1, 1024: 2, 640: 1 },
  /** The narrowest window in which these buttons have their labels. */
  labelledFrom: { play: 1653, steps: 1653 },
};
const dialog = {
  name: "assessment dialog",
  path: "/design?screen=assessment",
  timeline: "Zeitleiste der Aufnahme",
  back: "5 Sek. zurück",
  forward: "5 Sek. vor",
  action: undefined,
  step: 5,
  bigStep: 15,
  legend: [
    "← →: 5 Sek. zurück oder vor",
    "Umschalt + ← →: 15 Sek. zurück oder vor",
    "Leertaste: Abspielen oder anhalten",
    "M: Ton aus oder an",
    "F: Vollbild an oder aus",
  ],
  rows: { 1920: 1, 1653: 1, 1652: 1, 1440: 1, 1366: 1, 1240: 1, 1024: 1, 640: 2 },
  labelledFrom: { play: 1240, steps: 0 },
};
const players = [editor, dialog];

type Player = (typeof players)[number];

/** The controls below the timeline: playing, stepping and adding, then sound and fullscreen. */
function controls(page: Page, { back, forward, action }: Player) {
  const player = page.getByRole("region", { name: "Wiedergabe" });
  const button = (name: string) => player.getByRole("button", { name, exact: true });
  return {
    left: [
      button("Abspielen"),
      button(back),
      button(forward),
      ...(action ? [button(action)] : []),
    ] as const,
    right: [
      button("Tastenkürzel"),
      button("Ton ausschalten"),
      player.getByRole("slider", { name: "Lautstärke" }),
      button("Vollbild"),
    ],
  };
}

/** Icon and colors of a control. */
const appearance = (control: Locator) =>
  control.evaluate((element) => {
    const { color, backgroundColor, borderColor, borderRadius } = getComputedStyle(element);
    const icon = element.querySelector("svg")?.outerHTML;
    return { color, backgroundColor, borderColor, borderRadius, icon };
  });

/**
 * Position and size of everything the two players share, seen from the corner of the controls, and
 * the look of those with the same icon.
 */
async function sharedControls(page: Page, player: Player, width: number) {
  await page.goto(player.path);
  await videoReady(page);
  await page.locator("[data-media-player]").evaluate((card, cardWidth) => {
    card.style.width = `${cardWidth}px`;
  }, width);
  const region = page.getByRole("region", { name: "Wiedergabe" });
  const corner = await region.boundingBox();
  if (!corner) throw new Error("The controls are not on screen");
  const {
    left: [play, back, forward],
    right,
  } = controls(page, player);
  const times = region.locator("time");
  const slider = region.getByRole("slider", { name: player.timeline, exact: true });
  const measure = async (control: Locator) => {
    const box = await control.boundingBox();
    if (!box) throw new Error(`Missing control: ${control.toString()}`);
    return { ...box, x: box.x - corner.x, y: box.y - corner.y };
  };
  // In a narrower card, the editor needs the room of these labels for its extra button.
  const labelled = width === 975 ? [play, back, forward] : [];
  const boxes = await Promise.all(
    [times.first(), slider, times.last(), ...labelled, ...right].map(measure),
  );
  return { boxes, looks: await Promise.all([play, ...right].map(appearance)) };
}

/** How far down the middle of each element is, in whole pixels. */
const middles = (elements: readonly Locator[]) =>
  Promise.all(
    elements.map(async (element) => {
      const box = await element.boundingBox();
      return box && Math.round(box.y + box.height / 2);
    }),
  );

const rows = async (elements: readonly Locator[]) => new Set(await middles(elements)).size;

/** The timeline's preview has a video too. */
const video = (page: Page) => page.locator("video").first();
const time = (page: Page) =>
  video(page).evaluate((element: HTMLVideoElement) => element.currentTime);

async function moveTo(page: Page, seconds: number) {
  await video(page).evaluate((element: HTMLVideoElement, to) => {
    element.currentTime = to;
  }, seconds);
  await videoReady(page);
}

const addButton = (page: Page) => page.getByRole("button", { name: "Neuer Abschnitt" });
const sectionRows = (page: Page) =>
  page.getByRole("button", { name: /^Zu Abschnitt \d+ springen$/ });

test.beforeEach(({ page }) => serveExample(page));

for (const player of players) {
  const { name, path, timeline, step, bigStep, labelledFrom } = player;

  test(`${name}: the controls are in one row, or sound and fullscreen are below the rest`, async ({
    page,
  }) => {
    for (const [width, height] of [
      [1920, 1080],
      [1653, 900],
      [1652, 900],
      [1440, 900],
      [1366, 768],
      [1240, 768],
      [1024, 768],
      [640, 400],
    ] as const) {
      await test.step(`${width} × ${height}`, async () => {
        await page.setViewportSize({ width, height });
        await page.goto(path);
        await videoReady(page);
        const { left, right } = controls(page, player);
        expect(await rows(left)).toBe(1);
        expect(await rows(right)).toBe(1);
        expect(await rows([...left, ...right])).toBe(player.rows[width]);
        const { play, steps } = labelledFrom;
        await expect(left[0].getByText("Abspielen")).toBeVisible({ visible: width >= play });
        await expect(left[1].getByText(player.back)).toBeVisible({ visible: width >= steps });
        await expect(left[2].getByText(player.forward)).toBeVisible({ visible: width >= steps });
      });
    }
  });

  test(`${name}: the arrows press the step buttons, wherever the last click was`, async ({
    page,
  }) => {
    await page.goto(path);
    await videoReady(page);
    const slider = page.getByRole("slider", { name: timeline, exact: true });
    for (const [place, click] of [
      ["the video", () => video(page).click()],
      ["the timeline", () => slider.click()],
      ["a button", () => page.getByRole("button", { name: "Ton ausschalten" }).click()],
    ] as const) {
      await test.step(place, async () => {
        await click();
        await videoReady(page);
        const before = await time(page);
        const moved = async () => (await time(page)) - before;
        await page.keyboard.press("ArrowRight");
        await expect.poll(moved).toBeCloseTo(step, 2);
        await page.keyboard.press("Shift+ArrowRight");
        await expect.poll(moved).toBeCloseTo(step + bigStep, 2);
        await page.keyboard.press("Shift+ArrowLeft");
        await expect.poll(moved).toBeCloseTo(step, 2);
        await page.keyboard.press("ArrowLeft");
        await expect.poll(moved).toBeCloseTo(0, 2);
      });
    }
  });

  test(`${name}: the space bar, M and F press their buttons, once while held`, async ({ page }) => {
    await page.goto(path);
    await videoReady(page);
    const button = (label: string) => page.getByRole("button", { name: label, exact: true });
    for (const [place, focus] of [
      ["the video", () => video(page).click()],
      ["the timeline", () => page.getByRole("slider", { name: timeline, exact: true }).focus()],
      ["a button", () => button(player.forward).focus()],
    ] as const) {
      for (const [key, off, on] of [
        ["Space", "Abspielen", "Pause"],
        ["m", "Ton ausschalten", "Ton einschalten"],
        ["f", "Vollbild", "Verkleinern"],
      ] as const) {
        // There it presses the focused button.
        if (place === "a button" && key === "Space") continue;
        await test.step(`${key} on ${place}`, async () => {
          await focus();
          await page.keyboard.down(key);
          await expect(button(on)).toHaveAttribute("data-pressed");
          // Playwright sends a repeated key for every further `down`.
          await page.keyboard.down(key);
          await page.keyboard.up(key);
          await expect(button(on)).not.toHaveAttribute("data-pressed");
          await page.keyboard.press(key);
          await expect(button(off)).toBeVisible();
        });
      }
    }
  });

  test(`${name}: the space bar presses the focused button instead, and only once`, async ({
    page,
  }) => {
    await page.goto(path);
    await videoReady(page);
    const [play, , forward] = controls(page, player).left;
    const before = await time(page);
    // Long enough for a second reaction to see what the first one did.
    const slowly = { delay: 200 };
    await forward.focus();
    await page.keyboard.press("Space", slowly);
    await expect.poll(async () => (await time(page)) - before).toBeCloseTo(step, 2);
    await expect(play).toBeVisible();
    await play.focus();
    await page.keyboard.press("Space", slowly);
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeFocused();
    await page.keyboard.press("Space", slowly);
    await expect(play).toBeFocused();
  });

  test(`${name}: the legend lists the main shortcuts, and Escape closes nothing but the legend`, async ({
    page,
  }) => {
    await page.goto(path);
    await videoReady(page);
    const help = page.getByRole("button", { name: "Tastenkürzel" });
    const legend = page.getByRole("dialog", { name: "Tastenkürzel" });
    const lines = () =>
      legend
        .locator("dt")
        .evaluateAll((keys) =>
          keys.map((key) => `${key.textContent}: ${key.nextElementSibling?.textContent}`),
        );
    const before = await time(page);

    await test.step("with the mouse", async () => {
      await help.click();
      await expect(legend).toBeInViewport({ ratio: 1 });
      expect(await lines()).toEqual(player.legend);
      // The shortcuts already work while the legend is open.
      await page.keyboard.press("Shift+ArrowRight");
      await expect.poll(async () => (await time(page)) - before).toBeCloseTo(bigStep, 2);
      await page.keyboard.press("Escape");
      await expect(legend).toHaveCount(0);
      await expect(help).toBeVisible();
      await page.keyboard.press("Shift+ArrowLeft");
      await expect.poll(async () => (await time(page)) - before).toBeCloseTo(0, 2);
    });

    await test.step("with the keyboard", async () => {
      await help.focus();
      await page.keyboard.press("Enter");
      await expect(legend).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(legend).toHaveCount(0);
      await expect(help).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await expect.poll(async () => (await time(page)) - before).toBeCloseTo(step, 2);
    });

    await test.step("in fullscreen", async () => {
      await page.getByRole("button", { name: "Vollbild" }).click();
      await expect(page.getByRole("button", { name: "Verkleinern" })).toBeVisible();
      await help.click();
      await expect(legend).toBeInViewport({ ratio: 1 });
      expect(
        await legend.evaluate((element) => document.fullscreenElement?.contains(element)),
      ).toBe(true);
    });
  });

  test(`${name}: the keys work while the legend is open, and it stays open`, async ({ page }) => {
    await page.goto(path);
    await videoReady(page);
    const button = (label: string) => page.getByRole("button", { name: label, exact: true });
    const legend = page.getByRole("dialog", { name: "Tastenkürzel" });
    await button("Tastenkürzel").click();
    await expect(legend).toBeVisible();
    for (const [key, pressed] of [
      ["ArrowRight", player.forward],
      ["Space", "Pause"],
      ["m", "Ton einschalten"],
      ["f", "Verkleinern"],
    ] as const) {
      await test.step(key, async () => {
        await page.keyboard.down(key);
        await expect(button(pressed)).toHaveAttribute("data-pressed");
        await page.keyboard.up(key);
        // The legend fades out faster than this.
        await expect(button(pressed)).not.toHaveAttribute("data-pressed");
        await expect(legend).toBeVisible();
      });
    }
  });

  test(`${name}: the space bar plays as soon as a click on “Tastenkürzel” is over`, async ({
    page,
  }) => {
    await page.goto(path);
    await videoReady(page);
    const help = page.getByRole("button", { name: "Tastenkürzel" });
    const legend = page.getByRole("dialog", { name: "Tastenkürzel" });
    // The button follows Vidstack. The video itself changes a moment earlier, when Vidstack would
    // still take the next press of the space bar for another “play”.
    const button = (label: string) => page.getByRole("button", { name: label, exact: true });
    for (const [how, close] of [
      ["Escape", () => page.keyboard.press("Escape")],
      ["a second click", () => help.click()],
    ] as const) {
      await test.step(how, async () => {
        await help.click();
        await expect(legend).toBeVisible();
        await close();
        await expect(legend).toHaveCount(0);
        await page.keyboard.press("Space");
        await expect(button("Pause")).toBeVisible();
        await page.keyboard.press("Space");
        await expect(button("Abspielen")).toBeVisible();
        await expect(legend).toHaveCount(0);
      });
    }
  });

  test(`${name}: the volume keeps its arrows`, async ({ page }) => {
    await page.goto(path);
    await videoReady(page);
    const before = await time(page);
    const volume = page.getByRole("slider", { name: "Lautstärke" });
    await volume.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(volume).toHaveAttribute("aria-valuenow", "95");
    await page.keyboard.press("Shift+ArrowLeft");
    await expect(volume).toHaveAttribute("aria-valuenow", "85");
    expect(await time(page)).toBe(before);
  });

  test(`${name}: a key gives its button the look of a mouse press`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await videoReady(page);
    const [, , forward] = controls(page, player).left;
    /** Everything that differs from the button at rest. Waits for colors that are still fading. */
    const look = async () => {
      await animationsDone(page);
      return forward.evaluate((button) => {
        const { backgroundColor, borderColor, boxShadow, color } = getComputedStyle(button);
        const { width, height } = button.getBoundingClientRect();
        return { backgroundColor, borderColor, boxShadow, color, width, height };
      });
    };
    await video(page).click();
    const rest = await look();

    await page.keyboard.down("ArrowRight");
    const key = await look();
    await page.keyboard.up("ArrowRight");
    await expect(forward).not.toHaveAttribute("data-pressed");
    expect(await look()).toEqual(rest);

    await forward.hover();
    await page.mouse.down();
    expect(await look()).toEqual(key);
    await page.mouse.up();
    expect(key.backgroundColor).not.toBe(rest.backgroundColor);
    expect([key.width, key.height]).toEqual([rest.width, rest.height]);
  });
}

test("a pressed button also stands out in a contrast theme", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await page.goto(editor.path);
  await videoReady(page);
  const [, , forward] = controls(page, editor).left;
  const background = () => forward.evaluate((button) => getComputedStyle(button).backgroundColor);
  const rest = await background();
  await forward.focus();
  await page.keyboard.down("ArrowRight");
  await expect.poll(background).not.toBe(rest);
  await page.keyboard.up("ArrowRight");
  await expect.poll(background).toBe(rest);
});

test("at the same width, every shared control has the same place, size and look in both players", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  // The last one is what the editor's card has in a window of this size.
  for (const width of [500, 660, 975]) {
    await test.step(`${width} pixels`, async () => {
      const inEditor = await sharedControls(page, editor, width);
      expect(inEditor.looks.filter(({ icon }) => icon)).toHaveLength(4);
      expect(await sharedControls(page, dialog, width)).toEqual(inEditor);
    });
  }
});

test("the editor shows everything about the video without scrolling", async ({ page }) => {
  for (const [width, height] of [
    [1920, 1080],
    [1440, 900],
    [1366, 768],
  ] as const) {
    await test.step(`${width} × ${height}`, async () => {
      await page.setViewportSize({ width, height });
      await page.goto("/editor");
      await videoReady(page);
      const { left, right } = controls(page, editor);
      for (const element of [page.locator("video"), ...left, ...right]) {
        await expect(element).toBeInViewport({ ratio: 0.99 });
      }
    });
  }
});

test("nothing in the editor moves when the video has loaded", async ({ page }) => {
  let release!: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(exampleStory.videoUrl, async (route) => {
    await released;
    await route.fallback();
  });
  await page.goto("/editor", { waitUntil: "domcontentloaded" });
  const loading = page.getByText("Das Video wird geladen …");
  await expect(loading).toBeVisible();
  const { left, right } = controls(page, editor);
  const elements = [
    ...left,
    ...right,
    page.getByRole("button", { name: "Aktionen für alle Abschnitte" }),
    page.getByRole("textbox", { name: "Beginn von Abschnitt 2", exact: true }),
  ];
  const before = await Promise.all(elements.map((element) => element.boundingBox()));
  release();
  await expect(loading).toBeHidden();
  await videoReady(page);
  expect(await Promise.all(elements.map((element) => element.boundingBox()))).toEqual(before);
});

test("N adds one section while it is held, and only types in a title", async ({ page }) => {
  await page.goto("/editor");
  await videoReady(page);
  await expect(sectionRows(page)).toHaveCount(46);
  await video(page).click();
  await moveTo(page, 37);
  await expect(addButton(page)).toBeEnabled();
  await page.keyboard.down("n");
  await expect(sectionRows(page)).toHaveCount(47);
  // The place is taken now. The press still shows until the key is up.
  await expect(addButton(page)).toBeDisabled();
  await expect(addButton(page)).toHaveAttribute("data-pressed");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("button", { name: "Bild vor" })).not.toHaveAttribute("data-pressed");
  expect(await addButton(page).getAttribute("data-pressed")).toBe("");
  await moveTo(page, 39);
  await expect(addButton(page)).toBeEnabled();
  // Playwright sends a repeated key for every further `down`.
  await page.keyboard.down("n");
  await page.keyboard.up("n");
  await expect(addButton(page)).not.toHaveAttribute("data-pressed");
  await expect(sectionRows(page)).toHaveCount(47);

  const title = page.getByRole("textbox", { name: "Titel von Abschnitt 2", exact: true });
  await title.click();
  await page.keyboard.type("nNn");
  await expect(title).toHaveValue("nNn");
  await expect(sectionRows(page)).toHaveCount(47);
});

test("overlapping shortcuts for one step release only after both keys come up", async ({
  page,
}) => {
  await page.goto("/editor");
  await videoReady(page);
  const timeline = page.getByRole("slider", { name: editor.timeline, exact: true });
  await timeline.focus();
  await moveTo(page, 37);
  const forward = page.getByRole("button", { name: editor.forward });
  await page.keyboard.down("ArrowRight");
  await page.keyboard.down(".");
  await page.keyboard.up("ArrowRight");
  await expect(forward).toHaveAttribute("data-pressed");
  await page.keyboard.up(".");
  await expect(forward).not.toHaveAttribute("data-pressed");
  expect(await time(page)).toBeCloseTo(37.08, 2);
});

test("“Neuer Abschnitt” follows playback and stays exactly where it is", async ({ page }) => {
  await page.goto("/editor");
  await videoReady(page);
  // The next section starts at 10.5 seconds.
  await moveTo(page, 9.5);
  await expect(addButton(page)).toBeEnabled();
  const before = await addButton(page).boundingBox();
  await addButton(page).focus();
  await video(page).evaluate((element: HTMLVideoElement) => element.play());
  await expect(addButton(page)).toBeDisabled();
  await expect(addButton(page)).toBeFocused();
  expect(await addButton(page).boundingBox()).toEqual(before);
  await expect(addButton(page)).toBeEnabled();
  expect(await addButton(page).boundingBox()).toEqual(before);
  await expect(addButton(page)).toBeFocused();
});

test("two quick steps in the assessment dialog advance ten seconds", async ({ page }) => {
  await page.goto(dialog.path);
  await videoReady(page);
  const before = await time(page);
  // Both presses arrive before Vidstack reports the first seek.
  await page.getByRole("button", { name: dialog.forward }).evaluate((button: HTMLButtonElement) => {
    button.click();
    button.click();
  });
  await videoReady(page);
  expect((await time(page)) - before).toBeCloseTo(10, 2);
});

test("in the assessment dialog the space bar starts the recording over at its end", async ({
  page,
}) => {
  await page.goto(dialog.path);
  await videoReady(page);
  const elapsed = page.getByRole("region", { name: "Wiedergabe" }).locator("time").first();
  await expect(elapsed).toHaveText("0:00");
  await page.getByRole("slider", { name: dialog.timeline, exact: true }).press("End");
  await expect(elapsed).toHaveText("1:16");
  await video(page).click();
  await page.keyboard.press("Space");
  await expect(elapsed).toHaveText("0:01");
  await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
});

test("in the assessment dialog, playing right after a jump to the end starts the recording over", async ({
  page,
}) => {
  await page.goto(dialog.path);
  await videoReady(page);
  const start = await time(page);
  const timeline = page.getByRole("slider", { name: dialog.timeline, exact: true });
  await timeline.evaluate(async (slider) => {
    const init = { key: "End", code: "End", bubbles: true, cancelable: true };
    slider.dispatchEvent(new KeyboardEvent("keydown", init));
    // Enough for React to render. Vidstack reports a second seek this soon after the first one late.
    await new Promise((resolve) => setTimeout(resolve, 30));
    slider
      .closest("[data-media-player]")
      ?.querySelector<HTMLButtonElement>('[aria-label="Abspielen"]')
      ?.click();
  });
  await expect.poll(async () => (await time(page)) - start).toBeGreaterThan(0.5);
  expect((await time(page)) - start).toBeLessThan(4);
  await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
});

test("in the assessment dialog the digits, J and L do nothing", async ({ page }) => {
  await page.goto(dialog.path);
  await videoReady(page);
  const before = await time(page);
  for (const focus of [
    () => video(page).click(),
    () => page.getByRole("slider", { name: dialog.timeline, exact: true }).focus(),
  ]) {
    await focus();
    for (const key of ["0", "5", "j", "l"]) await page.keyboard.press(key);
  }
  // The one after them shows that they did nothing.
  await page.keyboard.press("ArrowRight");
  await expect.poll(async () => (await time(page)) - before).toBeCloseTo(5, 2);
});

test("the dialog's text field and levels keep the space bar, M and F", async ({ page }) => {
  await page.goto(dialog.path);
  await videoReady(page);
  const { left, right } = controls(page, dialog);
  const note = page.getByRole("textbox", { name: "Interne Notiz" });
  await note.fill("");
  await note.pressSequentially("m f M F");
  await expect(note).toHaveValue("m f M F");
  const level = page.getByRole("radio", { name: "Sehr gut" });
  await expect(level).not.toBeChecked();
  await level.focus();
  for (const key of ["m", "f", "Space"]) await page.keyboard.press(key);
  await expect(level).toBeChecked();
  for (const control of [...left, ...right]) await expect(control).toBeVisible();
});

test("in fullscreen one toast confirms the latest section and expires while paused", async ({
  page,
}) => {
  await page.goto("/editor");
  await videoReady(page);
  await moveTo(page, 37);
  const message = page.getByText("Abschnitt 6 beginnt jetzt bei 0:37,00.");
  await page.getByRole("button", { name: "Vollbild" }).click();
  const small = page.getByRole("button", { name: "Verkleinern" });
  await expect(small).toBeInViewport({ ratio: 1 });
  const before = await small.boundingBox();
  await page.keyboard.press("n");
  await expect(message).toBeInViewport({ ratio: 1 });
  const toast = page.locator("[data-media-player]").getByRole("dialog");
  await expect(toast).toHaveText("Abschnitt 6 beginnt jetzt bei 0:37,00.");
  await expect(toast).toBeInViewport({ ratio: 1 });
  expect(await toast.evaluate((element) => element.getBoundingClientRect().right)).toBeLessThan(
    (page.viewportSize()?.width ?? 0) / 2,
  );
  expect(await small.boundingBox()).toEqual(before);
  await expect(small).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => time(page)).toBeCloseTo(37.04, 2);
  await moveTo(page, 45);
  await expect(message).toBeVisible();
  await page.keyboard.press("n");
  await expect(toast).toHaveText("Abschnitt 8 beginnt jetzt bei 0:45,00.");
  await expect(page.getByText("Abschnitt 8 beginnt jetzt bei 0:45,00.")).toHaveCount(1);
  await expect(message).not.toBeAttached();
  await expect(small).toBeFocused();
  const start = Date.now();
  await expect(toast).not.toBeAttached({ timeout: 7000 });
  expect(Date.now() - start).toBeGreaterThan(4000);
});

test("a save error in fullscreen leaves the middle of the picture clear", async ({ page }) => {
  await page.goto("/editor");
  await videoReady(page);
  await moveTo(page, 37);
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("Disk full", "QuotaExceededError");
    };
  });
  await page.getByRole("button", { name: "Vollbild" }).click();
  await page.keyboard.press("n");
  const error = page
    .getByRole("alert")
    .filter({ hasText: "Die Änderung konnte nicht gespeichert werden" });
  await expect(error).toBeInViewport({ ratio: 1 });
  expect(await error.evaluate((element) => element.getBoundingClientRect().right)).toBeLessThan(
    (page.viewportSize()?.width ?? 0) / 2,
  );
});

test("adding outside fullscreen uses only the editor announcement", async ({ page }) => {
  await page.goto("/editor");
  await videoReady(page);
  await moveTo(page, 37);
  await addButton(page).click();
  const message = page.getByText("Abschnitt 6 beginnt jetzt bei 0:37,00.");
  await expect(message).toHaveCount(1);
  await expect(page.locator("output").filter({ has: message })).toHaveCount(1);
  await page.getByRole("button", { name: "Vollbild" }).click();
  await expect(page.getByRole("button", { name: "Verkleinern" })).toBeVisible();
  await expect(
    page.locator("[data-media-player]").getByText(/beginnt jetzt bei/),
  ).not.toBeAttached();
});
