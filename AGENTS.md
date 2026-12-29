# AGENTS.md

Guidance for coding agents (and humans) working on Chronicle: what it is, how it is built, the
rules to follow, and why it is the way it is. Setup, commits in detail, packages and translations
are in [CONTRIBUTING.md](CONTRIBUTING.md); what players see is in [README.md](README.md).

## What Chronicle is

An unofficial, free companion app for the board game _My Father's Work_ (Renegade Game Studios),
replacing the original Unity app. It plays the original story (Twine, compiled to C#, [released to
the community](https://renegadegamestudios.com/blog/my-fathers-work-app-update-community-resources/)
in June 2026) from converted data, as an installable, offline web app (PWA). No
backend, no accounts: everything stays in the player's browser. Status: beta.

## Rules that always apply

- **No spoilers.** Never quote story text, name endings or say which choices lead where – not in
  commits, pull requests, issues, docs, code comments or tool output. Tools print counts and
  structure ("8/8 endings reachable"); details go behind an explicit flag into `build/reports/`.
  Anonymised labels ("Ending 3") are fine.
- **Content licence.** Everything in `content/` derives from Renegade's material (CC BY-NC 4.0).
  Add nothing from other sources; the original's fonts are licensed separately and not shipped.
- **Rules are never rewritten.** Easy/Short versions and generated voice-over only touch
  flavour text (`kind: 'narrative'`); instructions, setup and app commands stay as they are.
- **Secrets stay secret.** Pages behind the hand-over screen (a `command` text at the top) are
  for one player: never read them aloud or show them before the hand-over is confirmed.
- **Commits:** Conventional Commits (commitlint). `feat`/`fix` **without a scope** only for what
  players notice, written from their side ("fix: sound effects stop when you mute") – these form
  the player-facing changelog. Everything else uses another type **with a scope**
  (`engine`, `tester`, `frontend`, `content`, `docker`, `task`, `ci`, `deps`,
  `docs`, `repo`). Subject in lower case, header ≤ 100 characters. Don't edit version numbers:
  release-please manages them.
- **Check before committing:** `task project:check` (types, lint, unit tests, build, story
  tester) and, for UI changes, `task frontend:e2e` (a full game of each scenario in headless Chrome).

## Architecture

```
content/ (JSON, edited directly) ──engine──▶ story tester
                                └──engine──▶ Angular app (PWA)
```

- **Content model** (`engine/src/schema.ts`): a scenario is variables plus passages; a passage is
  a tree of nodes (text, links, conditions, variable updates, prompts, app screens, blocks). All
  text lives in string tables by key (`strings.en.json`), each entry `{ full, easy?, short? }`
  with review flags (`…Reviewed`: checked by a person). `list` on a block shows its lines as `items`
  (separate points) or numbered `steps`; without it they run as text. A translation (`strings.<lang>.json`) has the same keys and keeps a hash of
  the English it came from; words the logic holds and shows are in `phrases.<lang>.json`. Text
  kinds: `narrative` (flavour text), `instruction`, `command` (about the
  app, e.g. hand-overs), `title`. A language or reading mode is a text-only change; game state
  cannot drift between them.
- **Engine** (`engine/`): a small TypeScript runtime that plays that data (Harlowe semantics such
  as one-shot reveals), with `snapshot()`/`restore()` for saves and undo, and a trace hook for
  the tester. Shared by the app and the tools, so what is tested is what is played.
- **Content** (`content/`): converted once from the original app's C# story scripts, screen
  texts and assets, then frozen; it is edited directly now. The converter that did it is retired
  and can be restored from a git tag:
  `git checkout converter-final -- tools/converter sources`.
- **Rules** (`content/rules.en.json`, pictures in `content/assets/rules/`): the rulebook's pages
  9–24, word for word, by section; © Renegade, used with permission, not CC BY-NC. A section's
  `terms`, `icons` and `screens` link it to storybook pages that mention them ("On this page";
  looked up in the English text, whatever the language). Glossary terms lead to their rule by
  themselves (unless `onPage` is `false`), so `terms` lists only other words. Translations hold texts only
  (`rules.<lang>.json`), block by block, and are marked as unofficial.
- **Glossary** (`content/glossary.en.json`): the game's terms explained in our own words, the
  last chapter of the rules. It is the list a translation starts from (`glossary.<lang>.json`),
  before any story text. The first mention of a term in a page's instructions opens its rule
  (`core/utils/rule-terms.ts`); a term's `forms` list its plurals and cases, `names` the tiles
  that only contain one; how to write German is in `content/TRANSLATING.de.md`.
- **Story tester** (`tools/story-tester/`): static checks plus coverage-guided exploration of
  every scenario; spoiler-free summary.
- **Voice generator** (`tools/voice/`, Python via `uv`): Kokoro voices (Emma, George) for voiced
  pages in every reading mode; settings in `tools/voice/voices.json`. `script.py` writes those
  pages' text as a script for a voice actor (`content/voice-script/`, committed, checked).
- **App** (`frontend/`): Angular, standalone components, signals, zoneless, `OnPush`, the new
  control flow, `inject()`, Signal Forms; Tailwind for tokens. The
  `Game` service drives the engine, saves after every step (IndexedDB) and keeps undo steps;
  what a page shows (steps taken for the players, layout, hand-overs) is decided by plain
  functions in `utils/` folders, tested without Angular;
  settings live in localStorage; a service worker makes it work offline.

### Frontend layout (`frontend/src/app/`)

Feature-based, one folder per component, each with its own `.ts`, `.html`, `.css` and
`.spec.ts` when it has tests:

```
app.ts / app.html / app.css      shell: backdrop, update and error notices, footer
app.routes.ts, app.config.ts
core/services/                   app-wide singletons: game, library (assets, screen texts,
                                 voices), audio, settings, save-store, saved-games, content,
                                 whats-new, rules-store, tap-guard, app-update, app-errors,
                                 install
core/utils/                      plain helpers: steps the app takes for the players
                                 (auto-steps), page output, rules a page mentions, rounds, save migration,
                                 bug-report links, wake lock
features/<feature>/pages/<name>/        routed pages
features/<feature>/components/<name>/   components only that feature uses
features/<feature>/utils/               plain helpers only that feature uses (storybook:
                                        page layout, panels, play session)
shared/components/<name>/        reused across features: modal (+ modal-stack), tabs, rulebook, rich-text,
                                 settings-panel, round-bar
shared/directives/<name>/        e.g. autofocus
shared/utils/                    e.g. duration formatting
```

Features: `menu` (main menu, title scene), `saves` (the list of saved games), `setup` (player
count to scenario choice), `storybook` (play page; story output, box lines, screen
cards for end of round / votes / special events / scoring hand-off, log book), `scoring`, `endings`, `info`
(about, help, rules, what's new), `dev` (the `/voices` test page, development builds only). Put a new
component in the feature that uses it; move it to `shared/` only once a second feature needs it.

The app's own texts use Angular's i18n: `i18n` attributes in templates, `$localize` in code,
translations in `src/locale/messages.<lang>.json` by message id. One build serves all languages:
`main.ts` loads the messages before the app's code, so switching the language reloads the app.
German follows `content/TRANSLATING.de.md`; English is always the source.

Component conventions: selector prefix `cr-`, `templateUrl`/`styleUrl` (no inline templates),
signals and `computed` over manual state, `input()`/`output()`, no `NgModule`s. Component styles
have a budget (6 kB warning); split a component before it grows past that. Theme colours come
from the CSS tokens in `src/styles.css` (light and dark paper).

### Repository layout

| Path                  | What                                                                    |
| --------------------- | ----------------------------------------------------------------------- |
| `frontend/`           | Angular PWA                                                             |
| `engine/`             | Story format, runtime, values, text markup                              |
| `tools/story-tester/` | Static checks and exploration                                           |
| `tools/e2e/`          | A full game of each scenario in headless Chrome (production build)      |
| `tools/voice/`        | Generated voice-over (Kokoro)                                           |
| `content/`            | Converted story data and assets (© Renegade Game Studios, CC BY-NC 4.0) |

The root `package.json` is an npm workspace over `engine`, `frontend` and `tools/*`. Add a dependency
to the package that uses it, never to the root (CONTRIBUTING.md, "Packages").

## Commands

```bash
task deps:install             # dependencies
task frontend:serve           # dev server at http://localhost:4200 (copies content/ at start)
task project:check            # types, lint, unit tests, build, story tester
task project:check:quick      # the same without the story tester
task frontend:lint FIX=true   # fix lint and formatting in the app
task tools:lint FIX=true      # fix the formatting of the engine and the tools
task frontend:i18n            # extract the app's own texts (after changing one; then translate it)
task frontend:e2e             # a full game of each scenario in headless Chrome
task content:test             # story tester for SCENARIO=<id> (spoiler-free; details in build/reports/)
task content:voices           # generated voices; -- --try "text" to hear any text
task content:voices:script    # voice actor's script of the voiced pages (content/voice-script/)
task project:up:prod          # production container (Podman; CONTAINER_ENGINE=docker)
```

Development builds only: `/play?passage=<name>` jumps to a passage (starts a test game if
needed), and `/voices` compares voices on each scenario's introduction. Neither exists in
production builds.

## Decisions and their reasons

- **Own story format and engine, not Ink:** the original's Harlowe behaviour (text swapped in
  after a click, one-shot links) is interpreted directly, and the tester plays what players play.
- **Text apart from logic:** reading modes and translations are string tables, so neither can
  change the game.
- **Tailwind for tokens, no component library:** the app is mostly styled text; the browser's
  `<dialog>` brings focus trapping, Esc and the top layer.
- **One build for all languages:** with one build per language, an installed app would be two
  apps with two offline caches.
- **Special events head the page** instead of opening a window as in the original: there was
  nothing to accept, so it only cost a tap.
- **One clock against double taps** (`TapGuard`) for pages and windows: the second tap must never
  confirm a hand-over nobody has read.
- **Story tests with 2 to 4 players:** the story also has paths for five, which the app doesn't offer.
- **Generated voices from Kokoro:** Piper sounded too flat.
- **Unused variables stay:** the story sets a few that nothing reads; saved games hold them.
