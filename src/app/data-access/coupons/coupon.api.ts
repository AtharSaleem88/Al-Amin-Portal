import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

export type CouponDiscount = 'percentage' | 'fixed_amount' | 'free_delivery' | 'free_bag';
export type CouponSegment = 'All Customers' | 'New Customers (First Order)' | 'Repeat Customers (3+ Orders)';

export interface CouponSave {
  code: string;
  discountType: CouponDiscount;
  discountValue: number;
  maxDiscountCap: number | null;
  minCartValue: number;
  customerSegment: CouponSegment;
  usageLimitTotal: number | null;
  usageLimitPerCustomer: number | null;
  startDate: string | null;
  endDate: string | null;
}

export interface Coupon extends CouponSave {
  id: string;
  status: 'Active' | 'Scheduled' | 'Expired' | 'Paused';
  usageCount: number;
  totalSavingsAwarded: number | null;
}

export interface CouponSummary {
  all: number;
  active: number;
  scheduled: number;
  expired: number;
  paused: number;
  totalRedemptions: number | null;
  totalSavings: number | null;
}

@Injectable({ providedIn: 'root' })
export class CouponApi {
  private readonly http = inject(HttpClient);
  private readonly url = inject(APP_CONFIG).apiBaseUrl + '/coupons';

  list(params: { search: string; status: string; discountType: string; segment: string; page: number; pageSize: number }) {
    return this.http.get<{ data: Coupon[]; total: number; page: number; pageSize: number; summary: CouponSummary }>(this.url, { params });
  }

  save(coupon: CouponSave, id?: string) {
    return id
      ? this.http.put<void>(this.url + '/' + encodeURIComponent(id), coupon)
      : this.http.post<Coupon>(this.url, coupon);
  }

  delete(id: string) {
    return this.http.delete<void>(this.url + '/' + encodeURIComponent(id));
  }
}
