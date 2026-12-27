# Accessibility

WCAG 2.2 AA is the target for the interface. The automatic check with axe finds no violations, but it can't prove that the app meets it. This page lists what is built in, what was checked and what is missing.

## What is built in

### Keyboard and focus

- All controls can be used with the keyboard, also the timeline and the volume. The guides for [listening](listening.md#controls), [assessing](assessment.md#keyboard) and [the editor](editor.md#keyboard) list the keys.
- The focus always has a dark ring.
- The focus moves with the task. After a recording it is on the round button. Closing a dialog brings it back to where it was. A link moves it to the heading of the new page, and Back returns it to the link.
- Most disabled buttons can still be focused, so the focus isn't lost when “Vor” reaches the last section.

### Screen readers

- Every control has a German name. “Zurück” and “Vor” also say where they lead, for example “Vor zu Abschnitt 8”. The timeline reads the section, its title and the time.
- The countdown, the start and the end of a recording and playback errors are announced. So are changes in the editor. The running time isn't.
- The locked speed during a recording is part of the name of “Mehr”.

### Seeing and pressing

- Children's controls are at least 48 pixels wide and high. The buttons for teachers are 40 pixels high, and an invisible edge brings the area to click to 48. The info button above the section titles is smaller, with 32 pixels.
- Text and important borders have enough [contrast](design.md#tokens). Color never carries meaning alone.
- At 200% zoom in a 1280 × 800 window, nothing scrolls sideways except the teachers' table inside its own area. The player shows the whole picture and all controls.
- If the system asks for less motion, dialogs and menus appear without fading, loading signs stand still, and the bars of the microphone change once a second.

## Checked automatically

- **Lint.** Oxlint's rules for accessible JSX run with `pnpm check`.
- **axe.** `pnpm test:a11y` runs axe on every page and the main states, such as dialogs, errors, recording and review. Each one is checked at 1440 × 900, 1366 × 768, 1024 × 768 and 640 × 400. The last size is what 200% zoom leaves of a 1280 × 800 window.
- **Keyboard and focus.** The same command tests the keys, the order of the focus and the zoomed layout.

GitHub runs all of this for every pull request. axe can't judge whether a name makes sense or how a page feels with a screen reader.

## Checked by hand

- **VoiceOver in Safari 27.0.1.** I recovered from a playback error, recorded, submitted and assessed a reading. The countdown, “Du nimmst auf”, “Die Aufnahme ist fertig”, the error and the missing name were read aloud. The [results](https://github.com/krachtstefan/onilo-boardstory-player/issues/9#issuecomment-8116124597) list every step. I used the keyboard, but the mouse for links and for some buttons in the submit dialog.
- **200% zoom.** I tried the player and the teacher pages at this size in the browser when they were first designed. Since then, the automatic tests at 640 × 400 cover it.

By default, Safari skips links when you press Tab. In a separate check without VoiceOver, Option+Tab reached “Aufnahmen” on the starting page.

## What is missing

- **Saving isn't confirmed aloud.** VoiceOver doesn't read “Deine Aufnahme ist abgegeben” or “Bewertung gespeichert” ([#28](https://github.com/krachtstefan/onilo-boardstory-player/issues/28)).
- **Stories have no subtitles and no text version.** The text is part of the picture, so a screen reader can't read it. Children who can't hear miss the voices and sounds ([#37](https://github.com/krachtstefan/onilo-boardstory-player/issues/37)).
- **The editor hasn't been tested with a screen reader** ([#39](https://github.com/krachtstefan/onilo-boardstory-player/issues/39)).
