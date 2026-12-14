import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { CouponsList } from './coupons-list.component';

describe('CouponsList', () => {
  const url = '/api/Coupan/Admin';
  const summary = { all: 0, active: 0, scheduled: 0, expired: 0, paused: 0, totalRedemptions: 0, totalSavings: null };
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CouponsList], providers: portalSmokeProviders });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads server totals and sends the selected segment, discount type, and search', fakeAsync(() => {
    const fixture = TestBed.createComponent(CouponsList);
    fixture.detectChanges();
    tick();
    http.expectOne(request => request.url === url && request.params.get('page') === '1')
      .flush({ data: [], total: 0, page: 1, pageSize: 8, summary });

    const component = fixture.componentInstance;
    component.searchTerm = ' save ';
    component.selectedSegment = 'New Customers (First Order)';
    component.selectedDiscountType = 'percentage';
    component.onSearchChange();
    tick(299);
    http.expectNone(request => request.url === url);
    tick(1);
    const request = http.expectOne(request => request.url === url && request.params.get('search') === 'save');
    expect(request.request.params.get('segment')).toBe('New Customers (First Order)');
    expect(request.request.params.get('discountType')).toBe('percentage');
    request.flush({ data: [], total: 0, page: 1, pageSize: 8, summary });
    expect(component.loading).toBeFalse();
  }));

  it('submits a free-delivery coupon and displays a duplicate-code conflict', () => {
    const component = TestBed.createComponent(CouponsList).componentInstance;
    component.formCoupon = {
      code: ' delivery10 ', discountType: 'free_delivery', discountValue: 15, minCartValue: 0,
      customerSegment: 'All Customers', usageLimitTotal: null, usageLimitPerCustomer: 1,
      startDate: '2026-12-12', endDate: '2026-12-31',
    };
    component.saveCoupon();
    const request = http.expectOne(url);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      code: 'DELIVERY10', discountType: 'free_delivery', discountValue: 0, maxDiscountCap: null, minCartValue: 0,
      customerSegment: 'All Customers', usageLimitTotal: null, usageLimitPerCustomer: 1,
      startDate: '2026-12-12', endDate: '2026-12-31',
    });
    request.flush({ title: 'This code already exists.' }, { status: 409, statusText: 'Conflict' });
    expect(component.formError).toBe('This code already exists.');
    expect(component.busy).toBeFalse();
  });
});
