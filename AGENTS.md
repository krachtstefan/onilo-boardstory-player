## Agent skills

- Issues and specs are tracked in GitHub Issues. See `docs/agents/issue-tracker.md`.
- When creating, triaging or starting a ticket, follow `docs/agents/triage-labels.md`.
- Before exploring the code, read `docs/agents/domain.md` for the glossary and the ADRs (single-context layout).

## Tests

Avoid tautological tests. Test observable behavior through public interfaces. Derive expected results from requirements rather than replicating implementation logic.

Nothing fails if the accessibility tests miss a page or a state. Add new pages to `pages` in `e2e/pages.ts`. Add states reached by an action, such as a dialog or permission error, to `states` in `e2e/accessibility.spec.ts`. Run `pnpm test:a11y` and confirm the new entries run and pass.
