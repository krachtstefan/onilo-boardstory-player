# Scope of the three-day prototype

The [assignment](assignment.pdf) is the baseline. Use the [roadmap](../README.md) to track delivery. These are intended behaviors; record any gaps found in the final review separately from deliberate exclusions.

## Scope confirmed by Onilo

- **Storage:** Onilo requested a browser-only prototype. Use one browser profile on one device for the entire workflow. Teachers will need access later from another device in a future product. Cross-device access is outside this assignment.
- **Example material:** Onilo approved the use of any SDG Boardstory for this prototype. The original mockups used [SDG 13: Maßnahmen zum Klimaschutz](https://digital-esd.eu/de/lehrmaterialien/SDG13). This permission applies to the prototype and grants no general reuse rights to others.

## Example story

[Issue #6](https://github.com/krachtstefan/onilo-boardstory-player/issues/6) replaces SDG 13 throughout the app with [Der Mond macht Pause](../public/assets/der-mond-macht-pause.mp4). The maintainer made the video with AI as a separate experiment. Count integration and verification toward the assignment budget and exclude video creation.

The [80 sections](../src/assets/mond-chapters.json) include the opening scene at zero and the first speech bubble at 2.37 seconds. Each new [reading screen](../GLOSSARY.md#language) starts a section so a child can replay a whole speech bubble even if it contains two sentences. Five sections have titles and start chapters. Teachers can choose different boundaries in the editor.

## Required workflow

1. **Prepare.** In `/editor`, choose a local video or the example. Explain: "Für die Leseübung muss der Lesetext bereits im Video sichtbar sein." Allow general playback without text. Preview, add, optionally name, move, visit and remove cue points, or import them from a JSON file. Keep any number of uploaded videos next to the example. The story last opened in the editor is the active one. Retain the media referenced by earlier submissions.
2. **Watch.** `/player` opens the active story paused at zero. Remember speed, volume and mute for the browser tab’s session across story changes. Provide play/pause, elapsed and total time, a clickable timeline, “Zurück” and “Vor”, volume and mute. Both buttons jump to section starts. Show the current chapter title, or “Abschnitt 3 von 24” before the first title. With no sections, show only the story title.
3. **Record.** Students choose “Normal” (1×, default) or “Langsamer” (0,75×) while listening. Recording keeps that speed until Stop. Students can review and explicitly submit a take. Teachers see the chosen speed under `/recordings`. Both hear the student's natural voice alongside the video at the chosen speed.
4. **Assess.** List all submissions in this browser profile. Teachers can select one of three qualitative levels and add an optional internal note. Distinguish unassessed entries and allow editing. No school grades or feedback delivery to children.

## Planned additions

- `/` offers immediate access to the player plus links to the two teacher tasks.
- **Zuhören, Selbst lesen, Anhören.** Let children review one private attempt, retry or discard it. Ask for an animal and a name at submission, both required. Remember them for this session and ask “Bist du Leni?” before the next submission, so another child can answer no.
- Replay the student's voice alongside the corresponding muted video passage. Keep every explicit submission independent, even when two cover the same passage. Never collect discarded takes or practice counts.

An assessment describes a selected performance. Teachers cannot infer how much practice or help it took, or how the child would read an unfamiliar passage. A formal diagnostic workflow would need input from educators.

## Limits and priorities

Target desktop Chrome and Safari in German. The shared browser demonstrates both roles. Anyone with access to that profile can open the teacher view. Use demonstration data only. Browser storage can be cleared or evicted.

**Only if time remains:** practising a single section with automatic stopping or a countdown. Preserve the meaning and position of “Zurück” and “Vor”.

**Deferred beyond the assignment:** offline startup, service workers, asset precaching, background sync, accounts, folders, search or sharing for stories, mobile and tablet layouts, further languages, separate narration and timed text tracks. An uploaded video with a mixed soundtrack only allows changing the entire soundtrack. Text embedded in the image cannot be hidden.
