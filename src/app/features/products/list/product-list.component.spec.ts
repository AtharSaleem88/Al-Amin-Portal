import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BreakpointObserver, type BreakpointState } from '@angular/cdk/layout';
import { BehaviorSubject } from 'rxjs';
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

  function flushLookups() {
    const req = httpMock.expectOne(r => r.url === '/api/Product/Admin/Lookups' && r.method === 'GET');
    req.flush({
      categories: [{ id: sampleCategoryId, name: 'Dairy, Bread & Eggs' }],
      departments: [{ id: sampleDepartmentId, name: 'Fresh Milk', categoryId: sampleCategoryId }],
      brands: [{ id: sampleBrandId, name: "Olper's", categoryId: sampleCategoryId, departmentId: sampleDepartmentId }],
    });
  }

  function flushList(categoryId: string | null = null) {
    const req = httpMock.expectOne(r => r.url === '/api/Product/Admin' && r.method === 'GET');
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

  it('should load lookups on init and load products when the Load button is clicked', () => {
    flushLookups();
    expect(component).toBeTruthy();
    expect(component.hasLoaded).toBeFalse();
    expect(component.paginatedProducts.length).toBe(0);

    const loadButton: HTMLButtonElement = fixture.nativeElement.querySelector('.toolbar-load-btn');
    loadButton.click();
    flushList();

    expect(component.hasLoaded).toBeTrue();
    expect(component.paginatedProducts.length).toBe(1);
    expect(component.paginatedProducts[0].name).toBe("Olper's Full Cream Milk 1L");
    expect(component.totalProductsCount).toBe(1);
    expect(component.totalStockUnits).toBe(45);
  });

  it('spans only the visible columns when expanding a product', () => {
    flushLookups();
    component.loadProducts(1);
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

    expect(at(360)).toBe(3);
    expect(at(820)).toBe(4);
    expect(at(1342)).toBe(6);
    expect(at(1440)).toBe(8);
  });

  it('filters by category when Load is clicked', () => {
    flushLookups();

    component.selectedCategory = sampleCategoryId;
    component.onCategoryChange();
    expect(component.selectedSubCategory).toBe('all');

    const loadButton: HTMLButtonElement = fixture.nativeElement.querySelector('.toolbar-load-btn');
    loadButton.click();
    flushList(sampleCategoryId);
  });

  it('uploads an inventory Excel file and reloads products if already loaded', () => {
    flushLookups();
    component.loadProducts(1);
    flushList();

    const file = new File(['dummy'], 'inventory.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    component.selectedInventoryFile = file;
    component.uploadInventoryExcel();

    const uploadReq = httpMock.expectOne('/api/Product/updateinventory');
    expect(uploadReq.request.method).toBe('POST');
    expect(uploadReq.request.body instanceof FormData).toBeTrue();
    uploadReq.flush({
      updatedCount: 2,
      unchangedCount: 1,
      skippedCount: 0,
      message: '2 updated | 1 unchanged | 0 not found',
      file: null,
      fileName: 'NotFoundProducts.xlsx',
    });

    flushList();
    expect(component.inventoryUploadResult?.updatedCount).toBe(2);
    expect(component.selectedInventoryFile).toBeNull();
  });
});
