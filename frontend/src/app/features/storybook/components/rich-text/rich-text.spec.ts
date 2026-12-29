import { TestBed } from '@angular/core/testing';
import { Library } from '../../../../core/services/library';
import { RichText } from './rich-text';

describe('RichText', () => {
  it('renders bold, italic, icons and placeholders', async () => {
    const fixture = TestBed.createComponent(RichText);
    fixture.componentRef.setInput('text', 'Give **{0}** a {icon:S1_HeartToken} *now*');
    fixture.componentRef.setInput('args', ['Ada']);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent?.replace(/\s+/g, ' ').trim()).toBe('Give Ada a Heart Token now');
    expect(el.querySelector('.font-semibold')?.textContent).toBe('Ada');
    expect(el.querySelector('.italic')?.textContent).toBe('now');
    // Without extracted assets the icon shows as a label.
    expect(el.querySelector('.icon-label')?.getAttribute('title')).toBe('S1_HeartToken');
  });

  it('shows the original icon image when assets are available', async () => {
    TestBed.inject(Library).assets.set({
      icons: { S1_HeartToken: 'icons/s1-heart-token.webp' },
      setup: {},
      ui: {},
      music: { title: '', scenario: {} },
      effects: {},
      voiceOver: {},
      missing: [],
    });
    const fixture = TestBed.createComponent(RichText);
    fixture.componentRef.setInput('text', 'A {icon:S1_HeartToken}');
    await fixture.whenStable();

    const img = (fixture.nativeElement as HTMLElement).querySelector('img.icon');
    expect(img?.getAttribute('src')).toBe('content/assets/icons/s1-heart-token.webp');
    expect(img?.getAttribute('alt')).toBe('Heart Token');
  });

  it('makes a term a link that opens its rule instead of a page', async () => {
    const fixture = TestBed.createComponent(RichText);
    fixture.componentRef.setInput('text', 'Take {icon:S1_HeartToken}, then visit the Church.');
    fixture.componentRef.setInput('terms', [
      { span: 2, start: 17, end: 23, rule: 'places', id: 'church' },
    ]);
    const followed: string[] = [];
    fixture.componentInstance.follow.subscribe((t) => followed.push(t.rule, t.id));
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const link = el.querySelector<HTMLAnchorElement>('a.term')!;
    expect(link.textContent).toBe('Church');
    expect(el.textContent).toContain('Heart Token, then visit the Church.');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(followed).toEqual(['places', 'church']);
  });
});
