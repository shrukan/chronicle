import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { SETUP_CONTINUE_KEY, type Out } from '@chronicle/engine';
import { Game } from '../../../../core/services/game';
import { Library } from '../../../../core/services/library';
import { RichText } from '../rich-text/rich-text';
import { ScreenCard } from '../screen-card/screen-card';
import type { TextOut } from '../../../../core/utils/story-output';
import { RulesStore } from '../../../../core/services/rules-store';
import type { TermLink } from '../../../../core/utils/rule-terms';
import { panels, type Panel } from '../../utils/panels';
import { BoxLines } from '../box-lines/box-lines';

/** Renders the engine's output tree. Recursive for blocks and revealed fragments. */
@Component({
  selector: 'cr-story-output',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BoxLines, NgTemplateOutlet, RichText, ScreenCard],
  templateUrl: './story-output.html',
  styleUrl: './story-output.css',
})
export class StoryOutput {
  protected readonly game = inject(Game);
  protected readonly library = inject(Library);
  protected readonly rules = inject(RulesStore);
  readonly items = input.required<Out[]>();
  /** The game's terms on the page that open their rule, by the text they stand in. */
  readonly terms = input<ReadonlyMap<Out, TermLink[]>>(new Map());
  /** The page's only way forward: shown as a button instead of a text link. */
  readonly primaryLink = input<number | undefined>(undefined);
  /** A link drawn by the panel around it: its label stays in the sentence, as plain text. */
  readonly hideLink = input<number | undefined>(undefined);
  protected readonly setupContinue = SETUP_CONTINUE_KEY;

  protected readonly panels = panels;

  /** Whether the item follows a location's action panels (line breaks aside). */
  protected afterPanels(list: (Out | Panel)[], i: number): boolean {
    for (let k = i - 1; k >= 0; k--) {
      if (list[k]!.t === 'br') continue;
      return list[k]!.t === 'panel';
    }
    return false;
  }

  /** Line breaks at the start or end of a block only add empty space. */
  /** A listed box's lines: its texts, in order. */
  protected lines(out: Out[]): TextOut[] {
    return out.filter((o): o is TextOut => o.t === 'text');
  }

  /** What a listed box holds besides its lines (e.g. a box's Accept). */
  protected besideLines(out: Out[]): Out[] {
    return out.filter((o) => o.t !== 'text' && o.t !== 'br');
  }

  protected trim(out: Out[]): Out[] {
    let start = 0,
      end = out.length;
    while (start < end && out[start]!.t === 'br') start++;
    while (end > start && out[end - 1]!.t === 'br') end--;
    return out.slice(start, end);
  }

  /**
   * The original stacks line breaks generously. Boxes and notices bring their own spacing, so
   * breaks next to them go; elsewhere at most one empty line remains.
   */
  protected tidy(out: Out[]): Out[] {
    const boxed = (o: Out | undefined): boolean =>
      o !== undefined &&
      (o.t === 'block' || o.t === 'ui' || (o.t === 'text' && o.kind === 'command'));
    const kept: Out[] = [];
    for (let k = 0; k < out.length; k++) {
      const o = out[k]!;
      if (o.t === 'br') {
        const prev = kept[kept.length - 1];
        let next = k + 1;
        while (out[next]?.t === 'br') next++;
        if (boxed(prev) || boxed(out[next])) continue;
        if (prev?.t === 'br' && kept[kept.length - 2]?.t === 'br') continue;
      }
      kept.push(o);
    }
    return kept;
  }

  protected get setupLabel(): string {
    return this.library.text('@TwineTMProPlayer.setupText', 'Setup');
  }
}
