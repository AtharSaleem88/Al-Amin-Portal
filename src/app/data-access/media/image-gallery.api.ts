import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

export interface GalleryItem {
  id: string;
  name: string;
  productCode?: string | null;
  image?: string | null;
  imageBasePath?: string | null;
}

export function productCdnPreviewUrls(barcode: string): string[] {
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/.test(barcode)) return [];

  const stem = 'https://images.al-aminhypermart.com/Product/' + encodeURIComponent(barcode);
  const extensions = ['png', 'jpg', 'jpeg', 'webp', 'jfif', 'avif', 'gif', 'bmp'];
  return [...extensions, ...extensions.map(extension => extension.toUpperCase())]
    .map(extension => stem + '.' + extension);
}

@Injectable({ providedIn: 'root' })
export class ImageGalleryApi {
  private readonly http = inject(HttpClient);
  private readonly url = inject(APP_CONFIG).apiBaseUrl + '/image-gallery';

  categories() {
    return this.http.get<GalleryItem[]>(this.url + '/categories');
  }

  subcategories() {
    return this.http.get<GalleryItem[]>(this.url + '/subcategories');
  }

  products(search: string, page: number, pageSize: number) {
    return this.http.get<{ items: GalleryItem[]; total: number; pages: number }>(this.url + '/products', {
      params: { search, page, pageSize },
    });
  }

  replaceProduct(barcode: string, file: File) {
    const body = new FormData();
    body.append('file', file);
    return this.http.put<{ cdnImageUrl: string }>(this.url + '/products/' + encodeURIComponent(barcode) + '/image', body);
  }
}
