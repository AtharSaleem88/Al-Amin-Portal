import { showSaveSuccess, showSaveValidation } from '@shared/utils/save-alert';
import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin, of, switchMap } from 'rxjs';
import { ImageGalleryApi, productCdnPreviewUrls } from '@data/media/image-gallery.api';
import { CatalogImagePreviewComponent } from '@shared/media/catalog-image-preview.component';
import {
  AdminProductBrandOption,
  AdminProductCategoryOption,
  AdminProductDepartmentOption,
  AdminProductRow,
  ProductApi,
  SaveAdminProduct,
  extractProductApiError,
} from '@data/products/product.api';
import { ProductType, SUPERSTORE_COMPETITORS } from '../data';
import { ThemedSelectComponent, ThemedSelectOption } from '../themed-select/themed-select.component';

@Component({
  selector: 'app-manage-product',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ThemedSelectComponent, CatalogImagePreviewComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './manage-product.component.html',
  styleUrl: './manage-product.component.scss',
})
export class ManageProductComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productApi = inject(ProductApi);
  private readonly images = inject(ImageGalleryApi);
  private readonly destroyRef = inject(DestroyRef);
  private pendingImage: File | null = null;
  filePreview: string | null = null;
  imageBasePath: string | null = null;
  barcodeImageUrls: string[] = [];

  isEditMode = false;
  productId: string | null = null;
  pageTitle = 'Add New Product';
  loading = false;
  saving = false;

  masterCategories: AdminProductCategoryOption[] = [];
  allSubCategories: AdminProductDepartmentOption[] = [];
  allBrands: AdminProductBrandOption[] = [];
  competitors: string[] = SUPERSTORE_COMPETITORS;

  selectedCategoryId = '';
  selectedDepartmentId = '';
  selectedBrandId = '';
  isActive = true;
  isTopSelling = false;
  isLandingPage = false;
  alternativeBarcodes: string[] = [];

  newLabelInput = '';

  // Product Model
  product: ProductType = {
    id: '',
    sku: '',
    barcode: '',
    name: '',
    image: '',
    category: '',
    subCategory: '',
    brand: '',
    sellingPrice: 0,
    discountPrice: undefined,
    price: 0,
    items_left: 25,
    description: '',
    priceMatch: true,
    priceMatchCompetitors: ['Imtiaz Super Market', 'Chase Up'],
    labels: ['100% Halal', 'Pre-Cut & Cleaned', 'Fresh Arrival'],
    branchStock: [],
  };

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.clearFilePreview());
    this.route.queryParams
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        const id = typeof params['id'] === 'string' && params['id'].trim() ? params['id'].trim() : null;
        this.loadForm(id);
      });
  }

  private loadForm(id: string | null): void {
    this.clearFilePreview();
    this.imageBasePath = null;
    this.barcodeImageUrls = [];
    this.loading = true;
    this.isEditMode = !!id;
    this.productId = id;
    this.pageTitle = id ? 'Edit Product' : 'Add New Product';

    forkJoin({
      lookups: this.productApi.getAdminLookups(),
      product: id ? this.productApi.getAdmin(id) : of(null as AdminProductRow | null),
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.loading = false; }),
    ).subscribe({
      next: ({ lookups, product }) => {
        this.masterCategories = lookups.categories;
        this.allSubCategories = lookups.departments;
        this.allBrands = lookups.brands;

        if (id && !product) {
          void showSaveValidation('Product could not be found.');
          void this.router.navigate(['/product/list']);
          return;
        }

        if (product) {
          this.applyExistingProduct(product);
        } else {
          this.initializeNewProduct();
        }
      },
      error: err => {
        void showSaveValidation(extractProductApiError(err, 'Could not load product details.'));
      },
    });
  }

  private initializeNewProduct(): void {
    this.isEditMode = false;
    this.productId = null;
    this.pageTitle = 'Add New Product';
    this.isActive = true;
    this.isTopSelling = false;
    this.isLandingPage = false;
    this.alternativeBarcodes = [];

    this.selectedCategoryId = this.masterCategories[0]?.id ?? '';
    const defaultSubs = this.filteredSubCategories;
    this.selectedDepartmentId = defaultSubs[0]?.id ?? '';
    const defaultBrands = this.availableBrands;
    this.selectedBrandId = defaultBrands[0]?.id ?? '';
    this.syncSelectedLabels();

    this.product = {
      ...this.product,
      id: '',
      name: '',
      description: '',
      image: '',
      sellingPrice: 0,
      discountPrice: undefined,
      price: 0,
      items_left: 25,
      branchStock: [],
    };
    this.generateNewBarcode();
  }

  private applyExistingProduct(row: AdminProductRow): void {
    this.isEditMode = true;
    this.productId = row.id;
    this.pageTitle = `Edit Product: ${row.name}`;
    this.selectedCategoryId = row.categoryId ?? '';
    this.selectedDepartmentId = row.departmentId ?? '';
    this.selectedBrandId = row.brandId ?? '';
    this.isActive = row.isActive;
    this.isTopSelling = row.isTopSelling;
    this.isLandingPage = row.isLandingPage;
    this.alternativeBarcodes = [...row.alternativeBarcodes];
    this.imageBasePath = row.imageBasePath;
    this.barcodeImageUrls = productCdnPreviewUrls(row.productCode);

    this.product = {
      ...this.product,
      id: row.id,
      sku: row.productCode,
      barcode: row.productCode,
      name: row.name,
      image: row.image ?? '',
      category: row.categoryName ?? '',
      subCategory: row.departmentName ?? '',
      brand: row.brandName ?? '',
      sellingPrice: row.price ?? 0,
      discountPrice: undefined,
      price: row.price ?? 0,
      items_left: row.quantity,
      description: row.description,
      branchStock: [],
    };
    this.syncSelectedLabels();
  }

  // Cascading Category -> Sub Category
  get filteredSubCategories(): AdminProductDepartmentOption[] {
    if (!this.selectedCategoryId) return this.allSubCategories;
    return this.allSubCategories.filter(s => s.categoryId === this.selectedCategoryId);
  }

  get categoryOptions(): ThemedSelectOption[] {
    const options = this.masterCategories.map(category => ({ value: category.id, label: category.name }));
    return this.selectedCategoryId ? options : [{ value: '', label: 'Unassigned' }, ...options];
  }

  get subCategoryOptions(): ThemedSelectOption[] {
    const options = this.filteredSubCategories.map(category => ({ value: category.id, label: category.name }));
    return [{ value: '', label: 'Unassigned' }, ...options];
  }

  get brandOptions(): ThemedSelectOption[] {
    const available = [...this.availableBrands];
    if (this.selectedBrandId && !available.some(b => b.id === this.selectedBrandId)) {
      const current = this.allBrands.find(b => b.id === this.selectedBrandId);
      if (current) {
        available.unshift(current);
      }
    }
    const options = available.map(brand => ({ value: brand.id, label: brand.name }));
    return [{ value: '', label: 'Unassigned' }, ...options];
  }

  // Cascading Category + Sub Category -> Associated Brands
  get availableBrands(): AdminProductBrandOption[] {
    if (this.selectedDepartmentId) {
      const byDept = this.allBrands.filter(b => b.departmentId === this.selectedDepartmentId);
      if (byDept.length > 0) return byDept;
    }
    if (this.selectedCategoryId) {
      const byCat = this.allBrands.filter(b => b.categoryId === this.selectedCategoryId);
      if (byCat.length > 0) return byCat;
    }
    return this.allBrands;
  }

  onCategoryChange(): void {
    const subs = this.filteredSubCategories;
    this.selectedDepartmentId = subs.length > 0 ? subs[0].id : '';
    this.onSubCategoryChange();
  }

  onSubCategoryChange(): void {
    const brands = this.availableBrands;
    if (brands.length > 0 && !brands.some(b => b.id === this.selectedBrandId)) {
      this.selectedBrandId = brands[0].id;
    }
    this.syncSelectedLabels();
    this.generateNewBarcode();
  }

  private syncSelectedLabels(): void {
    this.product.category = this.masterCategories.find(c => c.id === this.selectedCategoryId)?.name ?? '';
    this.product.subCategory = this.allSubCategories.find(d => d.id === this.selectedDepartmentId)?.name ?? '';
    this.product.brand = this.allBrands.find(b => b.id === this.selectedBrandId)?.name ?? '';
  }

  generateNewBarcode(): void {
    if (!this.isEditMode) {
      const catLabel = this.masterCategories.find(c => c.id === this.selectedCategoryId)?.name || 'GEN';
      const subLabel = this.allSubCategories.find(d => d.id === this.selectedDepartmentId)?.name || 'GN';
      const prefix = catLabel.substring(0, 3).toUpperCase();
      const subPrefix = subLabel.substring(0, 2).toUpperCase();
      this.product.sku = `RW-${prefix}-${subPrefix}${Math.floor(10 + Math.random() * 90)}`;
      this.product.barcode = `8964000${Math.floor(1000 + Math.random() * 9000)}`;
    }
  }

  // Custom Labels (for displaying in product card/cart)
  addLabel(event?: Event): void {
    if (event) {
      event.preventDefault();
    }
    const trimmed = this.newLabelInput.trim();
    if (!trimmed) return;
    if (!this.product.labels) {
      this.product.labels = [];
    }
    if (!this.product.labels.includes(trimmed)) {
      this.product.labels.push(trimmed);
    }
    this.newLabelInput = '';
  }

  removeLabel(label: string): void {
    if (this.product.labels) {
      this.product.labels = this.product.labels.filter(l => l !== label);
    }
  }

  // Competitor Superstores
  isCompetitorSelected(comp: string): boolean {
    return !!this.product.priceMatchCompetitors?.includes(comp);
  }

  toggleCompetitor(comp: string): void {
    if (!this.product.priceMatchCompetitors) {
      this.product.priceMatchCompetitors = [];
    }
    const idx = this.product.priceMatchCompetitors.indexOf(comp);
    if (idx > -1) {
      this.product.priceMatchCompetitors.splice(idx, 1);
    } else {
      this.product.priceMatchCompetitors.push(comp);
    }
  }

  // Image Upload & File Handling
  isDraggingOver = false;

  get hasImagePreview(): boolean {
    return !!(this.filePreview || this.product.image || this.imageBasePath || this.barcodeImageUrls.length);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.readFile(input.files[0]);
      input.value = '';
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver = false;
  }

  onDropFile(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver = false;
    if (event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]) {
      this.readFile(event.dataTransfer.files[0]);
    }
  }

  readFile(file: File): void {
    if (this.saving || this.loading) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size <= 0 || file.size > 5 * 1024 * 1024) {
      void showSaveValidation('Choose a JPEG, PNG, or WebP image up to 5 MB.');
      return;
    }
    this.clearFilePreview();
    this.pendingImage = file;
    this.filePreview = URL.createObjectURL(file);
  }

  removeImage(): void {
    if (this.filePreview) {
      this.clearFilePreview();
      return;
    }
    this.changeImageUrl('');
  }

  changeImageUrl(url: string): void {
    this.clearFilePreview();
    this.product.image = url;
  }

  private clearFilePreview(): void {
    if (this.filePreview) URL.revokeObjectURL(this.filePreview);
    this.filePreview = null;
    this.pendingImage = null;
  }

  saveProduct(): void {
    if (this.saving || this.loading) return;

    const name = this.product.name.trim();
    if (!name) {
      void showSaveValidation('Please enter a Product Name.');
      return;
    }
    if (name.length > 250) {
      void showSaveValidation('Product Name must be 250 characters or fewer.');
      return;
    }
    if (!this.product.sellingPrice || this.product.sellingPrice <= 0) {
      void showSaveValidation('Please enter a valid Selling Price.');
      return;
    }

    const quantity = Number(this.product.items_left ?? 0);
    if (!Number.isInteger(quantity) || quantity < 0) {
      void showSaveValidation('Please enter a valid non-negative whole number for Stock Quantity.');
      return;
    }

    const barcode = (this.product.barcode || this.product.sku || '').trim() ||
      `8964000${Math.floor(1000 + Math.random() * 9000)}`;
    if (barcode.length > 100) {
      void showSaveValidation('Product Barcode / SKU must be 100 characters or fewer.');
      return;
    }

    const description = this.product.description.trim();
    if (description.length > 250) {
      void showSaveValidation('Description must be 250 characters or fewer.');
      return;
    }

    const image = this.product.image.trim() || null;
    if (image && image.length > 500) {
      void showSaveValidation('Image URL must be 500 characters or fewer. Please specify a direct image URL.');
      return;
    }

    const activePrice = (this.product.discountPrice && this.product.discountPrice > 0)
      ? this.product.discountPrice
      : this.product.sellingPrice;

    const payload: SaveAdminProduct = {
      name,
      productCode: barcode,
      description: description || name,
      image,
      price: activePrice,
      quantity,
      categoryId: this.selectedCategoryId || null,
      departmentId: this.selectedDepartmentId || null,
      brandId: this.selectedBrandId || null,
      isActive: this.isActive,
      isTopSelling: this.isTopSelling,
      isLandingPage: this.isLandingPage,
      alternativeBarcodes: this.alternativeBarcodes,
    };

    this.saving = true;
    const pendingImage = this.pendingImage;
    let detailsSaved = false;
    const request$ = this.isEditMode && this.productId
      ? this.productApi.updateAdmin(this.productId, payload)
      : this.productApi.createAdmin(payload);

    request$.pipe(
      switchMap(row => {
        if (!pendingImage) return of(row);

        detailsSaved = true;
        this.productId = row.id;
        this.isEditMode = true;
        this.product.barcode = row.productCode;
        this.pageTitle = `Edit Product: ${row.name}`;
        return this.images.replaceProduct(row.productCode, pendingImage).pipe(
          switchMap(({ cdnImageUrl }) => this.productApi.updateAdmin(row.id, { ...payload, image: cdnImageUrl })),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.saving = false; }),
    ).subscribe({
      next: () => {
        this.clearFilePreview();
        void showSaveSuccess('Product saved successfully.').then(() => {
          void this.router.navigate(['/product/list']);
        });
      },
      error: err => {
        if (detailsSaved) {
          const detail = extractProductApiError(err, err.status === 404
            ? 'There is no image to replace for this barcode in the CDN Product folder. You can save an existing image URL.'
            : 'Try saving again to retry the photo.');
          void showSaveValidation(`Product details were saved. The photo change could not be completed. ${detail}`);
        } else {
          void showSaveValidation(extractProductApiError(err, 'Could not save product.'));
        }
      },
    });
  }
}

export { ManageProductComponent as ManageProduct };
