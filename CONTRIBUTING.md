# Contributing

Pull requests are very welcome. For anything bigger than a small fix, open an issue first so
we can agree on the approach. Keep story spoilers out of issues, commits and pull requests.

## Setup

```bash
task deps:install
prek install        # git hooks: commit message lint + basic file checks
task project:check
```

## Commits

[Conventional Commits](https://www.conventionalcommits.org/), enforced by commitlint.

**The changelog is for players.** release-please builds `CHANGELOG.md` – which the app links
to – from `feat` and `fix` commits only. So:

- Use `feat` / `fix` only for changes players notice, **without a scope**, and write the subject
  from their side of the screen:
  ```
  feat: undo your last choice from the pause menu
  fix: sound effects stop when you mute
  ```
- Everything else – converter, story tester, engine internals, CI, tooling – uses `build`,
  `chore`, `ci`, `refactor`, `test`, `perf` or `docs`, with a scope:
  ```
  build(converter): extract the log book from the original CSV
  test(tester): explore prompts with values from comparisons
  ```
- The release PR is the last chance to polish the wording: edit its changelog text before
  merging.

Put the other way round, the scope tells the two apart: **no scope – for players, in the
changelog; a scope – internal work, and which part of the project it touches.** That a
player-facing fix in the app has no `(frontend)` while a refactoring there does is intended:
release-please would print the scope in front of the changelog entry, and players don't need
to know which part of the code changed. commitlint checks it (`commitlint.config.mjs`).

Pull requests are squashed, so for a pull request only its title ends up on `main` and in the
changelog: give the title this form; the commits inside the pull request can be worded freely.

Scopes: `engine`, `converter`, `tester`, `frontend`, `content`, `docker`, `task`,
`ci`, `deps`, `docs`, `repo`.

Versions are managed by release-please – don't edit version numbers by hand.

## Code

- TypeScript everywhere, run directly by Node (type stripping): no enums, namespaces or
  parameter properties; use `.ts` extensions in relative imports.
- Unit tests use `node:test` next to the code (`*.test.ts`); the app uses Vitest (`*.spec.ts`).

## Packages

The repository is one [npm workspace](https://docs.npmjs.com/cli/using-npm/workspaces): the
root `package.json` lists the packages (`engine`, `frontend`, `tools/*`) and holds only what
checks them all together (TypeScript). Each package declares its own dependencies in its own
`package.json`; npm installs them all into the root `node_modules` with one lock file, and
links the engine there as `@chronicle/engine`, so the app and the tools play the same code.

```bash
npm install -w frontend <package>        # a dependency of the app
npm install -D -w tools/e2e <package>    # a dev dependency of one tool
```

## Content

Everything in `content/` is derived from Renegade Game Studios' material and licensed
CC BY-NC 4.0. Don't add material from other sources.

### Translations

- **English is always the source.** _Full_ and _Short_ are each translated from their English
  version: the cuts in the English Short are reviewed, so no rule gets lost again. _Easy_ is plain
  English for non-native speakers; other languages can do without and show Full.
- **French too** is translated from English. The original French scripts were edited separately and
  may play differently; they only help with wording.
- **Start with the glossary** (`glossary.<lang>.json`), then the rulebook, then the stories: the
  terms are settled before thousands of texts use them. For German, follow
  [`content/TRANSLATING.de.md`](content/TRANSLATING.de.md).
- **Outdated texts are found by hash:** each entry keeps one of the English it came from (`from`),
  and the story tester counts translations that are missing or no longer match.
- **The logic never reads the wording.** `kind` and `role` say what a text is for. Words the logic
  compares and shows stay English in `scenario.json`; `phrases.<lang>.json` translates them on
  the page.
