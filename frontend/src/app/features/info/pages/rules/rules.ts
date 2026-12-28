import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { Rulebook } from '../../../../shared/components/rulebook/rulebook';

/** The rules of the game on a page of their own (from Help); in a game they open over the page. */
@Component({
  selector: 'cr-rules',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Rulebook],
  templateUrl: './rules.html',
  styleUrl: './rules.css',
})
export class Rules {
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  /** From the address: the section being read, so the browser's Back returns to the one before. */
  readonly section = input<string>();
  /** Whether another page of the app led here. */
  private readonly cameFrom = !!this.router.currentNavigation()?.previousNavigation;

  /** How many sections were opened since the rules were, kept with the browser's history. */
  private get depth(): number {
    return (this.location.getState() as { depth?: number } | null)?.depth ?? 0;
  }

  protected show(section?: string): void {
    void this.router.navigate([], { queryParams: { section }, state: { depth: this.depth + 1 } });
  }

  /** Back to where the rules were opened from; the title if opened directly. */
  protected back(): void {
    if (this.cameFrom) this.location.historyGo(-this.depth - 1);
    else void this.router.navigate(['/']);
  }
}
