import { computed, Injectable, resource, signal } from '@angular/core';
import type { Glossary, Rules } from '@chronicle/engine';
import { glossaryChapter } from '../utils/rules';

async function json<T>(file: string, signal: AbortSignal): Promise<T> {
  const res = await fetch(`content/${file}`, { signal });
  if (!res.ok) throw new Error(`Could not load ${file} (${res.status})`);
  return (await res.json()) as T;
}

/** The rulebook's text; loaded when a page first needs it, offline from the app's cache. */
@Injectable({ providedIn: 'root' })
export class RulesStore {
  private readonly file = resource({
    loader: async ({ abortSignal }): Promise<Rules> => {
      const [rules, glossary] = await Promise.all([
        json<Rules>('rules.en.json', abortSignal),
        // The rulebook can be read without it.
        json<Glossary>('glossary.en.json', abortSignal).catch(() => undefined),
      ]);
      return glossary ? { chapters: [...rules.chapters, glossaryChapter(glossary)] } : rules;
    },
  });

  /** Whether the rules lie open over the storybook; its windows open them too. */
  readonly open = signal(false);

  readonly chapters = computed(() => (this.file.hasValue() ? this.file.value().chapters : []));
  readonly sections = computed(() => this.chapters().flatMap((c) => c.sections));
  readonly failed = computed(() => this.file.status() === 'error');

  retry(): void {
    this.file.reload();
  }
}
