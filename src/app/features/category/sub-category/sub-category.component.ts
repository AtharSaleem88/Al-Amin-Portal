import { showFeedback } from '@shared/utils/save-alert';
import { CatalogImagePreviewComponent } from '@shared/media/catalog-image-preview.component';
import { showSaveSuccess, showSaveValidation } from '@shared/utils/save-alert';
import { confirmAction } from '@shared/utils/confirmation';
import { Component, OnInit, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NgbModal, NgbModalRef, NgbModalModule, NgbPaginationModule, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { Subscription, finalize, of, switchMap, timer } from 'rxjs';
import {
  AdminDepartmentCategoryOption,
  AdminDepartmentPage,
  AdminDepartmentRow,
  AdminDepartmentSort,
  AdminDepartmentStatusFilter,
  AdminDepartmentSummary,
  DepartmentApi,
} from '@data/categories/department.api';
import { SubCategory } from '../data';
import { extractCategoryApiError } from '../category-admin.mapper';
import { SubCategoryMetricsComponent } from './components/sub-category-metrics/sub-category-metrics.component';
import { ThemedSelectComponent, ThemedSelectOption } from '../../products/themed-select/themed-select.component';

function toSubCategory(row: AdminDepartmentRow): SubCategory {
  const slug = row.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  return {
    id: row.id,
    name: row.name,
    slug,
    parentCategoryId: row.categoryId ?? '',
    parentCategoryName: row.parentCategoryName,
    image: row.image ?? '',
    imageBasePath: row.imageBasePath,
    icon: 'solar:box-linear',
    subSubCategoryCount: 0,
    totalProducts: row.totalProducts,
    status: row.status,
  };
}

@Component({
  selector: 'app-sub-category',
  standalone: true,
  imports: [
    CommonModule,
    DecimalPipe,
    FormsModule,
    NgbModalModule,
    NgbPaginationModule,
    NgbTooltipModule,
    ThemedSelectComponent,
    CatalogImagePreviewComponent,
    SubCategoryMetricsComponent
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './sub-category.component.html',
  styleUrl: './sub-category.component.scss',
})
export class SubCategoryComponent implements OnInit {
  pageSizeOptions: ThemedSelectOption[] = [10, 20, 50, 100].map(size => ({ value: size, label: `${size} / pg` }));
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
    return [
      { value: 'all', label: `All Master Categories (${this.masterCategories.length})` },
      ...this.masterCategories.map(category => ({
        value: category.id,
        label: `${category.name} (${category.subCategoryCount})`
      }))
    ];
  }
  title = 'Sub Categories';
  private readonly route = inject(ActivatedRoute);
  private readonly modalService = inject(NgbModal);
  private readonly departmentApi = inject(DepartmentApi);
  private readonly destroyRef = inject(DestroyRef);
  private listRequest?: Subscription;

  masterCategories: AdminDepartmentCategoryOption[] = [];
  paginatedSubCategories: SubCategory[] = [];
  total = 0;
  summary: AdminDepartmentSummary = {
    all: 0,
    active: 0,
    inactive: 0,
    totalProducts: 0,
    masterCategoriesCount: 0,
  };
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

  selectedCategoryId: string = 'all';
  searchTerm: string = '';
  statusFilter: AdminDepartmentStatusFilter = 'all';
  sortBy: AdminDepartmentSort = 'name_asc';

  // Pagination
  currentPage: number = 1;
  pageSize: number = 10;

  // Selection
  selectedIds: Set<string> = new Set<string>();

  // Toast

  // Add/Edit SubCategory Model
  modalMode: 'add' | 'edit' = 'add';
  subCategoryForm: Partial<SubCategory> = {
    name: '',
    parentCategoryId: '',
    status: 'Active',
    image: ''
  };

  ngOnInit(): void {
    this.route.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const categoryParam = typeof params['category'] === 'string' ? params['category'].trim() : '';
      this.selectedCategoryId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(categoryParam)
        ? categoryParam
        : 'all';
      this.loadSubCategories(1);
    });
  }

  get totalProducts(): number {
    return this.summary.totalProducts;
  }

  get subCategoryCounts() {
    return {
      all: this.summary.all,
      active: this.summary.active,
      inactive: this.summary.inactive
    };
  }

  get activeSubCount(): number {
    return this.summary.active;
  }

  get filteredSubCategories(): SubCategory[] {
    return this.paginatedSubCategories;
  }

  get currentEndIndex(): number {
    return Math.min(this.currentPage * this.pageSize, this.total);
  }

  get totalPages(): number {
    return Math.ceil(this.total / this.pageSize) || 1;
  }

  get isAllSelected(): boolean {
    const visible = this.paginatedSubCategories;
    if (visible.length === 0) return false;
    return visible.every(s => this.selectedIds.has(s.id));
  }

  get selectedCount(): number {
    return this.selectedIds.size;
  }

  loadSubCategories(page: number, delay = 0): void {
    this.listRequest?.unsubscribe();
    this.currentPage = page;
    this.loading = true;
    this.expandedRowIds.clear();

    const query = {
      categoryId: this.selectedCategoryId !== 'all' ? this.selectedCategoryId : null,
      search: this.searchTerm.trim(),
      status: this.statusFilter,
      sort: this.sortBy,
      page,
      pageSize: this.pageSize,
    };

    this.listRequest = (delay > 0 ? timer(delay) : of(0)).pipe(
      switchMap(() => this.departmentApi.listAdmin(query)),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.loading = false; }),
    ).subscribe({
      next: (result: AdminDepartmentPage) => {
        this.paginatedSubCategories = result.data.map(toSubCategory);
        this.total = result.total;
        this.summary = result.summary;
        this.masterCategories = result.categories;

        const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
        if (page > lastPage) {
          queueMicrotask(() => {
            if (!this.destroyRef.destroyed && this.currentPage === page) {
              this.loadSubCategories(lastPage);
            }
          });
        }
      },
      error: err => {
        this.paginatedSubCategories = [];
        this.total = 0;
        this.triggerToast(extractCategoryApiError(err, 'Could not load subcategories.'), 'error');
      },
    });
  }

  // Filter & Search Controls
  setStatusFilter(status: AdminDepartmentStatusFilter) {
    this.statusFilter = status;
    this.loadSubCategories(1);
  }

  onCategoryFilterChange() {
    this.loadSubCategories(1);
  }

  onSearchChange() {
    this.loadSubCategories(1, 300);
  }

  clearSearch() {
    this.searchTerm = '';
    this.loadSubCategories(1);
  }

  resetFilters() {
    this.searchTerm = '';
    this.statusFilter = 'all';
    this.selectedCategoryId = 'all';
    this.sortBy = 'name_asc';
    this.loadSubCategories(1);
  }

  onSortChange() {
    this.loadSubCategories(1);
  }

  onPageChange(page: number) {
    this.loadSubCategories(page);
  }

  onPageSizeChange(size: number) {
    this.pageSize = Number(size);
    this.loadSubCategories(1);
  }

  // Selection Handlers
  toggleSelectAll(event: Event) {
    const checked = (event.target as HTMLInputElement).checked;
    const visible = this.paginatedSubCategories;
    if (checked) {
      visible.forEach(s => this.selectedIds.add(s.id));
    } else {
      visible.forEach(s => this.selectedIds.delete(s.id));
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

  bulkActivate() {
    this.applyBulkStatus(true);
  }

  bulkDeactivate() {
    this.applyBulkStatus(false);
  }

  private applyBulkStatus(isActive: boolean) {
    const ids = Array.from(this.selectedIds);
    if (this.busy || ids.length === 0) return;

    this.busy = true;
    this.departmentApi.bulkUpdateStatusAdmin(ids, isActive).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.busy = false; }),
    ).subscribe({
      next: ({ updatedCount }) => {
        this.triggerToast(
          isActive ? `${updatedCount} subcategories activated` : `${updatedCount} subcategories set to Inactive`
        );
        this.clearSelection();
        this.loadSubCategories(this.currentPage);
      },
      error: err => {
        void showSaveValidation(extractCategoryApiError(err, 'Could not update selected subcategories.'));
      },
    });
  }

  toggleStatus(sub: SubCategory, event?: Event) {
    const input = event?.target as HTMLInputElement | undefined;
    if (this.busy) {
      if (input) input.checked = sub.status === 'Active';
      return;
    }

    const nextIsActive = sub.status !== 'Active';
    this.busy = true;
    this.departmentApi.updateStatusAdmin(sub.id, nextIsActive).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.busy = false; }),
    ).subscribe({
      next: updated => {
        const mapped = toSubCategory(updated);
        this.triggerToast(`"${mapped.name}" status updated to ${mapped.status}`);
        this.loadSubCategories(this.currentPage);
      },
      error: err => {
        if (input) input.checked = sub.status === 'Active';
        void showSaveValidation(extractCategoryApiError(err, 'Could not update subcategory status.'));
      },
    });
  }

  async deleteSubCategory(sub: SubCategory): Promise<void> {
    if (this.busy) return;
    if (!await confirmAction(`Are you sure you want to delete subcategory "${sub.name}"?`) ||
        this.destroyRef.destroyed || this.busy) {
      return;
    }

    this.busy = true;
    this.departmentApi.deleteAdmin(sub.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.busy = false; }),
    ).subscribe({
      next: () => {
        this.selectedIds.delete(sub.id);
        this.triggerToast(`"${sub.name}" deleted successfully`);
        this.loadSubCategories(this.currentPage);
      },
      error: err => {
        void showSaveValidation(extractCategoryApiError(err, 'Could not delete subcategory.'));
      },
    });
  }

  // Modal Handlers
  openAddModal(content: unknown) {
    this.modalMode = 'add';
    this.subCategoryForm = {
      name: '',
      parentCategoryId: this.selectedCategoryId !== 'all'
        ? this.selectedCategoryId
        : (this.masterCategories[0]?.id ?? ''),
      status: 'Active',
      image: ''
    };
    this.modalService.open(content, { centered: true, beforeDismiss: () => !this.saving });
  }

  openEditModal(sub: SubCategory, content: unknown) {
    this.modalMode = 'edit';
    this.subCategoryForm = {
      id: sub.id,
      name: sub.name,
      parentCategoryId: sub.parentCategoryId,
      status: sub.status,
      image: sub.image,
      imageBasePath: sub.imageBasePath,
    };
    this.modalService.open(content, { centered: true, beforeDismiss: () => !this.saving });
  }

  saveSubCategory(modal: NgbModalRef) {
    if (this.saving) return;
    const name = this.subCategoryForm.name?.trim() ?? '';
    const parentCategoryId = this.subCategoryForm.parentCategoryId?.trim() ?? '';
    const image = this.subCategoryForm.image?.trim() || null;

    if (!parentCategoryId) {
      void showSaveValidation('Please select a parent master category.');
      return;
    }
    if (!name) {
      void showSaveValidation('Please enter a subcategory name.');
      return;
    }
    if (name.length > 250) {
      void showSaveValidation('Subcategory name must be 250 characters or fewer.');
      return;
    }
    if (image && image.length > 500) {
      void showSaveValidation('Thumbnail Image URL must be 500 characters or fewer.');
      return;
    }

    const payload = {
      name,
      categoryId: parentCategoryId,
      isActive: this.subCategoryForm.status !== 'Inactive',
      image,
    };

    const request$ = this.modalMode === 'add'
      ? this.departmentApi.createAdmin(payload)
      : this.departmentApi.updateAdmin(this.subCategoryForm.id ?? '', payload);

    this.saving = true;
    request$.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.saving = false; }),
    ).subscribe({
      next: saved => {
        modal.close();
        this.loadSubCategories(this.modalMode === 'add' ? 1 : this.currentPage);
        const verb = this.modalMode === 'add' ? 'created' : 'updated';
        void showSaveSuccess(`Subcategory "${saved.name}" ${verb} successfully`);
      },
      error: err => {
        void showSaveValidation(extractCategoryApiError(err, 'Could not save subcategory.'));
      },
    });
  }

  triggerToast(msg: string, type: 'success' | 'info' | 'warning' | 'error' = 'success'): void {
    showFeedback(msg, type);
  }

  onImageError(event: Event): void {
    (event.target as HTMLElement).style.display = 'none';
  }
}

export { SubCategoryComponent as SubCategoryList, SubCategoryComponent as SubCategory };
