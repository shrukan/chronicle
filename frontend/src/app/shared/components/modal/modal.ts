import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Settings } from '../../../core/services/settings';
import { TapGuard } from '../../../core/services/tap-guard';
import { ModalStack, type StackedModal } from './modal-stack';

/**
 * A modal dialog on the native `<dialog>` element (focus trap, Esc and top layer for free).
 * Open while `open` is true; `dismissable` allows closing with Esc, Back or a tap outside. Several
 * open dialogs queue up (see ModalStack).
 */
@Component({
  selector: 'cr-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './modal.html',
  styleUrl: './modal.css',
})
export class Modal implements StackedModal {
  readonly open = input(true);
  readonly label = input('');
  readonly dismissable = input(false);
  readonly fullscreen = input(false);
  /** Opens in front of a dialog already shown, which comes back when this one closes. */
  readonly inFront = input(false);
  protected readonly settings = inject(Settings);
  protected readonly soundLabel = computed(() =>
    this.settings.muted() ? $localize`Turn sound on` : $localize`Mute all sound`,
  );
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    const guard = inject(TapGuard);
    const stack = inject(ModalStack);
    inject(DestroyRef).onDestroy(() => stack.release(this));
    effect(() => {
      if (this.open()) stack.request(this, this.inFront());
      else stack.release(this);
    });
    // Only the first waiting dialog is shown; the next one opens when it closes.
    effect(() => {
      const d = this.dialog().nativeElement;
      const show = this.open() && stack.active() === this;
      if (show === d.open) return;
      if (show) d.showModal();
      else d.close();
      guard.restart();
    });
    // The second half of a double tap stops before it reaches a button (Enter clicks too).
    afterNextRender(() =>
      this.dialog().nativeElement.addEventListener(
        'click',
        (e) => {
          if (!guard.tooSoon()) return;
          e.stopPropagation();
          e.preventDefault();
        },
        { capture: true },
      ),
    );
  }

  /** The browser's Back while this dialog is in front: closes it like Esc would. */
  back(): boolean {
    if (!this.dismissable()) return false;
    this.closed.emit();
    return true;
  }

  protected onCancel(e: Event): void {
    if (!this.dismissable()) e.preventDefault();
    else this.closed.emit();
  }

  /** Whether the press began outside: selecting text and letting go out there doesn't close. */
  private pressedOutside = false;

  /**
   * Returns nothing on purpose: Angular cancels an event whose handler returns `false`, and a
   * cancelled press no longer opens a drop-down list.
   */
  protected onPress(e: MouseEvent): void {
    // With a drop-down list open, the tap only closes that list.
    this.pressedOutside = this.outside(e) && !this.listOpen();
  }

  protected onClick(e: MouseEvent): void {
    if (this.dismissable() && this.pressedOutside && this.outside(e)) this.closed.emit();
    this.pressedOutside = false;
  }

  /** Browsers that don't know `:open` show their own list, which keeps the tap to itself. */
  private listOpen(): boolean {
    const lists = [...this.dialog().nativeElement.querySelectorAll('select')];
    return lists.some((l) => CSS.supports('selector(:open)') && l.matches(':open'));
  }

  /** On the backdrop, whose events go to the dialog too, as do those on its frame. */
  private outside(e: MouseEvent): boolean {
    const d = this.dialog().nativeElement;
    if (e.target !== d) return false;
    const r = d.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  }
}
