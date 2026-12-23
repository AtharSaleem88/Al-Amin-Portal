import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { ExcelImportResult, excelImportError } from './excel-import';
import { ExcelImportCardComponent } from './excel-import-card.component';

describe('ExcelImportCardComponent', () => {
  let fixture: ComponentFixture<ExcelImportCardComponent>;
  let card: ExcelImportCardComponent;
  const file = new File(['x'], 'filled.XLSX');
  const picker = document.createElement('input');

  beforeEach(() => {
    fixture = TestBed.createComponent(ExcelImportCardComponent);
    card = fixture.componentInstance;
    fixture.componentRef.setInput('heading', 'Add Products from Excel');
    fixture.componentRef.setInput('buttonText', 'Upload & Add');
    fixture.componentRef.setInput('templateName', 'ProductsTemplate.xlsx');
    fixture.componentRef.setInput('template', () => of(new Blob()));
    fixture.componentRef.setInput('upload', () => of());
  });

  it('uploads once, then shows the skipped rows and their reasons', () => {
    const answer = new Subject<ExcelImportResult>();
    const upload = jasmine.createSpy().and.returnValue(answer);
    const uploaded = jasmine.createSpy();
    fixture.componentRef.setInput('upload', upload);
    card.uploaded.subscribe(uploaded);
    card.file.set(file);
    card.uploadFile(picker);
    card.uploadFile(picker);
    expect(upload).toHaveBeenCalledOnceWith(file);

    const skipped = Array.from({ length: 7 }, (_, index) => ({ row: index + 2, productCode: '89' + index, reason: 'No product' }));
    answer.next({ message: '1 added | 7 skipped', file: 'eA==', fileName: 'SkippedProducts.xlsx', skipped });
    answer.complete();
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('1 added | 7 skipped');
    expect(text).toContain('Row 2 (890): No product');
    expect(text).toContain('2 more in the downloaded file');
    expect(text).toContain('Download Skipped Rows');
    expect(card.file()).toBeNull();
    expect(card.busy()).toBeFalse();
    expect(uploaded).toHaveBeenCalledTimes(1);
  });

  it('keeps the chosen file when the upload fails', () => {
    fixture.componentRef.setInput('upload', () => throwError(() => new HttpErrorResponse({ status: 400, error: { title: 'No rows' } })));
    card.file.set(file);
    card.uploadFile(picker);
    expect(card.file()).toBe(file);
    expect(card.busy()).toBeFalse();
  });

  it('reads the message from either error format', () => {
    expect(excelImportError(new HttpErrorResponse({ error: { title: 'A' } }))).toBe('A');
    expect(excelImportError(new HttpErrorResponse({ error: { message: 'B' } }))).toBe('B');
    expect(excelImportError(new HttpErrorResponse({ status: 0 }))).toContain('Could not upload');
  });
});
