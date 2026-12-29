import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { parseMarkup } from '@chronicle/engine';
import { Library } from '../../../../core/services/library';
import type { TermLink } from '../../../../core/utils/rule-terms';

/** A span, with the punctuation an icon keeps or the term that opens its rule. */
type Part = ReturnType<typeof parseMarkup>[number] & {
  tail?: string;
  tailBold?: boolean;
  term?: TermLink;
};

/** Renders string-table markup: **bold**, *italic*, {icon:NAME}, {0} placeholders. */
@Component({
  selector: 'cr-rich-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rich-text.html',
  styleUrl: './rich-text.css',
})
export class RichText {
  protected readonly library = inject(Library);
  readonly text = input.required<string>();
  readonly args = input<string[]>([]);

  /** Terms in the text that open their rule. */
  readonly terms = input<readonly TermLink[]>();
  /** A term was tapped. */
  readonly follow = output<TermLink>();

  /** The text's spans, with each term as a span of its own. */
  private readonly parts = computed(() => {
    const spans = parseMarkup(this.text(), this.args());
    const terms = this.terms();
    if (!terms?.length) return spans;
    return spans.flatMap((span, i): Part[] => {
      if (span.t !== 'text') return [span];
      const parts: Part[] = [];
      let at = 0;
      for (const term of terms.filter((t) => t.span === i)) {
        const { start, end } = term;
        if (start > at) parts.push({ ...span, text: span.text.slice(at, start) });
        parts.push({ ...span, text: span.text.slice(start, end), term });
        at = end;
      }
      if (at < span.text.length) parts.push({ ...span, text: span.text.slice(at) });
      return parts;
    });
  });

  /**
   * Punctuation right after an icon moves into the icon's span (`tail`), so it can't wrap away,
   * as does a word joined to it by a hyphen (German "[icon]-Marker").
   */
  protected readonly spans = computed(() => {
    const spans: Part[] = [...this.parts()];
    return spans.map((span, i) => {
      const next = spans[i + 1];
      if (span.t !== 'icon' || next?.t !== 'text') return span;
      const tail = /^(?:-\p{L}+)?[.,;:!?)\]…]*/u.exec(next.text)?.[0];
      if (!tail) return span;
      spans[i + 1] = { ...next, text: next.text.slice(tail.length) };
      return { ...span, tail, tailBold: next.bold };
    });
  });

  protected open(event: Event, term: TermLink): void {
    event.preventDefault();
    this.follow.emit(term);
  }

  protected iconLabel(name: string): string {
    return name
      .replace(/^S\d_/, '')
      .replace(/_?Icon$/i, '')
      .replace(/_/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2');
  }
}
