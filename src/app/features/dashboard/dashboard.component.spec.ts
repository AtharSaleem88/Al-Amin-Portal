import { portalSmokeProviders } from '../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HttpTestingController } from '@angular/common/http/testing';
import { storeToday } from '@data/dashboard/order-stats';
import { Dashboard } from './dashboard.component';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [Dashboard]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows live figures and a dash where the backend has none', () => {
    const http = TestBed.inject(HttpTestingController);
    const flush = (url: string, body: unknown) => http.expectOne(request => request.url === url).flush(body as object);
    flush('/api/orders', { total: 1, page: 1, pageSize: 100, items: [{
      id: 'o1', orderNo: 'A-7', orderDate: storeToday() + 'T10:30:00', status: 'Completed', totalAmount: 1250,
      customerName: 'Test', customerPhone: '1', customerOrderCount: 1, paymentMethod: 'CashOnDelivery', orderFrom: 'Web', itemCount: 3,
    }] });
    flush('/api/riders', [{ id: 'r1', isOnline: true }, { id: 'r2', isOnline: false }]);
    flush('/api/products', { summary: { all: 11230 } });
    flush('/api/categories', { summary: { all: 16, totalSubCategories: 249 } });

    expect(component.kpiStats).toEqual({ orders: 1, sales: 1250, fulfillmentRate: '100%', activeRiders: 1 });
    expect(component.catalogStats).toEqual({ totalProducts: 11230, totalCategories: 16, totalSubCategories: 249 });
    expect(component.exceptionStats).toEqual({ newCustomers: 1, rejectedOrders: null, cancelledOrders: 0 });
    expect(component.abandonedStats.totalCarts).toBeNull();
    expect(component.recentOrders[0].itemCount).toBe(3);
    expect(component.isRefreshing).toBeFalse();
  });
});
