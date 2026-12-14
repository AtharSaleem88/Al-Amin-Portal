import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { APP_CONFIG } from '@core/config/runtime-config';
import { CategoryApi } from '@data/categories/category.api';
import { MediaApi, MediaOwnerType } from '@data/media/media.api';
import { ProductApi } from '@data/products/product.api';
import { ProductImageGalleryComponent } from './product-image-gallery.component';

describe('ProductImageGalleryComponent', () => {
  it('browses products by category, preserves leading barcode zeroes, and loads subcategories', () => {
    const product = { id: 'p1', name: 'Milk', productCode: '00123', imageBasePath: 'products/p1' };
    const department = { id: 'd1', name: 'Fresh Milk', imageBasePath: 'departments/d1' };
    const listImagesByCategory = jasmine.createSpy('listImagesByCategory').and.returnValue(of([product]));
    const search = jasmine.createSpy('search').and.returnValue(of({
      data: [product], total: 1, totalPages: 1,
    }));
    TestBed.configureTestingModule({
      imports: [ProductImageGalleryComponent],
      providers: [
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } },
        { provide: ProductApi, useValue: { listImagesByCategory, search } },
        { provide: CategoryApi, useValue: {
          listCategories: () => of([{ id: 'c1', name: 'Dairy' }]),
          listDepartments: () => of([department]),
        } },
        { provide: MediaApi, useValue: { config: () => of(null) } },
      ],
    });
    const fixture = TestBed.createComponent(ProductImageGalleryComponent);
    const gallery = fixture.componentInstance;
    TestBed.tick();
    expect(listImagesByCategory).not.toHaveBeenCalled();

    gallery.selectCategory('c1');
    TestBed.tick();
    expect(listImagesByCategory).toHaveBeenCalledOnceWith('c1');
    expect(gallery.visibleItems()).toEqual([product]);

    gallery.search.setValue('00123', { emitEvent: false });
    gallery.applySearch();
    TestBed.tick();
    expect(search).toHaveBeenCalledOnceWith('00123', 1, 24);

    gallery.selectType(MediaOwnerType.Department);
    TestBed.tick();
    expect(gallery.visibleItems()).toEqual([department]);
  });
});
