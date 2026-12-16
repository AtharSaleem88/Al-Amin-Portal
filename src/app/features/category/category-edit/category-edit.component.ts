import { showSaveSuccess, showSaveValidation } from '@shared/utils/save-alert';
import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { finalize, of, switchMap } from 'rxjs';
import { CategoryApi } from '@data/categories/category.api';
import { MasterCategory } from '../data';
import { CATEGORY_PRIORITY_OPTIONS, extractCategoryApiError, toMasterCategory } from '../category-admin.mapper';
import { ThemedSelectComponent, ThemedSelectOption } from '../../products/themed-select/themed-select.component';

@Component({
  selector: 'app-category-edit',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ThemedSelectComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './category-edit.component.html',
  styles: [`
    .modal-body {
      max-height: calc(100dvh - 160px);
      overflow-y: auto;
    }
    .cat-form-card {
      background: #ffffff;
      border: 1px solid #EFEBF4;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(41, 14, 40, 0.02);
    }
    .cursor-pointer {
      cursor: pointer;
    }
    .font-jost {
      font-family: 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif;
    }
    .preview-box {
      border: 1px dashed #DAD0E6;
      border-radius: 10px;
      padding: 16px;
      background: #FBFAFC;
    }
  `]
})
export class CategoryEditComponent implements OnInit {
  statusOptions: ThemedSelectOption[] = [
    { value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' },
  ];
  priorityOptions: ThemedSelectOption[] = CATEGORY_PRIORITY_OPTIONS;
  title = 'Edit Master Category';
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly categoryApi = inject(CategoryApi);
  private readonly destroyRef = inject(DestroyRef);
  activeModal = inject(NgbActiveModal, { optional: true });
  saving = false;

  cancel(): void {
    if (this.activeModal) {
      this.activeModal.dismiss();
    } else {
      void this.router.navigate(['/category/list']);
    }
  }

  category: MasterCategory = {
    id: '',
    name: '',
    slug: '',
    skuPrefix: '',
    description: '',
    status: 'Active',
    priority: 1,
    image: '',
    icon: 'solar:box-minimalistic-linear',
    subCategoryCount: 0,
    totalProducts: 0,
    createdBy: 'Admin'
  };

  ngOnInit(): void {
    if (this.activeModal) return;
    this.route.queryParams.pipe(
      switchMap(params => {
        const catId = params['id'];
        return catId ? this.categoryApi.getAdmin(catId) : of(null);
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: found => {
        if (found) {
          this.category = toMasterCategory(found);
        }
      },
      error: err => {
        void showSaveValidation(extractCategoryApiError(err, 'This category could not be found. Please reopen it from the category list.'));
      },
    });
  }

  saveCategory(): void {
    if (this.saving) return;
    const name = this.category.name?.trim() ?? '';
    if (!name) {
      void showSaveValidation('Please fill in Category Title.');
      return;
    }
    if (name.length > 250) {
      void showSaveValidation('Category Title must be 250 characters or fewer.');
      return;
    }
    const image = this.category.image?.trim() || null;
    if (image && image.length > 500) {
      void showSaveValidation('Category Thumbnail Image URL must be 500 characters or fewer.');
      return;
    }
    if (!this.category.id) {
      void showSaveValidation('This category could not be found. Please reopen it from the category list.');
      return;
    }
    const priority = Number(this.category.priority ?? 1);
    if (!Number.isInteger(priority) || priority < 1 || priority > 10) {
      void showSaveValidation('Priority must be between 1 and 10.');
      return;
    }

    this.saving = true;
    this.categoryApi.updateAdmin(this.category.id, {
      name,
      isActive: this.category.status !== 'Inactive',
      image,
      priority,
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.saving = false; }),
    ).subscribe({
      next: async updated => {
        const mapped = toMasterCategory(updated);
        if (this.activeModal) {
          this.activeModal.close(mapped);
          await showSaveSuccess('Master category saved successfully.');
          return;
        }
        await showSaveSuccess('Master category saved successfully.');
        void this.router.navigate(['/category/list']);
      },
      error: err => {
        void showSaveValidation(extractCategoryApiError(err, 'Could not update master category.'));
      },
    });
  }
}

export { CategoryEditComponent as CategoryEdit };
