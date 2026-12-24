# Player and teacher design

These screenshots show the five screens from [issue #3](https://github.com/krachtstefan/onilo-boardstory-player/issues/3) running in React at `/design`. Use “Entwurf” in the bottom left to switch screens. Its last entry, “Designsystem”, shows the shared components in their different states.

| Zuhören | Aufnehmen | Anhören |
| --- | --- | --- |
| ![Listening: video, timeline with a section preview, and the settings under “Mehr”](screenshots/listening.jpg) | ![Recording: microphone level, elapsed time and a red stop button](screenshots/recording.jpg) | ![Review: the recording's own timeline, with keys to delete, repeat and submit](screenshots/review.jpg) |

| Aufnahmen | Bewertung |
| --- | --- |
| ![Teacher table of submissions with search and filters](screenshots/dashboard.jpg) | ![Dialog with the recording on the left and the assessment on the right](screenshots/assessment.jpg) |

Screenshots taken at 1280 × 800. Video stills: „SDG 13: Maßnahmen zum Klimaschutz“ · Onilo · Illustration: Blue Carrot · [digital-esd.eu](https://digital-esd.eu/de/lehrmaterialien/SDG13) · [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de). Student names and four of the five story titles in the table are invented.

## Three directions for listening

I used deliberately different AI prompts to generate three takes on the same listening screen. Calm classic put familiar playback controls in a compact toolbar. Leseecke framed the story in dark blue and gave listening and reading aloud separate panels. The third, **Toy console**, reminded me of a toy with chunky keys that invite you to press them. For children aged 6 to 10, I thought that made the player more fun to explore. That’s the one I picked.

I used [Paraframe](https://paraframe.app/), an AI design tool, to try different arrangements of the controls and refine the colors.

![Three concepts lead to Toy console in Onilo’s colors. Hovering over the timeline previews a section. Pressing “Mehr” opens volume and speed settings. The central button records, stops and plays back a take.](screenshots/design-process.png)

*The four mockups use the same SDG 13 frame at 2:58 for comparison. I adjusted the titles, times and timeline positions. The chapter counts are examples. The final diagram uses screenshots of the React player.*

### Adapting Toy console to the brief

I kept the raised keys, switched the cream background to Onilo’s light blue and used a darker blue for [contrast](#tokens). I moved the choice between listening and reading aloud into the header. That freed up space below the video for the chapter title and playback controls.

The first timeline had six numbered stops. The example story has 46 sections. I tried smaller marks and a thumbnail so children could recognize a page before jumping to it, even without a section title.

### Refining the design across player states

I worked through listening, recording and reviewing a take together. The story stays in place while the controls change to match what the child can do next. I replaced the mode switch with a central microphone labeled “Vorlesen und aufnehmen”. The same button stops the recording and then plays it back.

Once I could switch between all three states, I adjusted the key widths and gaps to fit the German labels. The recording timer and microphone level now take up exactly the space of the three playback keys, so the controls around them stay put.

## Visual direction

The video is the biggest thing on the screen and is never cropped. Everything a child can press sits in one panel below it. The three student states share one mounted player, so the video, the timeline and the round main button stay where they are while the keys on the left change.

Children get large raised keys with an icon and a word. The hard edge under each key makes it look pressable without relying on color. Teachers get the same colors and font in a flatter, denser layout, because they compare many rows and rarely need a big button.

## Decisions

- **One round button carries the current step.** It records, stops, then plays the recording. Red appears only on recording and deleting.
- **Raised controls sink when pressed** and spring back. “Ton aus” and “Vollbild” stay down while they are on, “Mehr” while its popover is open, and all three turn blue. Under the mouse, white faces turn light blue and colored ones get darker. [`raised.ts`](../src/components/ui/raised.ts) holds this look for the keys, the round button, “Startseite” and “Geschichte ansehen”.
- **The starting page belongs to the children.** The story is one large white card, and the whole card is a single link. “Geschichte ansehen” is only drawn as a button inside it, so a child can press anywhere and Tab stops once. The two teacher tasks sit below it, small and flat.
- **Keys are 80px wide and 12px apart in every state.** Narrower keys let the words stick out by different amounts, so the gaps looked uneven. Only “Abspielen” is still wider than its key, by 3px on each side. 88px keys would fit it, but push “Vollbild” out of the panel on small laptops. The recording status is as wide as the three keys it replaces.
- **During recording, “Zurück”, “Abspielen” and “Vor” make room for the recording status.** Three dead buttons would invite a child to press them. The timeline loses its grip and only shows progress.
- **Two sizes of timeline mark.** A tall notch starts a chapter, a short tick starts a section inside it. The example has 46 sections, too many for equal marks. Yellow marks the current chapter.
- **The heading above the video is the chapter title** and stays until the next titled section. Before the first title it reads “Abschnitt 3 von 46”.
- **Volume and playback speed share “Mehr”.** That keeps the row at three keys. While recording and in review the speed is locked, shown with a lock icon, and part of the button's accessible name.
- **Story sound is off while recording** so the narrator doesn't end up on the microphone. The student can turn it on. Their earlier setting comes back afterwards.
- **Review has its own timeline** that starts at zero and counts real recording time. At 0.75×, 30 seconds of story make a 40-second recording.
- **The teacher dialog shows the speed** (“Langsamer · 0,75×”). The table leaves it out.
- **Disabled teacher controls share a pale fill** with a light border and grey text, so they differ from the white “Abbrechen”. “Speichern” is never disabled for missing input. It stays clickable, and the form then says what is missing.
- **Errors show a red border and a message with an icon** below the field, so they don't depend on color. [`field-error.tsx`](../src/components/ui/field-error.tsx) holds the message.
- **“Löschen” instead of “Verwerfen”.** The approved mockup uses the simpler word.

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

The guide names Marine Rounded but gives no license for it, so the app uses [Nunito](https://github.com/googlefonts/nunito) (SIL Open Font License 1.1), bundled with the app. Type sizes are in `rem`. Student text is 18px or larger, except 16px for the number and time in the timeline preview. The license credit on the starting page is 14px, because it is for adults. Icons are Lucide throughout; the mockups used Heroicons.

## Accessibility

Built and checked against the [acceptance checks](accessibility.md):

- Student controls are at least 48px in both directions. The 40px teacher buttons have an invisible margin that brings the click area to 48px in height, and a click anywhere in a table row opens it.
- Every control has a German name. “Zurück” and “Vor” also say where they lead, for example “Vor zu Abschnitt 8”. The timeline reads “Abschnitt 7 von 46, Willkommen!, 48 Sekunden von 5 Minuten 37 Sekunden”.
- Disabled keys stay focusable, so focus isn't lost when “Vor” reaches the last section. When the review keys disappear, focus moves to the round button. Closing the dialog returns it to the row, or to the search if a filter has hidden that row.
- Following a link moves focus to the new page's heading. Back returns focus to the link when available, since the restored scroll position can put the heading offscreen. Focus stays put on the first load and when only the search params change. [`use-heading-focus.ts`](../src/use-heading-focus.ts) does this for all routes.
- Start and end of a recording, and a saved assessment, are announced. The running timer isn't.
- “Offen” has a dashed circle and a word, assessed rows have a check mark and the level.
- With reduced motion the microphone bars stand still.
- The layout reflows at 640 × 400, the space that 200% zoom leaves on a 1280 × 800 screen. Nothing scrolls sideways except the teacher table inside its own area.

Player shortcuts work only while listening with “Mehr” closed. Vidstack's shortcuts act on the whole story, which is wrong for a recording or a review.

## What works and what is simulated

| Works | Simulated until its ticket |
| --- | --- |
| Playback, seeking, volume, mute, fullscreen and both speeds, with the real example video | Microphone level (#7). Nothing is captured |
| “Zurück” and “Vor” with the three-second rule, timeline preview, chapter titles | The child's voice in review and in the dialog (#7). You hear the story's narration instead |
| Locks during recording against shortcuts, seek, pause and speed requests | “Abgeben” and “Löschen” in review change the screen but store nothing (#7) |
| Start, stop, review of exactly that passage, and retry from the same start | Submissions and students (#8). Rows of other stories play the example video |
| Search, filters, validation and saving in the dialog, until the page reloads | “Aufnahme löschen” in the dialog does nothing (#8) |

The cue points in `src/example-story.ts` are a draft. #6 reviews them.

These states have no screen yet:

- **Story without sections:** “Zurück” and “Vor” are disabled and explain why in a tooltip, the marks and the heading disappear. “Designsystem” shows the keys and the timeline in this state.
- **Microphone denied:** stay in listening, say what happened and how to allow it, and keep the round button for another try (#7).
- **Leaving with an unsaved recording:** warn first (#7).
- **“Abgeben”:** ask for an avatar and an optional nickname, remember them for the session, and offer to change student (#7).

## Vidstack 1.15.7

What got in the way, and where the workaround lives:

- Slider values are announced in English with no option to translate them (`use-value-text.ts`).
- Sliders ignore Home and End (`slider-keys.ts`).
- `playback-policy.ts` supplies request handlers from the first render, before Vidstack registers its own. Media Session requests aren't cancelable, so blocked requests also stop before reaching Vidstack's listener.
- A pause event that arrives during a seek gets dropped, and a paused video then counts as playing. `pauseAndSeek` waits for the pause.
- After two seconds of playback, idle controls hide and lose focus. `story-player.tsx` turns that off.
- After the video ends, a seek leaves the reported position at the end until playback starts. `story-player.tsx` clears the ended state.
- `clipStartTime` and `clipEndTime` reload the video and count in story time, which is wrong at 0.75×. `use-passage-playback.ts` keeps the whole video and converts the times.
- The default theme has no cascade layer and overrides Tailwind. `/player` still uses it, so `default-layout.css` puts it in a layer.
- The timeline preview streams a second copy of the video. It loads on first use. Small thumbnails would be cheaper if #6 has time.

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
- *Mutmurmeln* isn't cleared for this prototype, so the screens show the SDG 13 story.
- The logo in the teacher view isn't a link. “Startseite” sits right below it.

## Checked and not checked

Compared with the mockups in desktop Chrome at 1280 × 800, and checked at 1366 × 768 and 1440 × 900. Playback, locks, keyboard use, focus and fullscreen were tested there. The screens also load and the video plays in Playwright's WebKit 27.2. The maintainer confirmed that Safari and 200% browser zoom work. axe reports no violations on any of the five or on the Designsystem page, and `pnpm test:a11y` repeats that check in CI.

Still open for #7 to #9: a screen reader, hardware media keys and a real microphone.
