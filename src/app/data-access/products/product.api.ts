import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';
import { map } from 'rxjs';

// SearchProductsWithPagination in ProductService.cs returns Product entities.
export interface ProductSearchItem {
  id: string;
  name: string;
  productCode: string;
  price: number | null;
  quantity: number;
  imageBasePath: string | null;
  image?: string | null;
}

export interface ProductSearchResult {
  data: ProductSearchItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Sparedy.Models/Catalogs/Product/ProductDto.cs.
export interface ProductWrite {
  name: string;
  description: string;
  imageUrl: string | null;
  price: number | null;
  categoryId: string | null;
  departmentId: string | null;
  brandId: string | null;
  productCode: string;
  quantity: number;
  isActive: boolean;
  isTopSelling: boolean;
  isLandingPage: boolean;
  alternativeBarcodes: string[];
}

export interface ProductDetails extends ProductSearchItem {
  description: string;
  image: string | null;
  categoryId: string | null;
  departmentId: string | null;
  brandId: string | null;
  isActive: boolean;
  isTopSelling: boolean;
  isLandingPage: boolean;
  alternativeBarcodes: { id: string; productId: string; barcode: string }[];
  imageGallery: string[] | null;
}

@Injectable({ providedIn: 'root' })
export class ProductApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(APP_CONFIG).apiBaseUrl;

  listImagesByCategory(categoryId: string) {
    return this.http.get<(Omit<ProductSearchItem, 'image'> & { imageUrl: string | null })[]>(
      this.baseUrl + '/Product/GetProductsByCategory/' + encodeURIComponent(categoryId),
    ).pipe(map(products => products.map(({ imageUrl, ...product }) => ({ ...product, image: imageUrl }))));
  }

  search(query: string, page: number, pageSize: number) {
    return this.http.get<ProductSearchResult>(this.baseUrl + '/Product/SearchProductsWithPagination', {
      params: { query, page, pageSize },
    });
  }

  get(id: string) {
    return this.http.get<ProductDetails | null>(this.baseUrl + '/Product/GetProductById/' + encodeURIComponent(id));
  }

  create(product: ProductWrite) {
    return this.http.post<ProductDetails>(this.baseUrl + '/Product/CreateProduct', product);
  }

  update(id: string, product: ProductWrite) {
    return this.http.put<ProductDetails>(this.baseUrl + '/Product/UpdateProduct/' + encodeURIComponent(id), product);
  }

  delete(id: string) {
    return this.http.delete<void>(this.baseUrl + '/Product/DeleteProduct/' + encodeURIComponent(id));
  }
}
