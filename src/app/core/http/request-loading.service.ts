import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { LoaderMode } from './loader-mode';

/** Quick requests finish within this time and show nothing. */
const SHOW_AFTER = 120;
/** Once shown, the loader stays this long, and bridges short gaps between requests, so that it does not flicker. */
const SHOW_AT_LEAST = 320;
const HIDE_AFTER = 80;
/** A request this slow stops blocking the page and moves to the corner. */
const BLOCK_AT_MOST = 20_000;

@Injectable({ providedIn: 'root' })
export class RequestLoadingService {
  private readonly shown = signal<LoaderMode>('none');
  readonly mode = this.shown.asReadonly();
  private readonly pending = { screen: 0, corner: 0 };
  private shownAt = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private timerTarget?: LoaderMode;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.clearTimer());
  }

  /** Counts a request as running until the returned function is called. Extra calls do nothing. */
  begin(mode: LoaderMode): () => void {
    if (mode === 'none') return () => {};
    let counted: 'screen' | 'corner' | null = mode;
    this.pending[mode]++;
    this.update();
    const limit = mode === 'screen' ? setTimeout(() => {
      this.pending.screen--;
      this.pending.corner++;
      counted = 'corner';
      this.update();
    }, BLOCK_AT_MOST) : undefined;
    return () => {
      if (!counted) return;
      clearTimeout(limit);
      this.pending[counted]--;
      counted = null;
      this.update();
    };
  }

  private update(): void {
    const target: LoaderMode = this.pending.screen ? 'screen' : this.pending.corner ? 'corner' : 'none';
    if (target === this.timerTarget) return;
    this.clearTimer();
    if (target === this.shown()) return;
    const appearing = target === 'screen' || this.shown() === 'none';
    const delay = appearing ? SHOW_AFTER : Math.max(HIDE_AFTER, SHOW_AT_LEAST - (Date.now() - this.shownAt));
    this.timerTarget = target;
    this.timer = setTimeout(() => {
      this.timerTarget = undefined;
      this.shownAt = Date.now();
      this.shown.set(target);
    }, delay);
  }

  private clearTimer(): void {
    clearTimeout(this.timer);
    this.timerTarget = undefined;
  }
}
