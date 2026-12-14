import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { CustomerList } from './customer-list.component';

describe('CustomerList', () => {
  let component: CustomerList;
  let fixture: ComponentFixture<CustomerList>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [CustomerList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CustomerList);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    http.match(request => request.params.get('pageSize') === '1').forEach(request => {
      request.flush({ data: [], total: 0, page: 1, pageSize: 1 });
    });
    http.verify();
  });

  it('reads the directory and reloads with the selected segment and page', () => {
    const customer = {
      id: 'customer-1', name: 'Sample Customer', phone: '03000000000', email: '',
      totalOrders: 2, totalSpent: 100, firstOrderDate: null, lastOrderDate: null,
      deliveryAddress: 'Sample address', recentOrders: [],
    };
    const initial = http.expectOne(request => request.url === '/api/Customer/Directory' &&
      request.params.get('segment') === 'all' && request.params.get('pageSize') === '8');
    initial.flush({ data: [customer], total: 30, page: 1, pageSize: 8 });
    component.toggleRowExpansion(customer.id);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Sample address');

    component.setSegmentFilter('Repeat Buyers');
    const segment = http.expectOne(request => request.params.get('segment') === 'Repeat Buyers' &&
      request.params.get('pageSize') === '8');
    segment.flush({ data: [customer], total: 12, page: 1, pageSize: 8 });

    component.changePage(2);
    const nextPage = http.expectOne(request => request.params.get('segment') === 'Repeat Buyers' &&
      request.params.get('page') === '2');
    nextPage.flush({ data: [customer], total: 12, page: 2, pageSize: 8 });
    expect(component.total).toBe(12);
    expect(component.expandedRowMap[customer.id]).toBeUndefined();
  });
});
