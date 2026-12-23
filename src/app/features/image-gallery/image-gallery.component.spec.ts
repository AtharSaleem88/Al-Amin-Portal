import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { of, throwError } from 'rxjs';
import { APP_CONFIG } from '@core/config/runtime-config';
import { ImageGalleryApi } from '@data/media/image-gallery.api';
import { MediaApi, MediaOwnerType } from '@data/media/media.api';
import { ImageGalleryComponent } from './image-gallery.component';

describe('ImageGalleryComponent', () => {
  it('searches as the person types, pages through products and shows a placeholder for missing images', async () => {
    const products = jasmine.createSpy('products').and.callFake((_search: string, page: number) => of({
      items: [{ id: 'p' + page, name: 'Milk ' + page, productCode: '000035', image: null }], total: 160,
    }));
    TestBed.configureTestingModule({
      imports: [ImageGalleryComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } },
        { provide: ImageGalleryApi, useValue: { products, categories: () => of([]) } },
        { provide: MediaApi, useValue: { config: () => of(null) } },
      ],
    });
    const fixture = TestBed.createComponent(ImageGalleryComponent);
    const root = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.selectType(MediaOwnerType.Product);
    TestBed.tick();
    expect(root.querySelector('form button')).toBeNull();
    expect(root.querySelector('select')).toBeNull();
    expect(root.querySelector<HTMLInputElement>('#gallery-barcode')?.placeholder).toBe('Search barcode');
    expect(root.querySelector('.image-card')?.textContent).toContain('Image unavailable');
    expect(root.querySelector('.image-card')?.textContent).toContain('000035');

    const pageTwo = Array.from(root.querySelectorAll<HTMLElement>('ngb-pagination a')).find(link => link.textContent?.trim().startsWith('2'))!;
    pageTwo.click();
    await fixture.whenStable();
    expect(products.calls.mostRecent().args).toEqual(['', 2, 100]);

    const input = root.querySelector<HTMLInputElement>('#gallery-barcode')!;
    input.value = '0000';
    input.dispatchEvent(new Event('input'));
    TestBed.tick();
    expect(products.calls.mostRecent().args).toEqual(['', 2, 100]);
    await new Promise(resolve => setTimeout(resolve, 350));
    await fixture.whenStable();
    expect(products.calls.mostRecent().args).toEqual(['0000', 1, 100]);
  });

  it('shows the API message when products cannot be loaded', () => {
    TestBed.configureTestingModule({
      imports: [ImageGalleryComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } },
        { provide: ImageGalleryApi, useValue: { categories: () => of([]), products: () => throwError(() => new HttpErrorResponse({ status: 500 })) } },
        { provide: MediaApi, useValue: { config: () => of(null) } },
      ],
    });
    const fixture = TestBed.createComponent(ImageGalleryComponent);
    fixture.componentInstance.selectType(MediaOwnerType.Product);
    TestBed.tick();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Products could not be loaded.');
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
      items: [product], total: 1,
    }));
    const saveProductImageUrl = jasmine.createSpy('saveProductImageUrl').and.returnValue(of({}));
    TestBed.configureTestingModule({
      imports: [ImageGalleryComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } },
        { provide: ImageGalleryApi, useValue: { products, saveProductImageUrl, categories: () => of([category]), subcategories: () => of([subcategory]) } },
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
    expect(products).toHaveBeenCalledWith('', 1, 100);
    expect(fixture.nativeElement.querySelector('app-cdn-image img').getAttribute('src')).toBe(product.image);
    gallery.search.setValue('00123', { emitEvent: false });
    gallery.applySearch();
    TestBed.tick();
    expect(products).toHaveBeenCalledWith('00123', 1, 100);

    gallery.selection.set({ owner: product, type: MediaOwnerType.Product });
    const replacement = 'https://images.al-aminhypermart.com/Product/00123.jpeg?v=1';
    gallery.imageUploaded(replacement);
    TestBed.tick();
    expect(gallery.visibleItems()[0].image).toBe(replacement);
    expect(saveProductImageUrl).toHaveBeenCalledOnceWith('p1', replacement);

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
