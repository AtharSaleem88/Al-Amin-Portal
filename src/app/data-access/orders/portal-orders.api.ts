import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { APP_CONFIG } from '@core/config/runtime-config';
import { allPages } from '../all-pages';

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
  private readonly baseUrl = inject(APP_CONFIG).apiBaseUrl;
  private readonly endpoint = this.baseUrl + '/orders';
  list(query: PortalOrderQuery) {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.search.trim()) params = params.set('search', query.search.trim());
    if (query.status) params = params.set('status', query.status);
    return this.http.get<PortalOrderPage>(this.endpoint, { params });
  }
  /**
   * Every order still waiting to be accepted. The API files older unfinished orders under
   * "Pending" and edited ones under "Modified", so its "Received" list alone misses them.
   */
  placedOrders(search: string) {
    return this.list({ page: 1, pageSize: 100, search, status: 'Received' }).pipe(
      switchMap(summary => forkJoin([
        this.allWithStatus('Received', search, summary),
        this.allWithStatus('Pending', search),
        summary.modified ? this.allWithStatus('Modified', search) : of<PortalOrder[]>([]),
      ]).pipe(map(groups => {
        const placed = groups.flat().filter(order => order.status === 'Received' || order.status === 'Modified');
        const orders = [...new Map(placed.map(order => [order.id, order])).values()]
          .sort((a, b) => (b.orderDate ?? '').localeCompare(a.orderDate ?? ''));
        return { summary, orders };
      }))),
    );
  }
  private allWithStatus(status: string, search: string, firstPage?: PortalOrderPage) {
    return allPages(page => (page === 1 && firstPage ? of(firstPage) : this.list({ page, pageSize: 100, search, status }))
      .pipe(map(result => ({ data: result.items, total: result.total, page: result.page, pageSize: result.pageSize }))));
  }
  detail(id: string) { return this.http.get<PortalOrderDetail>(this.endpoint + '/' + encodeURIComponent(id) + '/details'); }
  editLines(id: string, lines: OrderLineEdit[]) {
    return this.http.put<void>(this.endpoint + '/' + encodeURIComponent(id) + '/lines', lines);
  }
  /** Finds in-stock products whose barcode starts with the given text, a full match first. */
  searchCatalog(query: string) {
    return this.http.get<{ data: OrderCatalogProduct[] }>(this.baseUrl + '/products/search', {
      params: new HttpParams().set('barcode', query).set('partialBarcode', true).set('pageSize', 12).set('inStock', true),
    });
  }
  cancel(id: string, reason: string) { return this.http.post(this.endpoint + '/' + encodeURIComponent(id) + '/cancel', null, { params: { reason } }); }
}
