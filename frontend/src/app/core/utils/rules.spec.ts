import type { Out, RuleSection } from '@chronicle/engine';
import {
  glossaryChapter,
  linkTerms,
  plainText,
  rulesFor,
  searchRules,
  searchTerms,
  titleTerms,
  translateRules,
} from './rules';

const SECTIONS: RuleSection[] = [
  {
    id: 'upgrades',
    title: 'Upgrades',
    page: 1,
    terms: ['Estate Upgrade'],
    body: ['Build **one**.'],
  },
  { id: 'vanity', title: 'Vanity', page: 2, terms: ['Vanity Estate Upgrade'], body: ['Scores.'] },
  { id: 'lost', title: 'Servants', page: 3, terms: ['Lost'], body: ['Sent to Lost.'] },
  { id: 'creepy', title: 'Creepy', page: 4, icons: ['Creepy_Icon'], body: ['The mob’s track.'] },
  {
    id: 'end',
    title: 'End',
    page: 5,
    screens: ['endOfGeneration'],
    body: [{ list: ['Store one.'] }],
  },
];
const text = (t: string, kind: 'instruction' | 'narrative' | 'title' = 'instruction') =>
  ({ t: 'text', key: t, kind, args: [] }) as unknown as Out;
const ids = (page: Out[]) => rulesFor(SECTIONS, page, (key) => key).map((s) => s.id);

describe('rulesFor', () => {
  it('finds terms, plurals, icons and screens, in reading order and once', () => {
    const box = { t: 'block', style: 'setup', children: [text('Gain 1 {icon:Creepy_Icon}.')] };
    expect(
      ids([
        text('Place it on Lost.'),
        box as unknown as Out,
        text('Discard two Estate Upgrades. Take it from Lost.'),
        { t: 'ui', ui: 'endOfGeneration', args: {} } as unknown as Out,
      ]),
    ).toEqual(['lost', 'creepy', 'upgrades', 'end']);
  });

  it('takes the longest term only', () => {
    expect(ids([text('Build a Vanity Estate Upgrade.')])).toEqual(['vanity']);
  });

  it('ignores flavour text, titles and everyday words', () => {
    expect(ids([text('Lost', 'narrative'), text('Lost', 'title'), text('He lost it.')])).toEqual(
      [],
    );
  });
});

describe('linkTerms', () => {
  const section = (id: string, terms?: string[]): RuleSection => ({
    id,
    title: id,
    terms,
    body: [],
  });
  const term = (name: string, rule: string, more = {}) => ({
    id: name,
    term: name,
    text: '',
    rule,
    ...more,
  });
  const { chapters } = linkTerms(
    { chapters: [{ title: '', sections: [section('market'), section('track', ['Journal'])] }] },
    {
      title: '',
      intro: '',
      groups: [
        {
          id: 'g',
          title: '',
          terms: [
            term('Farmer’s Market', 'market'),
            term('Town', 'market', { onPage: false }),
            term('Journal, Journal Track', 'other'),
          ],
        },
      ],
    },
  );
  const on = (t: string) => rulesFor(chapters[0]!.sections, [text(t)], (k) => k).map((s) => s.id);

  it('leads a glossary term to its rule, whatever the apostrophe', () => {
    expect(on("Go to the Farmer's Market.")).toEqual(['market']);
    expect(on('Go to the Farmer’s Market.')).toEqual(['market']);
  });

  it('leaves out terms that are on nearly every page', () => {
    expect(on('Go to Town.')).toEqual([]);
  });

  it('takes a section’s own word with all its forms in the glossary', () => {
    expect(on('Your Journal Tracks.')).toEqual(['track']);
  });
});

describe('searchRules', () => {
  const found = (q: string) => searchRules(SECTIONS, q).map((h) => h.section.id);

  it('needs every word, ignores case and the kind of apostrophe', () => {
    expect(found('SENT lost')).toEqual(['lost']);
    expect(found("mob's")).toEqual(['creepy']);
    expect(found('sent mob')).toEqual([]);
    expect(found('  ')).toEqual([]);
  });

  it('matches from the start of a word and ignores the filler of a question', () => {
    expect(found('ervant')).toEqual([]);
    expect(searchRules([{ id: 'c', title: 'C', page: 1, body: ['Score 8VP.'] }], 'vp').length).toBe(
      1,
    );
    expect(found('What is a servant?')).toEqual(['lost']);
  });

  it('shows the match in its sentence, without markup', () => {
    expect(plainText(SECTIONS[0]!)).toBe('Build one.');
    expect(searchRules(SECTIONS, 'one')[0]).toMatchObject({
      before: 'Build ',
      match: 'one',
      after: '.',
    });
  });

  it('lists title matches first', () => {
    const more = [{ id: 'x', title: 'X', page: 9, body: ['About servants.'] }, ...SECTIONS];
    expect(searchRules(more, 'servants').map((h) => h.section.id)).toEqual(['lost', 'x']);
  });
});

describe('searchTerms', () => {
  const terms = [
    { id: 'track', term: 'Journal, Journal Track', text: '' },
    { id: 'r', term: 'Ressource', text: '', forms: ['Ressourcen'], printed: 'Resource' },
    { id: 'j', term: 'Journ', text: '' },
  ];
  const found = (q: string) => searchTerms(terms, q).map((t) => t.id);

  it('knows every name and form, the exact one first', () => {
    expect(found('What is a resource?')).toEqual(['r']);
    expect(found('ressourcen')).toEqual(['r']);
    expect(found('journal track')).toEqual(['track']);
    expect(found('journ')).toEqual(['j', 'track']);
    expect(found('track')).toEqual(['track']);
  });

  it('waits for three letters unless they are the whole name', () => {
    expect(found('jo')).toEqual([]);
    expect(found('')).toEqual([]);
  });
});

describe('titleTerms', () => {
  const term = (id: string, name: string, forms: string[] = [], rule = 'r') => ({
    id,
    term: name,
    text: '',
    forms,
    rule,
  });
  const terms = [
    term('in', 'Ingredient', ['Ingredients']),
    term('park', 'Park'),
    term('s', 'Servant', ['Servants']),
    term('sp', 'Spouse'),
    term('other', 'Servants', [], 'elsewhere'),
  ];
  const about = (title: string) => titleTerms(terms, { id: 'r', title, body: [] }).map((t) => t.id);

  it('finds every term of the section in its title, but not after a dash', () => {
    expect(about('Servants (and Spouse)')).toEqual(['s', 'sp']);
    expect(about('Ingredients - Park')).toEqual(['in']);
    expect(about('Parking')).toEqual([]);
  });
});

describe('in another language', () => {
  const german = translateRules(
    {
      chapters: [
        {
          title: 'Your turn',
          sections: [
            {
              id: 'a',
              title: 'Pieces',
              page: 3,
              terms: ['Self'],
              body: ['One.', { image: 'x', alt: 'A' }],
            },
            { id: 'b', title: 'Lost', page: 4, body: ['Two.'] },
          ],
        },
      ],
    },
    {
      chapters: ['Dein Zug'],
      sections: { a: { title: 'Figuren', body: ['Eins.', { alt: 'Ein A' }], from: '' } },
    },
  );

  it('takes the texts and keeps pages, terms and pictures', () => {
    expect(german.chapters[0]?.title).toBe('Dein Zug');
    expect(german.chapters[0]?.sections[0]).toEqual({
      id: 'a',
      title: 'Figuren',
      page: 3,
      terms: ['Self'],
      body: ['Eins.', { image: 'x', alt: 'Ein A' }],
    });
  });

  it('leaves a section without a translation in English', () => {
    expect(german.chapters[0]?.sections[1]?.title).toBe('Lost');
  });

  it('finds a term by its printed name too', () => {
    const { sections } = glossaryChapter(
      {
        title: 'Glossary',
        intro: '',
        groups: [
          { id: 'p', title: 'Pieces', terms: [{ id: 's', term: 'Servant', text: 'Helps.' }] },
        ],
      },
      {
        title: 'Glossar',
        intro: '',
        groups: { p: 'Figuren' },
        terms: { s: { term: 'Diener', text: 'Hilft.', from: '' } },
      },
    );
    expect(searchRules(sections, 'servant').length).toBe(1);
    expect(searchRules(sections, 'diener').length).toBe(1);
  });
});
