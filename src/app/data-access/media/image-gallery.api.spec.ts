import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '@core/config/runtime-config';
import { ImageGalleryApi } from './image-gallery.api';

describe('ImageGalleryApi', () => {
  it('lists products from the product records and keeps the other fields when saving an image URL', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } },
      ],
    });
    const api = TestBed.inject(ImageGalleryApi);
    const http = TestBed.inject(HttpTestingController);
    const product = { id: 'p1', name: 'Milk', productCode: '00123', image: 'a.png', imageBasePath: null, alternativeBarcodes: ['9'] };

    let total = 0;
    api.products('0012', 2, 25).subscribe(result => {
      total = result.total;
      expect(result.items[0].productCode).toBe('00123');
    });
    http.expectOne('/api/products?search=0012&stock=all&sort=name_asc&page=2&pageSize=25')
      .flush({ data: [product], total: 40, page: 2, pageSize: 25 });
    expect(total).toBe(40);

    api.saveProductImageUrl('p1', 'b.jpg').subscribe();
    http.expectOne('/api/products/p1').flush(product);
    const save = http.expectOne('/api/products/p1');
    expect(save.request.method).toBe('PUT');
    expect(save.request.body).toEqual({ ...product, image: 'b.jpg' });
    save.flush(product);
    http.verify();
  });
});
