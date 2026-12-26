# Listening in `/player`

Open the [starting page](screenshots/player/home.jpg) and press “Geschichte ansehen”. The player opens paused at zero. Press “Vor” once to reach “Ach!” at 2.37 seconds. “Vorlesen und aufnehmen” stays in place for #7 and does nothing yet.

![The player after the first jump in Der Mond macht Pause](screenshots/player/listening.jpg)

## Controls

| How to reach the state | What changes |
| --- | --- |
| Open “Mehr” and choose “Langsamer”. The radio buttons also work with the arrow keys. Escape returns focus to “Mehr”. | ![Volume and playback speed at 0.75×](screenshots/player/settings.jpg) |
| Focus the timeline near 0:31 and press Shift+→. Enter jumps to the previewed section. Escape cancels. | ![Preview of section 16 with its start and chapter title](screenshots/player/preview.jpg) |
| Block the preview video's request while the story is loaded. | ![The time, section and chapter remain visible without the thumbnail](screenshots/player/no-thumbnail.jpg) |
| Upload a video in the editor and open it without adding sections. The timeline still seeks freely. | ![Both jump keys are disabled](screenshots/player/no-sections.jpg) |
| Play to the end or press End on the timeline. “Nochmal” plays from zero. | ![The replay key replaces play](screenshots/player/end.jpg) |
| Give the story and a chapter long titles in the editor. Narrow the window to 640 pixels. | ![Stacked titles with ellipses](screenshots/player/titles.jpg) |

At 640 × 400, the space left at 200% zoom in a 1280 × 800 window, choose “Vollbild” and press Shift+→ on the timeline.

![Fullscreen with a keyboard preview and all controls visible](screenshots/player/narrow.jpg)

## Loading and recovery

Delay the MP4 request before opening the player. The controls keep their places.

![Loading message](screenshots/player/loading.jpg)

Interrupt delivery during playback. After one second the indicator appears over the last frame. Playback continues when the next bytes arrive.

![Buffering indicator at the top right of the video](screenshots/player/buffering.jpg)

Block the MP4 request before opening the player. Unblock it and press “Nochmal versuchen” to reload the same story. Focus returns to “Abspielen”.

![Playback error and retry button](screenshots/player/error.jpg)

## Verification

I checked all 80 cue points against the video frames and stepped through the example with “Vor” in desktop Chrome. The opening gets its own section. The remaining 79 jumps show the new speech bubble while paused.

On the local build, desktop Safari 27.0.1 opened the example paused with sound on. I checked “Vor” at 2.37 seconds and the chapter headings at 33, 66.54, 102.40 and 137.54 seconds. Muted playback advanced at 0.75× with pitch preservation enabled. Reopening kept the speed and mute setting and returned to zero.

The local server returned `206 Partial Content` and `video/mp4` for a byte range. The Vercel preview still needs this check and a seek test after the branch is pushed.
