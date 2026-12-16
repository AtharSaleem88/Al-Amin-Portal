import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { PushNotificationsComponent } from './push-notifications.component';

describe('Push Notifications API integration', () => {
  const url = '/api/Notification/Admin';
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [PushNotificationsComponent], providers: portalSmokeProviders });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('uses server totals and the selected history filters', fakeAsync(() => {
    const fixture = TestBed.createComponent(PushNotificationsComponent);
    fixture.detectChanges();
    tick();
    const summary = { all: 7, sent: 5, scheduled: 2, draft: 0, totalSentRecipients: 12 };
    http.expectOne(request => request.url === url && request.params.get('page') === '1')
      .flush({ data: [], total: 7, page: 1, pageSize: 6, summary });
    fixture.componentInstance.setStatusTab('Scheduled');
    tick();
    http.expectOne(request => request.url === url && request.params.get('status') === 'Scheduled')
      .flush({ data: [], total: 2, page: 1, pageSize: 6, summary });
    expect(fixture.componentInstance.total).toBe(2);
    expect(fixture.componentInstance.counts.totalSentRecipients).toBe(12);
  }));

  it('sends an individual campaign with a Pakistan schedule converted to UTC', () => {
    const component = TestBed.createComponent(PushNotificationsComponent).componentInstance;
    component.formTargetType = 'individual';
    component.formTargetCustomerId = 'customer-id';
    component.formTitle = 'Fresh deals';
    component.formMessage = 'See this week’s offers';
    component.formTiming = 'scheduled';
    component.formScheduleDate = '2099-12-12';
    component.formScheduleTime = '10:30';
    component.sendPushNotification();
    const request = http.expectOne(url);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      title: 'Fresh deals', message: 'See this week’s offers', targetType: 'individual', targetSegment: null,
      targetCustomerId: 'customer-id', scheduledAt: '2099-12-12T05:30:00.000Z',
    });
    request.flush({ title: 'Provider unavailable' }, { status: 503, statusText: 'Unavailable' });
    expect(component.formError).toBe('Provider unavailable');
    expect(component.formTitle).toBe('Fresh deals');
  });

  it('shows a clear message when an immediate send has no active customer devices', fakeAsync(() => {
    const component = TestBed.createComponent(PushNotificationsComponent).componentInstance;
    component.formTargetType = 'individual';
    component.formTargetCustomerId = 'customer-id';
    component.formTitle = 'Test';
    component.formMessage = 'Hello';
    component.formTiming = 'immediate';
    component.sendPushNotification();

    const request = http.expectOne(url);
    request.flush({
      id: 'camp-1', title: 'Test', message: 'Hello', targetType: 'individual', targetSegment: null,
      targetCustomerId: 'customer-id', status: 'Failed', scheduledAt: null, sentAt: null,
      createdAt: '2026-12-15T11:00:00Z', recipientsCount: 0, deliveredCount: null, acceptedCount: 0,
    });
    tick();
    http.expectOne(r => r.url === url && r.params.get('page') === '1')
      .flush({ data: [], total: 0, page: 1, pageSize: 6, summary: { all: 0, sent: 0, scheduled: 0, draft: 0, totalSentRecipients: 0 } });

    expect(component.formError).toBe('No active customer app devices were found for this audience.');
  }));

  it('searches and selects an individual customer inside a single dropdown input', fakeAsync(() => {
    const fixture = TestBed.createComponent(PushNotificationsComponent);
    const component = fixture.componentInstance;
    component.setAudience('individual');
    tick();
    http.expectOne(r => r.url === `${url}/Recipients` && r.params.get('search') === '')
      .flush({ data: [] });

    component.searchRecipients('0332');
    tick(250);
    http.expectOne(r => r.url === `${url}/Recipients` && r.params.get('search') === '0332')
      .flush({ data: [{ id: 'cust-1', name: 'Zain', phone: '03325845455', email: 'zain@example.com' }] });

    expect(component.customerDropdownOpen).toBeTrue();
    component.selectCustomer(component.filteredCustomersList[0]);
    http.expectOne(r => r.url === `${url}/Estimate`).flush({ count: 2 });

    expect(component.formTargetCustomerId).toBe('cust-1');
    expect(component.formCustomerSearch).toBe('Zain · 03325845455');
    expect(component.customerDropdownOpen).toBeFalse();
    expect(component.estimatedRecipientsCount).toBe(2);
  }));
});
