## Agent skills

### Issue tracker

Issues and specs are tracked in GitHub Issues for `krachtstefan/onilo-boardstory-player`. See `docs/agents/issue-tracker.md`.
When creating, triaging or starting a ticket, follow `docs/agents/triage-labels.md`.

### Domain docs

This repo uses a single-context layout. See `docs/agents/domain.md`.

## Tests

Avoid tautological tests. Test observable behavior through public interfaces. Derive expected results from requirements rather than replicating implementation logic.

Put a Vitest test in a `__tests__` folder inside the folder of the code it tests and name it after the file or feature, for example `src/player/__tests__/take.test.ts` for `src/player/take.ts`. A test of a whole page goes to the folder with the page's code. Use `.test.tsx` for tests that render components. Shared helpers go in `src/test/`.

Playwright tests go in `e2e/` and are named after what they cover, for example `e2e/recording.spec.ts`. Their helpers sit next to them without `.spec`, and their videos in `e2e/fixtures/`.

## Accessibility test

Add new pages to `pages` in `e2e/pages.ts` so both Playwright suites check them. Add states reached by an action, such as a dialog or permission error, to `states` in `e2e/accessibility.spec.ts`. Run `pnpm test:a11y` and confirm the new entries run and pass.
