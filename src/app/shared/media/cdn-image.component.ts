import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

@Component({
  selector: 'app-cdn-image',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host(.image-tile-content) img {
      display: block;
      width: 100% !important;
      height: 100% !important;
      object-fit: contain;
    }

    :host(.image-tile-content) .cdn-image-fallback {
      display: flex !important;
      align-items: center;
      justify-content: center;
      width: 100% !important;
      height: 100% !important;
      padding: 0.75rem;
    }

    .cdn-image-fallback {
      background-color: #F6F3F9;
      color: #836999;
    }
  `],
  template: `
    @if (source(); as url) {
      <img [src]="url" [attr.width]="width()" [attr.height]="height()" [alt]="alt()"
        loading="lazy" decoding="async" [style.background-color]="placeholder()" (error)="hideFailed(url)">
    } @else {
      <span class="cdn-image-fallback d-inline-flex align-items-center justify-content-center rounded small text-center"
        [style.width.px]="width()" [style.height.px]="height()"
        role="img" [attr.aria-label]="alt() ? alt() + ' image unavailable' : 'Image unavailable'">Image unavailable</span>
    }
  `,
})
export class CdnImageComponent {
  private readonly configuredCdn = inject(APP_CONFIG).cdnBaseUrl;
  readonly basePath = input.required<string | null>();
  readonly alt = input('');
  readonly width = input(150);
  readonly height = input(150);
  readonly placeholder = input('#F5F3F8');
  readonly cdnBaseUrl = input<string | null>(null);
  readonly fallbackUrl = input<string | null>(null);
  readonly fallbackUrls = input<readonly string[]>([]);
  readonly originalCdnUrl = input<string | null>(null);
  private readonly failed = signal<ReadonlySet<string>>(new Set());

  readonly source = computed(() => {
    const path = this.basePath();
    const cdn = (this.configuredCdn || this.cdnBaseUrl())?.replace(/\/+$/, '');
    const failed = this.failed();
    if (cdn && path) {
      const segments = path.split('/').filter(Boolean);
      if (segments.length && !segments.some(segment => segment === '..' || segment === '.')) {
        const variant = [150, 300, 600, 1200].find(size => size >= this.width()) ?? 1200;
        const source = cdn + '/' + segments.map(encodeURIComponent).join('/') + '/' + variant + '.webp';
        if (!failed.has(source)) return source;
      }
    }
    const original = this.originalCdnUrl();
    if (original && !failed.has(original)) return original;
    const fallback = this.fallbackUrl();
    if (fallback && !failed.has(fallback)) return fallback;
    return this.fallbackUrls().find(url => !failed.has(url)) ?? null;
  });

  hideFailed(url: string): void {
    this.failed.update(failed => new Set(failed).add(url));
  }
}
