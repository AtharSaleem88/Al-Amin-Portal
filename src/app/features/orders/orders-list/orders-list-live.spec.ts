import { ApplicationRef } from '@angular/core';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpRequest } from '@angular/common/http';
import { HttpTestingController } from '@angular/common/http/testing';
import { BehaviorSubject, Subject } from 'rxjs';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { AuthenticationService } from '@core/auth/auth.service';
import { OrderEventsService } from '@core/services/order-events.service';
import Swal from 'sweetalert2';
import { OrdersListComponent } from './orders-list.component';

/** Answers the requests that collect every placed order, which run beside each list request. */
function flushPlaced(http: HttpTestingController, received: object[] = [], pending: object[] = [], modified: object[] = []): void {
  const answer = (status: string, items: object[]) => http.expectOne(r => r.url === '/api/orders'
    && r.params.get('pageSize') === '100' && r.params.get('status') === status)
    .flush({ items, total: items.length, page: 1, pageSize: 100, totalOrders: 9, received: received.length, modified: modified.length });
  answer('Received', received);
  answer('Pending', pending);
  if (modified.length) answer('Modified', modified);
}
const listRequest = (key: string, value: string) => (r: HttpRequest<unknown>) =>
  r.url === '/api/orders' && r.params.get('pageSize') === '25' && r.params.get(key) === value;

describe('Original order console with backend orders',()=>{
  it('retains the original layout, public numbers and filters while server events refresh data',fakeAsync(()=>{
    const events=new Subject<void>();const users=new BehaviorSubject({id:'admin',role:'Admin'});
    TestBed.configureTestingModule({imports:[OrdersListComponent],providers:[...portalSmokeProviders,
      {provide:AuthenticationService,useValue:{currentUser$:users.asObservable(),user:users.value}},
      {provide:OrderEventsService,useValue:{changed$:events.asObservable()}}
    ]});
    const fixture=TestBed.createComponent(OrdersListComponent),http=TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    const row={id:'internal-guid',orderNo:'AL-261218-0001',orderDate:new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Karachi' })+'T12:00:00',status:'Received',customerName:'Real customer',totalAmount:4000,deliveryAddress:'Customer address',paymentMethod:'CashOnDelivery',paymentStatus:'UnPaid',items:[]};
    const page={items:[row],total:1,totalOrders:1,page:1,pageSize:25,received:1,active:0,completed:0};
    http.expectOne(r=>r.url==='/api/orders' && r.params.get('pageSize') === '25').flush(page);flushPlaced(http,[row]);fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.cat-main-card')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('AL-261218-0001');
    tick(3000);http.expectNone(r=>r.url==='/api/orders');
    fixture.componentInstance.searchTerm='Real';fixture.componentInstance.onSearchChange();
    http.expectOne(listRequest('search','Real')).flush(page);flushPlaced(http,[row]);
    events.next();http.expectOne(listRequest('search','Real')).flush({...page,items:[{...row,totalAmount:5000}]});flushPlaced(http,[row]);fixture.detectChanges();
    expect(fixture.componentInstance.searchTerm).toBe('Real');expect(fixture.componentInstance.orders[0].totalAmount).toBe(5000);
    const acceptedPage = {...page, received: 0, accepted: 1, items: [{...row, status: 'Accepted'}]};
    expect(fixture.nativeElement.querySelector('button[aria-label="Edit order items"]')).toBeNull();
    fixture.componentInstance.setStatusTab('Received');flushPlaced(http,[row]);
    fixture.detectChanges();
    const editAction = fixture.nativeElement.querySelector('button[aria-label="Edit order items"]') as HTMLButtonElement;
    editAction.click();
    http.expectOne('/api/orders/internal-guid/details').flush({
      ...row, subTotal: 100, totalAmount: 135, deliveryFee: 25,
      items: [{ id: 'existing-line', productId: 'product-1', name: 'Milk', quantity: 1, unitPrice: 100 }],
    });
    expect(fixture.componentInstance.lineTotal).toBe(135);
    fixture.componentInstance.catalogQuery = '000123';
    fixture.componentInstance.findOrderProducts();
    http.expectOne(r=>r.url==='/api/products/search'&&r.params.get('barcode')==='000123'&&r.params.get('partialBarcode')==='true'&&!r.params.has('q'))
      .flush({ data: [{ id: 'product-2', title: 'Bread', price: 120 }] });
    expect(fixture.componentInstance.searchedBarcode).toBe('000123');
    fixture.componentInstance.lineDraft[0].quantity = 2;
    fixture.componentInstance.addOrderProduct(fixture.componentInstance.catalogResults[0]);
    expect(fixture.componentInstance.lineTotal).toBe(355);
    fixture.componentInstance.lineDraft.splice(1, 1);
    expect(fixture.componentInstance.lineTotal).toBe(155);
    fixture.componentInstance.saveLiveOrderLines({ close: () => TestBed.inject(NgbModal).dismissAll() });
    tick();
    const edit = http.expectOne('/api/orders/internal-guid/lines');
    expect(edit.request.method).toBe('PUT');
    expect(edit.request.body).toEqual([
      { lineId: null, productId: 'product-2', quantity: 1 },
    ]);
    edit.flush(null);
    http.expectOne(r=>r.url==='/api/orders'&&r.params.get('status')==='Accepted').flush(acceptedPage);flushPlaced(http);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button[aria-label="Edit order items"]')).toBeNull();
    http.expectNone('/api/orders/internal-guid/confirm');
    expect(fixture.componentInstance.selectedStatus).toBe('Accepted');
    expect(fixture.componentInstance.showOrderActions('Received')).toBeFalse();
    expect(fixture.componentInstance.showOrderActions('Accepted')).toBeTrue();
    expect(fixture.componentInstance.statusCounts.accepted).toBe(1);
    fixture.destroy();http.verify();
  }));

  it('cancels from order details and closes both dialogs before refreshing the list', fakeAsync(() => {
    const users = new BehaviorSubject({ id: 'admin', role: 'Admin' });
    TestBed.configureTestingModule({ imports: [OrdersListComponent], providers: [...portalSmokeProviders,
      { provide: AuthenticationService, useValue: { currentUser$: users.asObservable(), user: users.value } },
      { provide: OrderEventsService, useValue: { changed$: new Subject<void>() } },
    ] });
    const fixture = TestBed.createComponent(OrdersListComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    const row = { id: 'placed-order', orderNo: 'AL-001', status: 'Received', paymentStatus: 'UnPaid', items: [] };
    const page = { items: [row], total: 1, page: 1, pageSize: 25 };
    http.expectOne(r => r.url === '/api/orders' && !r.params.has('status')).flush(page);
    flushPlaced(http);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button[ngbTooltip="Cancel Order"]')).toBeNull();
    const component = fixture.componentInstance;
    const details = jasmine.createSpyObj<NgbModalRef>('details', ['close'], { result: Promise.resolve() });
    const cancellation = jasmine.createSpyObj<NgbModalRef>('cancellation', ['close']);
    const open = spyOn(fixture.debugElement.injector.get(NgbModal), 'open').and.returnValues(details, cancellation);
    component.openOrderModal(component.orders[0], component.orderDetailsTemplate);
    http.expectOne('/api/orders/placed-order/details').flush(row);
    component.openCancelOrderModal(component.orders[0], component.orderDetailsTemplate);
    expect(open).toHaveBeenCalledTimes(2);
    component.confirmOrderCancellation();
    expect(cancellation.close).toHaveBeenCalledTimes(1);
    expect(details.close).toHaveBeenCalledTimes(1);
    http.expectOne(r => r.url === '/api/orders/placed-order/cancel').flush(null);
    http.expectOne(r => r.url === '/api/orders' && r.params.get('status') === 'Cancelled').flush({ ...page, items: [] });
    flushPlaced(http);
    fixture.destroy();
    http.verify();
  }));

  it('loads backend riders and assigns and unassigns a rider via backend APIs', fakeAsync(() => {
    const events = new Subject<void>();
    const users = new BehaviorSubject({ id: 'admin', role: 'Admin' });
    TestBed.configureTestingModule({
      imports: [OrdersListComponent],
      providers: [
        ...portalSmokeProviders,
        { provide: AuthenticationService, useValue: { currentUser$: users.asObservable(), user: users.value } },
        { provide: OrderEventsService, useValue: { changed$: events.asObservable() } },
      ],
    });

    const fixture = TestBed.createComponent(OrdersListComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    const acceptedRow = {
      id: 'order-guid-1',
      orderNo: 'AL-261218-0006',
      orderDate: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Karachi' })+'T12:00:00',
      status: 'Accepted',
      customerName: 'Real customer',
      totalAmount: 4000,
      deliveryAddress: 'Customer address',
      paymentMethod: 'CashOnDelivery',
      paymentStatus: 'UnPaid',
      items: [],
    };
    const page = { items: [acceptedRow], total: 1, totalOrders: 1, page: 1, pageSize: 25, received: 0, active: 1, completed: 0 };
    http.expectOne(r => r.url === '/api/orders' && !r.params.has('status')).flush(page);
    flushPlaced(http);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.loadRiders();
    http.expectOne('/api/riders').flush([
      { id: 'rider-online', name: 'Burhan', phoneNumber: '03147439735', email: 'burhanamjad944@gmail.com', isOnline: true, isActive: true },
      { id: 'rider-offline', name: 'Offline Rider', phoneNumber: '03000000000', email: 'off@example.com', isOnline: false, isActive: true },
    ]);

    expect(component.getRiderCounts().all).toBe(2);
    expect(component.getRiderCounts().available).toBe(1);
    expect(component.getFilteredRiders().map(r => r.name)).toEqual(['Burhan']);

    const order = component.orders[0];
    component.assignRider(order, component.riders[0]);
    const assignReq = http.expectOne('/api/orders/order-guid-1/rider/rider-online');
    expect(assignReq.request.method).toBe('PUT');
    assignReq.flush({ message: 'Order assigned successfully' });

    const assignedRow = {
      ...acceptedRow,
      status: 'AssignedToRider',
      riderId: 'rider-online',
      riderName: 'Burhan',
      riderPhone: '03147439735',
      riderEmail: 'burhanamjad944@gmail.com',
    };
    http.expectOne(r => r.url === '/api/orders' && r.params.get('status') === 'AssignedToRider')
      .flush({ ...page, items: [assignedRow], dispatched: 1 });
    flushPlaced(http);
    fixture.detectChanges();
    expect(component.selectedStatus).toBe('AssignedToRider');
    expect(component.orders[0].assignedRider?.name).toBe('Burhan');
    expect(component.orders[0].status).toBe('Rider assigned');

    component.loadRiders(true);
    expect(component.riders).toEqual([]);
    http.expectOne('/api/riders').flush([
      { id: 'rider-offline', name: 'Offline Rider', phoneNumber: '', isOnline: false, isActive: true },
    ]);
    expect(component.riderFilterTab).toBe('all');
    expect(component.getFilteredRiders().map(rider => rider.id)).toEqual(['rider-offline']);

    fixture.destroy();
    http.verify();
  }));

  describe('order tabs and popups', () => {
    const base = { paymentMethod: 'CashOnDelivery', paymentStatus: 'UnPaid', deliveryAddress: 'Street 1', customerName: 'Customer', items: [] };
    const today = { ...base, id: 'today', orderNo: 'AL-3', orderDate: '2026-12-22T09:00:00', status: 'Received', totalAmount: 115, deliveryFee: 25, discountAmount: 10 };
    const older = { ...base, id: 'older', orderNo: 'AL-1', orderDate: '2026-12-20T09:00:00', status: 'Received', totalAmount: 100 };
    const edited = { ...base, id: 'edited', orderNo: 'AL-2', orderDate: '2026-12-21T09:00:00', status: 'Modified', totalAmount: 100 };
    const olderAccepted = { ...base, id: 'accepted', orderNo: 'AL-0', orderDate: '2026-12-19T09:00:00', status: 'Accepted', totalAmount: 100 };

    function setup() {
      const users = new BehaviorSubject({ id: 'admin', role: 'Admin' });
      TestBed.configureTestingModule({ imports: [OrdersListComponent], providers: [...portalSmokeProviders,
        { provide: AuthenticationService, useValue: { currentUser$: users.asObservable(), user: users.value } },
        { provide: OrderEventsService, useValue: { changed$: new Subject<void>() } },
      ] });
      const fixture = TestBed.createComponent(OrdersListComponent);
      const http = TestBed.inject(HttpTestingController);
      fixture.detectChanges();
      http.expectOne(r => r.url === '/api/orders' && !r.params.has('status'))
        .flush({ items: [today, edited, older, olderAccepted], total: 4, totalOrders: 4, page: 1, pageSize: 25, received: 0 });
      flushPlaced(http, [today], [older, olderAccepted], [edited]);
      fixture.detectChanges();
      return { fixture, http, page: fixture.nativeElement as HTMLElement };
    }
    afterEach(() => { TestBed.inject(NgbModal).dismissAll(); });

    it('lists and counts placed orders from every day, including edited ones', () => {
      const { fixture, http } = setup();
      expect(fixture.componentInstance.statusCounts.received).toBe(3);
      fixture.componentInstance.setStatusTab('Received');
      flushPlaced(http, [today], [older, olderAccepted], [edited]);
      expect(fixture.componentInstance.orders.map(order => order.id)).toEqual(['today', 'edited', 'older']);
      expect(fixture.componentInstance.totalMatching).toBe(3);
      http.verify();
    });

    it('keeps the list when the placed count cannot be loaded', () => {
      const { fixture, http } = setup();
      fixture.componentInstance.setStatusTab('Accepted');
      http.expectOne(listRequest('status', 'Accepted')).flush({ items: [olderAccepted], total: 1, page: 1, pageSize: 25, received: 7 });
      http.expectOne(r => r.params.get('pageSize') === '100').flush(null, { status: 500, statusText: 'Error' });
      expect(fixture.componentInstance.orders.length).toBe(1);
      expect(fixture.componentInstance.statusCounts.received).toBe(7);
      http.verify();
    });

    it('shows charges in the list and offers order actions only outside All Orders', () => {
      const { fixture, http, page } = setup();
      expect(page.textContent).toContain('Delivery fee Rs 25.00');
      expect(page.textContent).toContain('Discount − Rs 10.00');
      const popupButtons = () => {
        const component = fixture.componentInstance;
        component.openOrderModal(component.orders[0], component.orderDetailsTemplate);
        http.expectOne('/api/orders/today/details').flush(today);
        TestBed.inject(ApplicationRef).tick();
        const text = Array.from(Array.from(document.querySelectorAll('ngb-modal-window')).at(-1)!.querySelectorAll('.modal-footer button')).map(b => b.textContent?.trim());
        TestBed.inject(NgbModal).dismissAll();
        return text;
      };
      expect(popupButtons()).toEqual(['Close']);
      fixture.componentInstance.setStatusTab('Received');
      flushPlaced(http, [today]);
      expect(popupButtons()).toEqual(['Accept order', 'Cancel order', 'Close']);
    });

    describe('changing a status', () => {
      const popups = () => TestBed.inject(NgbModal).hasOpenModals();
      const status = (fixture: ReturnType<typeof setup>['fixture'], id = 'today') =>
        fixture.componentInstance.orders.find(order => order.id === id)?.status;
      function openPlaced() {
        const context = setup();
        const component = context.fixture.componentInstance;
        component.setStatusTab('Received');
        flushPlaced(context.http, [today, older]);
        const open = (id: string) => {
          component.openOrderModal(component.orders.find(order => order.id === id)!, component.orderDetailsTemplate);
          context.http.expectOne(`/api/orders/${id}/details`).flush(id === 'today' ? today : older);
        };
        open('today');
        return { ...context, component, open };
      }
      let alerts: jasmine.Spy;
      beforeEach(() => { alerts = spyOn(Swal, 'fire').and.resolveTo(); });

      it('closes the popup and shows the new status before the backend answers', fakeAsync(() => {
        const { fixture, http, component } = openPlaced();
        component.updateStatus(component.orders[0], 'Accepted');
        tick();
        expect(popups()).toBeFalse();
        expect(status(fixture)).toBe('Accepted');

        // A refresh that still carries the old status does not bring it back.
        component.workflowService.refresh();
        flushPlaced(http, [today, older]);
        expect(status(fixture)).toBe('Accepted');

        http.expectOne('/api/orders/today/confirm').flush({});
        expect(component.selectedStatus).not.toBe('Received');
        expect(status(fixture)).toBe('Accepted');
        expect(alerts).not.toHaveBeenCalled();
      }));

      it('puts the old status back and says why when the backend refuses', fakeAsync(() => {
        const { fixture, http, component } = openPlaced();
        component.updateStatus(component.orders[0], 'Accepted');
        tick();
        http.expectOne('/api/orders/today/confirm').flush({ message: 'Only new orders can be accepted.' }, { status: 400, statusText: 'Bad Request' });
        expect(status(fixture)).toBe('Placed');
        expect(component.selectedStatus).toBe('Received');
        expect(component.isChanging(component.orders[0])).toBeFalse();
        expect(alerts).toHaveBeenCalledOnceWith(jasmine.objectContaining({ title: 'Order #AL-3 was not accepted', text: 'Only new orders can be accepted.' }));
        flushPlaced(http, [today, older]);
        http.verify();
      }));

      it('lets staff work on the next order, and keeps them there, while the first is saving', fakeAsync(() => {
        const { fixture, http, component, open } = openPlaced();
        component.updateStatus(component.orders[0], 'Accepted');
        component.updateStatus(component.orders[0], 'Accepted');
        tick();
        open('older');
        http.expectOne('/api/orders/today/confirm').flush({});
        expect(popups()).toBeTrue();
        expect(component.selectedStatus).toBe('Received');
        component.updateStatus(component.orders.find(order => order.id === 'older')!, 'Accepted');
        expect(status(fixture, 'older')).toBe('Accepted');
        http.expectOne('/api/orders/older/confirm');
        tick();
      }));

      it('saves the change even when staff leave the page at once', fakeAsync(() => {
        const { fixture, http, component } = openPlaced();
        component.updateStatus(component.orders[0], 'Accepted');
        tick();
        fixture.destroy();
        const save = http.expectOne('/api/orders/today/confirm');
        expect(save.cancelled).toBeFalse();
        save.flush({ message: 'Already cancelled.' }, { status: 400, statusText: 'Bad Request' });
        expect(alerts).toHaveBeenCalledOnceWith(jasmine.objectContaining({ text: 'Already cancelled.' }));
      }));

      describe('with a rider', () => {
        const assigned = { ...today, discountAmount: 0, status: 'AssignedToRider', riderId: 'r1', riderName: 'First', riderPhone: '1' };
        const button = (label: string) => Array.from(document.querySelectorAll<HTMLButtonElement>('ngb-modal-window button'))
          .filter(item => item.textContent?.trim() === label).at(-1)!;
        const settle = () => { TestBed.inject(ApplicationRef).tick(); tick(); };
        function openAssigned() {
          const context = setup();
          const component = context.fixture.componentInstance;
          component.setStatusTab('AssignedToRider');
          context.http.expectOne(listRequest('status', 'AssignedToRider')).flush({ items: [assigned], total: 1, page: 1, pageSize: 25 });
          flushPlaced(context.http);
          component.openOrderModal(component.orders[0], component.orderDetailsTemplate);
          context.http.expectOne('/api/orders/today/details').flush(assigned);
          settle();
          return { ...context, component };
        }

        it('reassigns in one request and closes both popups at once', fakeAsync(() => {
          const { http, component } = openAssigned();
          const labels = Array.from(document.querySelectorAll('ngb-modal-window .modal-footer button')).map(item => item.textContent?.trim());
          expect(labels).toEqual(['Complete order', 'Reassign rider', 'Close']);
          button('Reassign rider').click();
          http.expectOne('/api/riders').flush([{ id: 'r2', name: 'Second', phoneNumber: '2', isOnline: true, isActive: true }]);
          settle();
          button('Reassign').click();
          tick();
          expect(popups()).toBeFalse();
          expect(component.orders[0].assignedRider?.name).toBe('Second');
          http.expectOne('/api/orders/today/rider/r2').flush({ message: 'Rider is offline' }, { status: 400, statusText: 'Bad Request' });
          expect(component.orders[0].assignedRider?.name).toBe('First');
          expect(alerts).toHaveBeenCalledTimes(1);
        }));

        it('completes after one confirmation, and puts the status back when refused', fakeAsync(() => {
          const { http, component } = openAssigned();
          button('Complete order').click();
          settle();
          const popup = Array.from(document.querySelectorAll('ngb-modal-window')).at(-1)!;
          expect(popup.textContent).toContain('marked delivered and paid');
          expect(popup.querySelector('input')).toBeNull();
          http.expectNone('/api/orders/today/complete');
          button('Complete order').click();
          tick();
          expect(popups()).toBeFalse();
          expect(component.orders[0].status).toBe('Delivered');
          http.expectOne('/api/orders/today/complete').flush({ message: 'Changed.' }, { status: 409, statusText: 'Conflict' });
          expect(component.orders[0].status).toBe('Rider assigned');
          expect(alerts).toHaveBeenCalledOnceWith(jasmine.objectContaining({ text: 'Changed.' }));

          component.openCompleteOrderModal(component.orders[0], component.orderDetailsTemplate);
          component.confirmOrderCompletion({ close: () => TestBed.inject(NgbModal).dismissAll() });
          tick();
          http.expectOne('/api/orders/today/complete').flush({ orderId: 'today' });
          expect(component.selectedStatus).toBe('Completed');
        }));
      });

      it('brings the edited items back when they could not be saved', fakeAsync(() => {
        const { fixture, http, component, page } = openPlaced();
        TestBed.inject(NgbModal).dismissAll();
        tick();
        fixture.detectChanges();
        (page.querySelector('button[aria-label="Edit order items"]') as HTMLButtonElement).click();
        http.expectOne('/api/orders/today/details').flush({ ...today, discountAmount: 0,
          items: [{ id: 'line', productId: 'milk', name: 'Milk', quantity: 1, unitPrice: 100 }] });
        TestBed.inject(ApplicationRef).tick(); tick();
        component.lineDraft[0].quantity = 3;
        const popup = () => Array.from(document.querySelectorAll('ngb-modal-window')).at(-1) as HTMLElement;
        (popup().querySelector('.modal-footer .btn-primary') as HTMLButtonElement).click();
        tick();
        expect(popups()).toBeFalse();
        expect(component.orders.find(order => order.id === 'today')?.totalAmount).toBe(325);
        http.expectOne('/api/orders/today/lines').flush({ message: 'The order lines have changed.' }, { status: 409, statusText: 'Conflict' });
        TestBed.inject(ApplicationRef).tick(); tick();
        expect(status(fixture)).toBe('Placed');
        expect(popup().querySelector('.alert-danger')?.textContent).toContain('The order lines have changed.');
        expect(component.lineDraft[0].quantity).toBe(3);
      }));
    });

    it('finds products while a barcode is typed or scanned in the edit popup', fakeAsync(() => {
      const { fixture, http, page } = setup();
      fixture.componentInstance.setStatusTab('Received');
      flushPlaced(http, [today]);
      fixture.detectChanges();
      (page.querySelector('button[aria-label="Edit order items"]') as HTMLButtonElement).click();
      http.expectOne('/api/orders/today/details').flush({ ...today, discountAmount: 0,
        items: [{ id: 'line', productId: 'milk', name: 'Milk', quantity: 1, unitPrice: 100 }] });
      const refresh = () => { TestBed.inject(ApplicationRef).tick(); tick(); };
      refresh();
      const popup = Array.from(document.querySelectorAll('ngb-modal-window')).at(-1) as HTMLElement;
      const input = popup.querySelector('#order-product-search') as HTMLInputElement;
      const type = (value: string) => { input.value = value; input.dispatchEvent(new Event('input')); };
      const searches = () => http.match(r => r.url === '/api/products/search');
      const product = (title: string) => ({ data: [{ id: title, title, price: 10 }] });
      expect(popup.querySelector('form button')).toBeNull();

      // Typing waits for a pause, then searches once.
      type('8'); tick(100); type('89'); tick(299);
      expect(searches().length).toBe(0);
      tick(1);
      const [slow] = searches();
      expect(slow.request.params.get('barcode')).toBe('89');

      // A scan ends with Enter: one search, and the slower one is dropped.
      type('8961'); type('8961001');
      input.form!.dispatchEvent(new Event('submit', { cancelable: true }));
      expect(slow.cancelled).toBeTrue();
      const scans = searches();
      expect(scans.map(r => r.request.params.get('barcode'))).toEqual(['8961001']);
      scans[0].flush(product('Scanned'));
      input.form!.dispatchEvent(new Event('submit', { cancelable: true }));
      tick(300);
      expect(searches().length).toBe(0);
      refresh();
      expect(popup.querySelector('.list-group')?.textContent).toContain('Scanned');
      expect(document.body.contains(popup)).toBeTrue();
      http.expectNone('/api/orders/today/lines');

      // Adding shows the product first in the items, marks it, and says so. Adding again raises the quantity.
      const add = () => { (popup.querySelector('.list-group button') as HTMLButtonElement).click(); refresh(); };
      const rows = () => Array.from(popup.querySelectorAll('tbody tr'));
      add();
      expect(rows().length).toBe(2);
      expect(rows()[0].textContent).toContain('Scanned');
      expect(rows().map(row => row.classList.contains('table-success'))).toEqual([true, false]);
      expect(popup.querySelector('.alert-success')?.textContent).toContain('added to this order');
      expect(popup.querySelector('.list-group .badge')?.textContent).toBe('1 in order');
      add();
      expect(rows().length).toBe(2);
      expect(popup.querySelector('.alert-success')?.textContent).toContain('Its quantity is now 2');
      expect(popup.querySelector('.list-group .badge')?.textContent).toBe('2 in order');
      expect(popup.querySelector('.order-view-totals')?.textContent).toContain('Rs 120.00');
      (rows()[0].querySelector('button') as HTMLButtonElement).click(); refresh();
      expect(popup.querySelector('.alert-success')).toBeNull();
      expect(popup.querySelector('.list-group .badge')).toBeNull();

      // A failed search can be retried with Enter, and clearing the field clears the results.
      type('7'); tick(300);
      searches()[0].flush(null, { status: 500, statusText: 'Error' });
      refresh();
      expect(popup.querySelector('[role="alert"]')).not.toBeNull();
      input.form!.dispatchEvent(new Event('submit', { cancelable: true }));
      searches()[0].flush(product('Retried'));
      type(''); tick(300); refresh();
      expect(searches().length).toBe(0);
      expect(popup.querySelector('.list-group')).toBeNull();
      expect(popup.textContent).not.toContain('Searching products');
    }));

    it('edits a discounted order, keeping the discount and never going below zero', () => {
      const { fixture, http, page } = setup();
      fixture.componentInstance.setStatusTab('Received');
      flushPlaced(http, [today]);
      fixture.detectChanges();
      (page.querySelector('button[aria-label="Edit order items"]') as HTMLButtonElement).click();
      http.expectOne('/api/orders/today/details').flush({ ...today, subTotal: 100,
        items: [{ id: 'line', productId: 'milk', name: 'Milk', quantity: 1, unitPrice: 100 }] });
      TestBed.inject(ApplicationRef).tick();
      const popup = Array.from(document.querySelectorAll('ngb-modal-window')).at(-1) as HTMLElement;
      const totals = popup.querySelector('.order-view-totals')?.textContent?.replace(/\s+/g, ' ');
      expect(totals).toContain('SubtotalRs 100.00');
      expect(totals).toContain('Delivery feeRs 25.00');
      expect(totals).toContain('Discount− Rs 10.00');
      expect(totals).toContain('TotalRs 115.00');
      const component = fixture.componentInstance;
      component.lineDraft[0].unitPrice = 1;
      component.lineCharges.discount = 500;
      expect(component.lineTotal).toBe(0);
      component.lineDraft[0].unitPrice = 100;
      component.lineCharges.discount = 10;
      component.addOrderProduct({ id: 'bread', title: 'Bread', productCode: 'B', price: 50 });
      TestBed.inject(ApplicationRef).tick();
      const updated = popup.querySelector('.order-view-totals')?.textContent?.replace(/\s+/g, ' ');
      expect(updated).toContain('SubtotalRs 150.00');
      expect(updated).toContain('Discount− Rs 10.00');
      expect(updated).toContain('TotalRs 165.00');
      popup.querySelector<HTMLButtonElement>('.modal-footer .btn-primary')!.click();
      expect(http.expectOne('/api/orders/today/lines').request.body).toEqual([
        { lineId: null, productId: 'bread', quantity: 1 }, { lineId: 'line', productId: 'milk', quantity: 1 }]);
      expect(component.orders.find(order => order.id === 'today')?.totalAmount).toBe(165);
    });
  });
});
