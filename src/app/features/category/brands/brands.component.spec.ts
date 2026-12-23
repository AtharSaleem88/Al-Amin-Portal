import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';

import { BrandsComponent } from './brands.component';

describe('BrandsComponent', () => {
  let component: BrandsComponent;
  let fixture: ComponentFixture<BrandsComponent>;
  let httpMock: HttpTestingController;

  const sampleCategoryId = '11111111-1111-1111-1111-111111111111';
  const sampleDepartmentId = '22222222-2222-2222-2222-222222222222';
  const sampleBrandId = '33333333-3333-3333-3333-333333333333';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [BrandsComponent],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(BrandsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  function flushList(categoryId: string | null = null, departmentId: string | null = null) {
    const req = httpMock.expectOne(r => r.url === '/api/brands' && r.method === 'GET');
    expect(req.request.params.get('categoryId')).toBe(categoryId);
    expect(req.request.params.get('departmentId')).toBe(departmentId);
    req.flush({
      data: [
        {
          id: sampleBrandId,
          name: "Olper's",
          categoryId: sampleCategoryId,
          categoryName: 'Dairy, Bread & Eggs',
          departmentId: sampleDepartmentId,
          departmentName: 'Fresh Milk',
          isActive: true,
          status: 'Active',
          image: null,
          imageBasePath: null,
          totalProducts: 24,
        },
      ],
      total: 1,
      page: 1,
      pageSize: 10,
      summary: { all: 1, active: 1, inactive: 0, totalProducts: 24, categoriesCount: 1 },
      categories: [{ id: sampleCategoryId, name: 'Dairy, Bread & Eggs' }],
      departments: [{ id: sampleDepartmentId, name: 'Fresh Milk', categoryId: sampleCategoryId }],
    });
  }

  it('should load brands and category/subcategory mappings from backend API', () => {
    flushList();

    expect(component).toBeTruthy();
    expect(component.paginatedBrands.length).toBe(1);
    expect(component.paginatedBrands[0].name).toBe("Olper's");
    expect(component.paginatedBrands[0].categoryMappings[0].categoryName).toBe('Dairy, Bread & Eggs');
    expect(component.paginatedBrands[0].categoryMappings[0].subCategoryNames).toEqual(['Fresh Milk']);
    expect(component.total).toBe(1);
    fixture.detectChanges();
    const brandName = fixture.nativeElement.querySelector('.brand-name');
    expect(brandName.textContent.trim()).toBe(component.paginatedBrands[0].name);
    expect(brandName.querySelector('img')).toBeNull();
  });

  it('filters by subcategory and clears one that is not in the chosen category', () => {
    flushList();
    const otherCategoryId = '55555555-5555-5555-5555-555555555555';
    const otherDepartmentId = '66666666-6666-6666-6666-666666666666';
    component.departments = [...component.departments, { id: otherDepartmentId, name: 'Shampoo', categoryId: otherCategoryId }];

    component.selectedCategoryFilter = sampleCategoryId;
    component.onCategoryFilterChange();
    expect(component.subCategoryFilterOptions.map(option => option.label)).toEqual(['All Sub Categories', 'Fresh Milk']);
    flushList(sampleCategoryId);

    component.selectedSubCategoryFilter = sampleDepartmentId;
    component.onSubCategoryFilterChange();
    flushList(sampleCategoryId, sampleDepartmentId);

    component.selectedCategoryFilter = otherCategoryId;
    component.onCategoryFilterChange();
    expect(component.selectedSubCategoryFilter).toBe('all');
    flushList(otherCategoryId);

    component.selectedSubCategoryFilter = sampleDepartmentId;
    component.resetFilters();
    expect(component.selectedSubCategoryFilter).toBe('all');
    flushList();
  });

  it('should filter by category and save a brand via backend API', () => {
    flushList();

    component.selectedCategoryFilter = sampleCategoryId;
    component.onCategoryFilterChange();
    flushList(sampleCategoryId);

    const modalRef = { close: jasmine.createSpy('close') } as unknown as NgbModalRef;
    component.isEditMode = false;
    component.newBrand = { name: 'Nurpur', status: 'Active', logo: 'https://example.com/nurpur.png' };
    component.modalSelectedCategoryId = sampleCategoryId;
    component.modalSelectedSubCategoryIds = [sampleDepartmentId];
    component.saveBrand(modalRef);

    const postReq = httpMock.expectOne('/api/brands');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual({
      name: 'Nurpur',
      categoryId: sampleCategoryId,
      departmentId: sampleDepartmentId,
      isActive: true,
      image: 'https://example.com/nurpur.png',
    });

    postReq.flush({
      id: '44444444-4444-4444-4444-444444444444',
      name: 'Nurpur',
      categoryId: sampleCategoryId,
      categoryName: 'Dairy, Bread & Eggs',
      departmentId: sampleDepartmentId,
      departmentName: 'Fresh Milk',
      isActive: true,
      status: 'Active',
      image: 'https://example.com/nurpur.png',
      imageBasePath: null,
      totalProducts: 0,
    });

    flushList(sampleCategoryId);
    expect(modalRef.close).toHaveBeenCalled();
  });
});
