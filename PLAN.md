# Chronicle – project plan

A fan-made, non-commercial companion app for _My Father's Work_.

**Working mode:** solo for now, open-sourced later → keep the repo publishable from day one
(clean history, no secrets, licences in place, README a stranger could follow).

## Background

- _My Father's Work_ (Renegade Game Studios) depends on a companion app. The official Android app
  is gone from Google Play; the iOS and web versions are still up but buggy.
- On 24 June 2026 Renegade released the app's development files to the community
  ([blog post](https://renegadegamestudios.com/blog/my-fathers-work-app-update-community-resources/)),
  licensed CC BY-NC 4.0: a free, credited, non-commercial fan app is allowed.
- The original is a Unity 2019.4 project. Its story was written in Twine (Harlowe) and compiled to
  C# by the Cradle plugin; the generated C# was then edited by hand (password checks, pop-ups,
  calls into the UI). The Twine sources are not included.
- Size of the English stories: _The Cost of Disease_ 869 passages (~41,000 words), _Fear of the
  Unknown_ 1,059 (~32,000), _A Time of War_ 808 (~32,000). The French versions are similar in
  size; `Assets/Scripts/OldStory/` holds unused drafts.
- The original makes no network calls and keeps all state on the device (Unity PlayerPrefs).
- Other reusable material in the Unity project: images, music and voice-over, and the log book
  summaries in 8 languages (`Assets/CSV/`).

## 1. Goals

**v1 – "playable replacement"**

- _The Cost of Disease_, English, playable start to finish on a phone and desktop browser.
- Matches the original app wherever the board game depends on it: same branches, same
  instructions, same scoring and endings.
- Works offline once loaded (PWA), saves progress locally.
- Runs as a container on my home server.

**Later**

- The other two scenarios, then other languages. French is deferred: the original French
  scripts were edited separately from the English ones.
- **Reading modes:** _Full_ (original text), _Short_ (shortened story text, same game
  instructions), possibly more (e.g. instructions only).
- Voice-over, Capacitor app-store builds, cloud saves.

**Non-goals for v1:** accounts/backend, new story content, a visual redesign beyond "clean and readable".

## 2. Feature list of the original app (to match)

From `upstream/UnityOriginalApp/Assets/Scripts/UI` + `Manager`:

| Area                  | Original screens/components                                                                                                                           | v1?                        |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Setup                 | Main menu, scenario select, player count, player names, village name, player intro, village intro                                                     | yes                        |
| Story player          | Passages with links, text swapped in after a click, styled blocks, generation titles, location icon (`PassageTracker`)                                | yes                        |
| In-story prompts      | Pop-up asking for a number or text (`ViewPopupPanel`), items/cards obtained (`ViewItemObtain`, `…HUB`), special events, bidding (`ViewBiddingSystem`) | yes                        |
| Round/generation flow | End of round, end of generation, generation ending                                                                                                    | yes                        |
| Log book              | Paged history of events (title, location, one-sentence summary; CSV in 8 languages)                                                                   | yes                        |
| Scoring               | Score entry, tie-breakers (2 stages), ranking page                                                                                                    | yes                        |
| Endings               | Endings/achievements gallery, ending page                                                                                                             | yes                        |
| Share ending          | Screenshot + share                                                                                                                                    | later (Web Share API)      |
| Save/load             | Autosave, resume, saved endings, log book persistence (`DataManager`)                                                                                 | yes                        |
| Audio                 | Music, click sounds, voice-over (male/female) per passage                                                                                             | music v1, voice-over later |
| Help                  | Help screen                                                                                                                                           | yes                        |
| Localization          | 8 UI languages; story EN + FR                                                                                                                         | EN only; FR deferred       |

The inventory is complete when every `View*.cs` is mapped to a route/component in this table.

## 3. Content model (the central design decision)

All story data is turned into one **neutral JSON format** that every tool uses
(converter → tester → player). Implemented in `engine/src/schema.ts`; M0 decided against Ink.

```
Scenario
  variables: [{ name, type, initial }]
  passages: { [name]: Passage }
Passage
  tags, generation?, location?
  blocks: Block[]                 // ordered
Block
  kind: narrative | instruction | setup | heading | prompt | link | effect | random | hook | manual
  textKey?: "cod.Changes.b03"     // text lives in string tables, not in the logic
  ...kind-specific fields (target passage, variable assignments, condition, options)
Strings (per language)
  { "cod.Changes.b03": { full: "...", short?: "..." } }
```

Why it's set up this way:

- **Reading modes become a text-only change.** Branching and game instructions are shared.
  Short mode only replaces `narrative` text and falls back to `full` when there is no short version.
  The game state can't drift between modes.
- **Translations live in the same place.** A language is just another string table.
- **The tester and the player read the same data.** What has been tested is exactly what gets played.
- **`manual` blocks** mark the hand-edited C# the converter couldn't interpret. The tester
  counts them and the goal is zero.

Writing short texts: draft them (possibly with LLM help), check each one by hand, and tag it
reviewed/unreviewed in the string table. Only reviewed short texts are shown.

## 4. Milestones

Each milestone has an exit criterion. Don't start the next until it's met (unless noted).

**M0 – Repo and spike** ✅ done

- Repo, licences, Taskfile, prek + commitlint, release-please, CI.
- Spike went further than planned: a prototype converter for all six scripts, the engine,
  a terminal player and a random-walk smoke test (1,000 runs; ~29% reach the end of the game).
- **Decision:** own JSON format + own runtime (`engine/`), not Ink.
- Corrected numbers: Cost of Disease has 361 passages (EN), Fear of the Unknown 378,
  A Time of War 297. The handoff's "869" counted generated methods, not passages.

**M1 – Converter (Cost of Disease, EN)** ✅ done

- `tools/converter/` (C# → JSON, normalisation to strict types, extras) with fixture tests.
  (A terminal player and random-playthrough script existed early on; the story tester and the
  app replaced them.)
- `content/cost-of-disease/`: 315 reachable passages, 0 manual nodes, 0 typing issues,
  0 broken links; `extras.json` with 21 end-of-round texts, 96 log book entries, 9 voice-over clips.
- The 46 dropped passages match Deusald's chapter index exactly: dev notes, the old setup and
  test-scoring paths (replaced by app screens), help and building reference pages the original
  app never navigated to (hub titles are shown in a separate hub view).
- 2,000 random playthroughs: no errors, all end in one of the 8 endings.
- Moved to later: shortened texts and their review (after the scenarios), 12 log book CSV rows
  with commas inside their text (the original misreads them too), Fear of the Unknown / A Time
  of War (converter reports 15 / 8 manual nodes; A Time of War also needs its real entry points).

**M2 – Story tester** ✅ done

- `tools/story-tester/` (`task content:test`, part of `project:check` and CI): static checks
  (strings, passages, variables) plus coverage-guided exploration – a corpus of states that
  covered something new, each expanded once over every link × every random outcome × prompt
  answers derived from the story's own comparisons, plus random playthroughs from them.
  Exhaustive search is impossible (≈185 variables decide the path).
- Output is spoiler-free (counts, anonymous ending labels); details in `build/reports/`.
- Cost of Disease: 314/315 passages, ≈94% of condition branches (impossible fall-throughs
  excluded), 8/8 endings, 0 errors, 0 dead ends. Accepted issues with reasons in
  `content/cost-of-disease/known-issues.json` (one original bug: `hunt1c` is never set).
- Found and fixed on the way: reveal links are one-shot (Harlowe behaviour), included
  passages count as visited, special village names the story checks for are tried at setup.
- Engine gained `snapshot()`/`restore()` (also the basis for save games) and a trace hook.
- Most uncovered branches are "pick only once" guards the original needed because its pop-ups
  re-rendered passages; they cannot trigger in our engine.

**M3 – Story player (Angular PWA skeleton)** ✅ done

- `frontend/`: Angular 22 (standalone, zoneless, OnPush, signals, Signal Forms, Tailwind theme
  tokens, light/dark). Game service drives the engine and saves after every step (IndexedDB,
  engine snapshots). Placeholder setup screen; app screens (end of round, bidding, scoring) as
  simple cards.
- Verified in headless Chrome: a full game from setup to an ending (277 steps, no errors),
  resume after reload, offline play from the service worker with the server stopped.
- `Containerfile` (Docker or Podman, `CONTAINER_ENGINE=podman`), unprivileged nginx with
  PWA-safe cache headers, `compose.yml`; CI runs frontend tests/build and builds the image.
- Fixed on the way: 36 strings with raw TextMeshPro tags; nginx MIME types.

**M4 – Full game flow**
Original flow (from `ViewController` and the screen scripts): main menu → voice choice → player
count → player intro → player names → village → village intro → scenario → story (story page +
hub page, log book) → end of round / generation dialogs → score entry → tie-breakers → ranking →
ending → endings & achievements gallery. Help and settings from the main menu.

- **M4.1 Assets:** converter step that extracts icons (TextMeshPro sprite assets), setup images,
  UI art (backgrounds, logo, scenario art, panels, crown) and audio (music, effects, male/female
  voice-over) into `content/assets/` with a manifest; images → WebP, audio → MP3 (plays
  everywhere). Original fonts are skipped (licences unclear).
- **M4.2 UI copy:** the original screen texts (intros, help, prompts, endings) from the scene into
  `content/ui.en.json`, grouped by screen.
- **M4.3 Screens:** setup flow, story page with generation title and hub view, log book,
  dialogs (CDK) for setup pop-ups / end of round / end of generation / special events,
  bidding & voting with the countdown reveal, score entry + tie-breakers + ranking (original
  rules; fix: player 5 was missing from score entry), endings & achievements gallery
  (unlocks stored locally), help, settings (voice, volumes, reading mode later).
- **M4.4 Audio:** music per scenario/screen, effects, voice-over for the 9 passages.
- **M4.5 End-to-end test:** a scripted full playthrough in a real browser, in CI.
- **Status (7 Oct 2026):** M4.1–M4.5 done. All screens, dialogs, scoring, endings gallery, help,
  settings, music, effects and voice-over work; `task frontend:e2e` plays a whole game in Chrome.
  The three scenario music tracks and some UI art were missing from Renegade's download (only
  Git LFS pointers); they were later fetched from the fan repository's LFS storage.
  Open: hub passages are shown inline rather than
  on a separate page; shortened texts (reading mode) remain for later.
- **Exit:** a real board-game session played start to finish with the app, no workarounds.

**M5 – Release v1**

- Done early (0.2.0): every release pushes the image to `ghcr.io` and the app to GitHub Pages;
  about & credits page; the repo is public.
- Open: a beta announcement on BoardGameGeek after the first table session (no Discord post);
  `v1.0.0` once the feedback from it is in.

**M6 – Reading modes: Easy and Short** – in beta for all three scenarios (Oct 2026)

- _Easy_: the flavour text in plain English (B1 level) for non-native speakers – shorter
  sentences, common words, nothing left out. Game instructions stay untouched: they are already
  plain, and leaving them alone means no rule can change by accident.
- _Short_: narrative condensed, instructions unchanged.
- Done: `easy` and `short` per string (also for screen texts like the scenario description),
  Language / Version / Narrator drop-downs in the settings, switchable mid-game. While in beta,
  unreviewed texts show too; the `…Reviewed` flags track what a person has checked. The converter
  keeps the rewrites, drops those whose original changed, and those of texts that turned out to
  be rules (its classifier knows the rule phrasings found while rewriting).
- _Fear of the Unknown_ and _A Time of War_ (12 October 2026): written like _The Cost of
  Disease_, none reviewed yet; texts found to be rules while rewriting became instructions
  (51 and 53), headings, prompts and fragments around links stay as they are.
- Open: review at the table; drop "(beta)" when reviewed.

**Review of the boxes** (open, alongside the review above)
Boxes can say how their lines read (`list` on a block): `items` – separate points, shown as a
list behind brass studs (the reminders before the final scoring) – or `steps` in order, numbered
like the end of a generation; without it, the lines run as text. In _The Cost of Disease_, 15
setup boxes and 58 boxes after story events have several lines. Someone has to read each and
decide: steps, items, or text (some may be one paragraph broken over lines, which a list would
chop up). All scenarios are frozen, so the decisions go straight into the JSON.

**M7 – Voice-over** (in progress)

- Done: the 28 original recordings (9, 8 and 11 per scenario; original English text only);
  generated voices Emma and George
  (Kokoro, `tools/voice/`, settings in `tools/voice/voices.json`: speed, pauses, sibilance filter,
  loudness at the originals' -14 LUFS) for those pages in every version; `task content:voices`
  regenerates, `-- --try "…"` tries any text; dev-only `/voices` compares voices on each
  scenario's introduction. After a reload, voice-over and music restart with the first tap.
- **Every new story text voiced**: when story text appears (a page, or a section opened by
  "continue"), its flavour text is read – only the new part, never rules, and nothing on pages
  behind the hand-over screen (secrets for one player; the app already detects those pages).
  Measured for _The Cost of Disease_: 221 clips (37 secret sections skipped), ~25,000 words in
  Original and Easy, ~12,000 in Short → about 6 h of audio per voice, ~125 MB per voice at 48 kbps
  (~65 MB as Opus). 80 of the clips contain a placeholder (names typed in at the table, or values
  decided during play). Too big for git (every regeneration stays in the history), and three
  scenarios approach GitHub Pages' ~1 GB limit. Plan:
  - Keep the audio out of git as a _voice pack_ per scenario and voice (e.g. a release asset);
    the release workflow downloads it into the Pages site and the image, so players and
    self-hosters notice nothing. One task generates and uploads it. If Pages' limit is reached,
    serve the packs from a second address (home server or static hosting).
  - Smaller files: Opus at ~24 kbps would halve the size – test on iOS Safari first.
  - A "Download voices for offline use" button per scenario and voice (audio is cached lazily,
    so offline only clips already heard play).
  - Until then the voiced pages stay in git.
- **Names generated on the fly**: 27% of the flavour texts contain names typed in at the table
  (players, village), which cannot be pre-recorded. Run the same Kokoro voices in the browser
  (kokoro-js, ONNX in WebAssembly/WebGPU; the quantized model is ~90 MB, downloaded once and
  cached) and generate those passages – or just the names, spliced between pre-recorded parts –
  when a game starts, behind a short loading screen. The sibilance filter and loudness need a
  Web Audio equivalent (filters + gain) so the clips match. Fallback when the model can't load:
  the browser's own voice (Web Speech API) for those passages.

**After v1** (order flexible): Fear of the Unknown → A Time of War → reading modes
(review) → voice-over (M7) → other UI languages → Capacitor.

Short mode is placed after the scenarios on purpose: the content model supports it from M1,
but writing short texts is a content job and works best once the logic is stable.

**Content lifecycle: the converter is a migration tool**

1. _Now:_ the converter is the source of truth; `content/` is generated and can be regenerated
   at any time. Its inputs are copied into `sources/original/` (the three story scripts plus the
   few files for end-of-round texts, log book and voice-over), so conversion no longer depends
   on the fan repository staying online.
2. _Convert Fear of the Unknown and A Time of War_, check them with the story tester and at the
   table. Fixes in the converter still reach all scenarios at once.
3. _Freeze_ (per scenario, once it converts cleanly; `frozen` in
   `tools/converter/src/scenarios.ts`, then the converter skips it): `content/` becomes the source of truth and is edited directly (fixes, Easy and Short
   texts, translations). The story tester stays as the safety net – it reads the JSON only.
   The first hand edit marks this point: converting again afterwards would overwrite it.
4. _Retire:_ tag `converter-final`, then remove `tools/converter/`, `sources/`, the asset
   extraction and the `content:convert` / `content:assets` tasks. They stay in the git history.
   Done 13 October 2026; `git checkout converter-final -- tools/converter sources` restores
   them.

**Converting the other scenarios: done** (12 October 2026; counts only)

|                                                 | Fear of the Unknown | A Time of War |
| ----------------------------------------------- | ------------------- | ------------- |
| Passages (all reachable in the tester)          | 341                 | 261           |
| Endings (the original's own ending list agrees) | 8/8                 | 8/8           |
| Unconverted code / tester errors / dead ends    | 0 / 0 / 0           | 0 / 0 / 0     |
| End-of-round texts / voice-over pages           | 21 / 8              | 26 / 11       |

What it took, in the converter: special-setup screens that name the passage they continue with
(_A Time of War_'s missing "entry points"), end-of-round texts written into the story, setup
targets chosen per branch, random locals read once, `Replace` on texts (a `replace` function in
the engine), and text winning a tie when a variable holds as many numbers as texts.

By hand, after freezing (see "Content lifecycle"; neither scenario's play changes at the table):

- _Fear of the Unknown_: the random fates handed out from a C# list now use the story's own
  list variable; four end-of-generation texts with an extra sentence under a condition became
  one screen per case (screen texts can now hold placeholders, `textArgs`); a fifth player's
  refusal led back to their own payment instead of on, as for the others (5 players only).
- _A Time of War_: branches on a variable whose setting the original commented out, and a
  fallback passage no game can reach, removed.
- _The Cost of Disease_: a developer note's only used part (an end-of-round screen) moved into
  the passage that reveals it.

Open: sessions at the table for both, review of Easy and Short; the log book CSV matches _The Cost of Disease_ only (97 of 140 rows) –
are the other titles worded differently? The converter is retired (step 4 above).

**Translations: English is the reference**

- A language is another string table with the same keys (`strings.<lang>.json`). The game logic
  lives only in `scenario.json`, so a translation cannot change the game. The app reads meaning
  from the content, never from the wording: `kind` and `role` (e.g. `continue` links, `handover`
  commands) say what a text is for.
- _Full_ and _Short_ are translated from their English versions. The English Short is reviewed
  (no rule dropped, the cuts agreed), so translating it keeps that review; shortening each
  translated Full would need the review again in every language. _Easy_ is plain English for
  non-native speakers; other languages may not need one and fall back to Full.
- Each translated entry records a hash of the English text it came from (per reading mode). Once
  English is edited by hand after the freeze, the story tester counts outdated and missing
  translations, as it counts missing strings now.
- A new language starts with the glossary (`glossary.<lang>.json`), then the rulebook, then the
  stories: the terms are settled before thousands of texts use them. The printed (English) name
  stands in brackets once per page where players need it to find a place, card or action space.
- Words the logic itself holds (it compares them) and shows through placeholders stay English in
  `scenario.json`; the app translates them when shown, piece by piece (`phrases.<lang>.json`,
  with an own form for a text whose grammar needs one).
- The app's own texts use Angular's `@angular/localize`, loaded at start (one build, not one per
  language: an installed app would otherwise be two apps with two offline caches).
- French is translated from English like any other language: the original French scripts were
  edited separately from the English ones and may play differently. They remain a reference for
  wording.

## 5. Risks

| Risk                                                                       | Mitigation                                                                                |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Harlowe semantics (text swapped in after a click, hooks) don't map cleanly | ✅ Resolved in M0: own runtime interprets them directly                                   |
| Hand-edits hide game logic in C#                                           | `manual` blocks + tester counts them; review against original app behaviour               |
| No original Twine sources                                                  | The C# is the source; the official web app is the reference for behaviour                 |
| Shortened text drops an instruction players need                           | Only `narrative` blocks are shortened; tester checks short mode reaches the same passages |
| Licence problems when open-sourcing                                        | Code and content separated from the start (§6)                                            |
| Duplicate effort with Deusald's Blazor port                                | Mention the project on Discord before M5; offer the JSON data/tester to them              |

## 6. Repo layout, tooling and deployment

```
chronicle/
  frontend/            Angular PWA                                    – MIT
  engine/              story runtime shared by frontend + tester      – MIT
  tools/story-tester/                                                 – MIT
  content/             JSON, string tables, images, audio (edited)    – CC BY-NC 4.0, © Renegade Game Studios
  docker/nginx.conf
  Containerfile  compose.yml  Taskfile.yml
  package.json         npm workspaces (frontend, engine, tools/*)
  prek.toml  commitlint.config.mjs  .editorconfig  release-please-config.json
  upstream/            reference clone, git-ignored
```

**Language:** TypeScript everywhere – the tester and app share one schema and one engine (so did
the retired converter).

**Taskfile** (naming `area:action[:env]`, `SOURCE_DIR`/`OUTPUT_DIR` vars,
`sources`/`generates` for incremental builds, version line marked `# x-release-please-version`):

| Task                                                    | What it does                                                                                                      |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `deps:install`                                          | install all workspace dependencies                                                                                |
| `project:check`                                         | everything CI checks except the full games: types, lint and formatting (app), unit tests, app build, story tester |
| `project:check:quick`                                   | the same without the story tester                                                                                 |
| `content:test`                                          | story tester, fails on new issues                                                                                 |
| `frontend:serve` / `frontend:build`                     | `ng serve` / production build → `build/web`                                                                       |
| `frontend:test` / `frontend:e2e`                        | unit tests / a full game of each scenario in headless Chrome                                                      |
| `build:image` / `project:up:prod` / `project:down:prod` | runtime image and compose on this machine                                                                         |

**Container**

- Multi-stage Containerfile (works with Docker and Podman): `node-toolchain` (Node 24 + Angular CLI + Task) →
  `build-frontend` (runs `task frontend:build` with npm cache mounts) → `runtime`.
- Runtime: `nginx:alpine` (unprivileged variant) serving `build/web/browser`. No backend needed.
  nginx config: SPA fallback to `index.html`; long cache for hashed assets; **no cache** for
  `index.html`, `ngsw.json` and `ngsw-worker.js` (otherwise PWA updates get stuck); gzip/brotli.
- `compose.yml` with `IMAGE_NAME` / `CONTAINER_NAME`, `restart: unless-stopped`, port via env.
- **HTTPS is required** for the service worker (offline mode) on anything but `localhost`.
  On the home server the container sits behind the existing reverse proxy with TLS.
- Images: `ghcr.io/shrukan/chronicle:<version>` built by GitHub Actions on release; the home server pins the version.

**Repo hygiene:** conventional commits enforced by prek + commitlint (scopes e.g. `frontend`,
`engine`, `converter`, `tester`, `content`, `docker`, `task`); release-please for versions and
CHANGELOG; CI runs lint, unit tests and `content:test` on every PR.

## 7. UI

**Tailwind CSS**, no component library.

- The app is mostly styled text: passages, choice buttons, number/name inputs, dialogs, a paged
  log book, a score table. A full library would mostly need overriding to get the gothic look.
- The browser provides the parts that are hard to get right: the native `<dialog>` brings focus
  trapping, Esc and the top layer. Angular CDK was planned for this and never needed.
- ~10 own components (story block, choice button, number input, dialog, log-book pager, score table…).
- Theme = CSS custom properties taken from the original's colours and fonts, wired into Tailwind.
  Dark variant and reading-mode tweaks are just alternative token sets.
- **Optional:** Spartan UI (shadcn-style copy-in components on CDK + Tailwind) if building
  primitives by hand gets tedious.
- **Fallback:** PrimeNG in unstyled mode if heavy widgets show up.
- Not chosen: Angular Material (look clashes), Ionic (only worth it if app stores become the main target).

## 8. Open decisions

- ~~Custom runtime vs Ink~~ → decided in M0: own runtime.
- Public hosting in addition to the home server: GitHub Pages, deployed with each release (done early, before M5).
- Whether to commit generated `content/` JSON or regenerate in CI → recommend commit (reviewable diffs).
- ~~Voice-over~~ → decided: original recordings plus generated Kokoro voices (Piper sounded too
  flat); the browser's own voice only as a fallback. Details and next steps in M7.
- Tailwind vs plain SCSS tokens → recommend Tailwind; revisit if it gets in the way of the custom look.
