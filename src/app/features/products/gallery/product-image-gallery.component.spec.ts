import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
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
    const category = {
      id: 'c1', name: 'Beverages', imageBasePath: 'placeholder',
      cdnImageUrl: 'https://images.al-aminhypermart.com/Category/BEVERAGES.png',
      image: '/legacy/beverages.png',
    };
    const listImagesByCategory = jasmine.createSpy('listImagesByCategory').and.returnValue(of([product]));
    const search = jasmine.createSpy('search').and.returnValue(of({
      data: [product], total: 1, totalPages: 1,
    }));
    TestBed.configureTestingModule({
      imports: [ProductImageGalleryComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } },
        { provide: ProductApi, useValue: { listImagesByCategory, search } },
        { provide: CategoryApi, useValue: {
          listCategories: () => of([category]),
          listDepartments: () => of([department]),
        } },
        { provide: MediaApi, useValue: { config: () => of({ placeholderBasePath: 'placeholder' }) } },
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

    gallery.selectType(MediaOwnerType.Category);
    TestBed.tick();
    const image = fixture.nativeElement.querySelector('app-cdn-image img');
    expect(image.getAttribute('src')).toBe(category.cdnImageUrl);
    image.dispatchEvent(new Event('error'));
    TestBed.tick();
    expect(fixture.nativeElement.querySelector('app-cdn-image img').getAttribute('src')).toBe(category.image);

    gallery.selection.set({ owner: category, type: MediaOwnerType.Category });
    const newUrl = 'https://images.al-aminhypermart.com/Category/versioned.webp';
    gallery.imageUploaded(newUrl);
    TestBed.tick();
    expect(gallery.visibleItems()[0].cdnImageUrl).toBe(newUrl);
    expect(gallery.detail()).toEqual({
      status: 'ready',
      owner: { ...category, imageBasePath: null, image: newUrl, cdnImageUrl: newUrl },
      paths: [],
    });
    expect(fixture.nativeElement.querySelector('app-cdn-image img').getAttribute('src')).toBe(newUrl);

    gallery.selectType(MediaOwnerType.Department);
    TestBed.tick();
    expect(gallery.visibleItems()).toEqual([department]);
  });
});
