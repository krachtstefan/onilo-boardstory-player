# Scope of the three-day prototype

The [assignment](assignment.pdf) is the baseline. Use the [roadmap](../README.md) to track delivery. These are intended behaviors; record any gaps found in the final review separately from deliberate exclusions.

## Scope confirmed by Onilo

- **Storage:** Onilo requested a browser-only prototype. Use one browser profile on one device for the entire workflow. Teachers will need access later from another device in a future product. Cross-device access is outside this assignment.
- **Example material:** Onilo approved the use of any SDG Boardstory for this prototype. Start with the German version of [SDG 13: Maßnahmen zum Klimaschutz](https://digital-esd.eu/de/lehrmaterialien/SDG13) with visible text. Check readability and chapter boundaries before selecting the clip. Credit the creators and source alongside the example. This permission applies to the prototype and grants no general reuse rights to others.

## Required workflow

1. **Prepare.** In `/editor`, choose a local video or the example. Explain: "Für die Leseübung muss der Lesetext bereits im Video sichtbar sein." Allow general playback without text. Preview, add, optionally name, visit and remove cue points. Keep one active story and retain the media referenced by earlier submissions.
2. **Watch.** `/player` opens the active story or the example without requiring setup. Provide play/pause, elapsed and total time, a clickable timeline, Previous/Next, volume and mute. Use authored story boundaries for navigation so a child can repeat a meaningful passage.
3. **Record.** A student records microphone audio during playback and explicitly submits a take. The teacher can listen to it under `/recordings`.
4. **Assess.** List all submissions in this browser profile. Teachers can select one of three qualitative levels and add an optional internal note. Distinguish unassessed entries and allow editing. No school grades or feedback delivery to children.

## Planned additions

- `/` offers immediate access to the player plus links to the two teacher tasks. Use an example with curated chapters and readable text.
- **Zuhören, Selbst lesen, Anhören.** Let children review one private attempt, retry or discard it. Offer an avatar and optional nickname at submission. Remember the choice for this session and provide a clear way to change student.
- Replay the student's voice alongside the corresponding muted video passage. Keep every explicit submission independent, even when two cover the same passage. Never collect discarded takes or practice counts.

An assessment describes a selected performance. Teachers cannot infer how much practice or help it took, or how the child would read an unfamiliar passage. A formal diagnostic workflow would need input from educators.

## Limits and priorities

Target desktop Chrome and Safari in German. The shared browser demonstrates both roles. Anyone with access to that profile can open the teacher view. Use demonstration data only. Browser storage can be cleared or evicted.

**Only if time remains:** chapter practice with automatic stopping, a countdown, or separate ten-second jump controls. Preserve the meaning and position of Previous/Next.

**Deferred beyond the assignment:** offline startup, service workers, asset precaching, background sync, accounts, a story library, mobile and tablet layouts, further languages, separate narration and timed text tracks. An uploaded video with a mixed soundtrack only allows changing the entire soundtrack. Text embedded in the image cannot be hidden.
