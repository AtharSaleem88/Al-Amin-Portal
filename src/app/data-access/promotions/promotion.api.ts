import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

export type PromotionTarget = 'category' | 'subcategory' | 'brand';

export interface PromotionSave {
  title: string;
  badgeText: string | null;
  scope: 'individual' | 'bulk';
  productId: string | null;
  bulkTargetType: PromotionTarget | null;
  bulkTargetId: string | null;
  discountType: 'percentage' | 'fixed_amount';
  discountValue: number;
  startDate: string;
  endDate: string;
}

export interface Promotion extends PromotionSave {
  id: string;
  status: 'Active' | 'Scheduled' | 'Expired' | 'Paused';
  productName?: string | null;
  productImage?: string | null;
  productSku?: string | null;
  originalPrice?: number | null;
  promoPrice?: number | null;
  bulkTargetValue?: string | null;
  estimatedItemsCount?: number;
}

export interface PromotionCounts {
  all: number;
  active: number;
  scheduled: number;
  expired: number;
  paused: number;
  individual: number;
  bulk: number;
  totalSavingsGiven: number | null;
}
interface Page<T> { data: T[]; total: number; page: number; pageSize: number }
interface CatalogOption { id: string; name: string }
export interface PromotionProduct extends CatalogOption {
  sku?: string;
  price: number;
  image?: string | null;
  categoryId?: string | null;
  subcategoryId?: string | null;
  brandId?: string | null;
}
export interface BulkPromotionProduct {
  id: string;
  productId: string;
  name: string;
  sku: string;
  originalPrice: number;
  discountType: 'percentage' | 'fixed_amount';
  discountValue: number;
  promoPrice: number;
}
export interface PromotionTargets {
  categories: CatalogOption[];
  subcategories: (CatalogOption & { categoryId: string })[];
  brands: CatalogOption[];
  products: Page<PromotionProduct>;
}

@Injectable({ providedIn: 'root' })
export class PromotionApi {
  private readonly http = inject(HttpClient);
  private readonly url = inject(APP_CONFIG).apiBaseUrl + '/Promotion/Admin';

  list(params: { search: string; status: string; scope: string; discountType: string; page: number; pageSize: number }) {
    return this.http.get<Page<Promotion> & { summary: PromotionCounts }>(this.url, { params });
  }

  targets(params: Record<string, string | number>) {
    return this.http.get<PromotionTargets>(this.url + '/Targets', { params });
  }

  count(type: PromotionTarget, id: string) {
    return this.http.get<{ count: number }>(this.url + '/TargetCount', { params: { type, id } });
  }

  save(promotion: PromotionSave, id?: string) {
    return id
      ? this.http.put<Promotion | null>(this.url + '/' + encodeURIComponent(id), promotion)
      : this.http.post<Promotion>(this.url, promotion);
  }

  delete(id: string) {
    return this.http.delete<void>(this.url + '/' + encodeURIComponent(id));
  }

  products(id: string, params: { search?: string; page: number; pageSize: number }) {
    return this.http.get<Page<BulkPromotionProduct>>(this.url + '/' + encodeURIComponent(id) + '/Products', { params });
  }

  updateProduct(id: string, productId: string, payload: { discountType: 'percentage' | 'fixed_amount'; discountValue: number }) {
    return this.http.put<BulkPromotionProduct>(
      this.url + '/' + encodeURIComponent(id) + '/Products/' + encodeURIComponent(productId),
      payload,
    );
  }

  deleteProduct(id: string, productId: string) {
    return this.http.delete<void>(
      this.url + '/' + encodeURIComponent(id) + '/Products/' + encodeURIComponent(productId),
    );
  }
}
