import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BreakpointObserver, type BreakpointState } from '@angular/cdk/layout';
import { By } from '@angular/platform-browser';
import { BehaviorSubject } from 'rxjs';
import { ExcelImportCardComponent } from '@shared/ui/excel-import-card/excel-import-card.component';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';

import { List } from './product-list.component';

describe('List', () => {
  let component: List;
  let fixture: ComponentFixture<List>;
  let viewport: BehaviorSubject<BreakpointState>;
  let httpMock: HttpTestingController;

  const sampleCategoryId = '11111111-1111-1111-1111-111111111111';
  const sampleDepartmentId = '22222222-2222-2222-2222-222222222222';
  const sampleBrandId = '33333333-3333-3333-3333-333333333333';
  const sampleProductId = '44444444-4444-4444-4444-444444444444';

  function flushList(categoryId: string | null = null) {
    const req = httpMock.expectOne(r => r.url === '/api/products' && r.method === 'GET');
    expect(req.request.params.get('categoryId')).toBe(categoryId);
    req.flush({
      data: [
        {
          id: sampleProductId,
          name: "Olper's Full Cream Milk 1L",
          description: "Olper's Full Cream Milk 1L",
          productCode: '8961100095902',
          price: 320,
          quantity: 45,
          categoryId: sampleCategoryId,
          categoryName: 'Dairy, Bread & Eggs',
          departmentId: sampleDepartmentId,
          departmentName: 'Fresh Milk',
          brandId: sampleBrandId,
          brandName: "Olper's",
          image: null,
          imageBasePath: null,
          isActive: true,
          isTopSelling: false,
          isLandingPage: false,
          status: 'Active',
          alternativeBarcodes: [],
        },
      ],
      total: 1,
      page: 1,
      pageSize: 10,
      summary: { all: 1, active: 1, inactive: 0, inStock: 1, outOfStock: 0, totalStockUnits: 45 },
      lookups: {
        categories: [{ id: sampleCategoryId, name: 'Dairy, Bread & Eggs' }],
        departments: [{ id: sampleDepartmentId, name: 'Fresh Milk', categoryId: sampleCategoryId }],
        brands: [{ id: sampleBrandId, name: "Olper's", categoryId: sampleCategoryId, departmentId: sampleDepartmentId }],
      },
    });
  }

  beforeEach(async () => {
    viewport = new BehaviorSubject<BreakpointState>({ matches: false, breakpoints: {} });
    await TestBed.configureTestingModule({
      providers: [
        ...portalSmokeProviders,
        { provide: BreakpointObserver, useValue: { observe: () => viewport.asObservable() } },
      ],
      imports: [List],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(List);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create and load products from backend API', () => {
    flushList();
    expect(component).toBeTruthy();
    expect(component.paginatedProducts.length).toBe(1);
    expect(component.paginatedProducts[0].name).toBe("Olper's Full Cream Milk 1L");
    expect(component.totalProductsCount).toBe(1);
    expect(component.totalStockUnits).toBe(45);
  });

  it('spans only the visible columns when expanding a product', () => {
    flushList();
    component.toggleRowExpand(component.paginatedProducts[0].id);
    const at = (width: number) => {
      const breakpoints = Object.fromEntries([768, 992, 1400].map(min => [
        '(min-width: ' + min + 'px)', width >= min,
      ]));
      viewport.next({ matches: width >= 768, breakpoints });
      fixture.detectChanges();
      return fixture.nativeElement.querySelector('.product-table .dtr-child-row > td').colSpan;
    };

    expect(at(360)).toBe(2);
    expect(at(820)).toBe(3);
    expect(at(1342)).toBe(5);
    expect(at(1440)).toBe(7);
  });

  it('filters by category via backend API', () => {
    flushList();

    component.selectedCategory = sampleCategoryId;
    component.onCategoryChange();
    flushList(sampleCategoryId);

    expect(component.selectedSubCategory).toBe('all');
  });

  it('offers both Excel uploads and reloads the list after one', () => {
    flushList();
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Add Products from Excel');
    expect(text).toContain('Update Inventory from Excel');

    const cards = fixture.debugElement.queryAll(By.directive(ExcelImportCardComponent));
    const picker = document.createElement('input');
    for (const [index, url] of ['/api/products/import', '/api/products/inventory/import'].entries()) {
      const card: ExcelImportCardComponent = cards[index].componentInstance;
      card.file.set(new File(['dummy'], 'filled.xlsx'));
      card.uploadFile(picker);
      const request = httpMock.expectOne(url);
      expect(request.request.method).toBe('POST');
      expect((request.request.body as FormData).has(index ? 'File' : 'file')).toBeTrue();
      request.flush({ message: 'done', file: null, fileName: null });
      flushList();

      card.downloadTemplate();
      const template = httpMock.expectOne(url + '/template');
      expect(template.request.responseType).toBe('blob');
      template.flush(null, { status: 500, statusText: 'Failed' });
    }
  });
});
