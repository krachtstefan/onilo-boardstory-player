# Onilo Boardstory Player

A desktop prototype for reading practice in primary school. A teacher prepares a video and divides it into sections. A child listens, records a passage and chooses a take to submit. The teacher can replay that passage with the child's voice and assess it.

**Status: 27 December 2026.** In `/editor`, teachers upload videos, divide them into sections and choose the story that opens in the player. In `/player`, children [listen to that story](docs/listening.md) or the example, [record themselves reading a passage](docs/recording.md) and submit it. Recording works with AirPods in Chrome and Safari. A few [checks with a real microphone](docs/recording.md#verification) are still open. Submissions stay in this browser, where teachers [listen to them and assess them](docs/assessment.md) in `/recordings`. That works with real recordings in Chrome and Safari. `/design` shows the approved screen for listening and all shared components. The [design notes](docs/design.md) explain the choices.

## Roadmap and original estimate

Three eight-hour days. Estimates include feature tests, documentation and PR review. Keep the estimates fixed and record actual hours as work finishes. A blank cell means time hasn't been recorded.

| Issue | Outcome | Estimate (h) | Actual (h) |
| --- | --- | ---: | ---: |
| [1](https://github.com/krachtstefan/onilo-boardstory-player/issues/1) | Reviewable plan, estimate and diagrams before implementation | 1.5 | 1.5 |
| [2](https://github.com/krachtstefan/onilo-boardstory-player/issues/2) | Playable Vidstack demo on Vercel with CI and PR previews | 2.5 | 1 |
| [3](https://github.com/krachtstefan/onilo-boardstory-player/issues/3) | Player mockups and visual direction for children and teachers | 2 | 5 |
| [4](https://github.com/krachtstefan/onilo-boardstory-player/issues/4) | German starting page with shared controls and navigation | 0.5 | 0.5 |
| [5](https://github.com/krachtstefan/onilo-boardstory-player/issues/5) | Select a local video, add sections and reopen it | 2.5 | 3 |
| [6](https://github.com/krachtstefan/onilo-boardstory-player/issues/6) | Watch a story with accessible playback and section controls | 2.5 | 3 |
| [7](https://github.com/krachtstefan/onilo-boardstory-player/issues/7) | Record, replay and submit a passage | 4 | 3.5 |
| [8](https://github.com/krachtstefan/onilo-boardstory-player/issues/8) | Listen to submissions and save assessments | 2 | 2 |
| [9](https://github.com/krachtstefan/onilo-boardstory-player/issues/9) | Verified classroom workflow and regression tests | 1.5 | 2 |
| [10](https://github.com/krachtstefan/onilo-boardstory-player/issues/10) | Final review against every assignment criterion and submission preparation | 2 | |
| | Planned work | 21 | |
| | Buffer for overruns, especially media synchronization and deployment | 3 | |
| | **Total budget** | **24** | |

Day 1 covers deployment and design. Day 2 focuses on preparing, playing and recording a story. Day 3 covers assessment, integration and final verification. If time runs short, protect the complete workflow and report gaps in the [scope](docs/scope.md).

## How the prototype will work

```mermaid
flowchart LR
    Home["/"] --> Editor["/editor"]
    Home --> Player["/player"]
    Home --> Teacher["/recordings"]
    Editor -->|Prepared story| Player
    Player -->|Approved take| Store[(IndexedDB)]
    Store -->|Submissions| Teacher
    Teacher -->|Assessment| Store
```

Onilo requested a browser-only prototype. Use the same browser profile, device and site URL for recording and assessment. The [architecture](docs/architecture.md) covers storage, recording transitions and failure handling. See the [glossary](GLOSSARY.md) for what counts as a submission.

### Accessibility and design

I chose [Toy console](docs/design.md#three-directions-for-listening) because its big, raised keys look fun to press. That felt like a good fit for children aged 6 to 10. I refined the controls in [Paraframe](https://paraframe.app/), an AI design tool, and adapted the colors to Onilo’s palette. Teachers get a denser layout for comparing submissions.

Open the [design system](https://boardstory.stefan.wtf/design?screen=design-system) to see the controls and their states. On a PR preview or local build, use `/design?screen=design-system`. The [color and contrast tables](docs/design.md#tokens) and [accessibility checks](docs/accessibility.md) stay in the repo after the temporary route goes away.

### Technology choices

| Choice | Reason |
| --- | --- |
| React, strict TypeScript and TanStack Start in SPA mode | The player depends on browser media APIs. A shared HTML shell and route splitting let students open the player without fetching the editor UI. |
| Vidstack and browser-native video playback | Vidstack provides media state and accessible control primitives we can style. Start with MP4 containing H.264 video and AAC audio for desktop compatibility. Probe actual playback before accepting a file. |
| Authored cue points | “Zurück” and “Vor” jump to section starts. The example marks each new screen of reading text so a child can repeat it without hunting on the timeline. Teachers can also mark longer sections. Keep both buttons disabled without sections. The timeline supports free seeking outside recording. |
| MediaRecorder and a React reducer | Capture microphone audio locally. Explicit recording transitions make interrupted and failed attempts testable. Vidstack owns playback state. |
| Dexie and IndexedDB | Keep submitted audio and videos on the device. Query the dashboard separately from media bytes. [Decision and trade-offs](docs/adr/0001-local-first-persistence.md). |
| TanStack Form and Zod | The editor saves every title and time on its own, so each field is a small form. TanStack Form keeps text that can't be saved, together with its error. One Zod schema per field turns the text into a value or an error message, and another checks imported files, whose content could be anything. Both load only with `/editor`. A Playwright test fails if a first visit to `/player` fetches either. |
| Tailwind CSS, shadcn/ui with Base UI and Lucide | Shared tokens and customizable primitives let us size and label controls for children. Vidstack handles media-specific interactions. |
| i18next and react-i18next | One eagerly loaded German catalogue, [`src/i18n/de.ts`](src/i18n/de.ts), keeps visible copy and accessible names together. TypeScript knows its keys, so a misspelled one fails `pnpm check`. |
| Pinned pnpm, Vite+, Oxlint, Oxfmt and Knip | Reproducible installs and fast checks for formatting, accessibility, unused code and dependencies. Fall back to standalone Vite, Oxlint and Oxfmt if Vite+ blocks deployment for 30 minutes. |

### Section navigation

“Zurück” lets a child repeat the current screen with one press. Once three seconds of story time have elapsed in the section, it restarts that section. Before that point, it jumps to the previous section, or to the beginning of the story in the first section. The threshold uses the video timeline at both playback speeds.

“Vor” jumps to the next section. Disable “Zurück” at the beginning of the story and “Vor” in the last section. In stories without sections, both stay visible but disabled. During recording, the microphone level and the elapsed time take their place.

A section can have a title. The title stays above the video until the next titled section starts, so a longer chapter can contain several untitled sections.

← and → work like “Zurück” and “Vor”. In a story without sections, they seek by time on the timeline. Shift+← and Shift+→ jump between chapters. With the timeline focused, they preview adjacent sections instead. Enter jumps to the preview and Escape dismisses it. Click within four pixels of a mark to jump to that section. Drag to seek freely. “Mehr” offers volume and playback at 1× or 0.75×. Speed, volume and mute stay with the tab across reloads and story changes. Each visit starts paused at zero.

### Preparing a story

| Limit | Value |
| --- | --- |
| Video | MP4, up to 500 MB. The browser has to decode a picture from it. Sound is optional |
| Title of a Boardstory | 1 to 100 characters |
| Sections | At least 0.5 seconds apart, and at least 0.5 seconds before the end |
| Imported sections | JSON, up to 1 MB. The editor has a sample file to download |
| Name of a student | 1 to 40 characters |

**Uploaded videos, sections and submissions exist only in this browser, so keep the original files.** Clearing the site's data deletes everything, and the browser can do the same when the disk fills up. After the first upload the app asks the browser to keep the data, but it may refuse. Safari also [deletes a site's data](https://webkit.org/tracking-prevention/#7-day-cap-on-all-script-writeable-storage) after seven days of browser use without a click or key press on the site. In private windows, WebKit refuses to store videos and recordings, and Chrome deletes them when the window closes. If saving fails, the editor says so and keeps what was there before. The player keeps the recording open, so the child can try again.

## Development

Install [Volta](https://volta.sh) and set `VOLTA_FEATURE_PNPM=1` so it picks up the pinned Node 24.22.1 and pnpm 12.14.0 from `package.json`. Without Volta, use Node 24 and run `corepack enable` for the pinned pnpm. Then run:

```sh
pnpm install
pnpm dev          # http://localhost:3000
pnpm check        # Formatting, lint including jsx-a11y, and strict types
pnpm knip         # Unused files, exports and dependencies
pnpm test         # Vitest
pnpm build        # SPA shell and assets in dist/client
pnpm preview      # Serve the build locally through TanStack Start
pnpm test:a11y    # Build, then run all Playwright tests, including axe, in your installed Chrome
```

Production runs at [boardstory.stefan.wtf](https://boardstory.stefan.wtf), with the `*.vercel.app` alias as a fallback. Every PR gets a Vercel preview. Vercel serves `dist/client` and rewrites every path without a matching file to `_shell.html`, so deep links and refreshes work. Missing files under `/assets/` still return 404. It needs `ENABLE_EXPERIMENTAL_COREPACK=1` in the project's environment variables to install with the pinned pnpm 12; without it, Vercel picks pnpm 9 or 10 from the lockfile. Vercel reads only `engines.node`, so it uses its current Node 24 release, which can differ from CI's 24.22.1 in the patch version.

### Example story

The maintainer made [Der Mond macht Pause](public/assets/der-mond-macht-pause.mp4) with AI as a separate experiment. The assignment budget counts integration and verification and excludes video creation. The build serves the MP4 at `/assets/der-mond-macht-pause.mp4`. The first visit after upgrading clears edits to the previous example and keeps uploaded stories and the teacher's selection.

[The 80 cue points](src/assets/mond-chapters.json) include the opening at 0:00. The first “Vor” shows “Ach!” at 2.37 seconds. A new reading screen begins when new text replaces the previous text. Sentences in one speech bubble stay together. Added lines, highlighting and animation alone leave the screen unchanged. Five titles mark chapter starts. Teachers can choose other boundaries, remove all sections or restore the original title and sections.

To replace the starting page's cover with the same still:

```sh
ffmpeg -ss 1.5 -i public/assets/der-mond-macht-pause.mp4 -vf scale=1360:765 -frames:v 1 still.png
cwebp -q 82 -m 6 -sharp_yuv still.png -o src/assets/example-story.webp
```

## Verification and delivery

GitHub Actions checks the frozen install, formatting, lint, types, Knip, tests, build and accessibility. Playwright serves `dist/client` with the rewrite from `vercel.json` so local and CI tests exercise the same static shell as Vercel. It uses port 4173 and never reuses a running server. It runs axe on every page and the main states at four window sizes, and checks that the current page is still visible after holding up the next page for two seconds. Each page also has to load without uncaught errors, both from these files and from a dev server on port 4174, because React's development build can fail where the production build works. That server has its own Vite cache, so the tests can run next to `pnpm dev`. Add new pages to [`e2e/pages.ts`](e2e/pages.ts) and additional accessibility states to [`e2e/accessibility.spec.ts`](e2e/accessibility.spec.ts). Vitest covers section rules and imports. Testing Library and fake-indexeddb cover the editor and what it stores, including a full disk. In Playwright, a teacher uploads a small video, divides it, reloads the page and opens the story in `/player`. Vitest also covers passage labels, every step of a recording and what gets stored. It covers what `/recordings` lists, stores and deletes, too. [One Playwright test](e2e/classroom.spec.ts) follows an uploaded story through the whole classroom: a child records and submits offline, and the teacher later assesses the reading with the right picture while another story is active. Playwright records, listens, submits and assesses with a microphone made by the page, because Chrome's simulated one can't fall silent or be pulled out. [One test](e2e/chrome-microphone.spec.ts) uses Chrome's. It needs the computer's audio service, so it only runs on CI or with `CHROME_MICROPHONE=1`. [A few checks with a real microphone](docs/recording.md#verification) are still open.

Use focused PRs with automatic Greptile review, required CI, a Vercel preview and a squash merge to `main`. Verify the production deployment after merge. Each preview has its own browser storage and microphone permission.

AI assistants helped interpret the brief, compare storage and deployment options, and draft the plan. The developer owns the decisions and verifies the results. The final review will cover how AI contributed during implementation.

## Assignment and references

The assignment brief defines what to build. Onilo supplied its color guide and tech stack for orientation. The player will follow the Onilo color guide, and the supplied tech stack will inform the implementation choices.

- [Assignment brief](docs/assignment.pdf)
- [Onilo color guide](docs/reference/Designgrundlagen_Onilo.pdf)
- [Onilo tech stack](docs/reference/Onilo%20Techstack.jpeg)
