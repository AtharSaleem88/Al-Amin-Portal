import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

export type AdminDepartmentStatusFilter = 'all' | 'active' | 'inactive';
export type AdminDepartmentSort = 'skus_desc' | 'skus_asc' | 'name_asc';

export interface AdminDepartmentCategoryOption {
  id: string;
  name: string;
  isActive: boolean;
  subCategoryCount: number;
}

export interface AdminDepartmentRow {
  id: string;
  name: string;
  categoryId: string | null;
  parentCategoryName: string;
  isActive: boolean;
  status: 'Active' | 'Inactive';
  image: string | null;
  imageBasePath: string | null;
  totalProducts: number;
}

export interface AdminDepartmentSummary {
  all: number;
  active: number;
  inactive: number;
  totalProducts: number;
  masterCategoriesCount: number;
}

export interface AdminDepartmentPage {
  data: AdminDepartmentRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: AdminDepartmentSummary;
  categories: AdminDepartmentCategoryOption[];
}

export interface SaveAdminDepartment {
  name: string;
  categoryId: string;
  isActive: boolean;
  image: string | null;
}

@Injectable({ providedIn: 'root' })
export class DepartmentApi {
  private readonly http = inject(HttpClient);
  private readonly adminUrl = inject(APP_CONFIG).apiBaseUrl + '/Department/Admin';

  listAdmin(query: {
    categoryId?: string | null;
    search: string;
    status: AdminDepartmentStatusFilter;
    sort: AdminDepartmentSort;
    page: number;
    pageSize: number;
  }) {
    let params = new HttpParams()
      .set('search', query.search)
      .set('status', query.status)
      .set('sort', query.sort)
      .set('page', query.page)
      .set('pageSize', query.pageSize);

    if (query.categoryId) {
      params = params.set('categoryId', query.categoryId);
    }

    return this.http.get<AdminDepartmentPage>(this.adminUrl, { params });
  }

  getAdmin(id: string) {
    return this.http.get<AdminDepartmentRow>(this.adminUrl + '/' + encodeURIComponent(id));
  }

  createAdmin(payload: SaveAdminDepartment) {
    return this.http.post<AdminDepartmentRow>(this.adminUrl, payload);
  }

  updateAdmin(id: string, payload: SaveAdminDepartment) {
    return this.http.put<AdminDepartmentRow>(this.adminUrl + '/' + encodeURIComponent(id), payload);
  }

  updateStatusAdmin(id: string, isActive: boolean) {
    return this.http.patch<AdminDepartmentRow>(this.adminUrl + '/' + encodeURIComponent(id) + '/Status', { isActive });
  }

  bulkUpdateStatusAdmin(ids: string[], isActive: boolean) {
    return this.http.patch<{ updatedCount: number }>(this.adminUrl + '/BulkStatus', { ids, isActive });
  }

  deleteAdmin(id: string) {
    return this.http.delete<void>(this.adminUrl + '/' + encodeURIComponent(id));
  }
}
