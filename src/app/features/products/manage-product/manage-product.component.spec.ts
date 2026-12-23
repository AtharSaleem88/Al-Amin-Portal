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

  it('previews a selected file and saves the returned barcode image URL', () => {
    httpMock.expectOne('/api/products/lookups').flush({ categories: [], departments: [], brands: [] });
    component.product.name = 'Milk';
    component.product.barcode = '000035';
    component.product.sellingPrice = 100;
    component.readFile(new File(['image'], 'milk.jpeg', { type: 'image/jpeg' }));
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const buttons = Array.from(root.querySelectorAll('button'));
    expect(buttons.filter(button => button.textContent?.includes('Product Photo')).length).toBe(1);
    expect(buttons.filter(button => button.textContent?.includes('Save & Publish Product')).length).toBe(1);
    expect(root.querySelector('app-catalog-image-preview img')?.getAttribute('src')).toBe(component.filePreview);
    expect(component.product.image).toBe('');

    component.saveProduct();
    httpMock.expectOne('/api/products').flush({ id: 'p1', productCode: '000035', name: 'Milk' });
    const upload = httpMock.expectOne('/api/image-gallery/products/000035/image');
    expect(upload.request.body.get('file').name).toBe('milk.jpeg');
    const cdnImageUrl = 'https://images.al-aminhypermart.com/Product/000035.jpeg?v=1';
    upload.flush({ cdnImageUrl });
    const update = httpMock.expectOne('/api/products/p1');
    expect(update.request.body.image).toBe(cdnImageUrl);
    update.flush({ id: 'p1' });
  });

  it('loads lookups and creates a product via backend API', () => {
    const lookupsReq = httpMock.expectOne('/api/products/lookups');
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

    const postReq = httpMock.expectOne('/api/products');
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
