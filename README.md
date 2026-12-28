# Chronicle

An unofficial, fan-made companion app for the board game **My Father's Work**
(Renegade Game Studios). It replaces the original app, which is no longer maintained, with a web
app that also works offline.

[![CI](https://github.com/shrukan/chronicle/actions/workflows/ci.yml/badge.svg)](https://github.com/shrukan/chronicle/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/shrukan/chronicle)](https://github.com/shrukan/chronicle/releases)

## [▶ Play Chronicle](https://shrukan.github.io/chronicle/)

Open it on a phone, tablet or computer and add it to the home screen. After the first visit it
works offline. No account, no cost.

> [!WARNING]
> **Beta.** All three scenarios – _The Cost of Disease_, _Fear of the Unknown_ and _A Time of
> War_ – can be played from setup to the endings, but the last two are not yet tested at the
> table. An update may reset a saved game, an unlocked ending or a setting: finish a game before
> updating if it matters. What changed is in the [changelog](CHANGELOG.md).

## Features

- **The complete storybook** for 2 to 4 players: setup, story, location pages, special events,
  secret bids and votes, final scoring and endings, with the original's art, music and voice-over.
- **Made for the table:** a full-screen notice when the storybook is passed on, so secrets stay
  secret; undo for the last choice; the screen stays on; works with the keyboard, too.
- **The rules at hand:** the rulebook with a search and a glossary. Tap a game term on a page to
  open its rule.
- **Three versions of the story**, switchable mid-game: _Original_, _Easy_ (plain English, beta) and
  _Short_ (condensed, beta). Only the story is rewritten, never the rules.
- **German (beta):** the app, the rulebook and _The Cost of Disease_. The other two scenarios are
  still in English.
- **Generated voices:** the pages with voice-over can also be read by Emma or George (made with
  [Kokoro](https://github.com/hexgrad/kokoro)), in all three English versions.
- **Never loses your place:** every step is saved. Keep several games side by side, with a log book
  and a gallery of the endings you reached.

> [!NOTE]
> Easy, Short and the German translation were written with AI help and are not fully reviewed.
> They **can contain mistakes**; when in doubt, switch back to the English _Original_.

## Your data

Chronicle has no server and no accounts: everything stays in the browser of the device you
play on, and nothing is sent anywhere.

| What                                                | Where                                  |
| --------------------------------------------------- | -------------------------------------- |
| Saved games (state, log book, play time, undo)      | IndexedDB `chronicle`, store `games`   |
| Unlocked endings                                    | IndexedDB `chronicle`, store `unlocks` |
| Settings (language, version, voice, volumes, paper) | localStorage `chronicle.settings`      |
| App, story, images and audio for offline use        | the service worker's Cache Storage     |

So a game belongs to one device, one browser and one address (the GitHub Pages version and a
self-hosted one keep separate games). Clearing the browser's site data or closing a private
window deletes it. Chronicle asks the browser to keep its data even when storage runs low;
on iPhone and iPad, add it to the home screen – Safari otherwise clears website data after
seven days without a visit.

## Self-hosting

The app is a static site served by an unprivileged nginx container. Each release is published
as `ghcr.io/shrukan/chronicle` (amd64 and arm64; tags `<version>`, `<major>.<minor>`, `latest`):

```bash
docker run -d --name chronicle -p 8080:8080 --read-only --tmpfs /tmp \
  --restart unless-stopped ghcr.io/shrukan/chronicle:latest
```

Or with the [compose file](compose.yml):
`IMAGE_NAME=ghcr.io/shrukan/chronicle:latest docker compose up -d --no-build`.
To build the image yourself instead, see [CONTRIBUTING.md](CONTRIBUTING.md#the-container).

Plain HTTP works. Over HTTP on anything but `localhost`, though, browsers switch off offline
mode, installing the app to the home screen and keeping the screen on – put it behind a
reverse proxy with HTTPS if you want those.

## Help and ideas

- **Found a bug?** [Report it](https://github.com/shrukan/chronicle/issues/new?template=bug.yml),
  or use the link in the app, which fills in the details.
- **An idea from your last game night?**
  [Request a feature](https://github.com/shrukan/chronicle/issues/new?template=feature.yml).
- **Want to help?** Code, translations and reviews of the Easy, Short and German texts are very
  welcome: see [CONTRIBUTING.md](CONTRIBUTING.md). How the app is built is in
  [AGENTS.md](AGENTS.md).

Please keep story spoilers out of issues and pull requests.

## Made with AI

Chronicle is developed with the help of Claude, an AI assistant by Anthropic: most of the code, the
Easy and Short versions and the German translation were written with it. The original story, art,
music and recordings are Renegade's; Emma and George are computer-generated voices. Every change is
tested automatically, but not every text has been reviewed by a person yet.

## Licence

- **Code:** [MIT](LICENSE)
- **Story, images and audio:** © Renegade Game Studios, used under CC BY-NC 4.0 terms.
- **Rulebook:** © Renegade Game Studios, all rights reserved, used with permission.

Non-commercial use only; the details are in [content/LICENSE.md](content/LICENSE.md). This project
is not affiliated with or endorsed by Renegade Game Studios.
