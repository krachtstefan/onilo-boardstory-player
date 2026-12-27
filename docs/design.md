# Player and teacher design

These screenshots show the five screens from [issue #3](https://github.com/krachtstefan/onilo-boardstory-player/issues/3). “Aufnehmen” and “Anhören” now work in `/player`, “Aufnahmen” and “Bewertung” in `/recordings`. “Zuhören” still runs at `/design` too. Use “Entwurf” in the bottom left to switch to “Designsystem”, which shows the shared components in their different states.

| Zuhören | Aufnehmen | Anhören |
| --- | --- | --- |
| ![Listening: video, timeline with a section preview, and the settings under “Mehr”](screenshots/listening.jpg) | ![Recording: microphone level, elapsed time and a red stop button](screenshots/recording/recording.jpg) | ![Review: the recording's own timeline, with keys to delete, repeat and submit](screenshots/recording/review.jpg) |

| Aufnahmen | Bewertung |
| --- | --- |
| ![Teacher table of submissions with search and filters](screenshots/assessment/list.jpg) | ![Dialog with the recording on the left and the assessment on the right](screenshots/assessment/assessed.jpg) |

Screenshots taken at 1280 × 800 with *Der Mond macht Pause*. Student names and notes are invented. [Listening](listening.md) and [recording](recording.md) in `/player` use the active story, and [assessing](assessment.md) uses the story the child read.

## Three directions for listening

I used deliberately different AI prompts to generate three takes on the same listening screen. Calm classic put familiar playback controls in a compact toolbar. Leseecke framed the story in dark blue and gave listening and reading aloud separate panels. The third, **Toy console**, reminded me of a toy with chunky keys that invite you to press them. For children aged 6 to 10, I thought that made the player more fun to explore. That’s the one I picked.

I used [Paraframe](https://paraframe.app/), an AI design tool, to try different arrangements of the controls and refine the colors.

![Three concepts lead to Toy console in Onilo’s colors. Hovering over the timeline previews a section. Pressing “Mehr” opens volume and speed settings. The central button records, stops and plays back a take.](screenshots/design-process.png)

*This historical diagram records the original comparison, before the change of example story. The four mockups use the same frame at 2:58 with adjusted titles, times and timeline positions. Video stills in this diagram: „SDG 13: Maßnahmen zum Klimaschutz“ · Onilo · Illustration: Blue Carrot · [digital-esd.eu](https://digital-esd.eu/de/lehrmaterialien/SDG13) · [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de).*

### Adapting Toy console to the brief

I kept the raised keys, switched the cream background to Onilo’s light blue and used a darker blue for [contrast](#tokens). I moved the choice between listening and reading aloud into the header. That freed up space below the video for the chapter title and playback controls.

The first timeline had six numbered stops. The original example had 46 sections. I tried smaller marks and a thumbnail so children could recognize a page before jumping to it, even without a section title.

### Refining the design across player states

I worked through listening, recording and reviewing a take together. The story stays in place while the controls change to match what the child can do next. I replaced the mode switch with a central microphone labeled “Vorlesen und aufnehmen”. The same button stops the recording and then plays it back.

Once I could switch between all three states, I adjusted the key widths and gaps to fit the German labels. The recording timer and microphone level now take up exactly the space of the three playback keys, so the controls around them stay put.

## Visual direction

The video is the biggest thing on the screen and is never cropped. Everything a child can press sits in one panel below it. The three student states share one mounted player, so the video, the timeline and the round main button stay where they are while the keys on the left change.

Children get large raised keys with an icon and a word. The hard edge under each key makes it look pressable without relying on color. Teachers get the same colors and font in a flatter, denser layout, because they compare many rows and rarely need a big button.

## Decisions

- **One round button carries the current step.** It records, stops, then plays the recording. Red is for recording, for errors, and for buttons and menu entries that throw something away: “Löschen”, “Zurücksetzen”, the last entry in the menu above the section list, and “Ersetzen” and “Entfernen” in the confirmation dialogs.
- **Raised controls sink when pressed** and spring back. “Ton aus” and “Vollbild” stay down while they are on, “Mehr” while its popover is open, and all three turn blue. Under the mouse, white faces turn light blue and colored ones get darker. [`raised.ts`](../src/components/ui/raised.ts) holds this look for the keys, the round button, “Startseite”, “Geschichte ansehen” and the buttons in children's callouts and the submit dialog.
- **Teachers' buttons look pressed under the mouse and under their key.** White ones turn light blue, solid ones get darker and red ones turn light red. A 2px edge at the top, in a darker shade of the same color, makes them look pushed in. Buttons without a border have no box to push in, so they only turn light blue. The look appears at once. After a key it lasts at least 150 ms, so a quick tap is visible. Nothing moves or changes size, with or without reduced motion. The `pressed` variant in `styles.css` holds it.
- **A legend lists the teachers' shortcuts.** They used to stand in grey inside the buttons, which was distracting. Now a question mark left of the sound button opens a popover. It shows only the main shortcuts, seven lines in the editor and five in the assessment dialog, which has no N and no ↑ and ↓. The keys already work while the legend is open, and it stays open. If it was opened with a click, closing it with Escape or the question mark puts the focus on the player, so the space bar plays the video. If it was opened with a key, the focus returns to the question mark. A click into a text field closes it too and leaves the focus there. [`shortcut-legend.tsx`](../src/teacher/shortcut-legend.tsx) holds the legend, [`key-button.tsx`](../src/teacher/key-button.tsx) the keys and the pressed look.
- **The starting page belongs to the children.** The story is one large white card, and the whole card is a single link. “Geschichte ansehen” is only drawn as a button inside it, so a child can press anywhere and Tab stops once. The two teacher tasks sit below it, small and flat.
- **Keys are 80px wide and 12px apart in every state.** Narrower keys let the words stick out by different amounts, so the gaps looked uneven. Only “Abspielen” is still wider than its key, by 3px on each side. 88px keys would fit it, but push “Vollbild” out of the panel on small laptops. The recording status is as wide as the three keys it replaces.
- **During recording, “Zurück”, “Abspielen” and “Vor” make room for the recording status.** Three dead buttons would invite a child to press them. The timeline loses its grip and only shows progress.
- **Two sizes of timeline mark.** A tall notch starts a chapter, a short tick starts a section inside it. The example has 80 sections. Yellow marks the current chapter.
- In `/player`, a click on the picture plays or pauses the story. The picture adds no Tab stop. The play key stays available for keyboard users.
- **← and → follow “Zurück” and “Vor”.** This lets a child repeat a reading screen without moving the mouse. Shift makes the jump bigger, as in the editor, and goes to the previous or next chapter. On the timeline, Shift plus an arrow previews a section instead, Enter jumps to it and Escape cancels. With no sections, the arrows seek by time. While “Mehr” is open, its controls keep their own arrow keys.
- **A click on a mark goes to the exact start of its section.** Up to four pixels beside the mark count too, because a tick is only two pixels wide. Before the click, the mark grows and the preview shows the section's number and start. The nearest mark wins. Everywhere else, and while dragging, the timeline follows the pointer. The marks aren't buttons, because the whole timeline is one slider. On the keyboard, “Zurück” and “Vor” lead to the sections in the student's player, and the numbers in the list do in the editor.
- **The chapter title stays above the video** until the next titled section. Before the first title the heading counts sections, for example “Abschnitt 3 von 24”. A story without sections has only its story title.
- **Volume and playback speed share “Mehr”.** That keeps the row at three keys. While recording and in review the speed is locked, shown with a lock icon, and part of the button's accessible name.
- **Story sound is off while recording** so the narrator doesn't end up on the microphone. The student can turn it on. Their earlier setting comes back afterwards.
- **Review has its own timeline** that starts at zero and counts real recording time. At 0.75×, 30 seconds of story make a 40-second recording.
- **The teacher dialog shows the speed** (“Langsamer · 0,75×”). The table leaves it out.
- **Disabled teacher controls share a pale fill** with a light border and grey text, so they differ from the white “Abbrechen”. “Speichern” is never disabled for missing input. It stays clickable, and the form then says what is missing.
- **Errors show a red border and a message with an icon** below the field, so they don't depend on color. [`field-error.tsx`](../src/components/ui/field-error.tsx) holds the message.
- **“Löschen” instead of “Verwerfen”.** The approved mockup uses the simpler word.

## Editor

![Editor: the video with its timeline and controls on the left, the list of sections on the right](screenshots/editor.jpg)

`/editor` had no mockup. I took the layout of the assessment dialog, with the player on the left and the section list on the right. Below 1024px the list moves under the video. The screenshot was taken at 1440 × 900.

All controls stay in one row. Their labels need a card about 820px wide, which takes a window of about 1650px. In a narrower card, “Abspielen”, “Bild zurück” and “Bild vor” shrink to their icons. Only “Neuer Abschnitt” keeps its label, because a plus alone wouldn't say what it adds. In a card below about 560px, which is a window between 1024px and about 1230px, the legend, sound and “Vollbild” move to a second row. One row would need the section list below the player there. At 1024 × 768 that puts the first section at 913px, outside the window, and teachers wouldn't see the section they just added. The assessment dialog does the same with “5 Sek. zurück” and “5 Sek. vor”, so its controls stay in one row at 640 × 400 too. The labels remain for screen readers, and the legend names the seconds.

- **No save button.** A title or time is stored on Enter or when the field loses focus. Invalid text stays in the field with its error. If a neighboring section moves, the editor checks a rejected time again unless the field has focus. It shows the new limits or saves and announces the time if it now fits. The video stays where the teacher is working.
- **The editor and the assessment dialog share one player.** Teachers see the same card with the same controls. [`teacher-player.tsx`](../src/teacher/teacher-player.tsx) holds it, and each page passes in its timeline and its two step buttons. A step is five seconds in the dialog and one frame in the editor. The editor adds “Neuer Abschnitt” next to the steps and shows hundredths of a second on the timeline, because that is where the section would start.
- **The step buttons say where they go**, “Bild zurück” and “Bild vor” in the editor, “5 Sek. zurück” and “5 Sek. vor” in the dialog. Before, both said “Bild” and only the icons differed. The longer labels still fit in the dialog's single row, because “Vollbild” is an icon button there and in the editor.
- **← and → press the step buttons, N adds a section.** The keys work while the focus is anywhere in the player, so also after a click on the video, the timeline or a button. Text fields and the volume keep their own keys. ↑ and ↓ change the volume even while the timeline has the focus. Vidstack's slider would move the video by five seconds. A held arrow keeps stepping. N, the space bar, M and F act once, however long they are held. If a button has the focus, the space bar presses that one. The issue only asked for `,` and `.`, which still work in the editor. The arrows were added to them. K also plays and pauses, in the dialog too. The legend leaves these three out.
- **Shift makes the step bigger**, one second in the editor and 15 seconds in the dialog. Editing programs use Shift for this too, and on a Mac Ctrl and an arrow switch desktops.
- **Adding a section doesn't interrupt the video.** Playback goes on and the focus stays where it is.
- **“Neuer Abschnitt” is disabled where no section can start**, less than half a second from another section or from the end. It changes with the position, also during playback and right after adding, and fades so the change stays calm. It keeps its place, its size and the focus. The issue asked for a visible reason. Now only screen readers get one, read with the button.
- **In low windows the video gets smaller**, so the controls stay in view.
- **The number of a section is a button that jumps there.** The section under the current position is highlighted, and the list scrolls along. It stops scrolling while someone works in a row.
- **Rows with a title have a dark mark and a tinted number**, because a title starts a chapter. The mark looks like the tall notch on the timeline, and light blue across the whole row stays reserved for the current section. “Titel (optional)” is only in the header, which stays visible while the list scrolls.
- **An info icon next to “Titel (optional)” explains what a title does.** The text opens under the mouse, with a tap or with Enter, and lies above the header, so the title fields stay visible. It is a popover, because a tooltip wouldn't open on touchscreens.
- **What affects all sections is in a menu next to “Abschnitte”.** Teachers import or remove all sections far less often than they edit one. As two buttons and a link above the list, these actions stood out more than the sections. The three upright dots of the first version were easy to miss, so they now lie side by side in a bordered button. A chevron looked like another select, and as if it would fold up the list.
- **The empty list offers the import too.** Below “Noch keine Abschnitte.” are a button that imports a file and a quieter link to the sample file. Neither is solid blue, because “Neuer Abschnitt” in the player is still the main way to start. The menu does the same two things. Both share one file input, one error message below the heading and one question before sections are replaced. [`story-sections.tsx`](../src/editor/story-sections.tsx) holds the import, [`section-file.tsx`](../src/editor/section-file.tsx) the labels and the sample file. An import from the empty list takes its buttons away, so the focus moves to the heading “Abschnitte”.
- **All controls above the player share one row.** The open story comes first, and “Im Player ansehen” beside it opens it where children see it. I tried a label above the story, a label “Boardstory im Player” in front of it, and a button “Öffnet sich im Player”, which looked like a status and not like something to press. All three are gone, because the link says enough. Screen readers read “Boardstory” as the name of the control. The issue also asked for a sentence about the reading text. It is now part of the intro below the heading, and screen readers read it with “Video hochladen”.
- **A running upload shows in its button.** A spinning icon and “Wird geprüft …” replace the upload icon and “Video hochladen”. The progress used to have its own line below the row, which pushed the player down and let it jump back at the end. Both texts lie on top of each other and only one is visible, so the button is always as wide as the longer one and nothing moves. The button leaves out that the video is also being saved. A status only for screen readers still says the whole sentence.
- **Errors about stories and uploads take their own line below the row**, uploads on the right under their button. They need the space to say what to do. No control in the row moves when one appears. If a story's video is missing, “Im Player ansehen” is disabled, because the player opens the example.
- **Stories are in a combobox.** Teachers open it, type any part of a title, and press Enter or click. The native select before it could only jump to titles that start with the typed letters. The control is a button that looks like a field, and the search field is in the list. A text field in the row itself could be mistaken for a way to rename the story. Typing while the list is closed does nothing, so nobody switches stories by accident.
- **The combobox has one width per window, whatever title it shows.** It is 480px wide. Below a window of about 1320px it takes the space the buttons leave, which is 443px at 1280 and about 375px at 1024 and 640. A title that is too long ends in an ellipsis. The list is as wide as the control and wraps long titles, because that is where teachers tell them apart.
- **The example is edited like an uploaded story**, with the same title field and the same section menu, down to no sections at all. The new title shows wherever the story's title does. In the list of stories “(Beispiel)” follows it, so teachers still recognize the example.
- **“Löschen” and “Zurücksetzen” share one place**, the first for an uploaded story and the second for the example. Both are equally wide, so nothing moves when the teacher switches stories. A reset restores the original title and sections and discards drafts in every editor tab. Playback stays where it was. If the reset fails, the fields keep their text. Both are red and always enabled, and both ask first. “Zurücksetzen” used to be grey while the example was unchanged, so nobody saw that it throws something away. Resetting an unchanged example does no harm.
- **Errors appear where the teacher is working**, below the row or the heading of the list. If a new section can't be saved, the message lies over the lower edge of the picture until the next try, so no button moves.
- **In fullscreen a toast confirms a new section.** “Abschnitt 6 beginnt jetzt bei 0:37,00.” appears above the controls at the bottom left, clear of centered subtitles. It stays for five seconds even when paused. Adding another section replaces the toast and restarts the timer. A save error stays until the next attempt. Outside fullscreen the list shows the new section and the editor announces it to screen readers.
- **Everything that needs the video's length waits for it.** Until the video has loaded, the time fields, “Neuer Abschnitt” and “Abschnitte aus Datei importieren” are locked. “Das Video wird geladen …” stands in the middle of the empty picture, and screen readers read it with every locked control. If the video can't load, a message in the same place says what to do.
- **An upload goes on while the teacher visits another page.** The editor shows its progress again on the way back. If the upload has ended by then, the first visit opens the new story with its title selected, or shows the error.

## Tokens

[`src/styles.css`](../src/styles.css) holds every color, radius, shadow and type style. Components use the semantic names. Six of the eight colors in the [Onilo guide](reference/Designgrundlagen_Onilo.pdf) are used unchanged. “Farben” on the Designsystem page shows all eight, and marks every token that has one of these values. “Sky” and “Ink” are our names.

| Guide color | Hex | Used for |
| --- | --- | --- |
| Heaven | `#58A8C3` | Edge under the keys. Too light for text or icons (2.69:1 on white) |
| Sky | `#EAFBFE` | Page and control panel |
| White | `#FFFFFF` | Cards, dialog, keys, fields |
| Fire | `#F26521` | Played part of the timeline |
| Honey | `#FDC426` | Current chapter, “Abgeben” |
| Ink | `#333333` | Text, focus ring. The guide draws this swatch in `#333333` but labels it `#FFFFFF` |
| Second blue | `#4DBFDB` | Unused. Too light for text or icons (2.14:1 on white) |
| Primary orange | `#EF7B3C` | Unused. Too light for the timeline (2.77:1 on white) |

`primary` is Heaven darkened to `#1F6E8A` until white text on it passes. The recording red `#D3222A`, the delete red `#96141B`, the lighter blues for hover and borders, the yellow of “Offen” and the greys aren't in the guide. The guide sets headlines in dark grey. Ours stay `primary` as in the mockups, which sets titles apart from the text.

| Pair | Contrast | Needed |
| --- | ---: | ---: |
| Text on page / on white | 11.87 / 12.63 | 4.5 |
| Muted text on page / on white | 7.94 / 8.45 | 4.5 |
| Primary on page / white on primary | 5.40 / 5.74 | 4.5 |
| Placeholder on white | 5.49 | 4.5 |
| Label of a disabled key on page | 4.88 | none |
| Icon of a disabled key on page | 2.83 | none |
| Label / icon of a disabled teacher control | 4.76 / 2.76 | none |
| Pressed teacher button: text on light blue / white on dark blue / delete red on light red | 9.84 / 8.74 / 6.37 | 4.5 |
| Pressed teacher button: primary icon on light blue | 4.47 | 3 |
| Error message and border on white | 8.70 | 4.5 |
| Recording red on white / on page | 5.21 / 4.89 | 3 |
| Delete red on page | 8.18 | 4.5 |
| Input border on white / on page | 3.55 / 3.33 | 3 |
| Primary icon on honey (“Abgeben”) / under the mouse | 3.58 / 3.12 | 3 |
| Primary / recording red on a light blue face under the mouse | 4.92 / 4.46 | 3 |
| Timeline progress on white | 3.15 | 3 |
| Unplayed waveform on white | 3.21 | 3 |
| Border of “Offen” on white | 3.05 | 3 |

Progress orange next to chapter yellow only reaches 1.97:1, so a dark line separates them. Key edges and panel borders are decoration and carry no meaning.

The guide names Marine Rounded but gives no license for it, so the app uses [Nunito](https://github.com/googlefonts/nunito) (SIL Open Font License 1.1), bundled with the app. Type sizes are in `rem`. Student controls use 18px text, except 16px for the number and time in the timeline preview and 15px for the animals in the submit dialog, as in the mockup. The confirmation dialogs look the same for children and teachers, with 15px buttons. Icons are Lucide throughout; the mockups used Heroicons.

## Accessibility

Built and checked against the [acceptance checks](accessibility.md):

- Student controls are at least 48px in both directions. The 40px teacher buttons have an invisible margin that brings the click area to 48px in height, and a click anywhere in a table row opens it. The info icon above the section titles is 24px, with a click area of 32px, so it fits in the header.
- When the controls have less than 745px of space, the keys are 64px wide with 8px gaps and 16px labels. This keeps them on one row at 200% zoom, also while recording and in review, and the picture stays where it is. In short windows without a side column, “Startseite” shares the title row.
- Every control has a German name. “Zurück” and “Vor” also say where they lead, for example “Vor zu Abschnitt 8”. The timeline reads “Abschnitt 16 von 80, Licht aus!, 33 Sekunden von 2 Minuten 58 Sekunden”.
- Disabled keys stay focusable, so focus isn't lost when “Vor” reaches the last section. When the review keys disappear, focus moves to the round button. Closing the dialog returns it to the row, or to the search if a filter has hidden that row.
- Following a link moves focus to the new page's heading. Back returns focus to the link when available, since the restored scroll position can put the heading offscreen. Focus stays put on the first load and when only the search params change. [`use-heading-focus.ts`](../src/use-heading-focus.ts) does this for all routes.
- Start and end of a recording, and a saved assessment, are announced. The running timer isn't. The editor announces new, moved, removed and imported sections, saved titles and a reset.
- “Offen” has a dashed circle and a word, assessed rows have a check mark and the level.
- With reduced motion the microphone bars change once per second instead of ten times.
- The layout reflows at 640 × 400, the space that 200% zoom leaves on a 1280 × 800 screen. Nothing scrolls sideways except the teacher table inside its own area.

Vidstack's shortcuts work only in the editor and while listening with “Mehr” closed. The digits, J and L act on the whole story, which is wrong for a recording or a review, so all of them are off there and in the assessment dialog. The dialog's own keys are the arrows, the space bar, M and F. They do what its buttons do and stay inside the recording. At its end, the space bar starts it over.

## What works in `/design`

Playback, seeking, volume, mute, fullscreen, both speeds, “Zurück” and “Vor” with the three-second rule, the timeline preview and the chapter titles work with the real example video. Recording and review left `/design` with #7, the table and the assessment dialog with #8. “Vorlesen und aufnehmen” under “Zuhören” only points to the player.

The design view uses the original [cue points](../src/assets/mond-chapters.json) even when a teacher has edited the example.

A story without sections has no screen here. “Zurück” and “Vor” are disabled and explain why in a tooltip, the marks and the heading disappear. “Designsystem” shows the keys and the timeline in this state.

### Decided for #7

[Recording](recording.md) shows every state and how to reach it. Only the submit dialog needed a new design. It combines the existing dialog, radio group and text field with the teachers' avatars and the children's raised buttons. The other states reuse the popover from “Mehr”, the confirmation dialog and the toast.

| First submission | Next submission |
| --- | --- |
| ![Wer bist du? with six animals, a name field, Abbrechen and Abgeben](screenshots/mockups/submit-first.jpg) | ![Bist du Leni? with a rabbit, Nein jemand anderes and Ja abgeben](screenshots/mockups/submit-again.jpg) |

| Story sound turned on | Silent microphone |
| --- | --- |
| ![A small callout with headphones points at Ton aus](screenshots/mockups/headphones.jpg) | ![Flat bars above Ich höre dich nicht](screenshots/mockups/silent-microphone.jpg) |

- **A callout at the round button prepares the child for the browser's question.** It only appears if the browser is going to ask. A blocked, missing or busy microphone uses the same callout with “Nochmal versuchen”.
- **The message after submitting appears above the round button.** It was at the top of the window first, where it was easy to miss. It slides up from below, near the button the child has just pressed.
- **A countdown shows when to start reading.** The microphone can take a moment, so without one the story began by surprise. It counts 3, 2, 1 in the round button, because a number over the picture would cover the words the child is about to read. There is no beep, which would disturb others in the same room.
- **An animal and a name are required.** Without a name, teachers couldn't tell who was reading.
- **“Bist du Leni?” asks about the whole child.** The first version showed the filled-in form with a link “Ich bin jemand anderes” next to the animals. It read as “I am a different animal”.
- **The headphone hint appears at “Ton aus”.** It was in “Mehr” first, but children turn the sound on with the button. It shows once per recording, disappears after five seconds and never takes the focus.
- **The recording status says when the microphone is silent.** “Ich höre dich nicht” replaces “Du nimmst auf”. It reacts to a muted microphone, not to a child who pauses.
- **An interrupted recording isn't lost.** The child can listen to the part before the interruption and submit it.
- **“Löschen” asks first, “Nochmal” doesn't.** The old recording stays until the new one is at least one second long. The questions before deleting and before leaving have the children's raised buttons, like the submit dialog. Teachers keep their flat ones in the same dialog.

### Decided for #8

[Assessing](assessment.md) shows every state and how to reach it. Only the missing video needed a new design. The rest reuses the confirmation dialog, the error message and the disabled look.

![The dialog says Das Video ist nicht verfügbar. in place of the picture. The waveform and the assessment stay](screenshots/mockups/video-unavailable.jpg)

- **A missing video isn't styled as an error.** The teacher can still listen and assess, so red would worry them for nothing. “Vollbild” goes away because there is no picture to enlarge.
- **Without the voice the assessment is locked.** The saved level and note stay readable in the disabled look, and a sentence says why. This is the one case in which “Bewertung speichern” is disabled. If both are missing, only the voice is mentioned, because only that stops the teacher.
- **“Abbrechen” drops changes without asking, everything else asks.** Escape, ×, Back and a click outside can happen by accident. Spaces at the ends of the note don't count as a change.
- **The question lies over the dialog and dims it.** At first both were equally bright, and the question was hard to tell from the form behind it.
- **Deleting names the child.** With several rows for the same class, “Aufnahme löschen?” alone would leave room for a mistake.
- **An unknown address keeps the list usable.** The message only says that this browser doesn't have the recording. It could be deleted or in another browser, and the app can't know which.
- **Long names, titles and passages wrap** in the table and in the header of the dialog, so the assessment and the speed stay visible.

## Vidstack 1.15.7

What got in the way, and where the workaround lives:

- Never pass the player to a component as a prop. React's development build reads through changed props, and Vidstack throws when that happens. The production build doesn't do this, so the editor froze only in `pnpm dev`. In the editor, [`player-context.ts`](../src/editor/player-context.ts) hands the player to everything outside of it.
- Slider values are announced in English with no option to translate them (`use-value-text.ts`).
- Sliders ignore Home and End (`slider-keys.ts`).
- Sliders keep the arrows for themselves and only move once the key is up. `key-button.tsx` catches the press on the player before it reaches a slider. It listens for the release on the window because focus can move while a key is down.
- A held space bar, M or F toggles again with every repeat. In the teachers' players, `key-button.tsx` handles these keys before Vidstack does.
- The time slider only knows the time under the pointer. `story-timeline.tsx` moves its pointer onto a mark nearby, so the preview's picture and time follow, and replaces the seek of a click.
- `playback-policy.ts` supplies request handlers from the first render, before Vidstack registers its own. Media Session requests aren't cancelable, so blocked requests also stop before reaching Vidstack's listener.
- A pause event that arrives during a seek gets dropped, and a paused video then counts as playing. `pauseBefore` waits for the pause.
- After two seconds of playback, idle controls hide and lose focus. `story-player.tsx` turns that off.
- After the video ends, a seek leaves the reported position at the end until playback starts. `story-player.tsx` clears the ended state.
- A seek into the last second counts as the end. Vidstack then reports the full duration as the position and can start playback. `story-player.tsx` restores the real position, and `playback-policy.ts` blocks the play request.
- Seeks stay a tenth of a second away from both ends, and a new position arrives too late for quick presses. `frames.ts` uses the video element to move by one frame. The assessment dialog also reads the position from the video before each step.
- A video that can't be loaded leaves no error in the player's state. Browsers report it on the `<source>` element, and Vidstack only listens to the `<video>`. `StoryVideo` in `story-player.tsx` passes it on.
- By default a video loads once it is in view. The editor needs its length right away, so it sets `load="eager"`.
- A seek is dropped if Vidstack believes the video is already there, which is wrong after a recording. The passage player sets the position on the video element.
- While muted, the volume slider shows zero, but moving it back to the volume Vidstack still has changes nothing. `volume-slider.tsx` turns the sound on itself.
- Chrome can report “playing” while the picture stands still. `take.ts` watches the position too.
- `clipStartTime` and `clipEndTime` reload the video and count in story time, which is wrong at 0.75×. `use-passage-playback.ts` keeps the whole video and converts the times.
- The timeline preview streams a second copy of the video on first use. If that fails, the section number, time and chapter title remain available.

## Differences from the mockups

- A dark line ends the orange progress, for contrast.
- Near the ends of the timeline the preview card stops at the panel's edge while its arrow follows the pointer. The volume grip also stays inside its track.
- The current chapter keeps its yellow while the pointer previews it.
- “Ton aus” appears pressed during recording, because the sound is off.
- “Mehr” sinks while its popover is open. The mockup only colors it.
- Keys are 80px wide with 12px between them instead of 68px and 24px. The panel has 12px at the sides instead of 16px, so the keys line up with the story title.
- “Aufnahme löschen” has a red border, so it reads as a button next to “Abbrechen”. The mockup shows only red text.
- “Öffnen” has no play icon, because it opens the assessment and plays nothing.
- “Wiedergabetempo” replaces “Abspieltempo” and “Tempo” everywhere.
- The screens now show *Der Mond macht Pause*.
- The logo in the teacher view isn't a link. “Startseite” sits right below it.

## Checked and not checked

Compared with the mockups in desktop Chrome at 1280 × 800, and checked at 1366 × 768 and 1440 × 900. Playback, locks, keyboard use, focus and fullscreen were tested there. The screens also load and the video plays in Playwright's WebKit 27.2. The maintainer confirmed that Safari and 200% browser zoom work. axe reports no violations on any of the five or on the Designsystem page, and `pnpm test:a11y` repeats that check in CI.

The editor was checked in desktop Chrome at 1920 × 1080, 1440 × 900, 1366 × 768, 1024 × 768 and 640 × 400, with a full disk, two tabs, and keyboard order and focus. axe doesn't look at hover. A script therefore hovered every control in both teacher players and in the section list, and measured a contrast of at least 4.76:1 for their text and icons. Playwright compares the place, size, icon and colors of the controls the two players share, and the look of a button under its key with the look under the mouse. Both players were also checked at these five sizes with an arrow held, and the editor while playing, with N held and right after adding a section, in and out of fullscreen. Another script pressed every key in the legend, in both players, on the timeline and in fullscreen. In Playwright's WebKit 27.2, upload, still, sections, reload, restart and playback work in a normal profile. So do the arrows and N after a click on the video, the timeline or a button, the space bar, M and F in both teacher players, stepping by a frame while the video loads, the message for a video that can't be loaded, and an upload that ends while another page is open. In a private one, the upload fails with the message about private mode. The maintainer then checked the editor in desktop Safari: upload, reload, the picture on the starting page, playback, the shortcuts and fullscreen work, and a private window shows the same message.

Recording and submitting were compared with the mockups in desktop Chrome at 1280 × 800 and 640 × 400, with [a microphone made by the tests](recording.md#verification).

Still open: a screen reader, hardware media keys and a real microphone.
