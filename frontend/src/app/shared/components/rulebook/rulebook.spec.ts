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

async function open(onPage: RuleSection[] = []) {
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ chapters: [{ title: 'Rules', sections: [lost, end] }] })),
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

  it('searches as you type and keeps the results on the way back', async () => {
    const { fixture, el, tap } = await open();
    const input = el.querySelector('input')!;
    input.value = 'lost';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(el.querySelector('mark')?.textContent).toBe('Lost');
    expect(el.querySelectorAll('.sections button').length).toBe(1);
    await tap('Servants');
    await tap('Search results');
    expect(el.querySelector('input')?.value).toBe('lost');
  });
});
