import { showFeedback } from '@shared/utils/save-alert';
import { confirmAction } from '@shared/utils/confirmation';
import { showSaveValidation } from '@shared/utils/save-alert';
import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { AuthenticationService } from '@core/auth/auth.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgbDropdownModule, NgbPaginationModule, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { Subscription, finalize, map, of, switchMap, timer } from 'rxjs';
import {
  AdminProductBrandOption,
  AdminProductCategoryOption,
  AdminProductDepartmentOption,
  AdminProductPage,
  AdminProductRow,
  AdminProductSort,
  AdminProductStockFilter,
  AdminProductSummary,
  InventoryExcelUpdateResult,
  ProductApi,
  extractProductApiError,
} from '@data/products/product.api';
import { ProductType } from '../data';
import { ProductMetricsComponent } from './components/product-metrics/product-metrics.component';
import { ThemedSelectComponent, ThemedSelectOption } from '../themed-select/themed-select.component';

function toProductViewModel(row: AdminProductRow): ProductType {
  return {
    id: row.id,
    sku: row.productCode,
    barcode: row.productCode,
    name: row.name,
    image: row.image ?? '',
    sellingPrice: row.price ?? 0,
    price: row.price ?? 0,
    items_left: row.quantity,
    category: row.categoryName ?? 'Unassigned',
    subCategory: row.departmentName ?? '',
    brand: row.brandName ?? 'Unassigned',
    description: row.description,
    branchStock: [],
  };
}

@Component({
  selector: 'app-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NgbPaginationModule,
    NgbDropdownModule,
    NgbTooltipModule,
    RouterLink,
    ProductMetricsComponent,
    ThemedSelectComponent,
  ],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ProductListComponent implements OnInit {
  title = 'Product Catalog & Inventory';
  private readonly authService = inject(AuthenticationService);
  private readonly productApi = inject(ProductApi);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private listRequest?: Subscription;

  readonly visibleColumns = toSignal(
    inject(BreakpointObserver).observe([
      '(min-width: 768px)',
      '(min-width: 992px)',
      '(min-width: 1400px)',
    ]).pipe(map(({ breakpoints }) => {
      if (breakpoints['(min-width: 1400px)']) return 8;
      if (breakpoints['(min-width: 992px)']) return 6;
      if (breakpoints['(min-width: 768px)']) return 4;
      return 3;
    })),
    { requireSync: true },
  );
  currentUser = this.authService.user;

  paginatedProducts: ProductType[] = [];
  total = 0;
  summary: AdminProductSummary = {
    all: 0,
    active: 0,
    inactive: 0,
    inStock: 0,
    outOfStock: 0,
    totalStockUnits: 0,
  };
  categoriesList: AdminProductCategoryOption[] = [];
  departmentsList: AdminProductDepartmentOption[] = [];
  brandsList: AdminProductBrandOption[] = [];
  hasLoaded = false;
  loading = false;
  busy = false;
  selectedInventoryFile: File | null = null;
  uploadingInventory = false;
  inventoryUploadResult: InventoryExcelUpdateResult | null = null;

  selectedCategory = 'all';
  selectedSubCategory = 'all';
  selectedBrand = 'all';
  stockFilter: AdminProductStockFilter = 'all';
  searchTerm = '';
  sortBy: AdminProductSort = 'stock_desc';

  // Pagination
  currentPage = 1;
  pageSize = 10;

  // Selection
  selectedIds: Set<string> = new Set<string>();

  // Responsive row expand state (mobile child rows)
  expandedRowIds = new Set<string>();

  toggleRowExpand(id: string): void {
    if (this.expandedRowIds.has(id)) {
      this.expandedRowIds.delete(id);
    } else {
      this.expandedRowIds.add(id);
    }
  }

  isRowExpanded(id: string): boolean {
    return this.expandedRowIds.has(id);
  }

  // Toast feedback

  ngOnInit(): void {
    this.authService.currentUser$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(u => {
        this.currentUser = u;
      });

    const initialSearch = this.route.snapshot.queryParamMap.get('search')?.trim();
    if (initialSearch) {
      this.searchTerm = initialSearch;
      this.loadProducts(1);
      return;
    }

    this.loadLookups();
  }

  loadLookups(): void {
    this.productApi.getAdminLookups().pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: lookups => {
        this.categoriesList = lookups.categories;
        this.departmentsList = lookups.departments;
        this.brandsList = lookups.brands;
      },
      error: () => {},
    });
  }

  // Metrics getters
  get totalProductsCount(): number {
    return this.summary.all;
  }

  get totalStockUnits(): number {
    return this.summary.totalStockUnits;
  }

  get inStockCount(): number {
    return this.summary.inStock;
  }

  get outStockCount(): number {
    return this.summary.outOfStock;
  }

  get availableSubCategories(): AdminProductDepartmentOption[] {
    return this.selectedCategory === 'all'
      ? this.departmentsList
      : this.departmentsList.filter(d => d.categoryId === this.selectedCategory);
  }

  get availableBrands(): AdminProductBrandOption[] {
    if (this.selectedSubCategory !== 'all') {
      const byDept = this.brandsList.filter(b => b.departmentId === this.selectedSubCategory);
      if (byDept.length > 0) return byDept;
    }
    if (this.selectedCategory !== 'all') {
      const byCat = this.brandsList.filter(b => b.categoryId === this.selectedCategory);
      if (byCat.length > 0) return byCat;
    }
    return this.brandsList;
  }

  get categoryOptions(): ThemedSelectOption[] {
    return [
      { value: 'all', label: 'All Categories' },
      ...this.categoriesList.map(category => ({ value: category.id, label: category.name })),
    ];
  }

  get subCategoryOptions(): ThemedSelectOption[] {
    return [
      { value: 'all', label: 'All Sub Categories' },
      ...this.availableSubCategories.map(department => ({ value: department.id, label: department.name })),
    ];
  }

  get brandOptions(): ThemedSelectOption[] {
    return [
      { value: 'all', label: 'All Brands' },
      ...this.availableBrands.map(brand => ({ value: brand.id, label: brand.name })),
    ];
  }

  sortOptions: ThemedSelectOption[] = [
    { value: 'stock_desc', label: 'Stock: High to Low' },
    { value: 'stock_asc', label: 'Stock: Low to High' },
    { value: 'price_desc', label: 'Price: High to Low' },
    { value: 'price_asc', label: 'Price: Low to High' },
    { value: 'name_asc', label: 'Name: A to Z' },
  ];

  get filteredProducts(): ProductType[] {
    return this.paginatedProducts;
  }

  get currentEndIndex(): number {
    return Math.min(this.currentPage * this.pageSize, this.total);
  }

  // Selection
  get isAllSelected(): boolean {
    const visible = this.paginatedProducts;
    if (visible.length === 0) return false;
    return visible.every(p => this.selectedIds.has(p.id));
  }

  get selectedCount(): number {
    return this.selectedIds.size;
  }

  isSelected(id: string): boolean {
    return this.selectedIds.has(id);
  }

  toggleSelect(id: string): void {
    if (this.selectedIds.has(id)) {
      this.selectedIds.delete(id);
    } else {
      this.selectedIds.add(id);
    }
  }

  toggleSelectAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) {
      this.paginatedProducts.forEach(p => this.selectedIds.add(p.id));
    } else {
      this.paginatedProducts.forEach(p => this.selectedIds.delete(p.id));
    }
  }

  clearSelection(): void {
    this.selectedIds.clear();
  }

  loadProducts(page: number, delay = 0): void {
    this.listRequest?.unsubscribe();
    this.currentPage = page;
    this.loading = true;
    this.expandedRowIds.clear();

    const query = {
      categoryId: this.selectedCategory !== 'all' ? this.selectedCategory : null,
      departmentId: this.selectedSubCategory !== 'all' ? this.selectedSubCategory : null,
      brandId: this.selectedBrand !== 'all' ? this.selectedBrand : null,
      stock: this.stockFilter,
      search: this.searchTerm.trim(),
      sort: this.sortBy,
      page,
      pageSize: this.pageSize,
    };

    this.listRequest = (delay > 0 ? timer(delay) : of(0)).pipe(
      switchMap(() => this.productApi.listAdmin(query)),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.loading = false; }),
    ).subscribe({
      next: (result: AdminProductPage) => {
        this.hasLoaded = true;
        this.paginatedProducts = result.data.map(toProductViewModel);
        this.total = result.total;
        this.summary = result.summary;
        this.categoriesList = result.lookups.categories;
        this.departmentsList = result.lookups.departments;
        this.brandsList = result.lookups.brands;

        const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
        if (page > lastPage) {
          queueMicrotask(() => {
            if (!this.destroyRef.destroyed && this.currentPage === page) {
              this.loadProducts(lastPage);
            }
          });
        }
      },
      error: err => {
        this.paginatedProducts = [];
        this.total = 0;
        this.triggerToast(extractProductApiError(err, 'Could not load products.'), 'warning');
      },
    });
  }

  // Filter & Page controls
  setStockFilter(tab: AdminProductStockFilter): void {
    this.stockFilter = tab;
    if (this.hasLoaded) {
      this.loadProducts(1);
    }
  }

  onSearchChange(): void {
    // Wait for explicit Load click (or Enter key) before querying products.
  }

  clearSearch(): void {
    this.searchTerm = '';
    if (this.hasLoaded) {
      this.loadProducts(1);
    }
  }

  onCategoryChange(): void {
    this.selectedSubCategory = 'all';
    if (this.selectedBrand !== 'all') {
      const stillValid = this.availableBrands.some(b => b.id === this.selectedBrand);
      if (!stillValid) {
        this.selectedBrand = 'all';
      }
    }
  }

  onFilterChange(): void {
    // Filters apply when user clicks Load.
  }

  onSortChange(): void {
    if (this.hasLoaded) {
      this.loadProducts(1);
    }
  }

  onPageChange(page: number): void {
    if (this.hasLoaded) {
      this.loadProducts(page);
    }
  }

  onPageSizeChange(size: number): void {
    this.pageSize = Number(size);
    if (this.hasLoaded) {
      this.loadProducts(1);
    }
  }

  resetAllFilters(): void {
    this.searchTerm = '';
    this.selectedCategory = 'all';
    this.selectedSubCategory = 'all';
    this.selectedBrand = 'all';
    this.stockFilter = 'all';
    this.sortBy = 'stock_desc';
    if (this.hasLoaded) {
      this.loadProducts(1);
    }
  }

  async deleteProduct(product: ProductType): Promise<void> {
    if (this.busy) return;
    if (!await confirmAction(`Are you sure you want to delete "${product.name}" (${product.sku}) from the catalog?`) ||
        this.destroyRef.destroyed || this.busy) {
      return;
    }

    this.busy = true;
    this.productApi.deleteAdmin(product.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.busy = false; }),
    ).subscribe({
      next: () => {
        this.selectedIds.delete(product.id);
        this.triggerToast(`"${product.name}" removed from catalog`, 'warning');
        this.loadProducts(this.currentPage);
      },
      error: err => {
        void showSaveValidation(extractProductApiError(err, 'Could not delete product.'));
      },
    });
  }

  async bulkDelete(): Promise<void> {
    const ids = Array.from(this.selectedIds);
    if (this.busy || ids.length === 0) return;

    if (!await confirmAction(`Are you sure you want to delete ${ids.length} selected product(s)?`) ||
        this.destroyRef.destroyed || this.busy) {
      return;
    }

    this.busy = true;
    this.productApi.bulkDeleteAdmin(ids).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.busy = false; }),
    ).subscribe({
      next: ({ deletedCount }) => {
        this.triggerToast(`${deletedCount} products deleted successfully`, 'warning');
        this.clearSelection();
        this.loadProducts(this.currentPage);
      },
      error: err => {
        void showSaveValidation(extractProductApiError(err, 'Could not delete selected products.'));
      },
    });
  }

  exportCSV(): void {
    if (this.busy) return;
    this.busy = true;

    this.productApi.exportAdmin({
      categoryId: this.selectedCategory !== 'all' ? this.selectedCategory : null,
      departmentId: this.selectedSubCategory !== 'all' ? this.selectedSubCategory : null,
      brandId: this.selectedBrand !== 'all' ? this.selectedBrand : null,
      stock: this.stockFilter,
      search: this.searchTerm.trim(),
      sort: this.sortBy,
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.busy = false; }),
    ).subscribe({
      next: rows => {
        const headers = ['Barcode / SKU', 'Product Name', 'Category', 'SubCategory', 'Brand', 'Price (PKR)', 'Stock', 'Status'];
        const csvRows = rows.map(p => [
          p.productCode,
          `"${p.name.replace(/"/g, '""')}"`,
          `"${(p.categoryName ?? '').replace(/"/g, '""')}"`,
          `"${(p.departmentName ?? '').replace(/"/g, '""')}"`,
          `"${(p.brandName ?? '').replace(/"/g, '""')}"`,
          p.price ?? 0,
          p.quantity,
          p.status,
        ]);

        const csvContent = 'data:text/csv;charset=utf-8,' +
          [headers.join(','), ...csvRows.map(e => e.join(','))].join('\n');

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `al-amin-portal-Product_Catalog_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        this.triggerToast('Product catalog exported to CSV successfully', 'info');
      },
      error: err => {
        void showSaveValidation(extractProductApiError(err, 'Could not export products.'));
      },
    });
  }

  triggerToast(msg: string, type: 'success' | 'info' | 'warning' = 'success'): void {
    showFeedback(msg, type);
  }

  onImageError(event: Event): void {
    (event.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200&auto=format&fit=crop&q=80';
  }

  onInventoryFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (!file) {
      this.selectedInventoryFile = null;
      return;
    }

    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.xls') && !lower.endsWith('.xlsx')) {
      this.selectedInventoryFile = null;
      input.value = '';
      void showSaveValidation('Only Excel files (.xls or .xlsx) are supported.');
      return;
    }

    this.selectedInventoryFile = file;
    this.inventoryUploadResult = null;
  }

  uploadInventoryExcel(input?: HTMLInputElement): void {
    if (!this.selectedInventoryFile || this.uploadingInventory) return;

    this.uploadingInventory = true;
    this.productApi.updateInventoryFromExcel(this.selectedInventoryFile, 'Barcode').pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.uploadingInventory = false; }),
    ).subscribe({
      next: result => {
        this.inventoryUploadResult = result;
        this.selectedInventoryFile = null;
        if (input) input.value = '';
        this.triggerToast(result.message || 'Inventory updated from Excel.', 'success');
        if (this.hasLoaded) {
          this.loadProducts(1);
        }
      },
      error: err => {
        void showSaveValidation(extractProductApiError(err, 'Could not update inventory from Excel.'));
      },
    });
  }

  downloadNotFoundExcel(result: InventoryExcelUpdateResult): void {
    if (!result.file) return;

    const binary = atob(result.file);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const blob = new Blob([bytes], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = result.fileName || 'NotFoundProducts.xlsx';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

export { ProductListComponent as List };
