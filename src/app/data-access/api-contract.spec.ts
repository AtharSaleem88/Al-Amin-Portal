import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Observable } from 'rxjs';
import { APP_CONFIG } from '@core/config/runtime-config';
import { BrandApi } from './brands/brand.api';
import { DashboardApi } from './dashboard/dashboard.api';
import { NotificationApi } from './notifications/notification.api';
import { OperationsApi, type TimeLog } from './operations/operations.api';
import { PortalOrdersApi } from './orders/portal-orders.api';
import { PromotionApi } from './promotions/promotion.api';

describe('Backend route contract', () => {
  it('uses the current method and route for each action', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } }],
    });
    const http = TestBed.inject(HttpTestingController);
    const orders = TestBed.inject(PortalOrdersApi);
    const operations = TestBed.inject(OperationsApi);
    const calls: [Observable<unknown>, string, string][] = [
      [orders.detail('o1'), 'GET', '/api/orders/o1/details'],
      [orders.cancel('o1', 'Out of stock / late'), 'POST', '/api/orders/o1/cancel?reason=Out%20of%20stock%20/%20late'],
      [TestBed.inject(PromotionApi).count('brand', 'b1'), 'GET', '/api/promotions/target-count?type=brand&targetId=b1'],
      [TestBed.inject(BrandApi).updateStatusAdmin('b1', true), 'PATCH', '/api/brands/b1/status'],
      [TestBed.inject(DashboardApi).kpis('2026-12-01', '2026-12-22'), 'GET', '/api/dashboard/kpis/2026-12-01/2026-12-22'],
      [TestBed.inject(NotificationApi).send({ title: 't', message: 'm', targetType: 'specific', target: null, customerIds: [] }), 'POST', '/api/notifications'],
      [operations.duty('s1', 'Morning', true), 'PUT', '/api/staff/s1/duty'],
      [operations.logs('AuditLogs', { page: 1 }), 'GET', '/api/staff/audit-logs?page=1'],
      [operations.exportLogs('TimeLogs', {}), 'GET', '/api/staff/time-logs/export'],
      [operations.correct({ id: 't1', version: 'v' } as TimeLog, '2026-12-22', 'r'), 'PUT', '/api/staff/time-logs/t1/correction'],
      [operations.preview('u1', {}), 'POST', '/api/users/u1/permissions/preview'],
    ];
    for (const [call, method, url] of calls) {
      call.subscribe();
      expect(http.expectOne({ method, url }).request.urlWithParams).toBe(url);
    }
    http.verify();
  });
});
