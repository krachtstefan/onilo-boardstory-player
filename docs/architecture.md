# Architecture

The app runs entirely in the browser. There is no server for data and no login. Vercel only delivers the files. Videos, sections, recordings and assessments stay in the browser that created them, in IndexedDB ([why](adr/0001-local-first-persistence.md)).

```mermaid
flowchart TD
    Editor["Editor<br/>/editor"] -->|Video and sections| Data["Storage modules"]
    Data -->|Active story or example| Player["Player<br/>/player"]
    Mic["Microphone"] --> Recorder["MediaRecorder"]
    Player -->|Playback position| Attempt["Recording and submitting"]
    Recorder -->|Audio| Attempt
    Attempt -->|Submission| Data
    Data <-->|Submissions and assessments| Dashboard["Teacher's list<br/>/recordings"]
    Data <--> DB[("IndexedDB")]
```

## Who owns what

- **Routes.** Every address gets the same HTML file, and TanStack Router then loads the code for that page. A first visit to `/player` doesn't load the editor's form packages. A test checks that.
- **Playback.** Vidstack owns the playback state. The controls are our own ([why](adr/0002-own-controls-on-vidstack.md)).
- **Recording.** One reducer, [`attempt.ts`](../src/player/attempt.ts), decides every step. [`take.ts`](../src/player/take.ts) runs the microphone and the recorder and tells the reducer what happened.
- **Storage.** [`story-library.ts`](../src/story-library.ts) and [`submission-store.ts`](../src/submission-store.ts) are the only modules that read and write the database.
- **Text.** All German text is in [`de.ts`](../src/i18n/de.ts), except on the design system page.

## Storage

| Table | Content |
| --- | --- |
| `stories` | Title and sections of each uploaded story |
| `videos`, `stills` | The uploaded video and its picture for the starting page |
| `settings` | Which story is active, and the changes to the example |
| `submissions` | Child, story title, passage and its label, speed, loudness and assessment |
| `recordings` | The voice of each submission |

Videos and voices have their own tables, so a list never loads them. The editor and `/recordings` update by themselves when another tab changes something.

### When browsers delete data

Keep the original video files. Clearing the site's data deletes uploaded stories, submissions and changes to the example. Three more cases are possible:

- **Full disk.** The browser can delete the data to make room. After the first upload, the app asks the browser to keep it, but the browser may refuse. Without an upload, the app doesn't ask yet ([#44](https://github.com/krachtstefan/onilo-boardstory-player/issues/44)).
- **Seven days in Safari.** Safari [deletes a site's data](https://webkit.org/tracking-prevention/#7-day-cap-on-all-script-writeable-storage) after seven days of browser use without a click or key press on the site.
- **Private windows.** Safari refuses to store videos and recordings. Chrome deletes them when the last private window closes.

### Stories

- **Upload.** The editor accepts MP4 files of up to 500 MB. It checks the file and lets the browser decode a picture from the video. If one check fails, nothing is stored and the open story stays open.
- **Sections.** A story has no sections until a teacher adds the first one. That makes two, because the first section always starts at zero. If a removal leaves only that first one, the list is empty again. Edits apply to the stored sections, so two open tabs can't overwrite each other.
- **Import.** A file replaces all sections or changes nothing. Its entries can be in any order, and a missing start at zero is added.
- **Active story.** The story last opened in the editor is the one children see. The player reads it once when it opens, so a change in another tab doesn't interrupt a child. If the story can't be loaded, the example opens.
- **Example.** Its video comes with the app. Only a changed title or changed sections are stored, and a reset removes them. A reset also gets a new ID, so an older edit from another tab can't bring the old text back.

### Submissions

- **Saving.** A submission and its voice are saved together or not at all. If saving fails, the player keeps the recording.
- **What it keeps.** It has its own copy of the title and the passage label, and its video stays available ([why](adr/0005-submissions-keep-their-context.md)).
- **Opening.** `/recordings?submission=<id>` opens one submission. Voice and video load separately. Without the video, a teacher can still listen and assess. Without the voice, the assessment is locked.
- **Deleting.** The submission, its voice and its assessment go together. An uploaded video goes too if its story is no longer in the list and no other submission needs it.

### Passage labels

A passage can start and end anywhere. For its label, each end is matched to the nearest section start, or to the start or end of the story, if that is at most 0.5 seconds away. The first name that fits is used:

1. “Ganze Geschichte”
2. One section, such as “Abschnitt 3” or “Abschnitt 16: Licht aus!”
3. Several sections, such as “Abschnitte 2–4”
4. If one end has no match, the times, such as “0:33–0:41”

## Recording lifecycle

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

A passage is stored in story time, together with the speed. During a recording, the timeline shows the position in the story, and the timer shows how long the child has been reading. In review, the timeline counts the time of the recording from zero. Reading from 1:00 to 1:30 at 0.75× takes 40 seconds, and 20 seconds into the recording the story is at 1:15 (`start + elapsed × speed`).

### Starting

1. If the browser is going to ask for the microphone, the player explains that first. The child has as long as needed to answer.
2. Once the microphone is open, everything has to be ready within five seconds. The player waits for sound and moves the story to its start. If the microphone sends nothing, it counts as busy.
3. A countdown runs from three. It doesn't count towards the five seconds.
4. Story and recorder start together. “Du nimmst auf” appears only once both run.
5. If the story is already too far ahead by then, the first words would be missing. The player goes back and tries once more. The limit is 0.1 seconds when the recorder starts and 0.3 seconds when its first sound arrives. The second try may be 0.3 seconds late.

### While recording

- The player blocks pause, jumps and changes of speed, also from shortcuts and media keys. Stop always works.
- The story's own sound is off at first, so it doesn't end up in the recording.
- While the video loads, the recorder pauses too. [`take.ts`](../src/player/take.ts) watches the position of the video for that, because Chrome can report a video as playing while it stands still.
- Five seconds of loading, a lost microphone, a pause by the browser or another tab end the recording. What was recorded so far is kept, and a message says why it ended.
- Five seconds without any signal from the microphone show “Ich höre dich nicht”.

### After recording

- Every way out turns the microphone off and restores the volume.
- A recording under one second is dropped. After “Nochmal”, the previous recording stays until the new one is long enough.
- In review, the voice plays next to the silent video. The picture follows the voice ([why](adr/0004-voice-separate-from-video.md)). The teacher's player works the same way.
- A recording that isn't submitted is only kept in memory. Before it would be lost, the player asks. For a reload or a closed tab, the browser shows its own warning.
