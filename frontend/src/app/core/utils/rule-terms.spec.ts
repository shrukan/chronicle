import type { Glossary, Out } from '@chronicle/engine';
import { linkable } from '../../features/storybook/utils/panels';
import { termIndex, termLinks } from './rule-terms';

const glossary: Glossary = {
  title: 'Glossary',
  intro: '',
  names: ['Personal Church'],
  groups: [
    {
      id: 'g',
      title: 'All',
      terms: [
        { id: 'church', term: 'Church', text: '', rule: 'places' },
        { id: 'upgrade', term: 'Estate Upgrade', text: '', rule: 'upgrades' },
        { id: 'vanity', term: 'Vanity Estate Upgrade', text: '', rule: 'vanity' },
        { id: 'servant', term: 'Servant', text: '', rule: 'servants', forms: ['Servants'] },
        { id: 'union', term: 'Laborer’s Union', text: '', rule: 'union' },
        { id: 'yay', term: 'Yay', text: '' },
      ],
    },
  ],
};
const german = {
  title: 'Glossar',
  intro: '',
  groups: {},
  terms: {
    church: { term: 'Kirche', text: '', from: '' },
    servant: { term: 'Diener', text: '', from: '', forms: ['Dienern'] },
  },
};

const text = (key: string, kind = 'instruction') => ({ t: 'text', key, kind }) as unknown as Out;

/** The linked words of a page whose texts are their own keys. */
function linked(page: Out[], index = termIndex(glossary)): string[] {
  const links = termLinks(
    index,
    page,
    (key) => key,
    () => ['Ada'],
    linkable,
  );
  // Without markup and placeholders a text is one span.
  return [...links].flatMap(([o, found]) =>
    found.map((l) => `${(o as { key: string }).key.slice(l.start, l.end)} > ${l.rule}`),
  );
}

describe('termLinks', () => {
  it('links the first mention of each term on the page', () => {
    expect(
      linked([text('A Servant visits the Church.'), text('Both Servants leave the Church.')]),
    ).toEqual(['Servant > servants', 'Church > places']);
  });

  it('leaves a word that is part of a tile’s name alone', () => {
    const sentence = 'Take the Church and Personal Church tiles, then visit the Church.';
    const links = termLinks(
      termIndex(glossary),
      [text(sentence)],
      (key) => key,
      () => [],
    );
    expect([...links.values()].flat().map((l) => l.start)).toEqual([
      sentence.lastIndexOf('Church'),
    ]);
  });

  it('takes the longest term, whole words, and either apostrophe', () => {
    expect(linked([text('Build a Vanity Estate Upgrade.')])).toEqual([
      'Vanity Estate Upgrade > vanity',
    ]);
    expect(linked([text('Churchyard, church, Church-goer')])).toEqual([]);
    expect(linked([text("The Laborer's Union")])).toEqual(["Laborer's Union > union"]);
  });

  it('skips the name of a tile that contains a term', () => {
    expect(linked([text('Take the Personal Church tile to the Church.')])).toEqual([
      'Church > places',
    ]);
  });

  it('leaves flavour text and terms without a rule alone', () => {
    expect(linked([text('The Church', 'narrative'), text('Vote Yay')])).toEqual([]);
  });

  it('says which part of a formatted text it is', () => {
    const page = [text('**{0}** visits the Church')];
    const links = termLinks(
      termIndex(glossary),
      page,
      (key) => key,
      () => ['Ada'],
    );
    expect(links.get(page[0]!)).toEqual([
      { span: 1, start: 12, end: 18, rule: 'places', id: 'church' },
    ]);
  });

  it('skips a panel that is a button as a whole, not the mention after it', () => {
    const block = (style: string, ...children: Out[]) =>
      ({ t: 'block', style, children }) as unknown as Out;
    const link = { t: 'link', id: 1, key: 'Go' } as unknown as Out;
    const page = [
      block('hubTitle', text('The Church')),
      block('hubDetails', text('Visit the Church.'), link),
      text('Leave the Church.'),
    ];
    const links = termLinks(
      termIndex(glossary),
      page,
      (key) => key,
      () => [],
      linkable,
    );
    expect([...links.keys()]).toEqual([page[2]]);
  });

  it('finds the forms of another language, with the printed name', () => {
    const index = termIndex(glossary, german);
    expect(linked([text('Geht mit zwei Dienern in die Kirche (Church).')], index)).toEqual([
      'Dienern > servants',
      'Kirche (Church) > places',
    ]);
  });
});
