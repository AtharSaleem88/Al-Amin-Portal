import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

export type CustomerSegment = 'all' | 'Repeat Buyers' | 'Frequent Buyers' | 'Zero Orders'
  | 'One-time Buyers' | 'Dormant Customers';

export interface CustomerDirectoryQuery {
  search: string;
  segment: CustomerSegment;
  page: number;
  pageSize: number;
}

export interface CustomerDirectoryRow {
  id: string;
  name: string;
  phone: string;
  email: string;
  totalOrders: number;
  totalSpent: number;
  firstOrderDate: string | null;
  lastOrderDate: string | null;
  deliveryAddress: string | null;
  recentOrders: { orderId: string; date: string | null; amount: number; status: string }[];
}

export interface CustomerDirectory {
  data: CustomerDirectoryRow[];
  total: number;
  page: number;
  pageSize: number;
}

@Injectable({ providedIn: 'root' })
export class CustomerApi {
  private readonly http = inject(HttpClient);
  private readonly url = inject(APP_CONFIG).apiBaseUrl + '/Customer/Directory';

  directory(query: CustomerDirectoryQuery) {
    return this.http.get<CustomerDirectory>(this.url, { params: { ...query } });
  }
}
