import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import Swal from 'sweetalert2';
import { LandingPageApi, LandingPageCategory, LandingPageSection, LandingPageSubcategory } from '@data/categories/landing-page.api';
import { confirmAction } from '@shared/utils/confirmation';
import { showSaveSuccess, showSaveValidation } from '@shared/utils/save-alert';
import { extractCategoryApiError } from '../category-admin.mapper';

interface SectionRow extends LandingPageSection {
  id: number;
}

@Component({
  selector: 'app-landing-sections',
  imports: [FormsModule, DragDropModule],
  templateUrl: './landing-sections.component.html',
  styleUrl: './landing-sections.component.scss',
})
export class LandingSectionsComponent implements OnInit {
  private readonly api = inject(LandingPageApi);
  private readonly destroy = inject(DestroyRef);
  private readonly children = new Map<string, LandingPageSubcategory[]>();
  private saved: SectionRow[] = [];
  private nextId = 1;

  readonly maxSections = 8;
  categories: LandingPageCategory[] = [];
  sections: SectionRow[] = [];
  draft: LandingPageSection = { title: '', categoryId: '', subcategoryId: null };
  loading = false;
  loaded = false;
  saving = false;

  get isDirty(): boolean {
    return JSON.stringify(this.payload(this.sections)) !== JSON.stringify(this.payload(this.saved));
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (this.loading) return;
    this.loading = true;
    this.api.admin().pipe(
      takeUntilDestroyed(this.destroy),
      finalize(() => { this.loading = false; }),
    ).subscribe({
      next: layout => {
        this.categories = layout.categories;
        this.children.clear();
        for (const subcategory of layout.subcategories) {
          const siblings = this.children.get(subcategory.categoryId) ?? [];
          siblings.push(subcategory);
          this.children.set(subcategory.categoryId, siblings);
        }
        this.setSaved(layout.sections);
        this.loaded = true;
        this.notify(layout.sections.length ? 'Landing page sections loaded.' : 'No sections saved yet.', 'info');
      },
      error: error => { this.showApiError(error, 'Could not load landing page sections.'); },
    });
  }

  subcategories(categoryId: string): LandingPageSubcategory[] {
    return this.children.get(categoryId) ?? [];
  }

  hasCategory(categoryId: string): boolean {
    return this.categories.some(category => category.id === categoryId);
  }

  hasSubcategory(section: LandingPageSection): boolean {
    return this.subcategories(section.categoryId).some(category => category.id === section.subcategoryId);
  }

  changeCategory(section: LandingPageSection, categoryId: string): void {
    section.categoryId = categoryId;
    section.subcategoryId = null;
  }

  addSection(): void {
    if (!this.loaded || this.saving) return;
    if (this.sections.length >= this.maxSections) {
      void showSaveValidation('You can add up to eight sections.');
      return;
    }
    const error = this.validationMessage(this.draft);
    if (error) {
      void showSaveValidation(error);
      return;
    }
    this.sections = [...this.sections, { ...this.draft, title: this.draft.title.trim(), id: this.nextId++ }];
    this.draft = { title: '', categoryId: '', subcategoryId: null };
    const full = this.sections.length === this.maxSections;
    this.notify(full ? 'Section added. The eight-section limit is reached.' : 'Section added. Save to publish.', full ? 'warning' : 'success');
  }

  async removeSection(id: number): Promise<void> {
    if (this.saving || !await confirmAction('Save your changes to remove this section from the landing page.',
      'Remove this section?', 'Remove') || this.destroy.destroyed || this.saving) return;
    this.sections = this.sections.filter(section => section.id !== id);
    this.notify('Section removed from the draft. Save to publish.', 'info');
  }

  moveSection(index: number, direction: -1 | 1): void {
    const target = index + direction;
    if (this.saving || target < 0 || target >= this.sections.length) return;
    moveItemInArray(this.sections, index, target);
    this.notify(`Section moved to position ${target + 1}.`, 'info');
  }

  drop(event: CdkDragDrop<SectionRow[]>): void {
    if (this.saving || event.previousIndex === event.currentIndex) return;
    moveItemInArray(this.sections, event.previousIndex, event.currentIndex);
    this.notify(`Section moved to position ${event.currentIndex + 1}.`, 'info');
  }

  async discardChanges(): Promise<void> {
    if (this.saving || !this.isDirty || !await confirmAction('Restore the last saved landing page sections?',
      'Discard unsaved changes?', 'Discard changes') || this.destroy.destroyed || this.saving) return;
    this.sections = this.saved.map(section => ({ ...section }));
    this.notify('Last saved sections restored.', 'info');
  }

  save(): void {
    if (!this.loaded || this.saving || !this.isDirty) return;
    if (this.sections.length > this.maxSections) {
      void showSaveValidation('You can save up to eight sections.');
      return;
    }
    for (const [index, section] of this.sections.entries()) {
      const error = this.validationMessage(section);
      if (error) {
        void showSaveValidation(`Section ${index + 1}. ${error}`);
        return;
      }
    }
    this.saving = true;
    this.api.save(this.payload(this.sections)).pipe(
      takeUntilDestroyed(this.destroy),
      finalize(() => { this.saving = false; }),
    ).subscribe({
      next: sections => {
        this.setSaved(sections);
        void showSaveSuccess('Landing page sections published.');
      },
      error: error => { this.showApiError(error, 'Could not save landing page sections.'); },
    });
  }

  private validationMessage(section: LandingPageSection): string | null {
    const title = section.title.trim();
    if (!title) return 'Enter a section title.';
    if (title.length > 80) return 'Use 80 characters or fewer for the section title.';
    if (!this.hasCategory(section.categoryId)) return 'Select an active category.';
    if (section.subcategoryId && !this.hasSubcategory(section)) {
      return 'Select a subcategory that belongs to the chosen category, or choose Entire category.';
    }
    return null;
  }

  private notify(title: string, icon: 'success' | 'warning' | 'info'): void {
    void Swal.fire({ title, icon, toast: true, position: 'top-end', timer: 3000, showConfirmButton: false });
  }

  private showApiError(error: unknown, title: string): void {
    const detail = extractCategoryApiError(error, '');
    void Swal.fire({
      title,
      text: detail || undefined,
      icon: 'error',
      confirmButtonText: 'OK',
      buttonsStyling: false,
      customClass: { confirmButton: 'btn btn-primary px-4' },
    });
  }

  private setSaved(sections: LandingPageSection[]): void {
    this.sections = sections.map(section => ({ ...section, id: this.nextId++ }));
    this.saved = this.sections.map(section => ({ ...section }));
  }

  private payload(rows: SectionRow[]): LandingPageSection[] {
    return rows.map(({ title, categoryId, subcategoryId }) => ({ title: title.trim(), categoryId, subcategoryId }));
  }
}
