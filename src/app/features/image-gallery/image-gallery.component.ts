import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, TemplateRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { BehaviorSubject, catchError, combineLatest, debounceTime, map, of, startWith, switchMap } from 'rxjs';
import { GalleryItem, ImageGalleryApi, productCdnPreviewUrls } from '@data/media/image-gallery.api';
import { MediaApi, MediaOwnerType } from '@data/media/media.api';
import { CdnImageComponent } from '@shared/media/cdn-image.component';
import { ImageUploadComponent } from '@shared/media/image-upload.component';

type GalleryOwnerType = MediaOwnerType.Category | MediaOwnerType.Department | MediaOwnerType.Product;
type GalleryPreview = GalleryItem & { previewUrls?: string[] };


type GalleryState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; items: GalleryPreview[]; total: number; pages: number; directPreview?: boolean };

@Component({
  selector: 'app-image-gallery',
  imports: [ReactiveFormsModule, CdnImageComponent, ImageUploadComponent],
  templateUrl: './image-gallery.component.html',
  styleUrl: './image-gallery.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageGalleryComponent {
  private readonly gallery = inject(ImageGalleryApi);
  private readonly media = inject(MediaApi);
  private readonly modal = inject(NgbModal);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh = new BehaviorSubject(0);
  private readonly term = signal('');
  private readonly directBarcode = signal('');
  private readonly savedImages = signal<ReadonlyMap<string, string>>(new Map());

  readonly ownerTypes = MediaOwnerType;
  readonly ownerType = signal<GalleryOwnerType>(MediaOwnerType.Category);
  readonly page = signal(1);
  readonly search = new FormControl('', { nonNullable: true });
  readonly selection = signal<{ owner: GalleryItem; type: GalleryOwnerType } | null>(null);
  readonly pageSize = 24;

  readonly mediaConfig = toSignal(this.media.config().pipe(catchError(() => of(null))));
  private readonly browseRequest = computed(() => ({
    type: this.ownerType(),
    term: this.term(),
    directBarcode: this.directBarcode(),
    page: this.ownerType() === MediaOwnerType.Product ? this.page() : 1,
  }));

  readonly state = toSignal(combineLatest([toObservable(this.browseRequest), this.refresh]).pipe(
    switchMap(([request]) => {
      if (request.type === MediaOwnerType.Product) {
        return this.gallery.products(request.term, request.page, this.pageSize).pipe(
          map((result): GalleryState => result.total === 0 && request.directBarcode
            ? this.previewBarcode(request.directBarcode)
            : { status: 'ready', ...result }),
          startWith<GalleryState>({ status: 'loading' }),
          catchError(error => of(
            request.directBarcode && error instanceof HttpErrorResponse && [0, 404, 502, 503, 504].includes(error.status)
              ? this.previewBarcode(request.directBarcode)
              : this.loadError(error, 'Product images could not be loaded.'),
          )),
        );
      }

      const isCategory = request.type === MediaOwnerType.Category;
      const images = isCategory ? this.gallery.categories() : this.gallery.subcategories();
      return images.pipe(
        map((items): GalleryState => ({
          status: 'ready', items, total: items.length, pages: Math.ceil(items.length / this.pageSize),
        })),
        startWith<GalleryState>({ status: 'loading' }),
        catchError(error => of(this.loadError(error,
          isCategory ? 'Category images could not be loaded.' : 'Subcategory images could not be loaded.'))),
      );
    }),
  ));

  private previewBarcode(barcode: string): GalleryState {
    const previewUrls = productCdnPreviewUrls(barcode);
    return {
      status: 'ready',
      items: [{ id: barcode, name: barcode, productCode: barcode, previewUrls }],
      total: 1,
      pages: 1,
      directPreview: true,
    };
  }

  private loadError(error: unknown, fallback: string): GalleryState {
    const title = error instanceof HttpErrorResponse ? error.error?.title : null;
    return { status: 'error', message: typeof title === 'string' && title.trim() ? title : fallback };
  }

  readonly visibleItems = computed(() => {
    const state = this.state();
    if (state?.status !== 'ready') return [];
    const start = (this.page() - 1) * this.pageSize;
    const items = this.ownerType() === MediaOwnerType.Product ? state.items : state.items.slice(start, start + this.pageSize);
    const savedImages = this.savedImages();
    return items.map(item => this.withSavedImage(item, savedImages.get(item.id)));
  });

  constructor() {
    this.search.valueChanges.pipe(
      map(value => value.trim()),
      debounceTime(300),
      takeUntilDestroyed(),
    ).subscribe(value => {
      if (this.ownerType() === MediaOwnerType.Product && value === this.search.value.trim() && value !== this.term()) {
        this.applySearch(value, false);
      }
    });
  }

  selectType(type: GalleryOwnerType): void {
    if (type !== this.ownerType()) this.savedImages.set(new Map());
    this.ownerType.set(type);
    this.search.setValue('', { emitEvent: false });
    this.applySearch('');
  }

  applySearch(value = this.search.value.trim(), allowDirect = true): void {
    this.page.set(1);
    this.term.set(value);
    this.directBarcode.set(allowDirect && productCdnPreviewUrls(value).length ? value : '');
  }

  openImages(owner: GalleryItem, template: TemplateRef<unknown>): void {
    this.selection.set({ owner, type: this.ownerType() });
    const ref = this.modal.open(template, {
      size: 'lg', scrollable: true, centered: true, ariaLabelledBy: 'gallery-image-title',
    });
    ref.hidden.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.selection.set(null));
  }

  reload(): void {
    this.savedImages.set(new Map());
    this.refresh.next(this.refresh.value + 1);
  }

  imageUploaded(url?: string): void {
    const selected = this.selection();
    if (selected && url) {
      this.savedImages.update(images => new Map(images).set(selected.owner.id, url));
      this.selection.set({ ...selected, owner: this.withSavedImage(selected.owner, url) });
      return;
    }
    this.reload();
  }

  private withSavedImage(owner: GalleryPreview, url?: string): GalleryPreview {
    return url ? { ...owner, imageBasePath: null, image: url } : owner;
  }

  displayPath(owner: GalleryItem): string | null {
    if (this.ownerType() !== MediaOwnerType.Product && owner.image) return null;
    const path = owner.imageBasePath;
    return path && path !== this.mediaConfig()?.placeholderBasePath ? path : null;
  }
}
