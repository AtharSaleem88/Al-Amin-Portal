import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

@Component({
  selector: 'app-cdn-image',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (source(); as url) {
      <img [src]="url" [attr.width]="width()" [attr.height]="height()" [alt]="alt()"
        loading="lazy" decoding="async" [style.background-color]="placeholder()" (error)="failed.set(url)">
    } @else {
      <span class="d-inline-block bg-secondary-subtle rounded"
        [style.width.px]="width()" [style.height.px]="height()"
        role="img" [attr.aria-label]="alt() || 'Image unavailable'"></span>
    }
  `,
})
export class CdnImageComponent {
  private readonly cdn = inject(APP_CONFIG).cdnBaseUrl?.replace(/\/+$/, '');
  readonly basePath = input.required<string | null>();
  readonly alt = input('');
  readonly width = input(150);
  readonly height = input(150);
  readonly placeholder = input('#f3f4f6');
  readonly failed = signal<string | null>(null);
  readonly source = computed(() => {
    const path = this.basePath();
    if (!this.cdn || !path) return null;
    const variant = [150, 300, 600, 1200].find(size => size >= this.width()) ?? 1200;
    const segments = path.split('/').filter(Boolean);
    if (segments.some(segment => segment === '..' || segment === '.')) return null;
    const source = this.cdn + '/' + segments.map(encodeURIComponent).join('/') + '/' + variant + '.webp';
    return this.failed() === source ? null : source;
  });
}
