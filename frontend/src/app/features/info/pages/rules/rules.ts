import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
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

  /** Back to where the rules were opened from; the title if opened directly. */
  protected back(): void {
    if (this.router.lastSuccessfulNavigation()?.previousNavigation) this.location.back();
    else void this.router.navigate(['/']);
  }
}
