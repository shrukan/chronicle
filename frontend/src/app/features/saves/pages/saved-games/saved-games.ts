import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  resource,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AppUpdate } from '../../../../core/services/app-update';
import { AudioPlayer } from '../../../../core/services/audio';
import { SCENARIOS } from '../../../../core/services/content';
import { Game, NOT_RESUMED } from '../../../../core/services/game';
import { Settings } from '../../../../core/services/settings';
import { SavedGames } from '../../../../core/services/saved-games';
import { generationNumeral, ROUNDS, roundPosition } from '../../../../core/utils/rounds';
import type { SaveSummary } from '../../../../core/utils/save-migration';
import { Autofocus } from '../../../../shared/directives/autofocus/autofocus';
import { Modal } from '../../../../shared/components/modal/modal';
import { RoundBar } from '../../../../shared/components/round-bar/round-bar';
import { formatDuration } from '../../../../shared/utils/duration';

/** Where a saved game stands, without giving the story away. */
function standing(save: SaveSummary): string {
  if (save.status === 'changed')
    return $localize`Can’t be continued: the story has changed in an update since it was saved.`;
  if (save.status === 'newer') return NOT_RESUMED.newer;
  if (save.finished) return $localize`Finished`;
  if (save.roundsDone >= ROUNDS) return $localize`Final scoring`;
  const { generation, round } = roundPosition(save.roundsDone + 1);
  return $localize`Generation ${generationNumeral(generation)}:generation:, round ${round}:round:`;
}

/** The games saved on this device: tap one to continue it, or delete it. */
@Component({
  selector: 'cr-saved-games',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Autofocus, Modal, NgTemplateOutlet, RoundBar, RouterLink],
  templateUrl: './saved-games.html',
  styleUrl: './saved-games.css',
})
export class SavedGamesPage {
  private readonly savedGames = inject(SavedGames);
  private readonly game = inject(Game);
  private readonly router = inject(Router);
  private readonly audio = inject(AudioPlayer);
  private readonly appUpdate = inject(AppUpdate);
  private readonly settings = inject(Settings);

  /** From the route: the saved games as they were when the page opened (see `knownSaves`). */
  readonly knownSaves = input<SaveSummary[]>();
  private readonly saves = resource({ loader: () => this.savedGames.list() });
  private readonly saved = computed(() =>
    this.saves.hasValue() ? this.saves.value() : this.knownSaves(),
  );
  private readonly lastPlayed = computed(
    () =>
      new Intl.DateTimeFormat(this.settings.dateLocale, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
  );
  protected readonly loaded = computed(() => this.saved() !== undefined);
  protected readonly items = computed(() =>
    (this.saved() ?? []).map((save) => ({
      ...save,
      title: SCENARIOS.find((s) => s.id === save.scenario)?.title ?? save.scenario,
      standing: standing(save),
      /** Under way: the round bar says where it stands, so the text is for screen readers. */
      underWay: save.status === 'ok' && !save.finished && save.roundsDone < ROUNDS,
      /** For the round bar: a finished game shows all rounds played. */
      roundsShown: save.finished ? ROUNDS : save.roundsDone,
      lastPlayed: this.lastPlayed().format(save.savedAt),
      played: formatDuration(save.playTime),
    })),
  );
  /** The saved game whose deletion waits for confirmation. */
  protected readonly toDelete = signal<SaveSummary | undefined>(undefined);

  protected deleteLabel(village: string): string {
    return $localize`Delete the game of ${village}:INTERPOLATION:`;
  }

  protected async open(id: string): Promise<void> {
    this.audio.effect('welcome');
    if ((await this.game.resume(id)) === 'resumed') await this.router.navigate(['/play']);
    else this.saves.reload();
  }

  protected async remove(): Promise<void> {
    const save = this.toDelete();
    this.toDelete.set(undefined);
    if (!save) return;
    await this.savedGames.remove(save.id);
    this.saves.reload();
  }

  /** A newer version saved the game: fetch it and switch to it. */
  protected async update(): Promise<void> {
    await this.appUpdate.check();
    await this.appUpdate.reload();
  }
}
