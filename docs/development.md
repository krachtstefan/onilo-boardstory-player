# Development

The [README](../README.md#setup-and-tests) has the setup and the commands. This page explains how the tests run, how the app is deployed and how the example story was prepared.

## Node and pnpm

`package.json` pins both. The test tools need at least Node 24.15. [Volta](https://volta.sh) picks the right Node by itself, but leave `VOLTA_FEATURE_PNPM` off. With it, Volta 2.0.2 [can't start pnpm 12](https://github.com/volta-cli/volta/issues/2114). Install pnpm in another way instead, for example with Homebrew.

## Tests

Vitest tests are in a `__tests__` folder next to the code they test, with shared helpers in `src/test/`. Playwright tests and their helpers are in `e2e/`. [Accessibility](accessibility.md#checked-automatically) says what axe checks.

`pnpm test` runs the Vitest tests in `src/`. They run without a browser. Testing Library renders the components, and fake-indexeddb takes the place of the database.

`pnpm test:a11y` runs all Playwright tests in `e2e/`, not only the ones for accessibility. It uses the Chrome installed on your computer, because Playwright's own Chromium can't play the H.264 video. It starts two servers by itself:

| Port | What it serves |
| --- | --- |
| 4173 | The built files, with the headers and the rewrite from [`vercel.json`](../vercel.json). Locally, the command builds them first |
| 4174 | The development server, only to check that every page loads without errors. React's development build can fail where the production build works |

Both ports have to be free. The tests never use a server that is already running, because it could belong to another copy of the project. The development server has its own cache, so the tests can run next to `pnpm dev`.

### Microphone

Most tests use a [microphone made by the page](../e2e/microphone.ts). Chrome's simulated one can't fall silent or be pulled out. [One test](../e2e/chrome-microphone.spec.ts) uses Chrome's. It needs the computer's audio service, so it runs on GitHub, and locally only on request:

```sh
CHROME_MICROPHONE=1 pnpm test:a11y chrome-microphone
```

## Deployment

Vercel builds every pull request and `main`. The settings are in [`vercel.json`](../vercel.json).

- **pnpm.** The Vercel project needs the environment variable `ENABLE_EXPERIMENTAL_COREPACK=1`. Without it, Vercel ignores the pinned pnpm 12 and picks version 9 or 10.
- **Node.** Vercel only reads `engines.node` from `package.json` and uses its current Node 24. The checks on GitHub use the exact version pinned for Volta.
- **Addresses.** Every path without a matching file gets `_shell.html`, so links to a page and reloads work. A missing file under `/assets/` still returns 404.
- **Previews.** Each preview has its own address, so it also has its own database and asks for the microphone again.

## Example story

### Sections

The 80 cue points are in [`mond-chapters.json`](../src/assets/mond-chapters.json). The first one is the opening at zero. After that, every new [reading screen](../GLOSSARY.md#language) starts a section, so “Zurück” repeats a whole speech bubble, even if it has two sentences. Five sections have a title and start a chapter.

### Cover picture

The picture on the starting page is a frame of the video. After a change to the video, create it again with [FFmpeg](https://ffmpeg.org) and cwebp:

```sh
ffmpeg -ss 1.5 -i public/assets/der-mond-macht-pause.mp4 -vf scale=1360:765 -frames:v 1 still.png
cwebp -q 82 -m 6 -sharp_yuv still.png -o src/assets/example-story.webp
```
