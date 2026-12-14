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
});
