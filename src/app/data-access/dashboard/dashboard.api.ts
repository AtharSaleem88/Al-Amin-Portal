import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

// Sparedy.Models/Catalogs/Admin/AdminKPIs.cs.
export interface AdminKpis {
  totalCustomers: number;
  totalOrders: number;
  acceptedOrders: number;
  cancelOrders: number;
  completedOrders: number;
  totalSales: number;
}

@Injectable({ providedIn: 'root' })
export class DashboardApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(APP_CONFIG).apiBaseUrl;

  kpis(start: string, end: string) {
    return this.http.get<AdminKpis>(
      this.baseUrl + '/Admin/AdminKPIs/' + encodeURIComponent(start) + '/' + encodeURIComponent(end),
    );
  }
}
