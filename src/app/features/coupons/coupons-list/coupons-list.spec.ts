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

  it('normalizes cleared optional numeric fields to null and resets free-delivery discount values', fakeAsync(() => {
    const component = TestBed.createComponent(CouponsList).componentInstance;
    component.formCoupon = {
      code: 'save20', discountType: 'percentage', discountValue: 20,
      maxDiscountCap: '' as unknown as null, minCartValue: 500,
      customerSegment: 'All Customers',
      usageLimitTotal: '' as unknown as null, usageLimitPerCustomer: '' as unknown as null,
      startDate: '2026-12-18', endDate: '2027-01-17',
    };

    component.saveCoupon();
    const request = http.expectOne(url);
    expect(request.request.body).toEqual({
      code: 'SAVE20', discountType: 'percentage', discountValue: 20, maxDiscountCap: null, minCartValue: 500,
      customerSegment: 'All Customers', usageLimitTotal: null, usageLimitPerCustomer: null,
      startDate: '2026-12-18', endDate: '2027-01-17',
    });
    request.flush({ id: '1', ...request.request.body, status: 'Active', usageCount: 0, totalSavingsAwarded: 0 });
    tick();
    http.expectOne(req => req.url === url && req.params.get('page') === '1')
      .flush({ data: [], total: 0, page: 1, pageSize: 8, summary });

    component.onDiscountTypeChange('free_delivery');
    expect(component.formCoupon.discountValue).toBe(0);
    expect(component.formCoupon.maxDiscountCap).toBeNull();

    component.onDiscountTypeChange('percentage');
    expect(component.formCoupon.discountValue).toBe(15);
  }));

  it('opens the create coupon modal with scrollable layout and unclipped close button and footer', fakeAsync(() => {
    const fixture = TestBed.createComponent(CouponsList);
    fixture.detectChanges();
    tick();
    http.expectOne(request => request.url === url && request.params.get('page') === '1')
      .flush({ data: [], total: 0, page: 1, pageSize: 8, summary });

    const createButton = Array.from(fixture.nativeElement.querySelectorAll('button'))
      .find(btn => (btn as HTMLButtonElement).textContent?.includes('Create Customer Coupon')) as HTMLButtonElement;
    createButton.click();
    fixture.detectChanges();
    tick();

    const modalWindow = document.querySelector('ngb-modal-window.coupon-modal-window') as HTMLElement;
    expect(modalWindow).toBeTruthy();
    const dialog = modalWindow.querySelector('.modal-dialog.modal-dialog-scrollable') as HTMLElement;
    expect(dialog).toBeTruthy();
    const header = modalWindow.querySelector('.modal-header') as HTMLElement;
    const closeBtn = modalWindow.querySelector('.modal-header .btn-close') as HTMLElement;
    const footer = modalWindow.querySelector('.modal-footer') as HTMLElement;
    expect(closeBtn.getBoundingClientRect().right).toBeLessThanOrEqual(header.getBoundingClientRect().right + 1);
    expect(footer.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight + 1);

    closeBtn.click();
    tick(300);
  }));
});
