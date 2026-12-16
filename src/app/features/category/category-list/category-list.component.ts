import { confirmAction } from '@shared/utils/confirmation';
import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterModule } from '@angular/router';
import { NgbDropdownModule, NgbModal, NgbPaginationModule, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { EMPTY, Observable, Subscription, expand, finalize, map, of, reduce, switchMap, timer } from 'rxjs';
import {
  AdminCategoryPage,
  AdminCategorySort,
  AdminCategoryStatusFilter,
  AdminCategorySummary,
  CategoryApi,
} from '@data/categories/category.api';
import { MasterCategory } from '../data';
import { extractCategoryApiError, toMasterCategory } from '../category-admin.mapper';
import { Categories } from './components/categories/categories';
import { CategoryAddComponent } from '../category-add/category-add.component';
import { CategoryEditComponent } from '../category-edit/category-edit.component';
import { ThemedSelectComponent, ThemedSelectOption } from '../../products/themed-select/themed-select.component';

@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [
    CommonModule,
    DecimalPipe,
    FormsModule,
    RouterLink,
    RouterModule,
    Categories,
    NgbDropdownModule,
    NgbPaginationModule,
    NgbTooltipModule,
    ThemedSelectComponent,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './category-list.component.html',
  styleUrl: './category-list.component.scss',
})
export class CategoryListComponent implements OnInit {
  pageSizeOptions: ThemedSelectOption[] = [10, 20, 50].map(size => ({ value: size, label: `${size} / pg` }));
  sortOptions: ThemedSelectOption[] = [
    { value: 'priority_asc', label: 'Priority: 1 to 10' },
    { value: 'priority_desc', label: 'Priority: 10 to 1' },
    { value: 'name_asc', label: 'Name: A to Z' },
    { value: 'subcats_desc', label: 'Subcategories Count' },
  ];
  title = 'MASTER CATEGORIES';
  private readonly modalService = inject(NgbModal);
  private readonly categoryApi = inject(CategoryApi);
  private readonly destroyRef = inject(DestroyRef);
  private listRequest?: Subscription;

  openEditCategory(category: MasterCategory): void {
    const modal = this.modalService.open(CategoryEditComponent, {
      size: 'lg',
      centered: true,
      scrollable: true,
      backdrop: 'static',
      ariaLabelledBy: 'edit-master-category-title',
    });
    modal.componentInstance.category = { ...category };
    modal.result.then(() => {
      this.loadCategories(this.currentPage);
    }, () => {});
  }

  openAddCategory(): void {
    const modal = this.modalService.open(CategoryAddComponent, {
      size: 'lg',
      centered: true,
      scrollable: true,
      backdrop: 'static',
      ariaLabelledBy: 'add-master-category-title',
    });
    modal.result.then(() => {
      this.loadCategories(1);
    }, () => {});
  }

  paginatedCategories: MasterCategory[] = [];
  total = 0;
  summary: AdminCategorySummary = {
    all: 0,
    active: 0,
    inactive: 0,
    totalSubCategories: 0,
    totalProducts: 0,
  };
  loading = false;
  busy = false;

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

  // Filter & Search
  searchTerm: string = '';
  statusFilter: AdminCategoryStatusFilter = 'all';
  sortBy: AdminCategorySort = 'priority_asc';

  // Pagination
  currentPage: number = 1;
  pageSize: number = 10;

  // Selection
  selectedIds: Set<string> = new Set<string>();

  // Feedback notifications
  toastMessage: string | null = null;
  toastType: 'success' | 'info' | 'warning' = 'success';

  ngOnInit(): void {
    this.loadCategories(1);
  }

  get categoryCounts() {
    return {
      all: this.summary.all,
      active: this.summary.active,
      inactive: this.summary.inactive
    };
  }

  get filteredCategories(): MasterCategory[] {
    return this.paginatedCategories;
  }

  get currentEndIndex(): number {
    return Math.min(this.currentPage * this.pageSize, this.total);
  }

  get totalPages(): number {
    return Math.ceil(this.total / this.pageSize) || 1;
  }

  get isAllSelected(): boolean {
    const visible = this.paginatedCategories;
    if (visible.length === 0) return false;
    return visible.every(c => this.selectedIds.has(c.id));
  }

  get selectedCount(): number {
    return this.selectedIds.size;
  }

  loadCategories(page: number, delay = 0): void {
    this.listRequest?.unsubscribe();
    this.currentPage = page;
    this.loading = true;
    this.expandedRowIds.clear();

    const query = {
      search: this.searchTerm.trim(),
      status: this.statusFilter,
      sort: this.sortBy,
      page,
      pageSize: this.pageSize,
    };

    this.listRequest = (delay > 0 ? timer(delay) : of(0)).pipe(
      switchMap(() => this.categoryApi.listAdmin(query)),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.loading = false; }),
    ).subscribe({
      next: (result: AdminCategoryPage) => {
        this.paginatedCategories = result.data.map(toMasterCategory);
        this.total = result.total;
        this.summary = result.summary;

        const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
        if (page > lastPage) {
          queueMicrotask(() => {
            if (!this.destroyRef.destroyed && this.currentPage === page) {
              this.loadCategories(lastPage);
            }
          });
        }
      },
      error: err => {
        this.paginatedCategories = [];
        this.total = 0;
        this.triggerToast(extractCategoryApiError(err, 'Could not load master categories.'), 'warning');
      },
    });
  }

  // Filter & Search Controls
  setStatusFilter(status: AdminCategoryStatusFilter): void {
    this.statusFilter = status;
    this.loadCategories(1);
  }

  onSearchChange(): void {
    this.loadCategories(1, 300);
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.loadCategories(1);
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.statusFilter = 'all';
    this.sortBy = 'priority_asc';
    this.loadCategories(1);
  }

  onSortChange(): void {
    this.loadCategories(1);
  }

  onPageChange(page: number): void {
    this.loadCategories(page);
  }

  onPageSizeChange(size: number): void {
    this.pageSize = Number(size);
    this.loadCategories(1);
  }

  // Selection Handlers
  toggleSelectAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const visible = this.paginatedCategories;
    if (checked) {
      visible.forEach(c => this.selectedIds.add(c.id));
    } else {
      visible.forEach(c => this.selectedIds.delete(c.id));
    }
  }

  toggleSelect(id: string): void {
    if (this.selectedIds.has(id)) {
      this.selectedIds.delete(id);
    } else {
      this.selectedIds.add(id);
    }
  }

  isSelected(id: string): boolean {
    return this.selectedIds.has(id);
  }

  clearSelection(): void {
    this.selectedIds.clear();
  }

  bulkActivate(): void {
    this.applyBulkStatus(true);
  }

  bulkDeactivate(): void {
    this.applyBulkStatus(false);
  }

  private applyBulkStatus(isActive: boolean): void {
    const ids = Array.from(this.selectedIds);
    if (this.busy || ids.length === 0) return;

    this.busy = true;
    this.categoryApi.bulkUpdateStatusAdmin(ids, isActive).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.busy = false; }),
    ).subscribe({
      next: ({ updatedCount }) => {
        this.triggerToast(
          isActive ? `${updatedCount} departments activated` : `${updatedCount} departments set to Inactive`,
          isActive ? 'success' : 'warning'
        );
        this.clearSelection();
        this.loadCategories(this.currentPage);
      },
      error: err => {
        this.triggerToast(extractCategoryApiError(err, 'Could not update selected departments.'), 'warning');
      },
    });
  }

  // Status Toggle
  toggleStatus(cat: MasterCategory, event: Event): void {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    if (this.busy) {
      input.checked = cat.status === 'Active';
      return;
    }

    const nextIsActive = cat.status !== 'Active';
    this.busy = true;
    this.categoryApi.updateStatusAdmin(cat.id, nextIsActive).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.busy = false; }),
    ).subscribe({
      next: updated => {
        const mapped = toMasterCategory(updated);
        this.triggerToast(`"${mapped.name}" status updated to ${mapped.status}`, 'info');
        this.loadCategories(this.currentPage);
      },
      error: err => {
        input.checked = cat.status === 'Active';
        this.triggerToast(extractCategoryApiError(err, 'Could not update category status.'), 'warning');
      },
    });
  }

  // Export CSV
  exportCSV(): void {
    if (this.busy) return;
    this.busy = true;

    this.fetchAllFilteredForExport().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.busy = false; }),
    ).subscribe({
      next: rows => {
        const headers = ['Department ID', 'Name', 'Priority', 'Subcategories', 'Total Items', 'Created By', 'Status'];
        const csvRows = rows.map(c => [
          c.id,
          `"${c.name.replace(/"/g, '""')}"`,
          c.priority ?? 1,
          c.subCategoryCount,
          c.totalProducts,
          c.createdBy,
          c.status
        ]);

        const csvContent = 'data:text/csv;charset=utf-8,' +
          [headers.join(','), ...csvRows.map(e => e.join(','))].join('\n');

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `al-amin-portal-Master_Categories_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        this.triggerToast('Master categories exported to CSV successfully', 'success');
      },
      error: err => {
        this.triggerToast(extractCategoryApiError(err, 'Could not export master categories.'), 'warning');
      },
    });
  }

  private fetchAllFilteredForExport(): Observable<MasterCategory[]> {
    const fetchPage = (page: number) => this.categoryApi.listAdmin({
      search: this.searchTerm.trim(),
      status: this.statusFilter,
      sort: this.sortBy,
      page,
      pageSize: 100,
    });

    return fetchPage(1).pipe(
      expand(res => {
        const loaded = res.page * res.pageSize;
        return loaded < res.total ? fetchPage(res.page + 1) : EMPTY;
      }),
      map(res => res.data.map(toMasterCategory)),
      reduce((acc, items) => acc.concat(items), [] as MasterCategory[]),
    );
  }

  // Toast Trigger
  triggerToast(message: string, type: 'success' | 'info' | 'warning' = 'success'): void {
    this.toastMessage = message;
    this.toastType = type;
    setTimeout(() => {
      if (this.toastMessage === message) this.toastMessage = null;
    }, 3500);
  }

  // Calculate percentage of highest category
  getRelativeWidth(products: number): number {
    return Math.min(100, Math.round((products / 342) * 100));
  }

  // Fallback for image load failure
  onImageError(event: Event): void {
    (event.target as HTMLElement).style.display = 'none';
  }

  async deleteCategory(cat: MasterCategory): Promise<void> {
    if (this.busy) return;
    if (!await confirmAction(`Are you sure you want to delete master category "${cat.name}"?`) ||
        this.destroyRef.destroyed || this.busy) {
      return;
    }

    this.busy = true;
    this.categoryApi.deleteAdmin(cat.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.busy = false; }),
    ).subscribe({
      next: () => {
        this.selectedIds.delete(cat.id);
        this.triggerToast(`"${cat.name}" removed from master categories`, 'warning');
        this.loadCategories(this.currentPage);
      },
      error: err => {
        this.triggerToast(extractCategoryApiError(err, 'Could not delete master category.'), 'warning');
      },
    });
  }
}

export { CategoryListComponent as CategoryList };
