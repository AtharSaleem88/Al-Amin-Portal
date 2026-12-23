import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';
import { allPages } from '../all-pages';
import { map } from 'rxjs';
import { ExcelImportResult } from '@shared/ui/excel-import-card/excel-import';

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

export interface InventoryExcelUpdateResult extends ExcelImportResult {
  updatedCount: number;
  unchangedCount: number;
  skippedCount: number;
  /** Rows left out because their barcode, quantity or price cannot be used. */
  invalidCount: number;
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
    return this.http.get<AdminProductPage>(this.baseUrl + '/products', {
      params: this.toAdminParams(query, true),
    });
  }

  getAdminLookups() {
    return this.http.get<AdminProductLookups>(this.baseUrl + '/products/lookups');
  }

  exportAdmin(query: Omit<AdminProductListQuery, 'page' | 'pageSize'> = {}) {
    return this.http.get<AdminProductRow[]>(this.baseUrl + '/products/export', {
      params: this.toAdminParams(query, false),
    });
  }

  getAdmin(id: string) {
    return this.http.get<AdminProductRow>(this.baseUrl + '/products/' + encodeURIComponent(id));
  }

  createAdmin(payload: SaveAdminProduct) {
    return this.http.post<AdminProductRow>(this.baseUrl + '/products', payload);
  }

  updateAdmin(id: string, payload: SaveAdminProduct) {
    return this.http.put<AdminProductRow>(this.baseUrl + '/products/' + encodeURIComponent(id), payload);
  }

  updateStatusAdmin(id: string, isActive: boolean) {
    return this.http.patch<AdminProductRow>(this.baseUrl + '/products/' + encodeURIComponent(id) + '/status', {
      isActive,
    });
  }

  updateStockAdmin(id: string, quantity: number) {
    return this.http.patch<AdminProductRow>(this.baseUrl + '/products/' + encodeURIComponent(id) + '/stock', {
      quantity,
    });
  }

  deleteAdmin(id: string) {
    return this.http.delete<void>(this.baseUrl + '/products/' + encodeURIComponent(id));
  }

  bulkDeleteAdmin(ids: string[]) {
    return this.http.post<BulkDeleteProductsResult>(this.baseUrl + '/products/bulk-delete', { ids });
  }

  productTemplate() {
    return this.http.get(this.baseUrl + '/products/import/template', { responseType: 'blob' });
  }

  importProducts(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<ExcelImportResult>(this.baseUrl + '/products/import', formData);
  }

  inventoryTemplate() {
    return this.http.get(this.baseUrl + '/products/inventory/import/template', { responseType: 'blob' });
  }

  updateInventoryFromExcel(file: File, type: 'Barcode' | 'Name' = 'Barcode') {
    const formData = new FormData();
    formData.append('File', file);
    formData.append('Type', type);
    return this.http.post<InventoryExcelUpdateResult>(this.baseUrl + '/products/inventory/import', formData);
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
    return allPages(page => this.listAdmin({ categoryId, page, pageSize: 100 }));
  }

  search(query: string, page: number, pageSize: number) {
    return this.listAdmin({ search: query, page, pageSize }).pipe(
      map((result): ProductSearchResult => ({ ...result, totalPages: Math.ceil(result.total / result.pageSize) })),
    );
  }

  get(id: string) {
    return this.getAdmin(id).pipe(map((product): ProductDetails => ({
      ...product,
      alternativeBarcodes: product.alternativeBarcodes.map(barcode => ({ id: barcode, productId: product.id, barcode })),
      imageGallery: product.imageBasePath ? [product.imageBasePath] : null,
    })));
  }

  create({ imageUrl, ...product }: ProductWrite) {
    return this.createAdmin({ ...product, image: imageUrl });
  }

  update(id: string, { imageUrl, ...product }: ProductWrite) {
    return this.updateAdmin(id, { ...product, image: imageUrl });
  }

  delete(id: string) {
    return this.deleteAdmin(id);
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
