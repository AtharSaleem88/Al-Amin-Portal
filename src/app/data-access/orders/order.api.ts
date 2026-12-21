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

export interface PortalRider {
  id: string;
  userId?: string | null;
  name: string;
  phoneNumber: string;
  email?: string | null;
  isOnline: boolean;
  isActive?: boolean;
  user?: { isActivated?: boolean } | null;
}

export function isRiderActive(rider: PortalRider): boolean {
  return rider.isActive ?? rider.user?.isActivated ?? true;
}

export function isRiderAvailable(rider: PortalRider): boolean {
  return Boolean(rider.isOnline) && isRiderActive(rider);
}

@Injectable({ providedIn: 'root' })
export class OrderApi {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(APP_CONFIG).apiBaseUrl;
  private readonly endpoint = this.apiBaseUrl + '/Order';
  private readonly riderEndpoint = this.apiBaseUrl + '/Rider';

  byOrderNumber(orderNo: string) {
    return this.http.get<OrderSummary>(this.endpoint + '/OrderNo/' + encodeURIComponent(orderNo));
  }

  confirm(id: string) {
    return this.http.put<OrderSummary>(this.endpoint + '/confirmOrder/' + encodeURIComponent(id), null);
  }

  riders() {
    return this.http.get<PortalRider[]>(this.riderEndpoint + '/GetAllRiders');
  }

  assignRider(orderId: string, riderId: string) {
    return this.http.get<{ message: string }>(
      `${this.endpoint}/AssignOrderToRider/${encodeURIComponent(orderId)}/${encodeURIComponent(riderId)}`
    );
  }

  unassignRider(orderId: string) {
    return this.http.patch<OrderSummary>(
      `${this.endpoint}/UnassignRider/${encodeURIComponent(orderId)}`,
      null
    );
  }
}
