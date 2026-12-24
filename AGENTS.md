## Agent skills

### Issue tracker

Issues and specs are tracked in GitHub Issues for `krachtstefan/onilo-boardstory-player`. See `docs/agents/issue-tracker.md`.
When creating, triaging or starting a ticket, follow `docs/agents/triage-labels.md`.

### Domain docs

This repo uses a single-context layout. See `docs/agents/domain.md`.

## Accessibility test

Add new pages to `pages` in `e2e/pages.ts` so both Playwright suites check them. Add states reached by an action, such as a dialog or permission error, to `states` in `e2e/accessibility.spec.ts`. Run `pnpm test:a11y` and confirm the new entries run and pass.
