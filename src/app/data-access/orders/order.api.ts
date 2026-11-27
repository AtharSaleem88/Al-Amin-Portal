import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

// OrderStatus.cs and the fields displayed from Sparedy.Data/Entities/Order.cs.
export enum OrderStatus {
  Received = 1, Accepted = 2, AssignedToRider = 3, Completed = 4, Cancelled = 5, Modified = 6,
}

export interface OrderSummary {
  id: string;
  orderNo: string | null;
  orderDate: string | null;
  totalAmount: number | null;
  orderStatus: OrderStatus;
  orderLines: { id: string; productId: string; quantity: number | null; product: { name: string } | null }[];
}

@Injectable({ providedIn: 'root' })
export class OrderApi {
  private readonly http = inject(HttpClient);
  private readonly endpoint = inject(APP_CONFIG).apiBaseUrl + '/Order';

  byOrderNumber(orderNo: string) {
    return this.http.get<OrderSummary>(this.endpoint + '/OrderNo/' + encodeURIComponent(orderNo));
  }

  confirm(id: string) {
    return this.http.put<OrderSummary>(this.endpoint + '/confirmOrder/' + encodeURIComponent(id), null);
  }
}
