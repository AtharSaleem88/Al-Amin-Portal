import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '@core/config/runtime-config';
import { ProductApi, type ProductWrite } from './product.api';

describe('ProductApi', () => {
  let api: ProductApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } },
      ],
    });
    api = TestBed.inject(ProductApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('requests catalog images for the selected category only', () => {
    api.listImagesByCategory('c1').subscribe(products => expect(products[0].image).toBe('/legacy/milk.jpg'));
    const request = http.expectOne('/api/Product/GetProductsByCategory/c1');
    expect(request.request.method).toBe('GET');
    request.flush([{ id: 'p1', imageUrl: '/legacy/milk.jpg' }]);
  });

  it('sends the actual product paging query', () => {
    api.search('Lemon', 2, 25).subscribe();
    const request = http.expectOne('/api/Product/SearchProductsWithPagination?query=Lemon&page=2&pageSize=25');
    expect(request.request.method).toBe('GET');
    request.flush({ data: [], total: 0, page: 2, pageSize: 25, totalPages: 0 });
  });

  it('sends the product write model without translating the SKU', () => {
    const product: ProductWrite = {
      name: 'Lemon', description: 'Fresh', imageUrl: null, price: 50,
      categoryId: null, departmentId: null, brandId: null, productCode: '0001',
      quantity: 12, isActive: true, isTopSelling: false, isLandingPage: false, alternativeBarcodes: [],
    };
    api.create(product).subscribe();
    const request = http.expectOne('/api/Product/CreateProduct');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(product);
    request.flush({ id: 'p1' });
  });
});
