import { computed, inject, Injectable, resource, signal } from '@angular/core';
import type { Glossary, GlossaryTranslation, Rules, RulesTranslation } from '@chronicle/engine';
import { termIndex } from '../utils/rule-terms';
import { glossaryChapter, linkTerms, translateRules } from '../utils/rules';
import { Settings } from './settings';

async function json<T>(file: string, signal: AbortSignal): Promise<T> {
  const res = await fetch(`content/${file}`, { signal });
  if (!res.ok) throw new Error(`Could not load ${file} (${res.status})`);
  return (await res.json()) as T;
}

/** The rulebook's text; loaded when a page first needs it, offline from the app's cache. */
@Injectable({ providedIn: 'root' })
export class RulesStore {
  private readonly settings = inject(Settings);

  private readonly file = resource({
    params: () => this.settings.language(),
    loader: async ({ params: language, abortSignal }) => {
      // Only the rulebook itself is needed; without the others it is in English, or shorter.
      const optional = <T>(file: string) =>
        json<T>(file, abortSignal).catch((): T | undefined => undefined);
      const own = <T>(file: string) =>
        language === 'en' ? undefined : optional<T>(`${file}.${language}.json`);
      const [book, glossary, rules, terms] = await Promise.all([
        json<Rules>('rules.en.json', abortSignal),
        optional<Glossary>('glossary.en.json'),
        own<RulesTranslation>('rules'),
        own<GlossaryTranslation>('glossary'),
      ]);
      const english = glossary ? linkTerms(book, glossary) : book;
      const { chapters } = rules ? translateRules(english, rules) : english;
      return {
        translated: !!rules,
        terms: glossary && termIndex(glossary, terms),
        chapters: glossary ? [...chapters, glossaryChapter(glossary, terms)] : chapters,
      };
    },
  });

  /** Whether the rules lie open over the storybook; its windows open them too. */
  readonly open = signal(false);
  /** The section they open at; the contents when unset. */
  readonly start = signal<string | undefined>(undefined);
  /** The term they were opened with, explained on top of the section. */
  readonly startTerm = signal<string | undefined>(undefined);

  show(section?: string, term?: string): void {
    this.start.set(section);
    this.startTerm.set(term);
    this.open.set(true);
  }

  readonly chapters = computed(() => (this.file.hasValue() ? this.file.value().chapters : []));
  readonly sections = computed(() => this.chapters().flatMap((c) => c.sections));
  /** The game's terms as the pages write them. */
  readonly terms = computed(() => (this.file.hasValue() ? this.file.value().terms : undefined));
  readonly translated = computed(() => this.file.hasValue() && this.file.value().translated);
  readonly failed = computed(() => this.file.status() === 'error');

  retry(): void {
    this.file.reload();
  }
}
