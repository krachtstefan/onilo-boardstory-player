# Design

The player is made for children and invites them to press its keys. The teacher pages are plainer and fit more on the screen. Both use Onilo's colors. The [design system](https://boardstory.stefan.wtf/design) shows every shared component in its different states.

| Zuhören | Aufnehmen | Anhören |
| --- | --- | --- |
| ![Listening: video, timeline and the settings under “Mehr”](screenshots/player/settings.jpg) | ![Recording: microphone level, elapsed time and a red stop button](screenshots/recording/recording.jpg) | ![Review: the recording's own timeline, with keys to delete, repeat and submit](screenshots/recording/review.jpg) |

| Aufnahmen | Bewertung |
| --- | --- |
| ![Teacher table of submissions with search and filters](screenshots/assessment/list.jpg) | ![Dialog with the recording on the left and the assessment on the right](screenshots/assessment/assessed.jpg) |

Student names and notes in the screenshots are invented. The guides for [the editor](editor.md), [listening](listening.md), [recording](recording.md) and [assessing](assessment.md) go through each page.

## Three directions for listening

I used deliberately different AI prompts to generate three versions of the same listening screen:

- **Calm classic** put familiar playback controls in a compact toolbar.
- **Leseecke** framed the story in dark blue and gave listening and reading aloud separate panels.
- **Toy console** reminded me of a toy with chunky keys that invite you to press them.

I picked Toy console, because I thought it would be the most fun to explore for children aged 6 to 10. Then I tried different arrangements in [Paraframe](https://paraframe.app/), an AI design tool.

![Three concepts lead to Toy console in Onilo’s colors. Hovering over the timeline previews a section. Pressing “Mehr” opens volume and speed settings. The central button records, stops and plays back a take.](screenshots/design-process.png)

*This historical diagram records the original comparison, before the change of example story. The four mockups use the same frame at 2:58 with adjusted titles, times and timeline positions. Video stills in this diagram: „SDG 13: Maßnahmen zum Klimaschutz“ · Onilo · Illustration: Blue Carrot · [digital-esd.eu](https://digital-esd.eu/de/lehrmaterialien/SDG13) · [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de).*

The first version changed in four ways:

- The cream background became Onilo's light blue. A darker blue gives text and icons enough [contrast](#tokens).
- The switch between listening and reading aloud went away. One round button now starts a recording, stops it and plays it back.
- The timeline had six numbered stops, but the example story of that time had 46 sections. Small marks replaced the numbers. A preview with a picture shows children where they would land.
- The keys got wider, so the German words fit.

## Visual direction

The video is the biggest thing on the screen and is never cropped. The panel with the controls is always below it. The video, the timeline and the round button stay in place while a child listens, records and reviews. The round button starts a recording, stops it and plays it back. In review, the timeline shows the recording.

Children get large raised keys with an icon and a word. The hard edge under each key makes it look pressable without relying on color. The key sinks when it is pressed.

Teachers get the same colors and font in a flatter, denser layout. They compare many rows and rarely need a big button.

## Decisions

### For children

- **The starting page belongs to the children.** The story is one large card that can be pressed anywhere. The two teacher tasks sit below it, small and flat.
- **“Zurück” and “Vor” jump by section.** A child can repeat a speech bubble with one press. [The reasons](adr/0003-jump-by-section.md) are in a decision record.
- **The timeline has two sizes of mark.** A tall mark starts a chapter, a short one starts a section inside it. Yellow marks the current chapter. A click close to a mark goes to its exact start.
- **Volume and speed share “Mehr”.** That keeps the row at three keys.
- **A recording has no dead buttons.** The voice level and the time take the place of “Zurück”, “Abspielen” and “Vor”, which wouldn't work anyway.
- **A countdown shows when to start reading.** It counts 3, 2, 1 in the round button, because a number over the picture would cover the first words. There is no beep, which would disturb others in the room.
- **The story is silent during a recording**, so the narrator doesn't end up on the microphone. A child can turn the sound on and then sees a hint about headphones.
- **An animal and a name are required.** Without them, teachers couldn't tell who was reading. The next time, the player asks “Bist du Leni?”, so another child can say no.
- **“Löschen” asks first, “Nochmal” doesn't.** The old recording stays until the new one is at least one second long.

### For teachers

- **The editor and the assessment share one player.** The controls look and work the same in both places. A step is 0.04 seconds in the editor and five seconds in the assessment. The editor adds “Neuer Abschnitt”.
- **The editor has no save button.** Changes are saved while the teacher works. Invalid text stays in its field, with the error below it.
- **Adding a section doesn't interrupt the video**, so a teacher can divide a story while watching it.
- **What affects all sections is in a menu.** Teachers import or remove all sections far less often than they edit one.
- **Deleting a story, a reading or all sections is red and asks first.** So does resetting the example. Removing one section doesn't ask.
- **“Bewertung speichern” stays clickable when the level is missing.** The form then says what to do.
- **A missing video isn't shown as an error.** The teacher can still listen and assess. Without the voice, the assessment is locked, because nobody should assess what they can't hear.

### For both

- **Color never carries meaning alone.** Errors have an icon and a text. “Offen” has a dashed circle, and an assessed reading has a check mark.
- **Children read “Geschichte” and “du”, teachers read “Boardstory” and “Sie”.**

[Accessibility](accessibility.md) covers sizes, keyboard use, focus and screen readers.

## Tokens

[`src/styles.css`](../src/styles.css) holds every color, radius, shadow and type style. Components use names such as `primary` and never the raw values. Six of the eight colors in the [Onilo guide](reference/Designgrundlagen_Onilo.pdf) are used unchanged. “Sky” and “Ink” are our names.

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

`primary` is Heaven, darkened to `#1F6E8A` until white text on it is readable. The guide has no red, so the recording red `#D3222A` and the delete red `#96141B` are our own. So are the lighter blues for hover and borders, the yellow of “Offen” and the greys. The guide sets headlines in dark grey. Ours are blue, which sets titles apart from the text.

The contrast is measured against WCAG 2.2 AA:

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

Orange next to yellow on the timeline only reaches 1.97:1, so a dark line separates them. The edges of keys and panels are decoration and carry no meaning.

The guide names the font Marine Rounded but gives no license for it. The app uses [Nunito](https://github.com/googlefonts/nunito) (SIL Open Font License 1.1) and ships it. The icons are from Lucide.
