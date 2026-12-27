# Listening in `/player`

On the [starting page](screenshots/player/home.jpg), press “Geschichte ansehen”. The story opens paused at the beginning. Click the picture or “Abspielen” to start. In *Der Mond macht Pause*, the first press of “Vor” leads to “Ach!” at 2.37 seconds.

![The player after the first jump in Der Mond macht Pause](screenshots/player/listening.jpg)

“Vorlesen und aufnehmen” starts a [recording](recording.md).

## Controls

Short marks on the timeline start a section, tall ones a chapter. Click a mark to jump there, or use the keys:

| Key | What it does |
| --- | --- |
| → | Like “Vor”, to the next section |
| ← | Like “Zurück”. After three seconds in a section it restarts it, before that it goes to the previous one |
| Shift+← Shift+→ | To the previous or next chapter. On the timeline, they preview a section instead |

In some screenshots, only the controls that matter are in color.

### Preview a section

With the focus on the timeline, press Shift+← or Shift+→. The preview shows another section, and the story stays where it is. Enter jumps there, and Escape cancels. The same preview appears under the mouse.

At 0:31, Shift+→ shows section 16, “Licht aus!”, which starts at 0:33.

![The timeline still reads 0:31. A card above the next chapter mark shows the moon, Abschnitt 16, 0:33,00 and Licht aus!](screenshots/player/preview.jpg)

The preview loads the video a second time. If you block that request, the card still shows the section, its start and the chapter.

![The same preview above the timeline with the thumbnail missing and all three text labels visible](screenshots/player/no-thumbnail.jpg)

### Adjust volume and speed

“Ton aus” mutes the story. Open “Mehr” to change the volume with the slider, or choose “Langsamer” to play at 0.75×. The arrow keys switch between the two speeds. Escape closes the panel. Speed, volume and “Ton aus” stay the same until the tab is closed, also in another story.

![The panel above Mehr shows the volume slider and the selected speed Langsamer](screenshots/player/settings.jpg)

### Play a story without sections

[Upload a video](editor.md) and open it without adding sections. “Zurück” and “Vor” are disabled. The timeline still works, also with ← and →.

![The two disabled buttons flank Abspielen. The timeline has no marks and shows a jump to 1:29.](screenshots/player/no-sections.jpg)

### Replay the story

Play to the end, or press End on the timeline. The last picture stays, and “Nochmal” starts from zero.

![At 2:58, Nochmal replaces Abspielen between Zurück and Vor](screenshots/player/end.jpg)

## Small screens and zoom

At 200% zoom, a 1280 × 800 window has room for 640 × 400 pixels. “Startseite” moves next to the titles, and the picture and all controls fit without scrolling.

![Player after the first jump at 200% zoom](screenshots/player/zoom.jpg)

Give the story and a chapter long titles in the editor. Each gets its own line and is cut off if it doesn't fit.

![The story and chapter titles stack above the picture to the left of Startseite](screenshots/player/titles.jpg)

With the same titles, choose “Vollbild” at the beginning and press Shift+→ on the timeline. The preview fits above the controls.

![Fullscreen with a keyboard preview and all controls visible](screenshots/player/narrow.jpg)

## Loading and recovery

### Waiting for the first frame

Slow down the network in the developer tools, then open the player. The message stands where the picture will be, and the controls keep their places.

![Deine Geschichte wird geladen … appears in the center of the video area above the disabled playback controls](screenshots/player/loading.jpg)

### Buffering during playback

If the video arrives too slowly during playback, the picture stops. After one second a loading sign appears at the top right. The story goes on when more of the video has arrived. To see it, hold back the video's requests with a script, as [the tests](../e2e/pages.ts) do.

![Spinner at the upper right of the video while the picture stays on Ach! at 0:02](screenshots/player/buffering.jpg)

### Retry after an error

Block the video's address in the developer tools, then open the player. Allow it again and press “Nochmal versuchen”. The story loads, and the focus is on “Abspielen”.

![Nochmal versuchen appears below the error message Die Geschichte konnte nicht geladen werden.](screenshots/player/error.jpg)

## Verification

**The text of the story.** It is part of the picture, and there are no subtitles. A screen reader reads the controls and chapter titles, but not the speech bubbles ([#37](https://github.com/krachtstefan/onilo-boardstory-player/issues/37)).

**Sections.** I compared all 80 sections of the example with the picture. The first is the opening. Each of the other 79 starts with a new speech bubble. A [test in Chrome](../e2e/player.spec.ts) steps through all of them with “Vor”.

**In Chrome and Playwright's WebKit 27.2.** I stepped through the story and checked click to pause, jumps by chapter in fullscreen, the preview by keyboard and the layout at 640 × 400.

**Desktop Safari 27.0.1.** The example opened paused with sound. “Vor” and the chapter titles were right. I checked the slower speed only without sound. After reopening, the story was back at zero, and speed and mute were as before.

**With VoiceOver in Safari.** The error of a blocked video was read aloud by itself. One press of Tab led to “Nochmal versuchen”, and afterwards the focus was on “Abspielen”. The [results](https://github.com/krachtstefan/onilo-boardstory-player/issues/9#issuecomment-8116124597) are in #9.

**On Vercel.** In Chrome, “Vor”, a click on the last chapter mark and playback from there worked on a preview deployment. The server delivers the video in parts, so a jump doesn't load everything before it.
