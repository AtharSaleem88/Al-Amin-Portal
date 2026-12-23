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
    const lookup = http.expectOne('/api/orders/by-number/ORD%20%2342');
    expect(lookup.request.method).toBe('GET');
    lookup.flush({ id: 'order-id', orderStatus: OrderStatus.Received });
    api.confirm('order-id').subscribe(order => expect(order.orderStatus).toBe(OrderStatus.Accepted));
    const confirm = http.expectOne('/api/orders/order-id/confirm');
    expect(confirm.request.method).toBe('PUT');
    confirm.flush({ id: 'order-id', orderStatus: OrderStatus.Accepted });

    api.riders().subscribe(riders => {
      expect(riders.length).toBe(1);
      expect(riders[0].name).toBe('Burhan');
    });
    const ridersReq = http.expectOne('/api/riders');
    expect(ridersReq.request.method).toBe('GET');
    ridersReq.flush([{ id: 'rider-1', name: 'Burhan', phoneNumber: '03147439735', email: 'burhanamjad944@gmail.com', isOnline: true }]);

    api.assignRider('order-id', 'rider-1').subscribe(res => expect(res.message).toBe('Order assigned successfully'));
    const assignReq = http.expectOne('/api/orders/order-id/rider/rider-1');
    expect(assignReq.request.method).toBe('PUT');
    assignReq.flush({ message: 'Order assigned successfully' });

    api.complete('order-id').subscribe();
    const completeReq = http.expectOne('/api/orders/order-id/complete');
    expect(completeReq.request.method).toBe('POST');
    completeReq.flush({ orderId: 'order-id' });

    http.verify();
  });
});
