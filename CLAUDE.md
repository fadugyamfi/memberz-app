# CLAUDE.md

Guidance for Claude Code when working in this repository.

The architecture notes, commands, conventions and gotchas live in a single
shared file so they stay in sync for every agent and for humans:

@AGENTS.md

## Working notes

- Verify changes with `npx nx build --skip-nx-cache`. It is slow (a few
  minutes) but it is the only check that compiles templates. `npx tsc -p
  tsconfig.app.json --noEmit` is a fast pre-check for `.ts`-only edits.
- The build emits a wall of pre-existing Sass `@import` deprecation warnings.
  Grep the output for `error` / `Successfully ran` rather than reading the tail.
- There is no headless browser in the workspace, so UI changes cannot be
  screenshotted here. Reason about layout in explicit units and say plainly
  that visual confirmation still needs a run of the app.
- The app requires a logged-in session against a live API, so most screens
  cannot be exercised locally without credentials.
- Prefer editing an existing resource service / model over adding a new one;
  there are already ~60 of each and they follow one template exactly.
