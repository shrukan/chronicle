import { Autofocus } from '../../../../shared/directives/autofocus/autofocus';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  resource,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AudioPlayer } from '../../../../core/services/audio';
import { Game } from '../../../../core/services/game';
import { Install } from '../../../../core/services/install';
import { Library } from '../../../../core/services/library';
import { SavedGames } from '../../../../core/services/saved-games';
import { Settings } from '../../../../core/services/settings';
import { WhatsNew } from '../../../../core/services/whats-new';
import type { SaveSummary } from '../../../../core/utils/save-migration';
import { Modal } from '../../../../shared/components/modal/modal';
import { SettingsPanel } from '../../../../shared/components/settings-panel/settings-panel';
import { TitleScene } from '../../components/title-scene/title-scene';

/**
 * Title screen, laid out like the original's: continue, new game, settings, endings, help – and
 * the saved games, since several can be kept.
 */
@Component({
  selector: 'cr-main-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Autofocus, RouterLink, Modal, SettingsPanel, TitleScene],
  templateUrl: './main-menu.html',
  styleUrl: './main-menu.css',
})
export class MainMenu {
  protected readonly library = inject(Library);
  protected readonly whatsNew = inject(WhatsNew);
  protected readonly install = inject(Install);
  private readonly game = inject(Game);
  private readonly router = inject(Router);
  private readonly audio = inject(AudioPlayer);
  private readonly savedGames = inject(SavedGames);

  /** From the route: the saved games as they were when the menu opened (see `knownSaves`). */
  readonly knownSaves = input<SaveSummary[]>();
  private readonly saves = resource({ loader: () => this.savedGames.list() });
  protected readonly saved = computed(() =>
    this.saves.hasValue() ? this.saves.value() : this.knownSaves(),
  );
  /** When the app starts: "Continue" may still come and move everything. */
  protected readonly waiting = computed(
    () => this.saved() === undefined && this.saves.status() !== 'error',
  );
  /** Continue picks up the game played last that isn't over and still fits the story. */
  protected readonly toContinue = computed(() =>
    this.saved()?.find((s) => s.status === 'ok' && !s.finished),
  );
  /** Stays open when changing the language there starts the app again. */
  protected readonly settingsOpen = signal(inject(Settings).takeLanguageSwitched());

  protected t(key: string, fallback: string): string {
    return this.library.text(key, fallback);
  }

  protected async resume(): Promise<void> {
    const save = this.toContinue();
    if (!save) return;
    this.audio.effect('welcome');
    if ((await this.game.resume(save.id)) === 'resumed') await this.router.navigate(['/play']);
    else this.saves.reload();
  }

  /** A new game is saved next to the others; the one being played stays saved. */
  protected async newGame(): Promise<void> {
    this.game.close();
    this.audio.effect('welcome');
    await this.router.navigate(['/setup']);
  }
}
