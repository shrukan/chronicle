# Glossary: German

Rules for every German text (`strings.de.json`, `phrases.de.json`, `ui.de.json`, `frontend/src/locale/messages.de.json`).
There is no known German edition, so players have English boards and cards in front of them.

**German everywhere. The printed English name follows in brackets only where players need it to find
a place, a card or an action space**: „Ausbau (Estate Upgrade)“. Cubes, pieces and icons carry no
name, so theirs are German only.

- Brackets in rules texts only, at the first mention on each page; not in titles or story text (the
  rulebook's own headings have them, for looking up).
- The bracket is never inflected or pluralised: „zwei Ausbauten (Estate Upgrade)“.
- Names of single cards, tiles and tokens (not kinds) and the scenario titles stay as printed.

## Terms

Names follow the game's gothic tone („Lebenswerk“, not „Meisterwerk“); words the rules use all the
time stay plain („Wissen“, „Zutat“).

| English | German |
| --- | --- |
| Knowledge; Biology, Chemistry, Engineering | das Wissen; Biologie, Chemie, Technik („1 Wissen in Chemie“, „Chemie-Wissen“) |
| Occult (Knowledge) | okkultes Wissen |
| Resource, Ingredient | die Ressource, die Zutat |
| Experiment, Masterwork (Experiment) | das Experiment, das Lebenswerk (Lebenswerk-Experiment) |
| Servant, Caretaker | der Diener, der Handlanger |
| Spouse | der Ehepartner |
| Town, Estate (board areas) | die Stadt, das Anwesen |
| Storybook, Storybook token | das Geschichtenbuch, der Geschichtenbuch-Marker |
| Insanity, Creepy, Angry Mob (tracks) | Wahnsinn (Wahnsinnsleiste), Unheimlichkeit (Unheimlichkeitsleiste), Wütender Mob (Mob-Leiste) |
| Suspicion | der Verdacht (Verdachtsmarker) |
| Chemical, Animal, Gear, Body (ingredients) | die Chemikalie, das Tier, das Zahnrad, die Leiche; „Bottle“: die Flasche |
| Heart token | der Herz-Marker |
| Stored Experiment | das bewahrte Experiment (to store: bewahren) |
| Special Event | das besondere Ereignis |

With brackets:

| English | German |
| --- | --- |
| Estate Upgrade | der Ausbau, die Ausbauten (Estate Upgrade) |
| Vanity (Estate) Upgrade | der Prunkbau, die Prunkbauten (Vanity Estate Upgrade) |
| Storage Shed | der Lagerschuppen (Storage Shed) |
| Self | die eigene Figur (Self): the bracket at every first mention, as it means one particular piece |
| Quarters, Lost (areas) | die Gemächer (Quarters; plural), Verschollen (Lost) |
| Journal Track, Research Track | die Tagebuchleiste (Journal), die Forschungsleiste |
| Journal | das Tagebuch (Journal) |
| Yay, Nay (voting tokens) | Ja (Yay), Nein (Nay); links and results without brackets; der Abstimmungsmarker |
| Village Chronicle | die Dorfchronik (Village Chronicle) |
| Compulsion, Maladjustment (cards) | die Obsession (Compulsion), die Obsessionskarte; der Makel (Maladjustment), die Makelkarte |
| Perform Experiment, Record Knowledge, Estate Affairs (action spaces) | Experiment durchführen (Perform Experiment), Wissen festhalten (Record Knowledge), Anwesen verwalten (Estate Affairs) |

## Places: German, with the printed name in brackets

„wenn jemand die Kirche (Church) besucht“

| Printed | German |
| --- | --- |
| Church, Town Hall | die Kirche (Church), das Rathaus (Town Hall) |
| Blacksmith, Cemetery | die Schmiede (Blacksmith), der Friedhof (Cemetery) |
| Farmer's Market, Library | der Bauernmarkt (Farmer's Market), die Bibliothek (Library) |
| Traveling Caravan | die Fahrende Karawane (Traveling Caravan) |
| Laborer's Union, Builder's Office | die Arbeitergewerkschaft (Laborer's Union), das Baubüro (Builder's Office) |
| University | die Universität (University) |
| Park, Hospital | der Park, das Hospital (the same word, no brackets) |

The same word as part of the story is German: a blacksmith who speaks is „der Schmied“.

## German

| English | German |
| --- | --- |
| round, generation | Runde, Generation |
| End of Round, End of Generation | Rundenende, Generationsende |
| Hospital | Hospital, in the story too (not „Krankenhaus“) |
| to complete an Experiment, the Masterwork | abschließen, vollenden |
| Mayor | der Bürgermeister (the office: das Bürgermeisteramt) |
| player, Start Player | Spieler, Startspieler |
| VP | VP (as printed) |
| coins, token, card, board, space | Münzen, Marker, Karte, Spielplan, Feld |
| gain, lose, pay, discard, draw, place | erhalten, verlieren, bezahlen, ablegen, ziehen, setzen (figures) / legen |
| secret vote, secret bid | geheime Abstimmung, geheimes Gebot |
| heir(s), siblings, Father | Erbe / Erben, Geschwister, Vater |
| their father's work | das Werk ihres Vaters |
| village, town, estate (story) | Dorf, Stadt, Anwesen |
| Yellow Fever, miasma | Gelbfieber, Miasma |
| GENERATION I | GENERATION I |
| Endings | „Alle Enden“ on a button („Enden“ alone reads as “to end”), otherwise Enden |

## Style

- English is the source: `full` is translated from the English `full`, `short` from the English
  `short`, never by shortening the German.
- The table is „ihr“, a single player „du“. Story: past tense, slightly old-fashioned, never stiff.
- Neutral wording for players and heirs where the English is neutral; names say nothing about gender.
- German quotation marks „…“ and ‚…‘, dashes as – with spaces.
- `may` is „darf“, `must` is „muss“, `up to` is „bis zu“: never make a rule softer or stricter.
- End-of-round and end-of-generation texts are shown one sentence per step, split after `.`, `!`
  or `?` before a capital. No abbreviations or ordinals with a full stop there („z. B.“,
  „3. Runde“): write „zum Beispiel“, „dritte Runde“.
- Keep `{0}`, `{icon:…}`, `**` and line breaks of the English text; the tests check it. A word that
  the logic fills in has one translation in `phrases.de.json` (`all`) and, where the sentence needs
  another form, one for that text (`only`).
