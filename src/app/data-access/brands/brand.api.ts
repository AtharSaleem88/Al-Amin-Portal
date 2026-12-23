import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';
import { allPages } from '../all-pages';

// Fields consumed from Sparedy.Data/Entities/Brand.cs.
export interface Brand {
  id: string;
  name: string;
  isActive: boolean;
  categoryId: string | null;
  departmentId: string | null;
}

export type AdminBrandStatusFilter = 'all' | 'active' | 'inactive';
export type AdminBrandSort = 'skus_desc' | 'skus_asc' | 'name_asc';

export interface AdminBrandCategoryOption {
  id: string;
  name: string;
}

export interface AdminBrandDepartmentOption {
  id: string;
  name: string;
  categoryId: string | null;
}

export interface AdminBrandRow {
  id: string;
  name: string;
  categoryId: string | null;
  categoryName: string | null;
  departmentId: string | null;
  departmentName: string | null;
  isActive: boolean;
  status: 'Active' | 'Inactive';
  image: string | null;
  imageBasePath: string | null;
  totalProducts: number;
}

export interface AdminBrandSummary {
  all: number;
  active: number;
  inactive: number;
  totalProducts: number;
  categoriesCount: number;
}

export interface AdminBrandPage {
  data: AdminBrandRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: AdminBrandSummary;
  categories: AdminBrandCategoryOption[];
  departments: AdminBrandDepartmentOption[];
}

export interface SaveAdminBrand {
  name: string;
  categoryId: string;
  departmentId: string | null;
  isActive: boolean;
  image: string | null;
}

@Injectable({ providedIn: 'root' })
export class BrandApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(APP_CONFIG).apiBaseUrl;
  private readonly adminUrl = this.baseUrl + '/brands';

  list() {
    return allPages(page => this.listAdmin({ search: '', status: 'all', sort: 'name_asc', page, pageSize: 100 }));
  }

  listAdmin(query: {
    categoryId?: string | null;
    departmentId?: string | null;
    search: string;
    status: AdminBrandStatusFilter;
    sort: AdminBrandSort;
    page: number;
    pageSize: number;
  }) {
    const params = this.buildFilterParams(query)
      .set('page', query.page)
      .set('pageSize', query.pageSize);
    return this.http.get<AdminBrandPage>(this.adminUrl, { params });
  }

  exportAdmin(query: {
    categoryId?: string | null;
    departmentId?: string | null;
    search: string;
    status: AdminBrandStatusFilter;
    sort: AdminBrandSort;
  }) {
    return this.http.get<AdminBrandRow[]>(this.adminUrl + '/export', {
      params: this.buildFilterParams(query),
    });
  }

  getAdmin(id: string) {
    return this.http.get<AdminBrandRow>(this.adminUrl + '/' + encodeURIComponent(id));
  }

  createAdmin(payload: SaveAdminBrand) {
    return this.http.post<AdminBrandRow>(this.adminUrl, payload);
  }

  updateAdmin(id: string, payload: SaveAdminBrand) {
    return this.http.put<AdminBrandRow>(this.adminUrl + '/' + encodeURIComponent(id), payload);
  }

  updateStatusAdmin(id: string, isActive: boolean) {
    return this.http.patch<AdminBrandRow>(this.adminUrl + '/' + encodeURIComponent(id) + '/status', { isActive });
  }

  deleteAdmin(id: string) {
    return this.http.delete<void>(this.adminUrl + '/' + encodeURIComponent(id));
  }

  private buildFilterParams(query: {
    categoryId?: string | null;
    departmentId?: string | null;
    search: string;
    status: AdminBrandStatusFilter;
    sort: AdminBrandSort;
  }): HttpParams {
    let params = new HttpParams()
      .set('search', query.search)
      .set('status', query.status)
      .set('sort', query.sort);

    if (query.categoryId) {
      params = params.set('categoryId', query.categoryId);
    }
    if (query.departmentId) {
      params = params.set('departmentId', query.departmentId);
    }

    return params;
  }
}
