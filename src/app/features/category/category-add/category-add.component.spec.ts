import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';

import { CategoryAdd } from './category-add.component';

describe('CategoryAdd', () => {
  let component: CategoryAdd;
  let fixture: ComponentFixture<CategoryAdd>;
  let httpMock: HttpTestingController;
  let activeModal: NgbActiveModal;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [CategoryAdd]
    })
    .compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    activeModal = TestBed.inject(NgbActiveModal);
    fixture = TestBed.createComponent(CategoryAdd);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create and post new master category to backend API', () => {
    spyOn(activeModal, 'close');
    component.category.name = 'Snacks & Beverages';
    component.category.status = 'Active';
    component.category.priority = 3;
    component.category.image = 'https://example.com/snacks.png';

    component.saveCategory();

    const req = httpMock.expectOne('/api/Category/Admin');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      name: 'Snacks & Beverages',
      isActive: true,
      image: 'https://example.com/snacks.png',
      priority: 3,
    });

    req.flush({
      id: '22222222-2222-2222-2222-222222222222',
      name: 'Snacks & Beverages',
      isActive: true,
      status: 'Active',
      image: 'https://example.com/snacks.png',
      imageBasePath: null,
      subCategoryCount: 0,
      totalProducts: 0,
      priority: 3,
    });

    expect(activeModal.close).toHaveBeenCalled();
  });
});
