import { HttpErrorResponse } from '@angular/common/http';

/** The part of every Excel upload's answer that the upload card shows. */
export interface ExcelImportResult {
  message: string;
  /** Base64 of an Excel file with the rows that were left out, or null when every row was used. */
  file: string | null;
  fileName: string | null;
  skipped?: { row: number; productCode: string; reason: string }[];
}

export function excelImportError(error: unknown): string {
  const body = error instanceof HttpErrorResponse ? error.error : null;
  return body?.title || body?.message || 'Could not upload the file. Try again.';
}

export function saveFile(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
