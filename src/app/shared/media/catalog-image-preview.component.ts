import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap } from 'rxjs';
import { MediaApi } from '@data/media/media.api';
import { CdnImageComponent } from './cdn-image.component';

@Component({
  selector: 'app-catalog-image-preview',
  imports: [CdnImageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-cdn-image class="image-tile-content d-block w-100 h-100"
      [basePath]="path()" [cdnBaseUrl]="config()?.cdnBaseUrl ?? null" [fallbackUrl]="url()?.trim() || null"
      [fallbackUrls]="fallbackUrls()"
      [width]="size()" [height]="size()" [alt]="alt()" />
  `,
  styles: [`:host { display: block; overflow: hidden; }`],
})
export class CatalogImagePreviewComponent {
  readonly url = input<string | null>(null);
  readonly basePath = input<string | null>(null);
  readonly size = input(96);
  readonly fallbackUrls = input<readonly string[]>([]);
  readonly alt = input('Image preview');
  private readonly requestedPath = computed(() => this.url()?.trim() ? null : this.basePath());
  private readonly media = inject(MediaApi);
  readonly config = toSignal(toObservable(this.requestedPath).pipe(
    switchMap(path => path ? this.media.config().pipe(catchError(() => of(null))) : of(null)),
  ), { initialValue: null });
  readonly path = computed(() => this.requestedPath() === this.config()?.placeholderBasePath ? null : this.requestedPath());
}
