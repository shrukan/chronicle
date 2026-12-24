import { computed, Injectable, resource, signal } from '@angular/core';
import type { Rules } from '@chronicle/engine';

/** The rulebook's text; loaded when a page first needs it, offline from the app's cache. */
@Injectable({ providedIn: 'root' })
export class RulesStore {
  private readonly file = resource({
    loader: async ({ abortSignal }): Promise<Rules> => {
      const res = await fetch('content/rules.en.json', { signal: abortSignal });
      if (!res.ok) throw new Error(`Could not load the rules (${res.status})`);
      return (await res.json()) as Rules;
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
