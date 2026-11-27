import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '@core/config/runtime-config';
import { OrderApi, OrderStatus } from './order.api';

describe('OrderApi', () => {
  it('uses an exact order number and the backend confirm action', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } },
      ],
    });
    const api = TestBed.inject(OrderApi);
    const http = TestBed.inject(HttpTestingController);
    api.byOrderNumber('ORD #42').subscribe(order => expect(order.orderStatus).toBe(OrderStatus.Received));
    const lookup = http.expectOne('/api/Order/OrderNo/ORD%20%2342');
    expect(lookup.request.method).toBe('GET');
    lookup.flush({ id: 'order-id', orderStatus: OrderStatus.Received });
    api.confirm('order-id').subscribe(order => expect(order.orderStatus).toBe(OrderStatus.Accepted));
    const confirm = http.expectOne('/api/Order/confirmOrder/order-id');
    expect(confirm.request.method).toBe('PUT');
    confirm.flush({ id: 'order-id', orderStatus: OrderStatus.Accepted });
    http.verify();
  });
});
