import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

export interface PortalOrder {
  id: string; orderNo: string | null; orderDate: string | null; status: string; totalAmount: number | null;
  customerName: string | null; customerPhone: string | null; deliveryAddress: string;
  paymentMethod: string; paymentStatus: string; itemCount: number; orderFrom: string | null;
  customerEmail?: string | null; note?: string; cancelReason?: string | null;
  customerOrderCount?:number; riderId?:string|null; riderName?:string|null; riderPhone?:string|null; riderEmail?:string|null;
  subTotal?: number | null; deliveryFee?: number | null; bagFee?: number; discountAmount?: number | null; taxAmount?: number | null; tipAmount?: number | null;
  items?: {id:string;productId:string;name:string;quantity:number;unitPrice:number;amount:number;specialInstructions:string|null;image?:string}[];
}
export interface PortalOrderDetail extends PortalOrder {
  customerEmail: string | null; note: string; cancelReason: string | null;
  subTotal: number | null; deliveryFee: number | null; bagFee: number; discountAmount: number | null; taxAmount: number | null;
  items: { id: string; productId: string; name: string; quantity: number; unitPrice: number; amount: number; specialInstructions: string | null; image?: string }[];
}
export interface PortalOrderPage {
  items: PortalOrder[]; total: number; page: number; pageSize: number;
  totalOrders: number; received: number; active: number; completed: number; pending?: number; modified?: number; accepted?: number; dispatched?: number; cancelled?: number;
}
export interface OrderLineEdit { lineId: string | null; productId: string; quantity: number }
export interface OrderCatalogProduct { id: string; title: string; productCode: string; price: number; image?: string }
export interface PortalOrderQuery { page: number; pageSize: number; search: string; status: string; }

@Injectable({ providedIn: 'root' })
export class PortalOrdersApi {
  private readonly http = inject(HttpClient);
  private readonly endpoint = inject(APP_CONFIG).apiBaseUrl + '/PortalOrders';
  list(query: PortalOrderQuery) {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.search.trim()) params = params.set('search', query.search.trim());
    if (query.status) params = params.set('status', query.status);
    return this.http.get<PortalOrderPage>(this.endpoint, { params });
  }
  detail(id: string) { return this.http.get<PortalOrderDetail>(this.endpoint + '/' + encodeURIComponent(id)); }
  editLines(id: string, lines: OrderLineEdit[]) {
    return this.http.put<void>(this.endpoint + '/' + encodeURIComponent(id) + '/lines', lines);
  }
  searchCatalog(query: string) {
    return this.http.get<{ data: OrderCatalogProduct[] }>(this.endpoint.replace(/\/PortalOrders$/, '/Storefront/Products'), {
      params: new HttpParams().set('barcode', query).set('pageSize', 12).set('inStock', true),
    });
  }
  cancel(id: string, reason: string) { return this.http.get(this.endpoint.replace(/\/PortalOrders$/, '/Order') + '/cancelOrder/' + encodeURIComponent(id) + '/' + encodeURIComponent(reason)); }
}
