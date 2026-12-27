# Preparing a story in `/editor`

On the [starting page](screenshots/player/home.jpg), press “Boardstory vorbereiten”. The first time, the editor opens the example story. Later it opens the story you used last. In the screenshots, I uploaded the example's video again as “Leseübung Klasse 2b.mp4”. You can do the same with [this file](../public/assets/der-mond-macht-pause.mp4).

There is no save button. A title or a time is saved when you press Enter or leave the field, everything else at once. It is all stored in this browser only.

## Upload a video

Press “Video hochladen” and choose an MP4 file of up to 500 MB. The text that children read has to be visible in the video already. The file stays on your computer.

The new story opens with its file name as the title. The title is selected, so you can type a better one right away. It can have up to 100 characters. It is also the story that children now see in the player.

![The new story without sections. The title is selected, and the list offers an import and a sample file](screenshots/editor/uploaded.jpg)

The upload goes on if you visit another page in the meantime.

### Wrong file

Choose a file that isn't an MP4. The message appears below the button, and the story that was open stays open.

![Wählen Sie eine MP4-Datei mit höchstens 500 MB. below the button Video hochladen](screenshots/editor/upload-error.jpg)

Two other messages are possible. One says that the browser can't play the video. The other says that it couldn't be stored, for example because the disk is full or it is a private Safari window.

## Divide it into sections

Play the video and press “Neuer Abschnitt” where new text appears. The video goes on playing. The first press creates two sections, because the first one always starts at zero.

The list shows every section with its number, its start and an optional title:

- **Number.** Press it to jump there. The section under the current position is highlighted.
- **Start.** Type a time such as `0:33,5` to correct it. The video jumps to the new time.
- **Title.** It starts a new chapter. Children see it above the video until the next title.
- **Bin.** It removes the section without asking.

![Five sections. The first and the last have titles and a dark mark. The last one is highlighted, and the video shows Licht aus!](screenshots/editor/sections.jpg)

“Neuer Abschnitt” is disabled where no section can start. Sections need at least half a second between them and before the end of the video.

### Time out of range

Type `0:01` as the start of section 3 and press Enter. Your text stays in the field, and the message names the possible times.

![Die Zeit muss zwischen 0:02,87 und 0:04,40 liegen. below section 3, with a red border around 0:01](screenshots/editor/time-error.jpg)

### Keyboard

These keys work while the focus is anywhere in the player. The question mark next to the sound button lists them.

| Key | What it does |
| --- | --- |
| ← → | 0.04 seconds back or ahead, one picture in a video with 25 pictures per second |
| Shift+← Shift+→ | One second back or ahead |
| Space | Play or pause. On another button it presses that one |
| N | New section |
| ↑ ↓ | Volume |
| M | Sound off or on |
| F | Fullscreen |

## Import sections

Someone may already have the times in a file. The menu next to “Abschnitte” imports it, and “Beispieldatei herunterladen” shows the format. The same menu removes all sections.

![The open menu: Abschnitte aus Datei importieren, Beispieldatei herunterladen and, in red, Alle Abschnitte entfernen](screenshots/editor/menu.jpg)

The file is JSON and can have up to 1 MB. Each entry has a start in seconds and can have a title:

```json
[
  { "start": 0 },
  { "start": 10.5, "title": "Willkommen!" },
  { "start": 23 }
]
```

If the story already has sections, the editor asks before it replaces them.

### File with mistakes

Import a file with `[{ "start": 0 }, { "start": 0.2 }]`. The two starts are too close, so the editor rejects the whole file. The old sections stay.

![Die Datei konnte nicht importiert werden. Vergleichen Sie sie mit der Beispieldatei. below the heading, with the five sections unchanged](screenshots/editor/import-error.jpg)

## Switch, delete or reset

The field at the top lists the example and all uploaded stories. Type a part of the title to find one. The story you open here is the one children see. “Im Player ansehen” takes you there.

“Löschen” removes an uploaded story after a question. Readings that children have submitted keep their video, so you can still [assess them](assessment.md).

The example can't be deleted. You can change its title and sections like those of any other story, and “Zurücksetzen” brings the original ones back.

## Verification

**By script.** [Playwright](../e2e/story-editor.spec.ts) uploads a video in Chrome, divides it, reloads the page and opens the story in the player. Other tests cover a full disk, a missing video, imports and the keys. axe checks the page and its main states at four window sizes.

**By hand.** Upload, reload, playback, the keys and fullscreen work in desktop Safari. In a private Safari window the upload fails with the message about storing.

**Still open.** The editor hasn't been tested with a screen reader ([#39](https://github.com/krachtstefan/onilo-boardstory-player/issues/39)).
