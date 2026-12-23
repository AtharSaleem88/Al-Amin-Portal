import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize } from 'rxjs';
import { showFeedback, showSaveValidation } from '@shared/utils/save-alert';
import { ExcelImportResult, excelImportError, saveFile } from './excel-import';

/** Downloads a template, uploads the filled file and shows which rows were left out. */
@Component({
  selector: 'app-excel-import-card',
  standalone: true,
  templateUrl: './excel-import-card.component.html',
  styleUrl: './excel-import-card.component.scss',
})
export class ExcelImportCardComponent {
  private readonly destroyRef = inject(DestroyRef);

  readonly heading = input.required<string>();
  readonly buttonText = input.required<string>();
  readonly templateName = input.required<string>();
  readonly template = input.required<() => Observable<Blob>>();
  readonly upload = input.required<(file: File) => Observable<ExcelImportResult>>();
  readonly uploaded = output<ExcelImportResult>();

  readonly file = signal<File | null>(null);
  readonly busy = signal(false);
  readonly result = signal<ExcelImportResult | null>(null);

  selectFile(picker: HTMLInputElement): void {
    const file = picker.files?.[0] ?? null;
    if (file && !/\.xlsx?$/i.test(file.name)) {
      picker.value = '';
      this.file.set(null);
      void showSaveValidation('Only Excel files (.xls or .xlsx) are supported.');
      return;
    }
    this.file.set(file);
    this.result.set(null);
  }

  downloadTemplate(): void {
    this.run(this.template()(), blob => saveFile(blob, this.templateName()), () => 'Could not download the template. Try again.');
  }

  uploadFile(picker: HTMLInputElement): void {
    const file = this.file();
    if (!file || this.busy()) return;
    this.run(this.upload()(file), result => {
      this.result.set(result);
      this.file.set(null);
      picker.value = '';
      showFeedback(result.message, result.file ? 'warning' : 'success');
      this.uploaded.emit(result);
    }, excelImportError);
  }

  downloadSkipped(result: ExcelImportResult): void {
    if (!result.file) return;
    const bytes = Uint8Array.from(atob(result.file), character => character.charCodeAt(0));
    saveFile(new Blob([bytes]), result.fileName ?? 'SkippedRows.xlsx');
  }

  private run<T>(request: Observable<T>, done: (value: T) => void, message: (error: unknown) => string): void {
    if (this.busy()) return;
    this.busy.set(true);
    request.pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busy.set(false))).subscribe({
      next: done,
      error: error => void showSaveValidation(message(error)),
    });
  }
}
