import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';
import { allPages } from '../all-pages';

// Fields consumed from Sparedy.Data/Entities/Category.cs.
export interface Category {
  id: string;
  name: string;
  isActive: boolean;
  image?: string | null;
  imageBasePath?: string | null;
  cdnImageUrl?: string | null;
}

// Additional field from Sparedy.Data/Entities/Department.cs.
export interface Department extends Category {
  categoryId: string | null;
}

export type AdminCategoryStatusFilter = 'all' | 'active' | 'inactive';
export type AdminCategorySort = 'skus_desc' | 'skus_asc' | 'subcats_desc' | 'name_asc';

export interface AdminCategoryRow {
  id: string;
  name: string;
  isActive: boolean;
  status: 'Active' | 'Inactive';
  image: string | null;
  imageBasePath: string | null;
  subCategoryCount: number;
  totalProducts: number;
  priority?: number;
}

export interface AdminCategorySummary {
  all: number;
  active: number;
  inactive: number;
  totalSubCategories: number;
  totalProducts: number;
}

export interface AdminCategoryPage {
  data: AdminCategoryRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: AdminCategorySummary;
}

export interface SaveAdminCategory {
  name: string;
  isActive: boolean;
  image: string | null;
  priority?: number;
}

@Injectable({ providedIn: 'root' })
export class CategoryApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(APP_CONFIG).apiBaseUrl;
  private readonly adminUrl = this.baseUrl + '/categories';

  listCategories() {
    return allPages(page => this.listAdmin({ search: '', status: 'all', sort: 'name_asc', page, pageSize: 100 }));
  }

  listDepartments() {
    return allPages(page => this.http.get<{ data: Department[]; total: number; page: number; pageSize: number }>(this.baseUrl + '/departments', {
      params: { search: '', status: 'all', sort: 'name_asc', page, pageSize: 100 },
    }));
  }

  listAdmin(params: {
    search: string;
    status: AdminCategoryStatusFilter;
    sort: AdminCategorySort;
    page: number;
    pageSize: number;
  }) {
    return this.http.get<AdminCategoryPage>(this.adminUrl, { params });
  }

  getAdmin(id: string) {
    return this.http.get<AdminCategoryRow>(this.adminUrl + '/' + encodeURIComponent(id));
  }

  createAdmin(payload: SaveAdminCategory) {
    return this.http.post<AdminCategoryRow>(this.adminUrl, payload);
  }

  updateAdmin(id: string, payload: SaveAdminCategory) {
    return this.http.put<AdminCategoryRow>(this.adminUrl + '/' + encodeURIComponent(id), payload);
  }

  updateStatusAdmin(id: string, isActive: boolean) {
    return this.http.patch<AdminCategoryRow>(this.adminUrl + '/' + encodeURIComponent(id) + '/status', { isActive });
  }

  bulkUpdateStatusAdmin(ids: string[], isActive: boolean) {
    return this.http.patch<{ updatedCount: number }>(this.adminUrl + '/bulk-status', { ids, isActive });
  }

  deleteAdmin(id: string) {
    return this.http.delete<void>(this.adminUrl + '/' + encodeURIComponent(id));
  }

  replaceImage(id: string, file: File) {
    const body = new FormData();
    body.append('file', file);
    return this.http.put<{ cdnImageUrl: string }>(this.adminUrl + '/' + encodeURIComponent(id) + '/image', body, {
      params: { storage: 'cdn' },
    });
  }

  setImageUrl(id: string, url: string) {
    return this.http.put<{ cdnImageUrl: string }>(this.adminUrl + '/' + encodeURIComponent(id) + '/image-url', { url });
  }
}
