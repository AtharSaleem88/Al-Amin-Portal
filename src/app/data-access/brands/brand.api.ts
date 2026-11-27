import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

// Fields consumed from Sparedy.Data/Entities/Brand.cs.
export interface Brand {
  id: string;
  name: string;
  isActive: boolean;
  categoryId: string | null;
  departmentId: string | null;
}

@Injectable({ providedIn: 'root' })
export class BrandApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(APP_CONFIG).apiBaseUrl;

  list() {
    return this.http.get<Brand[]>(this.baseUrl + '/Brand/GetBrands');
  }
}
