import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { Out } from '@chronicle/engine';
import { Game } from '../../../../core/services/game';
import { RulesStore } from '../../../../core/services/rules-store';
import type { TermLink } from '../../../../core/utils/rule-terms';
import type { TextOut } from '../../../../core/utils/story-output';
import { RichText } from '../../../../shared/components/rich-text/rich-text';

/**
 * A box's lines as a list, when the content says they read that way (`list` of a block):
 * separate items behind brass studs, or numbered steps in order.
 */
@Component({
  selector: 'cr-box-lines',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RichText],
  templateUrl: './box-lines.html',
  styleUrl: './box-lines.css',
})
export class BoxLines {
  protected readonly game = inject(Game);
  protected readonly rules = inject(RulesStore);
  readonly lines = input.required<TextOut[][]>();
  readonly numbered = input(false);
  readonly terms = input<ReadonlyMap<Out, TermLink[]>>(new Map());
}
