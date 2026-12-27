# Listening and assessing in `/recordings`

First [submit a reading](recording.md#submitting). Stay in the same browser and on the same address. On the [starting page](screenshots/player/home.jpg), press “Aufnahmen”. The reading is in the table and still “Offen”.

![One row in the table: Leni, Der Mond macht Pause, 0:33–0:41, 0:08 Min., Offen](screenshots/assessment/first.jpg)

For the other screenshots, a [script](../e2e/submissions.ts) put four submissions into the database, with a hum as the voice. All names and notes are invented.

## Find a reading

The newest reading is on top. “Offen” means that nobody has assessed it. The others show “Noch üben”, “Gut” or “Sehr gut”. Emil is there twice, because he submitted twice.

![Four submissions. Emil's first row says Offen, the others Gut, Sehr gut and Noch üben](screenshots/assessment/list.jpg)

Search for a name or a story, or filter by assessment and story. The numbers on the right count the rows that match.

![A search for Emil leaves two rows and 2 Aufnahmen · 1 offen](screenshots/assessment/filtered.jpg)

The title and the passage [stay as they were](adr/0005-submissions-keep-their-context.md) when the child submitted.

### Empty list or no matches

| Nobody has submitted anything | The search finds nothing |
| --- | --- |
| ![Noch keine Aufnahmen abgegeben., without search or filters](screenshots/assessment/empty.jpg) | ![Keine Aufnahme passt zu Ihrer Suche. above the button Suche und Filter zurücksetzen](screenshots/assessment/no-match.jpg) |

A new browser profile shows the first. For the second, search for “Einhorn”.

### Unreadable database

If the browser can't open its database, the page says so instead of showing an empty list. I only got there with a script that broke the database before the page loaded.

![Die Aufnahmen konnten nicht geladen werden. The message suggests a reload or a normal window](screenshots/assessment/not-loaded.jpg)

## Listen

Press “Öffnen” or click anywhere in the row. The speed the child chose is at the top right. “Abspielen” plays the child's voice next to the silent story, up to where the child stopped reading.

![Leni's reading at 0:00 of 0:08, with Normal · 1× in the header and an empty assessment](screenshots/assessment/opened.jpg)

The timeline counts the time of the recording. Emil read the story from 1:00 to 1:30 at 0.75×, so his recording is 40 seconds long. Press “5 Sek. vor” four times. The recording is at 0:20 and the picture at 1:15.

![Emil's reading at 0:20 of 0:40, with Langsamer · 0,75× in the header](screenshots/assessment/seek.jpg)

### Keyboard

These keys work while the focus is anywhere in the player. The question mark next to the sound button lists them.

| Key | What it does |
| --- | --- |
| ← → | 5 seconds back or ahead |
| Shift+← Shift+→ | 15 seconds back or ahead |
| Space | Play or pause. On another button it presses that one |
| M | Sound off or on |
| F | Fullscreen |
| Home End | On the timeline, go to the start or end of the recording |

The volume slider and the note keep their own keys. Escape closes the dialog.

![The legend over the picture lists five shortcuts](screenshots/assessment/shortcuts.jpg)

## Assess

Choose one of the three levels, add a note if you like and press “Bewertung speichern”. The dialog closes, and the row shows the level. The list stays as you left it, with its search and filters.

Open the row again to change the level or the note. An assessed reading can't go back to “Offen”. Children see neither the level nor the note.

![Leni's saved assessment: Gut, with a note about the word Sonnenbrille](screenshots/assessment/assessed.jpg)

Without a level, the dialog stays open and says what is missing.

![Red borders around the three levels above Wählen Sie eine Bewertung aus und speichern Sie dann noch einmal.](screenshots/assessment/missing-level.jpg)

### Unsaved changes

Change something, then press Escape, ×, the browser's Back button or somewhere outside the dialog. “Weiter bearbeiten” keeps everything. Only “Abbrechen” drops the changes without asking. A reload shows the browser's own warning.

![Änderungen verwerfen? with Weiter bearbeiten and Verwerfen](screenshots/assessment/unsaved.jpg)

### Failed save

Open a reading, paste this into the browser's console and save. The level and note stay in the form.

```js
const put = IDBObjectStore.prototype.put;
IDBObjectStore.prototype.put = () => { throw new DOMException("", "QuotaExceededError"); };
```

Paste this and save again. Now it works.

```js
IDBObjectStore.prototype.put = put;
```

![Die Bewertung konnte nicht gespeichert werden. Versuchen Sie es noch einmal. next to the save button, with level and note unchanged](screenshots/assessment/not-saved.jpg)

## Reopen a bookmark

Every reading has its own address, `/recordings?submission=…`. It contains an ID and no name.

The readings exist only in this browser. If the address belongs to a deleted reading or another browser, a message appears above the list. To try it, change the ID in the address.

![Diese Aufnahme ist in diesem Browser nicht verfügbar. above the usual table](screenshots/assessment/unavailable.jpg)

## Missing video or voice

### Only the voice

Open a reading and paste this into the console:

```js
document.querySelector("video").src = "/missing.mp4";
```

The voice, the timeline and the assessment still work. Only “Vollbild” is gone.

![Das Video ist nicht verfügbar. Sie können die Aufnahme trotzdem anhören. in place of the picture](screenshots/assessment/voice-only.jpg)

### Missing voice

Paste this into the console on the list, then open a reading:

```js
window.savedGet = IDBObjectStore.prototype.get;
IDBObjectStore.prototype.get = () => { throw new DOMException("", "UnknownError"); };
```

The level and note stay readable but locked, because nobody should assess what they can't hear.

![Die Sprachaufnahme konnte nicht geladen werden. above Erneut versuchen, with the assessment in grey](screenshots/assessment/no-voice.jpg)

Bring the voice back and press “Erneut versuchen”. The assessment unlocks.

```js
IDBObjectStore.prototype.get = window.savedGet;
```

## Delete a reading

“Aufnahme löschen” asks first. The voice, the level and the note go together. The video goes too if its story was deleted before and no other reading needs it.

![Aufnahme von Emil löschen? names what will be lost](screenshots/assessment/delete.jpg)

If deleting fails, the question stays open. Paste this first to see it. A reload repairs it.

```js
IDBObjectStore.prototype.delete = () => { throw new DOMException("", "UnknownError"); };
```

![Die Aufnahme konnte nicht gelöscht werden. Versuchen Sie es noch einmal. inside the question](screenshots/assessment/not-deleted.jpg)

## Small windows and zoom

At 200% zoom, a 1280 × 800 window has room for 640 × 400 pixels. The whole dialog scrolls and opens at “Abspielen”. The questions fit without scrolling.

| Open | Question |
| --- | --- |
| ![The player's controls with the assessment starting below](screenshots/assessment/small.jpg) | ![Änderungen verwerfen? with both buttons visible](screenshots/assessment/small-unsaved.jpg) |

## Verification

**By hand.** I submitted readings with a real voice in desktop Chrome and Safari, listened to them and went through the error states with the steps above.

**With VoiceOver.** In Safari 27.0.1, I opened a reading, played it, chose a level, wrote a note and saved with the keyboard. Both were still there after a reload. VoiceOver didn't read “Bewertung gespeichert” ([#28](https://github.com/krachtstefan/onilo-boardstory-player/issues/28)). The [results](https://github.com/krachtstefan/onilo-boardstory-player/issues/9#issuecomment-8116124597) list every step.

**By script.** [Playwright](../e2e/recordings.spec.ts) submits in Chrome, then finds, plays, assesses and reopens the reading. It checks Emil's 40 seconds, that the voice stays within 0.2 seconds of the picture, the missing video and voice, and failed saving and deleting. The voice is a hum. The same tests passed in Playwright's WebKit 27.2, with a small change to the microphone. In two runs, a recording started at the wrong place in the story. Later runs didn't repeat it ([#22](https://github.com/krachtstefan/onilo-boardstory-player/issues/22)). [Another test](../e2e/accessibility.spec.ts) runs axe on the main states at four window sizes.

**Still open.** In Safari, picture and voice were up to half a second apart in some replays ([#29](https://github.com/krachtstefan/onilo-boardstory-player/issues/29)). Private Safari windows can't store recordings, so there is nothing to assess in them.
