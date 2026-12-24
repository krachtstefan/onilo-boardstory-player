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

- Check size and allowed type before playback, then probe decoding and duration. Reject malformed or unsupported media without replacing the active story. Treat names and notes as text. Choose and document limits against real desktop test files.
- Store story metadata, ordered cue points and a media reference. An unedited video has no sections. The first distinct interior cue point divides it into two sections with an implicit start at zero. Reject duplicate or out-of-range points. Removing the last interior point removes the section list. Label untitled sections by position.
- Store submissions with an ID, story reference, student identity at submission, creation time, start and end positions in story time, playback speed, audio reference, recorded format and optional assessment. Keep the passage label stable if sections change later.
- Keep media blobs in a separate store keyed by ID. Load only the requested media and revoke object URLs when replaced or released. Preserve each referenced story when the active story changes. Delete unreferenced media transactionally.

## Recording lifecycle

Students choose 1× by default or 0.75× while listening. Capture the effective speed with each attempt, lock it during recording and reuse it on retry. Section boundaries stay in story time. The recording timer and review timeline show real elapsed time. For a passage from 60 to 90 seconds at 0.75×, review lasts 40 seconds. Seeking to 20 seconds in the recording moves the video to 75 seconds (`start + elapsed × speed`). The microphone track always plays at 1×. Apply the saved video speed in both student and teacher review, even if the current player setting has changed.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Requesting: Start
    Requesting --> Idle: Denied or cancelled
    Requesting --> Recording: Microphone and playback ready
    Recording --> Finalizing: Stop or video ends
    Recording --> Idle: Interrupted or discarded
    Finalizing --> Reviewing: Audio ready
    Finalizing --> Idle: Capture failed
    Reviewing --> Idle: Discard
    Reviewing --> Requesting: Retry passage
    Reviewing --> Saving: Submit
    Saving --> Reviewing: Write failed
    Saving --> Idle: Commit succeeded
```

1. Request permission only on user action in a secure context. Choose a supported recording format at runtime. Start from the chosen video position. Mute the original soundtrack by default, allow volume changes and suggest headphones.
2. Keep the passage continuous. Block ordinary pause, seeking and section jumps during capture, including shortcuts and media keys. Keep Stop available. For sustained buffering or device loss, stop safely and explain how to retry. Warn before leaving an unsaved attempt.
3. Capture the ending video position and wait for the final audio data. Stop microphone tracks and restore prior volume and mute settings on every exit. Release temporary media when the attempt ends. Retry from the original start.
4. During review, seek to the saved start, wait for readiness and play the microphone track with muted video. Stop both at the passage boundary. Check alignment on real hardware. Use the same playback behavior for the teacher.
5. Commit the submission and audio together. On quota or write failure, retain the attempt for retry and never report success. Offer deliberate deletion of saved data. Avoid persisting practice attempts.

For passage labels, compare timestamps with a small, tested tolerance. Prefer **Ganze Geschichte**, then a single section such as **Abschnitt 3** with its optional title, then a range such as **Abschnitte 2–4**. Use elapsed timestamps for any other passage.
