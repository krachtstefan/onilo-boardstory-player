# Onilo Boardstory Player

An app for reading practice in primary school: children watch a Boardstory and record themselves reading it aloud, and teachers listen and assess.

**[Try it: boardstory.stefan.wtf](https://boardstory.stefan.wtf)**

Use Chrome or Safari on a computer. Everything you record or upload stays in your browser.

![The player shows the moon above a village and the speech bubble Ach! Below are the timeline and large keys for Zurück, Abspielen, Vor and Vorlesen und aufnehmen](docs/screenshots/player/listening.jpg)

This is my answer to Onilo's [technical assignment](docs/assignment.pdf).

## Three-minute tour

### 1. Watch

1. Open the [app](https://boardstory.stefan.wtf) and press “Geschichte ansehen”.
2. Press “Vor”. The first speech bubble appears.
3. Press “Abspielen” to watch and “Pause” to stop.
4. The timeline shows the current time on the left and the length of the story on the right. Click it to jump.
5. “Ton aus” mutes the story. The volume is under “Mehr”.

[More about listening](docs/listening.md)

### 2. Record

1. Press “Vorlesen und aufnehmen”. The first time, press “Weiter” and allow the microphone.
2. After 3, 2, 1, read the text aloud for a few seconds. The story plays without sound.
3. Press “Aufnahme stoppen”, then “Aufnahme anhören” to hear yourself.
4. Press “Abgeben”, choose an animal, type an invented name and press “Abgeben” again.

<img src="docs/screenshots/recording/recording.jpg" width="640" alt="While recording, the voice level and the time replace the playback keys, next to a red stop button">

[More about recording](docs/recording.md)

### 3. Assess

1. Press “Startseite”, then “Aufnahmen”.
2. Press “Öffnen”, then “Abspielen”. You hear your voice with the silent story.
3. Choose “Noch üben”, “Gut” or “Sehr gut” and press “Bewertung speichern”.

<img src="docs/screenshots/assessment/assessed.jpg" width="640" alt="A reading by Leni: the player on the left, the level Gut and a note on the right">

[More about assessing](docs/assessment.md)

### 4. Prepare

1. Press “Boardstory vorbereiten” in the menu.
2. Press “Video hochladen” and choose an MP4 file. If you don't have one, [download the example](https://github.com/krachtstefan/onilo-boardstory-player/raw/refs/heads/main/public/assets/der-mond-macht-pause.mp4) first.
3. Play the video and press “Neuer Abschnitt” where new text appears.
4. Press “Im Player ansehen”. Children now see this story. To get the example back, choose it in the list at the top of the editor.

<img src="docs/screenshots/editor/sections.jpg" width="640" alt="The editor with a video on the left and its five sections on the right">

[More about the editor](docs/editor.md)

## Where to find what you asked for

| Criterion | Answer |
| --- | --- |
| Funktionalität (features) | [Tour](#three-minute-tour), [volume and mute](docs/listening.md#adjust-volume-and-speed), [limits](#limits) |
| Clean Code | [Who owns what](docs/architecture.md#who-owns-what), [automatic checks](#guardrails-for-agents-and-people) |
| Testing / Unit-Tests | [Setup and tests](#setup-and-tests) |
| Dokumentation (README) | This page and its [guides](#more-documentation) |
| Git-Nutzung (use of Git) | Each [pull request](https://github.com/krachtstefan/onilo-boardstory-player/pulls?q=is%3Apr+is%3Amerged) became one [commit](https://github.com/krachtstefan/onilo-boardstory-player/commits/main) and says how it was checked |
| Aufwandsschätzung (estimate) | [Estimate and actual hours](#estimate-and-actual-hours) |
| Architektur & Diagramm | [Architecture](#architecture), with links to the diagrams from before the implementation |
| Performance | [Performance](#performance) |
| IT-Security | [Security](#security) |
| Design-Umsetzung (design) | [Design](#design) and [Accessibility](#accessibility) |

## Architecture

The app runs in the browser. There is no server for data.

```mermaid
flowchart LR
    Editor["Editor<br/>/editor"] -->|Video and sections| DB[("Database in<br/>the browser")]
    DB -->|Story| Player["Player<br/>/player"]
    Mic["Microphone"] -->|Voice| Player
    Player -->|Submitted reading| DB
    DB <-->|Readings and assessments| List["Teacher's list<br/>/recordings"]
```

[Architecture](docs/architecture.md) explains the storage and the steps of a recording. I committed the plan before any app code: [the estimate and a first diagram](https://github.com/krachtstefan/onilo-boardstory-player/blob/b455267c028808d84c6683666d94cb3745fae033/README.md), and [diagrams of the storage and the recording](https://github.com/krachtstefan/onilo-boardstory-player/blob/b455267c028808d84c6683666d94cb3745fae033/docs/architecture.md).

## Tech choices

**Frontend framework: React.** Onilo's current player and editor [use React](docs/reference/Onilo%20Techstack.jpeg), so I chose it too. The code is in strict TypeScript.

**Video format: MP4 with H.264 and AAC.** It plays in Chrome and Safari without conversion or a streaming library. The quality doesn't adapt to slow connections. That would need HLS.

**State management: no global store.** Vidstack holds the playback, a React reducer holds the steps of a recording, and Dexie holds the saved data. That leaves nothing for a global store. The reducer lists every step in one place, so interruptions and failed attempts are easy to test.

**Recording: the browser's MediaRecorder.** It records the voice without a server or another library. Only the voice is stored, not a copy of the video ([decision](docs/adr/0004-voice-separate-from-video.md)).

**Styling: Tailwind CSS and shadcn/ui.** Tailwind keeps Onilo's colors and our sizes in [one place](src/styles.css). The shadcn/ui components can be changed freely, which the large keys needed.

**Player: Vidstack.** Onilo recommended Vidstack, and I didn't question that. It is a good fit for this player: it handles playback state and accessible sliders, and leaves the design to me. Only in the final review did I notice that it has been in security-only maintenance since October 2026. That was too late to switch safely. For a real product I'd move to its successor, Video.js 10. A rough check found no missing feature that would stop this. The recording lock, the timeline and the keyboard handling would need rebuilding. Most tests check what users see rather than Vidstack itself, so I think a strong coding model could do most of the work. Safari, real microphones, VoiceOver and media keys would still need checks by hand. More in [What we learned about Vidstack](docs/vidstack.md).

**Routing and build: TanStack Start.** I chose Start mainly for convenience: routing, code splitting and the static build come in one setup. It would also let us render the starting page on a server later. Today the app needs no server, and TanStack Router alone would be enough.

**Storage: IndexedDB with Dexie.** Onilo asked for a browser-only prototype. A child can submit a reading even when the Wi-Fi drops. Dexie loads a list without its videos and voices ([decision](docs/adr/0001-local-first-persistence.md)).

**Forms and validation: TanStack Form and Zod.** The editor saves each title and time on its own. TanStack Form keeps invalid text together with its error. Zod checks fields and imported files.

**Texts: i18next.** The German texts of the children's and teachers' pages are in [one file](src/i18n/de.ts), and a misspelled key fails the type check.

**Tooling: pnpm, Vite+, Oxlint, Oxfmt and Knip.** Vite+ runs the development server, the build, the tests and most [checks](#guardrails-for-agents-and-people) with one tool. Pinned versions make every setup the same.

## “Vor” and “Zurück”

Both keys jump to the start of a section, not by a fixed number of seconds. Teachers start a section where new text appears. So a child can repeat a speech bubble with one press and doesn't have to search for it.

From three seconds into a section, “Zurück” restarts it. Before that, it goes to the previous one. In a story without sections, both keys are disabled and the timeline still works ([decision](docs/adr/0003-jump-by-section.md)).

A section with a title starts a chapter, and a chapter can have many sections. Shift+← and Shift+→ jump by chapter ([all keys](docs/listening.md#controls)).

## Design

I compared [three directions](docs/design.md#three-directions-for-listening) and chose “Toy console”, because its big raised keys look fun to press. The video is the largest thing on the screen, with the controls below it. Teachers get a plainer layout that fits more. The colors come from Onilo's [color guide](docs/reference/Designgrundlagen_Onilo.pdf).

[Design](docs/design.md) explains the decisions. The [design system](https://boardstory.stefan.wtf/design) shows the shared components.

## Accessibility

Children between 6 and 10 read, see and move very differently, so accessibility was part of every ticket from the plan on.

- **Easy to hit.** Children's keys are at least 48 pixels in both directions, with an icon and a word.
- **Easy to see.** The contrast is measured, and color never carries meaning alone.
- **Without a mouse.** All controls work with the keyboard.
- **With a screen reader.** Controls have German names. The countdown, the recording and errors are announced.
- **Zoom and motion.** The app works at 200% zoom and respects the setting for reduced motion.

axe checks every page on every pull request. I also recorded and assessed a reading in Safari with VoiceOver. Open gaps: VoiceOver doesn't confirm that something was saved ([#28](https://github.com/krachtstefan/onilo-boardstory-player/issues/28)), the editor hasn't been tested with a screen reader ([#39](https://github.com/krachtstefan/onilo-boardstory-player/issues/39)), and the story text is part of the video ([#37](https://github.com/krachtstefan/onilo-boardstory-player/issues/37)). [More about accessibility](docs/accessibility.md)

## Setup and tests

Install [Node 24](https://nodejs.org), version 24.15 or newer. It comes with Corepack, which gets the right version of pnpm. If you use Volta, read [Node and pnpm](docs/development.md#node-and-pnpm) first.

```sh
corepack enable
git clone https://github.com/krachtstefan/onilo-boardstory-player.git
cd onilo-boardstory-player
pnpm install
pnpm dev          # http://localhost:3000
```

```sh
pnpm check        # Format, lint and types
pnpm knip         # Unused code and packages
pnpm test         # Vitest
pnpm build        # Files for the server, in dist/client
pnpm preview      # Show the build locally
pnpm test:a11y    # All Playwright tests, needs Chrome
```

Vitest covers sections, recording steps, storage and the editor. Playwright uses the built app in Chrome. [One test](e2e/classroom.spec.ts) follows a whole lesson: a teacher prepares a story, a child records and submits offline, and the teacher assesses the reading.

Every pull request gets a Vercel preview, built the same way as production. That makes it easy to check a change by hand on a live site before it is merged.

[More about tests and deployment](docs/development.md)

## Estimate and actual hours

I read the three days as 24 working hours. For scheduling reasons, I spread them over about a week, so that I could finish on time.

I wrote the estimate before any app code and haven't changed it since.

| Issue | Estimate (h) | Actual (h) |
| --- | ---: | ---: |
| [#1](https://github.com/krachtstefan/onilo-boardstory-player/issues/1) Plan the prototype before implementation | 1.5 | 1.5 |
| [#2](https://github.com/krachtstefan/onilo-boardstory-player/issues/2) Deploy a playable demo | 2.5 | 1 |
| [#3](https://github.com/krachtstefan/onilo-boardstory-player/issues/3) Choose a visual direction | 2 | 5 |
| [#4](https://github.com/krachtstefan/onilo-boardstory-player/issues/4) German starting page | 0.5 | 0.5 |
| [#5](https://github.com/krachtstefan/onilo-boardstory-player/issues/5) Prepare a Boardstory in the editor | 2.5 | 3 |
| [#6](https://github.com/krachtstefan/onilo-boardstory-player/issues/6) Watch a Boardstory and jump by section | 2.5 | 3 |
| [#7](https://github.com/krachtstefan/onilo-boardstory-player/issues/7) Record, review and submit a reading | 4 | 3.5 |
| [#8](https://github.com/krachtstefan/onilo-boardstory-player/issues/8) Listen to readings and assess them | 2 | 2 |
| [#9](https://github.com/krachtstefan/onilo-boardstory-player/issues/9) Verify the complete classroom workflow | 1.5 | 2 |
| [#10](https://github.com/krachtstefan/onilo-boardstory-player/issues/10) Final check before handing in the project | 2 | |
| Planned work | 21 | |
| Buffer | 3 | |
| **Total budget** | **24** | |

The design took much longer than planned, 5 hours instead of 2. The first deployment was faster, with 1 hour instead of 2.5.

## Security

- **Uploads.** The editor checks size, file extension and first bytes, and the browser has to decode a picture. Only then is the video stored.
- **Imported files.** Zod checks every entry. One mistake rejects the whole file.
- **Text.** Names, titles and notes are shown as text, never as HTML.
- **Recordings.** The microphone turns off after each one. Only a submitted recording is stored.
- **Headers.** [`vercel.json`](vercel.json) keeps the microphone to the app's own site and stops other sites from embedding the app.

There is no strict policy for scripts yet ([#40](https://github.com/krachtstefan/onilo-boardstory-player/issues/40)).

## Performance

- Each page loads only the code it needs. For example, opening the player doesn't download the code for the editor's forms. A test makes sure it stays that way.
- Lists load without videos and voices. These load when someone opens a story or a reading.
- The example video arrives in parts, so a jump doesn't load everything before it.
- Code, fonts and images are cached, so the next visit loads faster.

I uploaded a video of 15 minutes and 473 MB, jumped near its end and recorded there, in Chrome and Safari. When Safari replays a recording, voice and picture can be up to half a second apart. One replay may have been silent, but I couldn't repeat that ([#29](https://github.com/krachtstefan/onilo-boardstory-player/issues/29)).

## Limits

- **One browser.** Onilo confirmed a browser-only prototype. So children and teachers share one browser on one computer, and that browser [can delete the data](docs/architecture.md#when-browsers-delete-data).
- **No login.** Anyone with this browser profile can open the teacher's pages. Use demo data only.
- **One performance.** An assessment only describes one reading, not how much practice or help it took.
- **One soundtrack.** Voices and music are part of the video and can only be muted together.

I left out accounts, a phone layout and sharing stories on purpose.

## Next steps

**For children**

- [Let children practise one section at a time](https://github.com/krachtstefan/onilo-boardstory-player/issues/38)
- [Add subtitles and a text version of the stories](https://github.com/krachtstefan/onilo-boardstory-player/issues/37)
- [Make the app easy to use on phones and small screens](https://github.com/krachtstefan/onilo-boardstory-player/issues/33)
- [Show the playback speed without opening a menu](https://github.com/krachtstefan/onilo-boardstory-player/issues/31)
- [Explain why “Zurück” and “Vor” don't work in stories without sections](https://github.com/krachtstefan/onilo-boardstory-player/issues/32)

**For teachers**

- [Let teachers listen to recordings on another device](https://github.com/krachtstefan/onilo-boardstory-player/issues/36)
- [Let teachers choose the cover picture of an uploaded story](https://github.com/krachtstefan/onilo-boardstory-player/issues/34)

**Behind the scenes**

- [Replace the video player software before its support ends in 2028](https://github.com/krachtstefan/onilo-boardstory-player/issues/35)
- [Make the example story start faster and never get stuck](https://github.com/krachtstefan/onilo-boardstory-player/issues/45)
- [Keep voice and picture together when replaying a recording in Safari](https://github.com/krachtstefan/onilo-boardstory-player/issues/29)
- [Let the screen reader confirm that a recording or assessment was saved](https://github.com/krachtstefan/onilo-boardstory-player/issues/28)
- [Ask the browser to keep children's recordings when the disk is full](https://github.com/krachtstefan/onilo-boardstory-player/issues/44)
- [Finish testing with more headsets and a screen reader](https://github.com/krachtstefan/onilo-boardstory-player/issues/39)
- [Add stronger protection against malicious code](https://github.com/krachtstefan/onilo-boardstory-player/issues/40)
- [Make the automatic tests finish faster](https://github.com/krachtstefan/onilo-boardstory-player/issues/26)

Starting the app offline, folders for stories and more languages are ideas without an issue.

## How I used AI

I worked in [T3 Code](https://t3.codes) with Claude and GPT models, mostly with [Matt Pocock's skills](https://github.com/mattpocock/skills). Skills are written instructions for an AI agent. An agent interviewed me about the overall plan and again before each ticket. My answers became the acceptance criteria. I made the product and design decisions.

I often used GPT Astra for planning and review and Claude Opus for the code. For most tickets, the reviewer came from a different provider than the author. This adversarial review used a strict review skill from Cursor. Claude Opus wrote most of the code, and GPT models built [#6](https://github.com/krachtstefan/onilo-boardstory-player/issues/6) and [#21](https://github.com/krachtstefan/onilo-boardstory-player/issues/21). [Greptile](https://www.greptile.com) also reviewed every pull request. I tested by hand with real microphones, in Safari and with VoiceOver.

I didn't read every line. I read more at the start, and less as I came to trust the checks and reviews. That let me spend my time on decisions and on testing the app. The scope was ambitious for three days, and this is how I kept up.

| Step | Skill or tool | Result |
| --- | --- | --- |
| Plan | [grill-me](.agents/skills/grill-me) | Plan and tickets |
| Design concepts | [Paraframe](https://paraframe.app/) | [Three directions](docs/design.md#three-directions-for-listening) to compare |
| Prepare a ticket | [grill-with-docs](.agents/skills/grill-with-docs) | Acceptance criteria |
| Build | [implement](.agents/skills/implement), [implement-spec](.agents/skills/implement-spec), [tdd](.agents/skills/tdd) | Code and tests |
| Review | [code-review](.agents/skills/code-review) | Check against the ticket and our rules |
| Adversarial review | [thermo-nuclear-code-quality-review](.agents/skills/thermo-nuclear-code-quality-review) | Strict check of the code's structure |
| Pull request | [pr](.agents/skills/pr) | Description with evidence and risks |

## Guardrails for agents and people

Mistakes should show up without me looking for them.

| Check | What it does |
| --- | --- |
| Strict TypeScript | Finds wrong types and missing values |
| Oxlint, Oxfmt | Find likely bugs and keep the format the same |
| Knip | Finds unused files, code and packages |
| Vitest | Tests rules and components |
| Playwright | Tests whole tasks in Chrome |
| axe | Finds accessibility mistakes on every page |
| [AGENTS.md](AGENTS.md) | Tells agents where tests go and what makes a good one |

The rules on GitHub let nothing reach `main` without a pull request and passing checks. That includes my own changes. Automated checks don't prove accessibility.

## Side experiment

I made the example story *Der Mond macht Pause* for fun, outside the three days. It took about two and a half hours, mostly prompting and waiting. Claude wrote the script and drew every frame in Rust code with [fframes](https://github.com/dmtrKovalenko/fframes). Voices, music and sound effects come from ElevenLabs. Who may use it is under [Media rights](#media-rights).

## Media rights

| What | Rights |
| --- | --- |
| *Der Mond macht Pause*, with voices, music and sound effects | Made with a paid ElevenLabs Starter plan, no attribution needed. The [music](https://elevenlabs.io/music-terms) is only for individuals and not for film or TV, so Onilo would need different music to use the film themselves |
| Pictures of SDG 13 in the [design process](docs/screenshots/design-process.png) | [SDG 13: Maßnahmen zum Klimaschutz](https://digital-esd.eu/de/lehrmaterialien/SDG13), Onilo, illustration by Blue Carrot, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de). Onilo also allowed any SDG Boardstory as example material, for this prototype only |
| Font | [Nunito](https://github.com/googlefonts/nunito), SIL Open Font License 1.1 |
| Icons | [Lucide](https://lucide.dev), ISC License. Some of them come from Feather, MIT License ([both licenses](https://github.com/lucide-icons/lucide/blob/main/LICENSE)) |
| Logo | Belongs to Onilo |

## More documentation

- **Guides:** [listening](docs/listening.md), [recording](docs/recording.md), [assessing](docs/assessment.md), [editor](docs/editor.md)
- **Background:** [architecture](docs/architecture.md), [design](docs/design.md), [accessibility](docs/accessibility.md), [Vidstack](docs/vidstack.md), [development](docs/development.md)
- **Decisions:** [five short records](docs/adr)
- **Words we use:** [glossary](GLOSSARY.md)

`AGENTS.md`, `docs/agents` and `.agents` are instructions for AI agents and not needed to understand the app.
