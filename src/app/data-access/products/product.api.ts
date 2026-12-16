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

export type AdminProductStockFilter = 'all' | 'in_stock' | 'out_of_stock';
export type AdminProductSort = 'stock_desc' | 'stock_asc' | 'price_desc' | 'price_asc' | 'name_asc';

export interface AdminProductCategoryOption {
  id: string;
  name: string;
}

export interface AdminProductDepartmentOption {
  id: string;
  name: string;
  categoryId: string | null;
}

export interface AdminProductBrandOption {
  id: string;
  name: string;
  categoryId: string | null;
  departmentId: string | null;
}

export interface AdminProductLookups {
  categories: AdminProductCategoryOption[];
  departments: AdminProductDepartmentOption[];
  brands: AdminProductBrandOption[];
}

export interface AdminProductRow {
  id: string;
  name: string;
  description: string;
  productCode: string;
  price: number | null;
  quantity: number;
  categoryId: string | null;
  categoryName: string | null;
  departmentId: string | null;
  departmentName: string | null;
  brandId: string | null;
  brandName: string | null;
  image: string | null;
  imageBasePath: string | null;
  isActive: boolean;
  isTopSelling: boolean;
  isLandingPage: boolean;
  status: 'Active' | 'Inactive';
  alternativeBarcodes: string[];
}

export interface AdminProductSummary {
  all: number;
  active: number;
  inactive: number;
  inStock: number;
  outOfStock: number;
  totalStockUnits: number;
}

export interface AdminProductPage {
  data: AdminProductRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: AdminProductSummary;
  lookups: AdminProductLookups;
}

export interface SaveAdminProduct {
  name: string;
  productCode: string;
  description?: string | null;
  image?: string | null;
  price?: number | null;
  quantity: number;
  categoryId?: string | null;
  departmentId?: string | null;
  brandId?: string | null;
  isActive: boolean;
  isTopSelling?: boolean;
  isLandingPage?: boolean;
  alternativeBarcodes?: string[];
}

export interface BulkDeleteProductsResult {
  deletedCount: number;
}

export interface InventoryExcelUpdateResult {
  updatedCount: number;
  unchangedCount: number;
  skippedCount: number;
  message: string;
  file: string | null;
  fileName: string;
}

export interface AdminProductListQuery {
  categoryId?: string | null;
  departmentId?: string | null;
  brandId?: string | null;
  stock?: AdminProductStockFilter;
  search?: string;
  sort?: AdminProductSort;
  page?: number;
  pageSize?: number;
}

@Injectable({ providedIn: 'root' })
export class ProductApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(APP_CONFIG).apiBaseUrl;

  listAdmin(query: AdminProductListQuery = {}) {
    return this.http.get<AdminProductPage>(this.baseUrl + '/Product/Admin', {
      params: this.toAdminParams(query, true),
    });
  }

  getAdminLookups() {
    return this.http.get<AdminProductLookups>(this.baseUrl + '/Product/Admin/Lookups');
  }

  exportAdmin(query: Omit<AdminProductListQuery, 'page' | 'pageSize'> = {}) {
    return this.http.get<AdminProductRow[]>(this.baseUrl + '/Product/Admin/Export', {
      params: this.toAdminParams(query, false),
    });
  }

  getAdmin(id: string) {
    return this.http.get<AdminProductRow>(this.baseUrl + '/Product/Admin/' + encodeURIComponent(id));
  }

  createAdmin(payload: SaveAdminProduct) {
    return this.http.post<AdminProductRow>(this.baseUrl + '/Product/Admin', payload);
  }

  updateAdmin(id: string, payload: SaveAdminProduct) {
    return this.http.put<AdminProductRow>(this.baseUrl + '/Product/Admin/' + encodeURIComponent(id), payload);
  }

  updateStatusAdmin(id: string, isActive: boolean) {
    return this.http.patch<AdminProductRow>(this.baseUrl + '/Product/Admin/' + encodeURIComponent(id) + '/Status', {
      isActive,
    });
  }

  updateStockAdmin(id: string, quantity: number) {
    return this.http.patch<AdminProductRow>(this.baseUrl + '/Product/Admin/' + encodeURIComponent(id) + '/Stock', {
      quantity,
    });
  }

  deleteAdmin(id: string) {
    return this.http.delete<void>(this.baseUrl + '/Product/Admin/' + encodeURIComponent(id));
  }

  bulkDeleteAdmin(ids: string[]) {
    return this.http.post<BulkDeleteProductsResult>(this.baseUrl + '/Product/Admin/BulkDelete', { ids });
  }

  updateInventoryFromExcel(file: File, type: 'Barcode' | 'Name' = 'Barcode') {
    const formData = new FormData();
    formData.append('File', file);
    formData.append('Type', type);
    return this.http.post<InventoryExcelUpdateResult>(this.baseUrl + '/Product/updateinventory', formData);
  }

  private toAdminParams(query: AdminProductListQuery, includePaging: boolean): Record<string, string | number> {
    const params: Record<string, string | number> = {
      search: query.search ?? '',
      stock: query.stock ?? 'all',
      sort: query.sort ?? 'stock_desc',
    };
    if (query.categoryId) params['categoryId'] = query.categoryId;
    if (query.departmentId) params['departmentId'] = query.departmentId;
    if (query.brandId) params['brandId'] = query.brandId;
    if (includePaging) {
      params['page'] = query.page ?? 1;
      params['pageSize'] = query.pageSize ?? 10;
    }
    return params;
  }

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

export function extractProductApiError(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'error' in error) {
    const body = (error as { error?: unknown }).error;
    if (typeof body === 'string' && body.trim()) return body;
    if (body && typeof body === 'object') {
      const details = body as { title?: unknown; message?: unknown; detail?: unknown };
      if (typeof details.title === 'string' && details.title.trim()) return details.title;
      if (typeof details.message === 'string' && details.message.trim()) return details.message;
      if (typeof details.detail === 'string' && details.detail.trim()) return details.detail;
    }
  }
  return fallback;
}
