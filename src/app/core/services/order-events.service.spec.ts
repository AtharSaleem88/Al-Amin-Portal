import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { AuthenticationService } from '@core/auth/auth.service';
import { APP_CONFIG } from '@core/config/runtime-config';
import { OrderEventsService } from './order-events.service';

describe('Order events', () => {
  it('refreshes even when the event stream is buffered', fakeAsync(() => {
    const users = new BehaviorSubject<unknown>({ id: 'admin' });
    spyOn(window, 'fetch').and.returnValue(new Promise<Response>(() => {}));
    TestBed.configureTestingModule({ providers: [
      { provide: AuthenticationService, useValue: { currentUser$: users.asObservable(), session: 'test-token' } },
      { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api' } },
    ] });
    let updates = 0;
    TestBed.inject(OrderEventsService).changed$.subscribe(() => updates++);
    tick(20000);
    expect(updates).toBe(1);
    users.next(null);
    tick(20000);
    expect(updates).toBe(1);
  }));
  it('refreshes on server messages and aborts the authenticated stream on sign-out', async () => {
    const users = new BehaviorSubject<unknown>(null);
    let writer!: ReadableStreamDefaultController<Uint8Array>;
    const stream = new ReadableStream<Uint8Array>({start(controller){writer=controller;}});
    const fetchStream = spyOn(window,'fetch').and.resolveTo(new Response(stream));
    TestBed.configureTestingModule({providers:[
      {provide:AuthenticationService,useValue:{currentUser$:users.asObservable(),session:'test-token'}},
      {provide:APP_CONFIG,useValue:{apiBaseUrl:'/api'}}
    ]});
    const events=TestBed.inject(OrderEventsService);let updates=0;events.changed$.subscribe(()=>updates++);
    users.next({id:'admin'});
    await new Promise(resolve=>setTimeout(resolve,0));
    writer.enqueue(new TextEncoder().encode('data: ready\n\n'));
    await new Promise(resolve=>setTimeout(resolve,0));expect(updates).toBe(1);
    writer.enqueue(new TextEncoder().encode('data: changed\n\n'));
    await new Promise(resolve=>setTimeout(resolve,0));expect(updates).toBe(2);
    expect(fetchStream.calls.first().args[0]).toBe('/api/orders/events');
    expect((fetchStream.calls.first().args[1]?.headers as Record<string,string>)['Authorization']).toBe('Bearer test-token');
    users.next(null);expect(fetchStream.calls.first().args[1]?.signal?.aborted).toBeTrue();
    writer.close();TestBed.resetTestingModule();
  });
});
