import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';

import { CategoryEdit } from './category-edit.component';

describe('CategoryEdit', () => {
  let component: CategoryEdit;
  let fixture: ComponentFixture<CategoryEdit>;
  let httpMock: HttpTestingController;
  let activeModal: NgbActiveModal;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [CategoryEdit]
    })
    .compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    activeModal = TestBed.inject(NgbActiveModal);
    fixture = TestBed.createComponent(CategoryEdit);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should update master category via backend API', () => {
    spyOn(activeModal, 'close');
    component.category = {
      ...component.category,
      id: '11111111-1111-1111-1111-111111111111',
      name: 'Fresh Produce',
      status: 'Inactive',
      priority: 5,
      image: '',
    };

    component.saveCategory();

    const req = httpMock.expectOne('/api/Category/Admin/11111111-1111-1111-1111-111111111111');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      name: 'Fresh Produce',
      isActive: false,
      image: null,
      priority: 5,
    });

    req.flush({
      id: '11111111-1111-1111-1111-111111111111',
      name: 'Fresh Produce',
      isActive: false,
      status: 'Inactive',
      image: null,
      imageBasePath: null,
      subCategoryCount: 2,
      totalProducts: 10,
      priority: 5,
    });

    expect(activeModal.close).toHaveBeenCalled();
  });
});
