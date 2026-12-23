import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import Swal from 'sweetalert2';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';

import { CategoryList } from './category-list.component';

describe('CategoryList', () => {
  let component: CategoryList;
  let fixture: ComponentFixture<CategoryList>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [CategoryList]
    })
    .compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CategoryList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load master categories from the backend API', () => {
    const req = httpMock.expectOne(r => r.url === '/api/categories' && r.method === 'GET');
    expect(req.request.params.get('status')).toBe('all');
    expect(req.request.params.get('sort')).toBe('name_asc');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('pageSize')).toBe('25');

    req.flush({
      data: [
        {
          id: '11111111-1111-1111-1111-111111111111',
          name: 'Dairy, Bread & Eggs',
          isActive: true,
          status: 'Active',
          image: null,
          imageBasePath: null,
          subCategoryCount: 5,
          totalProducts: 42,
          priority: 2,
        },
      ],
      total: 1,
      page: 1,
      pageSize: 10,
      summary: { all: 1, active: 1, inactive: 0, totalSubCategories: 5, totalProducts: 42 },
    });

    expect(component).toBeTruthy();
    expect(component.paginatedCategories.length).toBe(1);
    expect(component.paginatedCategories[0].name).toBe('Dairy, Bread & Eggs');
    expect(component.paginatedCategories[0].priority).toBe(2);
    expect(component.categoryCounts).toEqual({ all: 1, active: 1, inactive: 0 });
    expect(component.total).toBe(1);

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Reset Filters');
  });

  it('shows a SweetAlert when a category status changes', () => {
    const fire = spyOn(Swal, 'fire').and.stub();
    const category = { id: 'baby-products', name: 'BABY PRODUCTS', isActive: true, status: 'Active' };
    const flushList = () => httpMock.expectOne(r => r.url === '/api/categories' && r.method === 'GET').flush({
      data: [category],
      total: 1,
      page: 1,
      pageSize: 10,
      summary: { all: 1, active: 1, inactive: 0, totalSubCategories: 0, totalProducts: 0 },
    });
    flushList();

    component.toggleStatus(component.paginatedCategories[0], new Event('change'));
    const update = httpMock.expectOne('/api/categories/baby-products/status');
    expect(update.request.body).toEqual({ isActive: false });
    update.flush({ ...category, isActive: false, status: 'Inactive' });
    flushList();

    expect(fire).toHaveBeenCalledWith(jasmine.objectContaining({
      icon: 'success',
      text: '"BABY PRODUCTS" status updated to Inactive',
      toast: true,
    }));
  });
});
