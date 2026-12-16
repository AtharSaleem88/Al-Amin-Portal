import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { of, throwError } from 'rxjs';
import { APP_CONFIG } from '@core/config/runtime-config';
import { ImageGalleryApi } from '@data/media/image-gallery.api';
import { MediaApi, MediaOwnerType } from '@data/media/media.api';
import { ImageGalleryComponent } from './image-gallery.component';

describe('ImageGalleryComponent', () => {
  it('tries the next CDN extension for an explicitly searched barcode when the index is unavailable', () => {
    TestBed.configureTestingModule({
      imports: [ImageGalleryComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } },
        { provide: ImageGalleryApi, useValue: { products: () => throwError(() => new HttpErrorResponse({ status: 503 })) } },
        { provide: MediaApi, useValue: { config: () => of(null) } },
      ],
    });
    const fixture = TestBed.createComponent(ImageGalleryComponent);
    fixture.componentInstance.selectType(MediaOwnerType.Product);
    fixture.componentInstance.applySearch('000035');
    TestBed.tick();

    const root = fixture.nativeElement as HTMLElement;
    const image = () => root.querySelector('app-cdn-image img')!;
    expect(image().getAttribute('src')).toBe('https://images.al-aminhypermart.com/Product/000035.png');
    image().dispatchEvent(new Event('error'));
    TestBed.tick();
    expect(image().getAttribute('src')).toBe('https://images.al-aminhypermart.com/Product/000035.jpg');
    image().dispatchEvent(new Event('error'));
    TestBed.tick();
    expect(image().getAttribute('src')).toBe('https://images.al-aminhypermart.com/Product/000035.jpeg');
  });

  it('uses CDN product filenames, preserves leading barcode zeroes, and refreshes replacements', () => {
    const product = {
      id: 'p1', name: 'Milk', productCode: '00123',
      image: 'https://images.al-aminhypermart.com/Product/00123.jpg',
    };
    const category = {
      id: 'c1', name: 'Beverages',
      image: 'https://images.al-aminhypermart.com/Category/BEVERAGES.jpeg',
    };
    const subcategory = { id: 's1', name: 'Milk', image: 'https://images.al-aminhypermart.com/Subcategory/MILK.jpg' };
    const products = jasmine.createSpy('products').and.returnValue(of({
      items: [product], total: 1, pages: 1,
    }));
    TestBed.configureTestingModule({
      imports: [ImageGalleryComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } },
        { provide: ImageGalleryApi, useValue: { products, categories: () => of([category]), subcategories: () => of([subcategory]) } },
        { provide: MediaApi, useValue: { config: () => of({ placeholderBasePath: 'placeholder' }) } },
      ],
    });
    const fixture = TestBed.createComponent(ImageGalleryComponent);
    const gallery = fixture.componentInstance;
    TestBed.tick();
    const tabs = fixture.nativeElement.querySelectorAll('[aria-label="Image type"] button') as NodeListOf<HTMLButtonElement>;
    expect(Array.from(tabs, tab => tab.textContent?.trim())).toEqual(['Categories', 'Subcategories', 'Products']);
    expect(tabs[0].getAttribute('aria-pressed')).toBe('true');
    expect(fixture.nativeElement.querySelector('app-cdn-image img').getAttribute('src')).toBe(category.image);
    gallery.selectType(MediaOwnerType.Department);
    TestBed.tick();
    expect(fixture.nativeElement.querySelector('app-cdn-image img').getAttribute('src')).toBe(subcategory.image);

    gallery.selectType(MediaOwnerType.Product);
    TestBed.tick();
    expect(products).toHaveBeenCalledWith('', 1, 24);
    expect(fixture.nativeElement.querySelector('app-cdn-image img').getAttribute('src')).toBe(product.image);
    gallery.search.setValue('00123', { emitEvent: false });
    gallery.applySearch();
    TestBed.tick();
    expect(products).toHaveBeenCalledWith('00123', 1, 24);

    gallery.selection.set({ owner: product, type: MediaOwnerType.Product });
    const replacement = 'https://images.al-aminhypermart.com/Product/00123.jpeg?v=1';
    gallery.imageUploaded(replacement);
    TestBed.tick();
    expect(gallery.visibleItems()[0].image).toBe(replacement);

    gallery.selectType(MediaOwnerType.Category);
    TestBed.tick();
    expect(fixture.nativeElement.querySelector('app-cdn-image img').getAttribute('src')).toBe(category.image);

    gallery.selection.set({ owner: category, type: MediaOwnerType.Category });
    const savedUrl = 'https://images.al-aminhypermart.com/Category/BEVERAGES.webp?v=1';
    gallery.imageUploaded(savedUrl);
    TestBed.tick();
    expect(gallery.visibleItems()[0].image).toBe(savedUrl);
    expect(gallery.selection()).toEqual({
      type: MediaOwnerType.Category, owner: { ...category, imageBasePath: null, image: savedUrl },
    });
    expect(fixture.nativeElement.querySelector('app-cdn-image img').getAttribute('src')).toBe(savedUrl);
  });
});
