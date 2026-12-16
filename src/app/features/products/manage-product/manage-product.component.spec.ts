import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';

import { ManageProductComponent } from './manage-product.component';

describe('ManageProductComponent', () => {
  let component: ManageProductComponent;
  let fixture: ComponentFixture<ManageProductComponent>;
  let httpMock: HttpTestingController;

  const sampleCategoryId = '11111111-1111-1111-1111-111111111111';
  const sampleDepartmentId = '22222222-2222-2222-2222-222222222222';
  const sampleBrandId = '33333333-3333-3333-3333-333333333333';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        ...portalSmokeProviders,
        { provide: ActivatedRoute, useValue: { queryParams: of({}) } },
      ],
      imports: [ManageProductComponent],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ManageProductComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads lookups and creates a product via backend API', () => {
    const lookupsReq = httpMock.expectOne('/api/Product/Admin/Lookups');
    expect(lookupsReq.request.method).toBe('GET');
    lookupsReq.flush({
      categories: [{ id: sampleCategoryId, name: 'Dairy, Bread & Eggs' }],
      departments: [{ id: sampleDepartmentId, name: 'Fresh Milk', categoryId: sampleCategoryId }],
      brands: [{ id: sampleBrandId, name: "Olper's", categoryId: sampleCategoryId, departmentId: sampleDepartmentId }],
    });

    expect(component.selectedCategoryId).toBe(sampleCategoryId);
    expect(component.selectedDepartmentId).toBe(sampleDepartmentId);
    expect(component.selectedBrandId).toBe(sampleBrandId);

    component.product.name = "Olper's Milk 1L";
    component.product.barcode = '8961100095902';
    component.product.sellingPrice = 320;
    component.product.description = 'Full cream milk';
    component.saveProduct();

    const postReq = httpMock.expectOne('/api/Product/Admin');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual({
      name: "Olper's Milk 1L",
      productCode: '8961100095902',
      description: 'Full cream milk',
      image: null,
      price: 320,
      quantity: 25,
      categoryId: sampleCategoryId,
      departmentId: sampleDepartmentId,
      brandId: sampleBrandId,
      isActive: true,
      isTopSelling: false,
      isLandingPage: false,
      alternativeBarcodes: [],
    });

    postReq.flush({ id: '44444444-4444-4444-4444-444444444444' });
  });
});
