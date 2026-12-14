import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

// Fields consumed from Sparedy.Data/Entities/Category.cs.
export interface Category {
  id: string;
  name: string;
  isActive: boolean;
  image?: string | null;
  imageBasePath?: string | null;
}

// Additional field from Sparedy.Data/Entities/Department.cs.
export interface Department extends Category {
  categoryId: string | null;
}

@Injectable({ providedIn: 'root' })
export class CategoryApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(APP_CONFIG).apiBaseUrl;

  listCategories() {
    return this.http.get<Category[]>(this.baseUrl + '/Category/GetCategories');
  }

  listDepartments() {
    return this.http.get<Department[]>(this.baseUrl + '/Department/GetDepartments');
  }
}
