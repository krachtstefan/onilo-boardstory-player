# Listening and assessing in `/recordings`

First [submit a reading](recording.md#submitting) in `/player`. Stay in the same browser profile and on the same address. Go to the [starting page](screenshots/player/home.jpg) and press “Aufnahmen”. The reading is in the table and still “Offen”.

![One row in the table: Leni, Der Mond macht Pause, 0:33–0:41, 0:08 Min., Offen](screenshots/assessment/first.jpg)

I submitted this one through the player in Chrome, with the [microphone made by the tests](../e2e/microphone.ts). The other screenshots show more children than I wanted to record. A [script](../e2e/submissions.ts) put those submissions into the database, with a hum as the voice. All names and notes are invented.

## Find a reading

The newest submission is on top. A dashed circle and “Offen” mean that nobody has assessed it. A check mark comes with “Noch üben”, “Gut” or “Sehr gut”. Emil appears twice because he submitted twice.

![Four submissions. Emil's first row says Offen, the others Gut, Sehr gut and Noch üben](screenshots/assessment/list.jpg)

Search for a name or a Boardstory, or filter by assessment and Boardstory. The numbers on the right count the rows that match.

![A search for Emil leaves two rows and 2 Aufnahmen · 1 offen](screenshots/assessment/filtered.jpg)

The title and the passage stay as they were when the child submitted. Editing or deleting the story doesn't change them.

### Empty list or no matches

| Nobody has submitted anything | The search finds nothing |
| --- | --- |
| ![Noch keine Aufnahmen abgegeben., without search or filters](screenshots/assessment/empty.jpg) | ![Keine Aufnahme passt zu Ihrer Suche. above the button Suche und Filter zurücksetzen](screenshots/assessment/no-match.jpg) |

A new browser profile shows the first. For the second, search for “Einhorn”.

### Unreadable database

If the browser can't open its database, the page says so instead of claiming that nobody has submitted anything. I only got there by making the database fail in a script before the page loaded.

![Die Aufnahmen konnten nicht geladen werden. The message suggests a reload or a normal window](screenshots/assessment/not-loaded.jpg)

## Listen

Press “Öffnen” or click anywhere in the row. The dialog opens paused at 0:00. The speed the child chose is at the top right. Press “Abspielen” to hear the child while the story plays without its own sound. The volume belongs to the child's voice. Playback stops where the child stopped reading.

![Leni's reading at 0:00 of 0:08, with Normal · 1× in the header and an empty assessment](screenshots/assessment/opened.jpg)

The timeline counts the time of the recording. Emil read the story from 1:00 to 1:30 at 0.75×, which took him 40 seconds. Press “5 Sek. vor” four times. The recording is at 0:20 and the picture at 1:15.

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

On the volume slider, ← and → change the volume. In the note they move the cursor, and the letters are just letters. Escape closes the dialog.

![The legend over the picture lists five shortcuts](screenshots/assessment/shortcuts.jpg)

## Assess

Choose one of the three levels, add a note if you like and press “Bewertung speichern”. The dialog closes and the row shows the level. Search, filters and scroll position are as you left them, and the focus is back on “Öffnen”. If the row no longer matches the filter, the focus goes to the search.

Open the row again to change the level or the note. You can clear the note. You can't set an assessed reading back to “Offen”. Children see neither the level nor the note.

![Leni's saved assessment: Gut, with a note about the word Sonnenbrille](screenshots/assessment/assessed.jpg)

Without a level, the dialog stays open and says what is missing.

![Red borders around the three levels above Wählen Sie eine Bewertung aus und speichern Sie dann noch einmal.](screenshots/assessment/missing-level.jpg)

### Unsaved changes

Change something, then press Escape, ×, the browser's Back button or somewhere outside the dialog. “Weiter bearbeiten” returns to the note with everything still there. “Abbrechen” in the dialog drops the changes without asking. If you press Back and then Forward, the question goes away and you can go on writing. A reload shows the browser's own warning.

![Änderungen verwerfen? with Weiter bearbeiten and Verwerfen](screenshots/assessment/unsaved.jpg)

### Failed save

Open a reading, paste this into the browser's console and save. The level and note stay in the form.

```js
const put = IDBObjectStore.prototype.put;
IDBObjectStore.prototype.put = () => { throw new DOMException("", "QuotaExceededError"); };
```

Then paste this and save again. It works without entering anything twice.

```js
IDBObjectStore.prototype.put = put;
```

![Die Bewertung konnte nicht gespeichert werden. Versuchen Sie es noch einmal. next to the save button, with level and note unchanged](screenshots/assessment/not-saved.jpg)

## Reopen a bookmark

Every open reading has its own address, `/recordings?submission=…`. It contains an ID and no name. Bookmark it, reload it or use Back and Forward. Closing a bookmarked reading leads to the list.

The submissions exist only in this browser. If you open the address in another browser, or after deleting the reading, the list says so. To try it, change the ID in the address.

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

The saved level and note stay readable but locked, because nobody should assess what they can't hear. Deleting still works in the app, but not while this snippet is active.

![Die Sprachaufnahme konnte nicht geladen werden. above Erneut versuchen, with the assessment in grey](screenshots/assessment/no-voice.jpg)

Bring the voice back and press “Erneut versuchen”. The assessment unlocks.

```js
IDBObjectStore.prototype.get = window.savedGet;
```

## Delete a reading

“Aufnahme löschen” asks first. The voice, the assessment and the note go together. If the Boardstory isn't in the library anymore and no other reading needs its video, the video goes too.

![Aufnahme von Emil löschen? names what will be lost](screenshots/assessment/delete.jpg)

If deleting fails, the question stays open and “Löschen” tries again. Paste this first to see it. A reload repairs it.

```js
IDBObjectStore.prototype.delete = () => { throw new DOMException("", "UnknownError"); };
```

![Die Aufnahme konnte nicht gelöscht werden. Versuchen Sie es noch einmal. inside the question](screenshots/assessment/not-deleted.jpg)

After deleting, the focus is in the search, or on the heading if the list is empty.

## Small windows and zoom

At 640 × 400, the space left at 200% zoom in a 1280 × 800 window, the whole dialog scrolls. It opens at “Abspielen”, so the header with the speed is above. The questions fit without scrolling.

| Open | Question |
| --- | --- |
| ![The player's controls with the assessment starting below](screenshots/assessment/small.jpg) | ![Änderungen verwerfen? with both buttons visible](screenshots/assessment/small-unsaved.jpg) |

## Verification

**In Chrome, by script.** [Playwright](../e2e/recordings.spec.ts) submits in `/player`, then finds, plays, assesses and reopens the reading. It checks the 40-second example, that the voice stays within 0.2 seconds of the picture, Back, Forward and reload, focus, the volume, both missing media and the failed writes. It deletes an uploaded story and plays the reading that is left. The [accessibility suite](../e2e/accessibility.spec.ts) runs axe on the list and every state above at four window sizes.

**In Playwright's WebKit, by script.** The same tests pass in a normal profile, with a small change to the test microphone. In one run the recording in `/player` started at the wrong place in the story. It didn't happen again in nine more runs, and [#22](https://github.com/krachtstefan/onilo-boardstory-player/issues/22) couldn't reproduce it either. That is Safari's engine, not Safari.

**Simulated.** The voices are a hum. The full disk, the missing voice and the blocked video are made by the tests, as in the steps above.

**By hand.** I submitted readings with a real voice in desktop Chrome and in Safari, listened to them and went through the error states with the steps above.

**With VoiceOver.** In desktop Safari 27.0.1, I opened a reading, played it, chose a level, wrote a note and saved with the keyboard. Level and note were still there after a reload. VoiceOver didn't read “Bewertung gespeichert” ([#28](https://github.com/krachtstefan/onilo-boardstory-player/issues/28)). To reach links such as “Aufnahmen” with the keyboard, Safari needs Option+Tab unless its settings say otherwise. The [results](https://github.com/krachtstefan/onilo-boardstory-player/issues/9#issuecomment-8116124597) list every step.

**Still open.** In Safari, picture and voice were up to half a second apart in some replays ([#29](https://github.com/krachtstefan/onilo-boardstory-player/issues/29)). Private Safari windows store no recordings, so there is nothing to assess in one.
