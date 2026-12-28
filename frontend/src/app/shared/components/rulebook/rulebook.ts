import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { GlossaryTerm, RuleSection } from '@chronicle/engine';
import { RulesStore } from '../../../core/services/rules-store';
import { searchRules } from '../../../core/utils/rules';
import { RichText } from '../../../features/storybook/components/rich-text/rich-text';

/** Any `RuleBlock`, with a paragraph as `text`: one shape for the template. */
interface Block {
  text?: string;
  list?: string[];
  ordered?: boolean;
  example?: string[];
  image?: string;
  alt?: string;
  terms?: GlossaryTerm[];
}

/** The rules of the game: contents with a search, or one section to read. */
@Component({
  selector: 'cr-rulebook',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RichText],
  templateUrl: './rulebook.html',
  styleUrl: './rulebook.css',
})
export class Rulebook {
  protected readonly store = inject(RulesStore);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Sections the current storybook page mentions, listed first. */
  readonly onPage = input<RuleSection[]>([]);
  /** The section to open at. */
  readonly start = input<string>();
  /** A section was opened, or the contents (undefined). */
  readonly opened = output<string | undefined>();

  protected readonly query = signal('');
  protected readonly hits = computed(() => searchRules(this.store.sections(), this.query()));

  /** The section being read; the contents when unset. */
  protected readonly section = linkedSignal(() => this.rule(this.start()));
  /** The part of the glossary it was opened from: the way back leads there. */
  protected readonly from = computed(() => {
    const origin = this.origin();
    return origin?.of === this.section()?.id ? origin?.from : undefined;
  });
  private readonly origin = signal<{ of?: string; from?: RuleSection } | undefined>(undefined);
  protected readonly blocks = computed(
    () => this.section()?.body.map((b): Block => (typeof b === 'string' ? { text: b } : b)) ?? [],
  );
  private readonly index = computed(() => {
    const id = this.section()?.id;
    return this.store.sections().findIndex((s) => s.id === id);
  });
  protected readonly previous = computed(() => this.store.sections()[this.index() - 1]);
  protected readonly next = computed(() =>
    this.section() ? this.store.sections()[this.index() + 1] : undefined,
  );

  private readonly top = viewChild<ElementRef<HTMLElement>>('top');

  /** Opens a section (or the contents), read from its top. */
  protected show(section?: RuleSection, from?: RuleSection): void {
    this.section.set(section);
    this.origin.set({ of: section?.id, from });
    this.opened.emit(section?.id);
    afterNextRender(
      () => {
        // In a game the rules scroll by themselves, on their own page the page does.
        this.host.scrollTop = 0;
        this.host.scrollIntoView?.({ block: 'start' });
        this.top()?.nativeElement.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  /** The section a term of the glossary points to. */
  protected rule(id?: string): RuleSection | undefined {
    return this.store.sections().find((s) => s.id === id);
  }

  protected image(name: string): string {
    return `content/assets/rules/${name}.webp`;
  }
}
