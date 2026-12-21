import { showFeedback } from '@shared/utils/save-alert';
import { showSaveSuccess, showSaveValidation } from '@shared/utils/save-alert';
import { confirmAction } from '@shared/utils/confirmation';
import { Component, OnInit, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgbModal, NgbModalRef, NgbModalModule, NgbPaginationModule, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { Subscription, finalize, of, switchMap, timer } from 'rxjs';
import {
  AdminBrandCategoryOption,
  AdminBrandDepartmentOption,
  AdminBrandPage,
  AdminBrandRow,
  AdminBrandSort,
  AdminBrandStatusFilter,
  AdminBrandSummary,
  BrandApi,
} from '@data/brands/brand.api';
import { Brand, BrandCategoryMapping } from '../data';
import { extractCategoryApiError } from '../category-admin.mapper';
import { BrandMetricsComponent } from './components/brand-metrics/brand-metrics.component';
import { ThemedSelectComponent, ThemedSelectOption } from '../../products/themed-select/themed-select.component';

const suppliedBrandLogos = new Map<string, {file: string; background: string}>([
  ["NESTLE", { file: 'nestle.webp', background: '#fff' }],
  ["NEXT", { file: 'cola-next.png', background: '#cb0703' }],
  ["COCA COLA", { file: 'coca-cola.jpg', background: '#f80505' }],
  ["KNORR", { file: 'knorr.jpg', background: '#05752b' }],
  ["K&NS", { file: 'k-and-ns.jpg', background: '#e31d26' }],
  ["BAKE PARLOR", { file: 'bake-parlor.jpg', background: '#fc290c' }],
  ["TAPAL", { file: 'tapal.jpg', background: '#f2191d' }],
  ["ROCKET", { file: 'rocket.jpg', background: '#fff' }],
  ["OLPERS", { file: 'olpers.png', background: '#b30f15' }],
  ["PEEK FREANS", { file: 'peek-freans.png', background: '#ed1b24' }],
  ["LAYS", { file: 'lays.png', background: '#ffe500' }],
  ["SHANGRILA", { file: 'shangrila.jpg', background: '#d8181c' }],
  ["NATIONAL", { file: 'national.jpg', background: '#cd0b20' }],
  ["DALDA", { file: 'dalda.jpg', background: '#fff' }],
  ["SUFI", { file: 'sufi.jpg', background: '#f1bc17' }],
]);

function toBrandViewModel(row: AdminBrandRow): Brand {
  const slug = row.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const mappings: BrandCategoryMapping[] = row.categoryId && row.categoryName
    ? [{
        categoryId: row.categoryId,
        categoryName: row.categoryName,
        subCategoryIds: row.departmentId ? [row.departmentId] : [],
        subCategoryNames: row.departmentName ? [row.departmentName] : [],
      }]
    : [];

  return {
    id: row.id,
    name: row.name,
    slug,
    logo: row.image ?? '',
    origin: 'Local (Pakistan)',
    isVerified: true,
    isInHouse: false,
    categoryMappings: mappings,
    categoryNames: row.categoryName ? [row.categoryName] : [],
    subCategoryNames: row.departmentName ? [row.departmentName] : [],
    totalProducts: row.totalProducts,
    rating: 0,
    status: row.status,
    description: '',
  };
}

@Component({
  selector: 'app-brand-list',
  standalone: true,
  imports: [
    CommonModule,
    DecimalPipe,
    FormsModule,
    RouterLink,
    NgbModalModule,
    NgbPaginationModule,
    NgbTooltipModule,
    ThemedSelectComponent,
    BrandMetricsComponent
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './brands.component.html',
  styleUrl: './brands.component.scss',
})
export class BrandsComponent implements OnInit {
  pageSizeOptions: ThemedSelectOption[] = [10, 20, 50].map(size => ({ value: size, label: `${size} / pg` }));
  sortOptions: ThemedSelectOption[] = [
    { value: 'name_asc', label: 'Name: A to Z' },
  ];
  statusOptions: ThemedSelectOption[] = [
    { value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' },
  ];
  get categoryOptions(): ThemedSelectOption[] {
    return this.masterCategories.map(category => ({ value: category.id, label: category.name }));
  }
  get categoryFilterOptions(): ThemedSelectOption[] {
    return [{ value: 'all', label: 'All Categories' }, ...this.categoryOptions];
  }
  title = 'Supermarket Brands & Labels';
  private readonly modalService = inject(NgbModal);
  private readonly brandApi = inject(BrandApi);
  private readonly destroyRef = inject(DestroyRef);
  private listRequest?: Subscription;

  paginatedBrands: Brand[] = [];
  total = 0;
  summary: AdminBrandSummary = {
    all: 0,
    active: 0,
    inactive: 0,
    totalProducts: 0,
    categoriesCount: 0,
  };
  masterCategories: AdminBrandCategoryOption[] = [];
  departments: AdminBrandDepartmentOption[] = [];
  loading = false;
  busy = false;
  saving = false;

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

  searchTerm: string = '';
  selectedCategoryFilter: string = 'all';
  statusFilter: AdminBrandStatusFilter = 'all';
  sortBy: AdminBrandSort = 'name_asc';

  // Pagination
  currentPage: number = 1;
  pageSize: number = 10;

  // Selection
  selectedIds: Set<string> = new Set<string>();

  // Toast

  // Modal form fields
  isEditMode: boolean = false;
  editingBrandId: string | null = null;
  newBrand: Partial<Brand> = {
    name: '',
    origin: 'Local (Pakistan)',
    isVerified: true,
    isInHouse: false,
    status: 'Active',
    logo: '',
    description: ''
  };

  modalSelectedCategoryId: string = '';
  modalSelectedSubCategoryIds: string[] = [];

  ngOnInit(): void {
    this.loadBrands(1);
  }

  get totalBrandProducts(): number {
    return this.summary.totalProducts;
  }

  get brandCounts() {
    return {
      all: this.summary.all,
      active: this.summary.active,
      inactive: this.summary.inactive
    };
  }

  get activeBrandsCount(): number {
    return this.summary.active;
  }

  get subCategoriesForModal(): AdminBrandDepartmentOption[] {
    return this.departments.filter(d => d.categoryId === this.modalSelectedCategoryId);
  }

  get filteredBrands(): Brand[] {
    return this.paginatedBrands;
  }

  get currentEndIndex(): number {
    return Math.min(this.currentPage * this.pageSize, this.total);
  }

  get totalPages(): number {
    return Math.ceil(this.total / this.pageSize) || 1;
  }

  get isAllSelected(): boolean {
    const visible = this.paginatedBrands;
    if (visible.length === 0) return false;
    return visible.every(b => this.selectedIds.has(b.id));
  }

  get selectedCount(): number {
    return this.selectedIds.size;
  }

  loadBrands(page: number, delay = 0): void {
    this.listRequest?.unsubscribe();
    this.currentPage = page;
    this.loading = true;
    this.expandedRowIds.clear();

    const query = {
      categoryId: this.selectedCategoryFilter !== 'all' ? this.selectedCategoryFilter : null,
      search: this.searchTerm.trim(),
      status: this.statusFilter,
      sort: this.sortBy,
      page,
      pageSize: this.pageSize,
    };

    this.listRequest = (delay > 0 ? timer(delay) : of(0)).pipe(
      switchMap(() => this.brandApi.listAdmin(query)),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.loading = false; }),
    ).subscribe({
      next: (result: AdminBrandPage) => {
        this.paginatedBrands = result.data.map(toBrandViewModel);
        this.total = result.total;
        this.summary = result.summary;
        this.masterCategories = result.categories;
        this.departments = result.departments;

        const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
        if (page > lastPage) {
          queueMicrotask(() => {
            if (!this.destroyRef.destroyed && this.currentPage === page) {
              this.loadBrands(lastPage);
            }
          });
        }
      },
      error: err => {
        this.paginatedBrands = [];
        this.total = 0;
        this.triggerToast(extractCategoryApiError(err, 'Could not load brands.'), 'error');
      },
    });
  }

  // Filter & Search Controls
  setStatusFilter(status: AdminBrandStatusFilter) {
    this.statusFilter = status;
    this.loadBrands(1);
  }

  onCategoryFilterChange() {
    this.loadBrands(1);
  }

  onSearchChange() {
    this.loadBrands(1, 300);
  }

  clearSearch() {
    this.searchTerm = '';
    this.loadBrands(1);
  }

  resetFilters() {
    this.searchTerm = '';
    this.statusFilter = 'all';
    this.selectedCategoryFilter = 'all';
    this.sortBy = 'name_asc';
    this.loadBrands(1);
  }

  onSortChange() {
    this.loadBrands(1);
  }

  onPageChange(page: number) {
    this.loadBrands(page);
  }

  onPageSizeChange(size: number) {
    this.pageSize = Number(size);
    this.loadBrands(1);
  }

  // Selection
  toggleSelectAll(event: Event) {
    const checked = (event.target as HTMLInputElement).checked;
    const visible = this.paginatedBrands;
    if (checked) {
      visible.forEach(b => this.selectedIds.add(b.id));
    } else {
      visible.forEach(b => this.selectedIds.delete(b.id));
    }
  }

  toggleSelect(id: string) {
    if (this.selectedIds.has(id)) {
      this.selectedIds.delete(id);
    } else {
      this.selectedIds.add(id);
    }
  }

  isSelected(id: string): boolean {
    return this.selectedIds.has(id);
  }

  clearSelection() {
    this.selectedIds.clear();
  }

  toggleStatus(b: Brand, event?: Event) {
    const input = event?.target as HTMLInputElement | undefined;
    if (this.busy) {
      if (input) input.checked = b.status === 'Active';
      return;
    }

    const nextIsActive = b.status !== 'Active';
    this.busy = true;
    this.brandApi.updateStatusAdmin(b.id, nextIsActive).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.busy = false; }),
    ).subscribe({
      next: updated => {
        const mapped = toBrandViewModel(updated);
        this.triggerToast(`"${mapped.name}" status updated to ${mapped.status}`);
        this.loadBrands(this.currentPage);
      },
      error: err => {
        if (input) input.checked = b.status === 'Active';
        void showSaveValidation(extractCategoryApiError(err, 'Could not update brand status.'));
      },
    });
  }

  async deleteBrand(b: Brand): Promise<void> {
    if (this.busy) return;
    if (!await confirmAction(`Are you sure you want to remove brand "${b.name}"?`) ||
        this.destroyRef.destroyed || this.busy) {
      return;
    }

    this.busy = true;
    this.brandApi.deleteAdmin(b.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.busy = false; }),
    ).subscribe({
      next: () => {
        this.selectedIds.delete(b.id);
        this.triggerToast(`"${b.name}" removed successfully`);
        this.loadBrands(this.currentPage);
      },
      error: err => {
        void showSaveValidation(extractCategoryApiError(err, 'Could not remove brand.'));
      },
    });
  }

  // Modal handlers
  openAddModal(content: unknown) {
    this.isEditMode = false;
    this.editingBrandId = null;
    this.newBrand = {
      name: '',
      origin: 'Local (Pakistan)',
      isVerified: true,
      isInHouse: false,
      status: 'Active',
      logo: '',
      description: ''
    };
    this.modalSelectedCategoryId = this.selectedCategoryFilter !== 'all'
      ? this.selectedCategoryFilter
      : (this.masterCategories[0]?.id ?? '');
    const firstSub = this.departments.find(d => d.categoryId === this.modalSelectedCategoryId);
    this.modalSelectedSubCategoryIds = firstSub ? [firstSub.id] : [];
    this.modalService.open(content, { size: 'lg', centered: true, beforeDismiss: () => !this.saving });
  }

  openEditModal(b: Brand, content: unknown) {
    this.isEditMode = true;
    this.editingBrandId = b.id;
    this.newBrand = { ...b };
    const firstMapping = b.categoryMappings[0];
    if (firstMapping) {
      this.modalSelectedCategoryId = firstMapping.categoryId;
      this.modalSelectedSubCategoryIds = [...firstMapping.subCategoryIds];
    } else {
      this.modalSelectedCategoryId = this.masterCategories[0]?.id ?? '';
      this.modalSelectedSubCategoryIds = [];
    }
    this.modalService.open(content, { size: 'lg', centered: true, beforeDismiss: () => !this.saving });
  }

  toggleModalSubCategory(subId: string) {
    this.modalSelectedSubCategoryIds = this.modalSelectedSubCategoryIds.includes(subId) ? [] : [subId];
  }

  isSubSelected(subId: string): boolean {
    return this.modalSelectedSubCategoryIds.includes(subId);
  }

  saveBrand(modal: NgbModalRef) {
    if (this.saving) return;
    const name = this.newBrand.name?.trim() ?? '';
    const categoryId = this.modalSelectedCategoryId?.trim() ?? '';
    const image = this.newBrand.logo?.trim() || null;

    if (!name) {
      void showSaveValidation('Please provide a valid brand name.');
      return;
    }
    if (name.length > 250) {
      void showSaveValidation('Brand name must be 250 characters or fewer.');
      return;
    }
    if (!categoryId) {
      void showSaveValidation('Please select an associated master category.');
      return;
    }
    if (image && image.length > 500) {
      void showSaveValidation('Logo URL must be 500 characters or fewer.');
      return;
    }

    const payload = {
      name,
      categoryId,
      departmentId: this.modalSelectedSubCategoryIds[0] ?? null,
      isActive: this.newBrand.status !== 'Inactive',
      image,
    };

    const request$ = this.isEditMode && this.editingBrandId
      ? this.brandApi.updateAdmin(this.editingBrandId, payload)
      : this.brandApi.createAdmin(payload);

    this.saving = true;
    request$.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.saving = false; }),
    ).subscribe({
      next: saved => {
        modal.close();
        this.loadBrands(this.isEditMode ? this.currentPage : 1);
        const verb = this.isEditMode ? 'updated' : 'added';
        void showSaveSuccess(`"${saved.name}" ${verb} successfully`);
      },
      error: err => {
        void showSaveValidation(extractCategoryApiError(err, 'Could not save brand.'));
      },
    });
  }

  // Export CSV
  exportCSV(): void {
    if (this.busy) return;
    this.busy = true;

    this.brandApi.exportAdmin({
      categoryId: this.selectedCategoryFilter !== 'all' ? this.selectedCategoryFilter : null,
      search: this.searchTerm.trim(),
      status: this.statusFilter,
      sort: this.sortBy,
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.busy = false; }),
    ).subscribe({
      next: rows => {
        const headers = ['Brand ID', 'Name', 'Products', 'Status'];
        const csvRows = rows.map(b => [
          b.id,
          `"${b.name.replace(/"/g, '""')}"`,
          b.totalProducts,
          b.status
        ]);

        const csvContent = 'data:text/csv;charset=utf-8,' +
          [headers.join(','), ...csvRows.map(e => e.join(','))].join('\n');

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `al-amin-portal-Brands_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        this.triggerToast('Brands exported to CSV successfully');
      },
      error: err => {
        void showSaveValidation(extractCategoryApiError(err, 'Could not export brands.'));
      },
    });
  }

  triggerToast(msg: string, type: 'success' | 'info' | 'warning' | 'error' = 'success'): void {
    showFeedback(msg, type);
  }

  brandArtwork(brand: Pick<Brand, 'name' | 'logo'>): { src: string; background: string } | null {
    if (brand.logo?.trim()) return { src: brand.logo.trim(), background: '#fff' };
    const name = brand.name.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()
      .replace(/['’]/g, '').replace(/[-\s]+/g, ' ').trim();
    const artwork = suppliedBrandLogos.get(name);
    return artwork ? { src: 'assets/brand-logos/' + artwork.file, background: artwork.background } : null;
  }

  onImageError(event: Event): void {
    (event.target as HTMLElement).style.display = 'none';
  }
}

export { BrandsComponent as BrandList, BrandsComponent as Brands };
