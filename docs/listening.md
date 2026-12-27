# Listening in `/player`

On the [starting page](screenshots/player/home.jpg), press “Geschichte ansehen”. The story opens paused at the beginning. Click the picture to play or pause. In *Der Mond macht Pause*, press “Vor” once from the start to reach “Ach!” at 2.37 seconds.

![The player after the first jump in Der Mond macht Pause](screenshots/player/listening.jpg)

“Vorlesen und aufnehmen” starts a [recording](recording.md).

## Controls

The short ticks on the timeline mark sections. The tall ones mark chapters. Click a mark to jump to its start, or use the keyboard:

- **→** works like “Vor” and jumps to the next section.
- **←** works like “Zurück”. During the first three seconds of a section it goes to the previous section. From three seconds onward it restarts the current section. The player counts story time, even at a slower speed.
- **Shift+←** and **Shift+→** jump to the previous and next chapters when focus is outside the timeline. On the timeline, they preview sections instead.

The highlighted screenshots keep the relevant controls in color and show the rest of the player in gray.

### Preview a section

With the timeline focused, press Shift+← or Shift+→ to look back or ahead without moving the playhead. Press Enter to jump to the previewed section or Escape to cancel.

At 0:31, Shift+→ shows section 16, “Licht aus!”, which starts at 0:33.

![The timeline still reads 0:31. A card above the next chapter mark shows the moon, Abschnitt 16, 0:33,00 and Licht aus!](screenshots/player/preview.jpg)

If you block the preview video request after the story loads, the card still shows the section number, start time and chapter.

![The same preview above the timeline with the thumbnail missing and all three text labels visible](screenshots/player/no-thumbnail.jpg)

### Adjust volume and speed

Open “Mehr” and choose “Langsamer” for 0.75× playback. The arrow keys switch between the two speeds. Escape closes the panel and returns focus to “Mehr”.

![The panel above Mehr shows the volume slider and the selected speed Langsamer](screenshots/player/settings.jpg)

### Play a story without sections

Upload a video in the editor and open it without adding sections. “Zurück” and “Vor” are disabled. You can still click or drag anywhere on the timeline. With the timeline focused, ← and → seek by time.

![The two disabled buttons flank Abspielen. The timeline has no marks and shows a jump to 1:29.](screenshots/player/no-sections.jpg)

### Replay the story

Play to the end or press End on the timeline. The last picture stays on screen. Press “Nochmal” to start playing from zero.

![At 2:58, Nochmal replaces Abspielen between Zurück and Vor](screenshots/player/end.jpg)

## Small screens and zoom

At 640 × 400, the space left at 200% zoom in a 1280 × 800 window, “Startseite” moves next to the titles. The whole picture and all seven controls fit without scrolling.

![Player after the first jump at 200% zoom](screenshots/player/zoom.jpg)

Give the story and a chapter long titles in the editor. At 640 pixels wide, each title gets its own line and ends in an ellipsis if it doesn't fit.

![The story and chapter titles stack above the picture to the left of Startseite](screenshots/player/titles.jpg)

With the long titles, choose “Vollbild” at the beginning of the story and press Shift+→ on the timeline. The preview fits above the controls.

![Fullscreen with a keyboard preview and all controls visible](screenshots/player/narrow.jpg)

## Loading and recovery

### Waiting for the first frame

Delay the MP4 request before opening the player. The loading message appears where the picture will be. The controls keep their places.

![Deine Geschichte wird geladen … appears in the center of the video area above the disabled playback controls](screenshots/player/loading.jpg)

### Buffering during playback

Interrupt delivery during playback. After one second a spinner appears in the upper right. The last frame stays visible, and playback continues when the next bytes arrive.

![Spinner at the upper right of the video while the picture stays on Ach! at 0:02](screenshots/player/buffering.jpg)

### Retry after an error

Block the MP4 request before opening the player. Unblock it and press “Nochmal versuchen” to reload the same story. Focus returns to “Abspielen”.

![Nochmal versuchen appears below the error message Die Geschichte konnte nicht geladen werden.](screenshots/player/error.jpg)

## Verification

The reading text is part of the picture. The example has no separate captions, transcript or audio description. A screen reader can read the chapter titles and controls, but it cannot read the speech bubbles.

I checked all 80 cue points against the video frames. The opening gets its own section. The remaining 79 jumps show the new speech bubble while paused. The Chrome test steps through all of them with “Vor”, including the jump at 133.17 seconds that Chrome reports two microseconds early.

I also stepped through the story in WebKit 27.2. In Chrome and WebKit, I checked click-to-pause, chapter jumps in fullscreen and a keyboard preview immediately after a jump. At 640 × 400, the video fits its frame in both browsers, with the controls still visible.

On the local build, desktop Safari 27.0.1 opened the example paused with sound on. I checked “Vor” at 2.37 seconds and the chapter headings at 33, 66.54, 102.40 and 137.54 seconds. Muted playback advanced at 0.75× with pitch preservation enabled. Reopening kept the speed and mute setting and returned to zero.

With VoiceOver in Safari 27.0.1, a blocked video's error was read out by itself after a reload. One press of Tab led to “Nochmal versuchen”. After the retry the story loaded and the focus moved to “Abspielen”. The [results](https://github.com/krachtstefan/onilo-boardstory-player/issues/9#issuecomment-8116124597) are on #9.

The local server and the Vercel preview returned `206 Partial Content` and `video/mp4` for a byte range. On the preview in Chrome, “Vor” landed on 2.37 seconds, a click on the last chapter mark landed on 137.54, and playback continued from there.
