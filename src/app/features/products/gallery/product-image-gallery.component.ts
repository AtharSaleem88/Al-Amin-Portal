import { ChangeDetectionStrategy, Component, DestroyRef, TemplateRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { BehaviorSubject, Observable, catchError, combineLatest, debounceTime, map, of, startWith, switchMap } from 'rxjs';
import { CategoryApi } from '@data/categories/category.api';
import { MediaApi, MediaOwnerType } from '@data/media/media.api';
import { ProductApi } from '@data/products/product.api';
import { CdnImageComponent } from '@shared/media/cdn-image.component';
import { ImageUploadComponent } from '@shared/media/image-upload.component';

interface ImageOwner {
  id: string;
  name: string;
  productCode?: string;
  image?: string | null;
  imageBasePath?: string | null;
  cdnImageUrl?: string | null;
}

type GalleryState =
  | { status: 'choose-category' | 'loading' | 'error' }
  | { status: 'ready'; items: ImageOwner[]; total: number; pages: number };

type ImageDetail =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; owner: ImageOwner; paths: string[] };

@Component({
  selector: 'app-product-image-gallery',
  imports: [ReactiveFormsModule, CdnImageComponent, ImageUploadComponent],
  templateUrl: './product-image-gallery.component.html',
  styleUrl: './product-image-gallery.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductImageGalleryComponent {
  private readonly products = inject(ProductApi);
  private readonly categories = inject(CategoryApi);
  private readonly media = inject(MediaApi);
  private readonly modal = inject(NgbModal);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh = new BehaviorSubject(0);
  private readonly refreshDetail = new BehaviorSubject(0);
  private readonly term = signal('');
  private readonly savedCategoryImages = signal<ReadonlyMap<string, string>>(new Map());

  readonly ownerTypes = MediaOwnerType;
  readonly ownerType = signal(MediaOwnerType.Product);
  readonly categoryId = signal('');
  readonly page = signal(1);
  readonly search = new FormControl('', { nonNullable: true });
  readonly selection = signal<{ owner: ImageOwner; type: MediaOwnerType } | null>(null);
  readonly pageSize = 24;

  readonly mediaConfig = toSignal(this.media.config().pipe(catchError(() => of(null))));
  readonly categoryOptions = toSignal(this.categories.listCategories().pipe(catchError(() => of([]))), {
    initialValue: [],
  });

  private readonly browseRequest = computed(() => ({
    type: this.ownerType(),
    categoryId: this.categoryId(),
    term: this.term(),
    page: this.term() ? this.page() : 1,
  }));

  readonly state = toSignal(combineLatest([toObservable(this.browseRequest), this.refresh]).pipe(
    switchMap(([request]) => {
      if (request.type === MediaOwnerType.Product && request.term) {
        return this.products.search(request.term, request.page, this.pageSize).pipe(
          map((result): GalleryState => ({
            status: 'ready', items: result.data, total: result.total, pages: result.totalPages,
          })),
          startWith<GalleryState>({ status: 'loading' }),
          catchError(() => of<GalleryState>({ status: 'error' })),
        );
      }
      if (request.type === MediaOwnerType.Product && !request.categoryId) {
        return of<GalleryState>({ status: 'choose-category' });
      }

      return this.listOwners(request.type, request.categoryId).pipe(
        map((items): GalleryState => ({
          status: 'ready', items, total: items.length, pages: Math.ceil(items.length / this.pageSize),
        })),
        startWith<GalleryState>({ status: 'loading' }),
        catchError(() => of<GalleryState>({ status: 'error' })),
      );
    }),
  ));

  readonly visibleItems = computed(() => {
    const state = this.state();
    if (state?.status !== 'ready') return [];
    if (this.ownerType() === MediaOwnerType.Product && this.term()) return state.items;
    const start = (this.page() - 1) * this.pageSize;
    const items = state.items.slice(start, start + this.pageSize);
    if (this.ownerType() !== MediaOwnerType.Category) return items;

    const savedImages = this.savedCategoryImages();
    return items.map(item => this.withCategoryImage(item, savedImages.get(item.id)));
  });

  readonly detail = toSignal(combineLatest([toObservable(this.selection), this.refreshDetail]).pipe(
    switchMap(([selected]) => {
      if (!selected) return of(null);
      const { owner, type } = selected;
      if (type === MediaOwnerType.Category) {
        return of<ImageDetail>({ status: 'ready', owner, paths: [] });
      }
      if (type === MediaOwnerType.Product) {
        return this.products.get(owner.id).pipe(
          map((product): ImageDetail => product
            ? { status: 'ready', owner: product, paths: product.imageGallery ?? [] }
            : { status: 'error' }),
          startWith<ImageDetail>({ status: 'loading' }),
          catchError(() => of<ImageDetail>({ status: 'error' })),
        );
      }
      return this.listOwners(type, '').pipe(
        map((items): ImageDetail => {
          const current = items.find(item => item.id === owner.id);
          return current ? { status: 'ready', owner: current, paths: [] } : { status: 'error' };
        }),
        startWith<ImageDetail>({ status: 'loading' }),
        catchError(() => of<ImageDetail>({ status: 'error' })),
      );
    }),
  ));

  constructor() {
    this.search.valueChanges.pipe(
      map(value => value.trim()),
      debounceTime(300),
      takeUntilDestroyed(),
    ).subscribe(value => {
      if (this.ownerType() === MediaOwnerType.Product && value === this.search.value.trim() && value !== this.term()) {
        this.applySearch(value);
      }
    });
  }

  selectType(type: MediaOwnerType): void {
    this.ownerType.set(type);
    this.search.setValue('', { emitEvent: false });
    this.applySearch('');
  }

  selectCategory(id: string): void {
    this.categoryId.set(id);
    this.search.setValue('', { emitEvent: false });
    this.applySearch('');
  }

  applySearch(value = this.search.value.trim()): void {
    this.page.set(1);
    this.term.set(value);
  }

  openImages(owner: ImageOwner, template: TemplateRef<unknown>): void {
    this.selection.set({ owner, type: this.ownerType() });
    const ref = this.modal.open(template, {
      size: 'lg', scrollable: true, centered: true, ariaLabelledBy: 'gallery-image-title',
    });
    ref.hidden.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.selection.set(null));
  }

  reload(): void {
    this.savedCategoryImages.set(new Map());
    this.refresh.next(this.refresh.value + 1);
  }

  imageUploaded(url?: string): void {
    const selected = this.selection();
    if (selected?.type === MediaOwnerType.Category && url) {
      this.savedCategoryImages.update(images => new Map(images).set(selected.owner.id, url));
      this.selection.set({ ...selected, owner: this.withCategoryImage(selected.owner, url) });
      return;
    }
    this.refreshDetail.next(this.refreshDetail.value + 1);
    this.reload();
  }

  private withCategoryImage(owner: ImageOwner, url?: string): ImageOwner {
    return url ? { ...owner, imageBasePath: null, image: url, cdnImageUrl: url } : owner;
  }

  displayPath(owner: ImageOwner): string | null {
    const path = owner.imageBasePath;
    return path && path !== this.mediaConfig()?.placeholderBasePath ? path : null;
  }

  private listOwners(type: MediaOwnerType, categoryId: string): Observable<ImageOwner[]> {
    if (type === MediaOwnerType.Category) return this.categories.listCategories();
    if (type === MediaOwnerType.Department) return this.categories.listDepartments();
    return this.products.listImagesByCategory(categoryId);
  }
}
