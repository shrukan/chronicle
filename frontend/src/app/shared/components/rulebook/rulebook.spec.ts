import { TestBed } from '@angular/core/testing';
import type { RuleSection } from '@chronicle/engine';
import { Rulebook } from './rulebook';

const lost: RuleSection = { id: 'lost', title: 'Servants', page: 11, body: ['Sent to **Lost**.'] };
const end: RuleSection = {
  id: 'end',
  title: 'End of a Round',
  page: 22,
  body: [
    { ordered: true, list: ['Collect.', 'Pass.'] },
    { image: 'x', alt: 'A picture' },
  ],
};

const glossary = {
  title: 'Terms',
  intro: 'In short.',
  groups: [
    {
      id: 'p',
      title: 'Pieces',
      terms: [
        { id: 's', term: 'Servant', text: 'A helper.', rule: 'lost', forms: ['Servants'] },
        { id: 'l', term: 'Lost', text: 'Out of play.', rule: 'lost' },
      ],
    },
  ],
};

async function open(onPage: RuleSection[] = []) {
  const files: Record<string, unknown> = {
    'content/rules.en.json': { chapters: [{ title: 'Rules', sections: [lost, end] }] },
    'content/glossary.en.json': glossary,
  };
  vi.stubGlobal('fetch', (url: string) =>
    Promise.resolve(url in files ? Response.json(files[url]) : new Response('', { status: 404 })),
  );
  const fixture = TestBed.createComponent(Rulebook);
  fixture.componentRef.setInput('onPage', onPage);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const tap = async (label: string) => {
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(label))!.click();
    await fixture.whenStable();
  };
  return { fixture, el, tap };
}

describe('Rulebook', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lists the rules of the page first', async () => {
    const { el } = await open([end]);
    expect([...el.querySelectorAll('h3')].map((h) => h.textContent)).toEqual([
      'On this page',
      'Rules',
      'Terms',
    ]);
    expect(el.querySelector('.on-page button')?.textContent).toContain('End of a Round');
  });

  it('opens a section, moves on and returns to the contents', async () => {
    const { el, tap } = await open();
    expect(el.querySelector('.on-page')).toBeNull();
    await tap('Servants');
    expect(el.querySelector('article')?.textContent).toContain('page 11');
    await tap('End of a Round');
    expect(el.querySelectorAll('ol li').length).toBe(2);
    expect(el.querySelector('img')?.getAttribute('alt')).toBe('A picture');
    await tap('All rules');
    expect(el.querySelector('input')).not.toBeNull();
  });

  it('explains the terms and leads to their rules', async () => {
    const { el, tap } = await open();
    await tap('Pieces');
    expect(el.querySelector('.terms strong')?.textContent).toContain('Servant');
    // The glossary is not a page of the rulebook.
    expect(el.querySelector('.page')).toBeNull();
    await tap('A helper.');
    expect(el.querySelector('article')?.textContent).toContain('page 11');
    await tap('‹');
    expect(el.querySelector('.terms')).not.toBeNull();
  });

  it('searches as you type and keeps the results on the way back', async () => {
    const { fixture, el, tap } = await open();
    const input = el.querySelector('input')!;
    input.value = 'lost';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(el.querySelector('mark')?.textContent).toBe('Lost');
    expect(el.querySelector('.terms button')?.textContent).toContain('Out of play.');
    await tap('Sent to');
    expect(el.querySelector('.short')?.textContent).toContain('Out of play.');
    await tap('Search results');
    expect(el.querySelector('input')?.value).toBe('lost');
  });

  it('explains in short the term it was opened with, or the one a section is named after', async () => {
    const { fixture, el, tap } = await open();
    await tap('Servants');
    expect(el.querySelector('.short')?.textContent).toContain('A helper.');
    await tap('End of a Round');
    expect(el.querySelector('.short')).toBeNull();
    fixture.componentRef.setInput('startTerm', 'l');
    fixture.componentRef.setInput('start', 'lost');
    await fixture.whenStable();
    expect(el.querySelector('.short')?.textContent).toContain('Out of play.');
  });

  it('opens at a section, with the contents one step back', async () => {
    const { fixture, el, tap } = await open();
    fixture.componentRef.setInput('start', 'lost');
    await fixture.whenStable();
    expect(el.querySelector('article h3')?.textContent).toBe('Servants');
    await tap('All rules');
    expect(el.querySelector('input[type=search]')).not.toBeNull();
  });
});
