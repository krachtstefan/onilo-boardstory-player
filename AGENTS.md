## Agent skills

### Issue tracker

Issues and specs are tracked in GitHub Issues for `krachtstefan/onilo-boardstory-player`. See `docs/agents/issue-tracker.md`.
When creating, triaging or starting a ticket, follow `docs/agents/triage-labels.md`.

### Domain docs

This repo uses a single-context layout. See `docs/agents/domain.md`.

## Accessibility test

When a change adds a page, or a state that only appears after an action (a dialog, an error, a denied permission), add it to `states` in `e2e/accessibility.spec.ts` in the same PR. axe checks only what that list names, so an unlisted state ships unchecked. Add a new page to `pages` in `e2e/page-errors.spec.ts` too. Done when `pnpm test:a11y` shows the new entry and passes.
