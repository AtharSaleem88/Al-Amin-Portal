import { showFeedback } from '@shared/utils/save-alert';
import { confirmAction } from '@shared/utils/confirmation';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, finalize, forkJoin } from 'rxjs';
import { BrandApi, type Brand } from '@data/brands/brand.api';
import { CategoryApi, type Category, type Department } from '@data/categories/category.api';
import { MediaOwnerType } from '@data/media/media.api';
import { ProductApi, type ProductWrite } from '@data/products/product.api';
import { CdnImageComponent } from '@shared/media/cdn-image.component';
import { ImageUploadComponent } from '@shared/media/image-upload.component';

@Component({
  selector: 'app-product-editor',
  imports: [ReactiveFormsModule, RouterLink, CdnImageComponent, ImageUploadComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-editor.component.html',
})
export class ProductEditorComponent {
  private readonly api = inject(ProductApi);
  private readonly categories = inject(CategoryApi);
  private readonly brands = inject(BrandApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly forms = inject(FormBuilder);
  readonly id = inject(ActivatedRoute).snapshot.queryParamMap.get('id');

  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly gallery = signal<string[]>([]);
  readonly productOwnerType = MediaOwnerType.Product;
  readonly choices = signal<{ categories: Category[]; departments: Department[]; brands: Brand[] } | null>(null);
  readonly form = this.forms.nonNullable.group({
    name: ['', Validators.required],
    description: ['', Validators.required],
    productCode: ['', Validators.required],
    quantity: [0, [Validators.required, Validators.pattern(/^\d+$/), Validators.max(2147483647)]],
    price: this.forms.control<number | null>(null),
    categoryId: this.forms.control<string | null>(null),
    departmentId: this.forms.control<string | null>(null),
    brandId: this.forms.control<string | null>(null),
    isActive: true,
    isTopSelling: false,
    isLandingPage: false,
    barcodes: '',
  });

  constructor() {
    forkJoin({
      categories: this.categories.listCategories(),
      departments: this.categories.listDepartments(),
      brands: this.brands.list(),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: choices => this.choices.set(choices),
      error: () => showFeedback('Catalog choices are currently unavailable.', 'warning'),
    });

    if (!this.id) {
      this.loading.set(false);
      this.loaded.set(true);
      return;
    }

    this.api.get(this.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false)),
    ).subscribe({
      next: product => {
        if (!product) {
          this.error.set('This product is unavailable through the product detail endpoint.');
          return;
        }
        this.form.patchValue({
          ...product,
          barcodes: product.alternativeBarcodes.map(barcode => barcode.barcode).join('\n'),
        });
        this.gallery.set(product.imageGallery ?? []);
        this.loaded.set(true);
      },
      error: () => this.error.set('The product could not be loaded.'),
    });
  }

  save(): void {
    if (!this.loaded() || this.saving()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const { barcodes, ...fields } = this.form.getRawValue();
    const product: ProductWrite = {
      ...fields,
      imageUrl: null,
      alternativeBarcodes: barcodes.split('\n').map(value => value.trim()).filter(Boolean),
    };
    this.mutate(this.id ? this.api.update(this.id, product) : this.api.create(product), 'Product saved.');
  }

  async remove(): Promise<void> {
    const id = this.id;
    if (!id || !this.loaded() || this.saving()) return;
    if ((await confirmAction('Confirm deletion of this product.', 'Delete this product?')) && !this.destroyRef.destroyed && this.id === id && !this.saving()) {
      this.mutate(this.api.delete(id), 'Product deleted.');
    }
  }

  refreshGallery(id: string): void {
    this.api.get(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: product => this.gallery.set(product?.imageGallery ?? []),
      error: () => showFeedback('The image gallery could not be refreshed.', 'warning'),
    });
  }

  private mutate(operation: Observable<unknown>, message: string): void {
    this.saving.set(true);
    this.error.set('');
    operation.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving.set(false)),
    ).subscribe({
      next: () => {
        this.form.markAsPristine();
        showFeedback(message);
        void this.router.navigate(['/product/list'], { queryParams: { search: this.form.controls.productCode.value } });
      },
      error: () => showFeedback('The product change could not be saved.', 'error'),
    });
  }
}
