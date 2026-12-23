import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject } from '@angular/core';
import { RequestLoadingService } from '@core/http/request-loading.service';

/** The customer app's branded loader. It covers the page, or sits in the corner without blocking it. */
@Component({
  selector: 'app-request-loader',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="request-loader-layer" role="status" [attr.data-mode]="loading.mode()">
      @if (loading.mode() !== 'none') {
        <div class="request-loader">
          <span class="request-loader__smile" aria-hidden="true"><img src="assets/images/al-amin-smile.svg" alt=""></span>
          <span class="request-loader__copy"><strong>Life. Stocked.</strong><span>Loading…</span></span>
          <span class="request-loader__track" aria-hidden="true"></span>
        </div>
      }
    </div>
  `,
  styleUrl: './request-loader.component.scss',
})
export class RequestLoaderComponent {
  readonly loading = inject(RequestLoadingService);

  constructor() {
    const document = inject(DOCUMENT);
    // Focus stays where it is, so open popups keep it. Keys are held back instead, as clicks are by the cover.
    const holdKeys = (event: Event) => {
      if (this.loading.mode() !== 'screen') return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    const keyEvents = ['keydown', 'keypress', 'keyup'];
    // The window sees keys before any popup's own listeners.
    const view = document.defaultView;
    keyEvents.forEach(name => view?.addEventListener(name, holdKeys, true));
    effect(() => document.body.classList.toggle('request-loading', this.loading.mode() !== 'none'));
    inject(DestroyRef).onDestroy(() => {
      keyEvents.forEach(name => view?.removeEventListener(name, holdKeys, true));
      document.body.classList.remove('request-loading');
    });
  }
}
