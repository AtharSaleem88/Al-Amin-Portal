import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';

import { SubCategoryComponent } from './sub-category.component';

describe('SubCategoryComponent', () => {
  let component: SubCategoryComponent;
  let fixture: ComponentFixture<SubCategoryComponent>;
  let httpMock: HttpTestingController;

  const sampleMasterId = '11111111-1111-1111-1111-111111111111';
  const sampleSubId = '22222222-2222-2222-2222-222222222222';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [SubCategoryComponent],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SubCategoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  function flushList(categoryId: string | null = null) {
    const req = httpMock.expectOne(r => r.url === '/api/Department/Admin' && r.method === 'GET');
    expect(req.request.params.get('categoryId')).toBe(categoryId);
    req.flush({
      data: [
        {
          id: sampleSubId,
          name: 'Fresh Milk',
          categoryId: sampleMasterId,
          parentCategoryName: 'Dairy, Bread & Eggs',
          isActive: true,
          status: 'Active',
          image: null,
          imageBasePath: null,
          totalProducts: 18,
        },
      ],
      total: 1,
      page: 1,
      pageSize: 10,
      summary: { all: 1, active: 1, inactive: 0, totalProducts: 18, masterCategoriesCount: 1 },
      categories: [
        { id: sampleMasterId, name: 'Dairy, Bread & Eggs', isActive: true, subCategoryCount: 1 },
      ],
    });
  }

  it('should load subcategories and master category options from backend API', () => {
    flushList();

    expect(component).toBeTruthy();
    expect(component.paginatedSubCategories.length).toBe(1);
    expect(component.paginatedSubCategories[0].parentCategoryName).toBe('Dairy, Bread & Eggs');
    expect(component.masterCategories.length).toBe(1);
    expect(component.total).toBe(1);
  });

  it('should filter by master category and save new subcategory via backend API', () => {
    flushList();

    component.selectedCategoryId = sampleMasterId;
    component.onCategoryFilterChange();
    flushList(sampleMasterId);

    const modalRef = { close: jasmine.createSpy('close') } as unknown as NgbModalRef;
    component.modalMode = 'add';
    component.subCategoryForm = {
      name: 'Artisan Bread',
      parentCategoryId: sampleMasterId,
      status: 'Active',
      image: 'https://example.com/bread.png',
    };
    component.saveSubCategory(modalRef);

    const postReq = httpMock.expectOne('/api/Department/Admin');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual({
      name: 'Artisan Bread',
      categoryId: sampleMasterId,
      isActive: true,
      image: 'https://example.com/bread.png',
    });

    postReq.flush({
      id: '33333333-3333-3333-3333-333333333333',
      name: 'Artisan Bread',
      categoryId: sampleMasterId,
      parentCategoryName: 'Dairy, Bread & Eggs',
      isActive: true,
      status: 'Active',
      image: 'https://example.com/bread.png',
      imageBasePath: null,
      totalProducts: 0,
    });

    flushList(sampleMasterId);
    expect(modalRef.close).toHaveBeenCalled();
  });

  it('should bulk activate selected subcategories via backend API', () => {
    flushList();

    component.toggleSelect(sampleSubId);
    expect(component.selectedCount).toBe(1);

    component.bulkActivate();

    const patchReq = httpMock.expectOne('/api/Department/Admin/BulkStatus');
    expect(patchReq.request.method).toBe('PATCH');
    expect(patchReq.request.body).toEqual({
      ids: [sampleSubId],
      isActive: true,
    });
    patchReq.flush({ updatedCount: 1 });

    flushList();
    expect(component.selectedCount).toBe(0);
  });
});
