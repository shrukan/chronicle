# Translating into German

Rules for every German text: `strings.de.json`, `phrases.de.json`, `rules.de.json`,
`glossary.de.json`, `ui.de.json` and `frontend/src/locale/messages.de.json`.

**The terms are in [`glossary.de.json`](glossary.de.json)**, which players see in the rules; the
English ones are in `glossary.en.json` under the same ids. This file holds what that list cannot
say. A new term goes there first, then into the texts. List its plurals, cases and compounds under
`forms`: the app makes these words tappable, and finds only the forms listed.

## Terms and printed names

There is no known German edition, so players have English boards and cards in front of them.

**German everywhere. The printed English name follows in brackets only where players need it to find
a place, a card or an action space**: „wenn jemand die Kirche (Church) besucht“.

- With brackets: places; areas (Gemächer, Verschollen); the actions on the Estate; Ausbau, Prunkbau,
  Lagerschuppen, Tagebuch, Dorfchronik, Obsession, Makel; „die eigene Figur (Self)“, as it means one
  particular piece; „Ja (Yay)“ and „Nein (Nay)“, but not in links and results.
- Without: cubes, ingredients, tracks and all other pieces, as no name is printed on them; Park and
  Hospital, the same word in both languages.
- In rules texts only, at the first mention on each page; not in titles or story text (the
  rulebook's own headings have them, for looking up).
- The bracket is never inflected or pluralised: „zwei Ausbauten (Estate Upgrade)“.
- Pictures show the English components as they are. Only labels the rulebook adds beside them are
  translated: a copy in `assets/rules/de/`, named as `image` in `rules.de.json`.
- Names of single cards, tiles and tokens (not kinds) and the scenario titles stay as printed.
- A name follows the game's gothic tone („Lebenswerk“, not „Meisterwerk“); words the rules use all
  the time stay plain („Wissen“, „Zutat“).
- The same word as part of the story is German: a blacksmith who speaks is „der Schmied“.

## Forms the glossary does not show

- Plural only: die Gemächer. Same in the plural: der Makel, der Handlanger, der Diener.
- der Ausbau, die Ausbauten; der Prunkbau, die Prunkbauten; die Obsession, die Obsessionskarte;
  der Makel, die Makelkarte; das Lebenswerk, das Lebenswerk-Experiment.
- „Verschollen“ has no article: „auf Verschollen“, „aus Verschollen“.
- 1 Wissen in Chemie, Chemie-Wissen, okkultes Wissen, but „kein Okkultes“ with no noun after it;
  Experimentkarte, Experimentstapel.
- Tracks: Wahnsinnsleiste, Verrufsleiste, Mob-Leiste, Tagebuchleiste (Journal),
  Forschungsleiste. They carry markers, not figures: Mob-Marker, Verdachtsmarker.
- Action names used as a name stand in quotation marks, the bracket inside: „Experiment durchführen
  (Perform Experiment)“.

## Words that are not in the glossary

| English | German |
| --- | --- |
| round, generation; GENERATION I | Runde, Generation; GENERATION I |
| End of Round, End of Generation | Rundenende, Generationsende |
| Special Event | das besondere Ereignis |
| creepy as a word in a sentence | unheimlich („unheimliche Aktionen“); the penalty itself is Verruf |
| Mayor | der Bürgermeister (the office: das Bürgermeisteramt) |
| University | die Universität (University) |
| Hospital | das Hospital, in the story too (not „Krankenhaus“) |
| VP | VP (as printed) |
| coins, token, card, board, space | Münzen, Marker, Karte, Spielplan, Feld |
| Heart token, Storybook token, voting token | Herz-Marker, Geschichtenbuch-Marker, Abstimmungsmarker |
| Bottle (ingredient) | die Flasche |
| gain, lose, pay, discard, draw | erhalten, verlieren, bezahlen, ablegen, ziehen |
| place | setzen (figures), legen (markers, cards, tiles) |
| to store | bewahren |
| to complete an Experiment, the Masterwork | abschließen, vollenden |
| secret vote, secret bid | geheime Abstimmung, geheimes Gebot |
| heir(s), siblings, Father | Erbe / Erben, Geschwister, Vater |
| their father's work | das Werk ihres Vaters |
| village, town, estate (story) | Dorf, Stadt, Anwesen |
| Yellow Fever, miasma | Gelbfieber, Miasma |
| Endings | „Alle Enden“ on a button („Enden“ alone reads as “to end”), otherwise Enden |

## Style

- English is the source: `full` is translated from the English `full`, `short` from the English
  `short`, never by shortening the German.
- The table is „ihr“, a single player „du“; one page keeps to one of them. Story: past tense,
  slightly old-fashioned, never stiff.
- Neutral wording for players and heirs where the English is neutral; names say nothing about gender.
- German quotation marks „…“ and ‚…‘, dashes as – with spaces.
- `may` is „darf“, `must` is „muss“, `up to` is „bis zu“: never make a rule softer or stricter.
- End-of-round and end-of-generation texts are shown one sentence per step, split after `.`, `!`
  or `?` before a capital. No abbreviations or ordinals with a full stop there („z. B.“,
  „3. Runde“): write „zum Beispiel“, „dritte Runde“.
- Keep `{0}`, `{icon:…}`, `**` and line breaks of the English text; the tests check it. A word that
  the logic fills in has one translation in `phrases.de.json` (`all`) and, where the sentence needs
  another form, one for that text (`only`).
