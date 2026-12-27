# Browser architecture

On a direct visit, serve the SPA shell for each application route. Preserve static asset requests. TanStack Router loads the matched view on the client. Verify deep links and refreshes on Vercel, then check a cold `/player` visit for editor-only JavaScript.

```mermaid
flowchart TD
    Editor["Editor"] -->|Prepared video and cue points| Data["Async storage operations"]
    Data -->|Active story or example| Player["Vidstack player"]
    Mic["Microphone"] --> Recorder["MediaRecorder"]
    Player -->|Playback position| Attempt["Recording reducer and effects"]
    Recorder -->|Audio| Attempt
    Attempt -->|Submit| Data
    Dashboard["Teacher dashboard"] <-->|Review and assess| Data
    Data <--> DB[("Dexie / IndexedDB")]
```

Vidstack owns playback state. React owns local interactions and the current student's session identity. A reducer controls recording transitions; effects own device access and cleanup. Dexie queries update the dashboard. Introduce storage with each feature. See the [persistence decision](adr/0001-local-first-persistence.md).

## Preparing and storing a story

- Check size and allowed type before playback, then probe decoding and duration. Accept MP4 files up to 500 MB. Reject malformed or unsupported media without replacing the active story. Treat names and notes as text.
- Store story metadata, ordered cue points and a media reference. An unedited video has no sections. The first distinct interior cue point divides it into two sections with an implicit start at zero. Keep starts at least 0.5 seconds apart and inside the video. A corrected time has to stay between its neighbors, so the order never changes while editing. Removing the last interior point removes the section list. Label untitled sections by position.
- Import sections from a JSON array of `start` in seconds and an optional `title`. Sort the entries and add a start at zero if it's missing. Reject the whole file with one message if anything else is wrong.
- Save each valid change immediately. The player reads the active story when it opens, so an edit in another tab doesn't interrupt a child. For the example, store the title and the sections only once a teacher has changed them, and keep streaming its video. An example without sections stays empty.
- Resetting the example clears both overrides and writes a new reset ID in the same transaction. Each editor starts fresh fields when the ID changes. A write from an older field checks the ID in its transaction and leaves the originals alone. Existing settings have no ID until the first reset.
- Store submissions with an ID, story reference, story title, the student's animal and name, creation time, start and end positions in story time, playback speed, audio reference, recorded format, loudness levels for the timeline and optional assessment. Store the finished passage label too, so it stays the same if sections change later. Playback only uses the times.
- Keep media blobs in separate stores keyed by ID. Load only the requested media and revoke object URLs when replaced or released. Switching the active story deletes nothing. Deleting a story removes it from the list with its sections and still, and makes the example active if needed. Keep the uploaded video while a submission refers to it. If the active story can't be loaded, the starting page and the player fall back to the example.
- `/recordings` reads only the submissions, never a voice or a video, and updates when another tab changes them. `?submission=<id>` names the open one. Opening it loads its voice and its video separately, so the voice still plays if the video is gone. Without a voice nothing can be assessed.
- Store an assessment only if its submission still exists. Delete a submission and its voice in one transaction. An uploaded video goes with its last submission once its story has left the library.

## Recording lifecycle

Students choose 1× by default or 0.75× while listening. Capture the effective speed with each attempt, lock it during recording and reuse it on retry. Section boundaries stay in story time. The recording timer and review timeline show real elapsed time. For a passage from 60 to 90 seconds at 0.75×, review lasts 40 seconds. Seeking to 20 seconds in the recording moves the video to 75 seconds (`start + elapsed × speed`). The microphone track always plays at 1×. Apply the saved video speed in both student and teacher review, even if the current player setting has changed.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Requesting: Start
    Requesting --> Idle: First take fails or is cancelled
    Requesting --> Reviewing: Retry fails or is cancelled
    Requesting --> Recording: Microphone and playback ready
    Recording --> Finalizing: Stop, video ends or interruption
    Finalizing --> Reviewing: Audio ready
    Finalizing --> Idle: First take fails or is under one second
    Finalizing --> Reviewing: Failed or short retry, previous take
    Reviewing --> Idle: Discard
    Reviewing --> Requesting: Retry passage
    Reviewing --> Saving: Submit
    Saving --> Reviewing: Write failed
    Saving --> Idle: Commit succeeded
```

1. Request permission only on user action in a secure context. If the browser is going to ask, explain that first and request the microphone on “Weiter”. Give the student as long as needed to answer. Once the microphone opens, allow five seconds in total for warm-up, seeking to the chosen position and starting playback and recording. Wait for sound, then count down from three before playing the story. The countdown doesn't use up the five seconds. If the microphone sends nothing in five seconds, report it as busy. Otherwise, stay in `Requesting` until the recorder has started and the picture moves. Buffering never extends the deadline. On timeout, release the microphone and report a failed start. Choose a supported recording format at runtime. Mute the original soundtrack by default and allow volume changes. Suggest headphones the first time a student turns the sound on during a take.
   If the story is more than 0.1 seconds of reading time ahead when the recorder starts, or more than 0.3 seconds when its first sound arrives, discard that start and rewind once. The retry uses the remaining startup time and doesn't repeat the countdown. It may be 0.3 seconds late, so a slow computer can still record. If it is later than that, fail the start.
2. Keep the passage continuous. Block ordinary pause, seeking and section jumps during capture, including shortcuts and media keys. Keep Stop available. While the video buffers, pause the audio too. Watch the video's position for that, because Chrome can report a video as playing while it stands still. After five seconds of buffering, on device loss, when the browser pauses the video or when the student switches tabs, end the take, keep what was recorded and say why it ended. If the microphone sends no signal for five seconds, say so in the recording status. Ask before leaving an unsaved attempt: TanStack Router's `useBlocker` opens our dialog for navigation inside the app and turns on the browser's warning for a reload or a closed tab.
3. Capture the ending video position and wait for the final audio data. Stop microphone tracks and restore prior volume and mute settings on every exit. Release temporary media when the attempt ends. Retry from the original start. Keep the previous take until the new one is at least one second long.
4. During review, seek to the saved start, wait for readiness and play the microphone track with muted video. Never seek the voice for a small difference: Chrome starts sound about 0.2 seconds late on a wireless headset, and again after every seek. Play the silent video 20% slower or faster until both are together. Only seek the voice when it is more than half a second off. Volume and “Ton aus” control the student's voice here. Stop both at the passage boundary. Check alignment on real hardware. Use the same playback behavior for the teacher.
5. Commit the submission and audio together. If another tab already deleted the uploaded video, restore it from the open player's Blob in the same transaction. Leave the story off the list. The example uses its shipped video. On quota or write failure, retain the attempt for retry and never report success. Offer deliberate deletion of saved data. Avoid persisting practice attempts.

For passage labels, a start or end counts as on a cue point, or on the start or end of the story, if it is at most 0.5 seconds away. The nearest one wins. Prefer **Ganze Geschichte**, then a single section such as **Abschnitt 3** with its optional title, then a range such as **Abschnitte 2–4**. Use elapsed timestamps for any other passage.
