import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BehaviorSubject, Subject } from 'rxjs';
import { OrderEventsService } from './order-events.service';
import { ToastrService } from 'ngx-toastr';
import { AuthenticationService } from '@core/auth/auth.service';
import { APP_CONFIG } from '@core/config/runtime-config';
import { OrderNotificationsService } from './order-notifications.service';
import { OrderSoundService } from './order-sound.service';

describe('OrderNotificationsService', () => {
  const user = { id: 'notification-test-user', role: 'Staff' };
  let users: BehaviorSubject<unknown>;
  let http: HttpTestingController;
  let events:Subject<void>;
  const toast = { info: jasmine.createSpy('info') };
  const sound = { play: jasmine.createSpy('play') };
  beforeEach(() => {
    localStorage.removeItem('alamin-order-notifications:' + user.id);
    users = new BehaviorSubject<unknown>(null);
    toast.info.calls.reset();
    sound.play.calls.reset();
    events=new Subject<void>();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), { provide: ToastrService, useValue: toast },
      { provide: OrderSoundService, useValue: sound },
      {provide:OrderEventsService,useValue:{changed$:events.asObservable()}},
      { provide: AuthenticationService, useValue: { currentUser$: users.asObservable() } },
      { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api' } }] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => { TestBed.resetTestingModule(); localStorage.removeItem('alamin-order-notifications:' + user.id); });
  it('polls only while signed in, deduplicates by order, and remembers read orders', fakeAsync(() => {
    const service = TestBed.inject(OrderNotificationsService);
    tick(); http.expectNone('/api/OrderNotifications');
    users.next(user); tick();
    const order = { id: 'order-1', orderNo: '100', total: 3000, placedAt: null, status: 'Accepted' };
    http.expectOne('/api/OrderNotifications').flush([order]);
    expect(service.unread()).toBe(1);
    service.markRead(order.id);
    events.next(); http.expectOne('/api/OrderNotifications').flush([order]);
    expect(service.items().length).toBe(1); expect(service.unread()).toBe(0);
    users.next(null); tick(3000); http.expectNone('/api/OrderNotifications');
    expect(service.items()).toEqual([]);
    users.next(user); tick(); http.expectOne('/api/OrderNotifications').flush([order]);
    expect(service.unread()).toBe(0);
    users.next(null);
  }));
  it('retains notifications after a network error and recovers on the next refresh', fakeAsync(() => {
    const service = TestBed.inject(OrderNotificationsService);
    users.next(user); tick();
    http.expectOne('/api/OrderNotifications').flush([{ id: 'a' }]);
    expect(toast.info).not.toHaveBeenCalled();
    expect(sound.play).not.toHaveBeenCalled();
    events.next(); http.expectOne('/api/OrderNotifications').flush(null, { status: 500, statusText: 'Error' });
    expect(service.items().length).toBe(1); expect(service.unavailable()).toBeTrue();
    events.next(); http.expectOne('/api/OrderNotifications').flush([{ id: 'a' }, { id: 'b' }]);
    expect(service.unavailable()).toBeFalse(); expect(service.unread()).toBe(2);
    expect(toast.info).toHaveBeenCalledTimes(1);
    expect(sound.play).toHaveBeenCalledTimes(1);
    events.next(); http.expectOne('/api/OrderNotifications').flush([{ id: 'a' }, { id: 'b' }]);
    expect(toast.info).toHaveBeenCalledTimes(1);
    expect(sound.play).toHaveBeenCalledTimes(1);
    users.next(null);
  }));
  it('refreshes when returning to the tab without a page reload', fakeAsync(() => {
    const service = TestBed.inject(OrderNotificationsService);
    users.next(user); tick(); http.expectOne('/api/OrderNotifications').flush([]);
    document.dispatchEvent(new Event('visibilitychange'));
    http.expectOne('/api/OrderNotifications').flush([{ id: 'new-order', orderNo: '101' }]);
    expect(service.unread()).toBe(1);
    expect(toast.info).toHaveBeenCalledTimes(1);
    users.next(null);
  }));
});
