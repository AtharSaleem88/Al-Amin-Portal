import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import type { Coupon } from '@data/coupons/coupon.api';
import { CouponsList } from './coupons-list.component';

describe('CouponsList', () => {
  const url = '/api/coupons';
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

  it('saves an existing free-bag coupon through the coupons API and shows no redemption counts', fakeAsync(() => {
    const fixture = TestBed.createComponent(CouponsList);
    const component = fixture.componentInstance;
    const coupon: Coupon = {
      id: 'bag', code: 'FREEBAG', discountType: 'free_bag', discountValue: 55, maxDiscountCap: null, minCartValue: 3000,
      customerSegment: 'All Customers', usageLimitTotal: 40, usageLimitPerCustomer: 1, startDate: null, endDate: null,
      status: 'Active', usageCount: 17, totalSavingsAwarded: null,
    };
    const page = { data: [coupon], total: 1, page: 1, pageSize: 25, summary: { ...summary, totalRedemptions: 17 } };
    fixture.detectChanges();
    tick();
    http.expectOne(request => request.url === url).flush(page);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Free Bag');
    expect(text).not.toMatch(/redemption|17/i);

    component.formCoupon = { ...coupon };
    component.saveCoupon();
    const request = http.expectOne(url + '/bag');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(jasmine.objectContaining({ code: 'FREEBAG', discountType: 'free_bag', discountValue: 0, usageLimitTotal: 40 }));
    request.flush(null);
    tick();
    http.expectOne(request => request.url === url).flush(page);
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
