import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { BehaviorSubject, Subject } from 'rxjs';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { AuthenticationService } from '@core/auth/auth.service';
import { OrderEventsService } from '@core/services/order-events.service';
import { OrdersListComponent } from './orders-list.component';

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
    const page={items:[row],total:1,totalOrders:1,page:1,pageSize:10,received:1,active:0,completed:0};
    http.expectOne(r=>r.url==='/api/PortalOrders').flush(page);fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.cat-main-card')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('AL-261218-0001');
    tick(3000);http.expectNone(r=>r.url==='/api/PortalOrders');
    fixture.componentInstance.searchTerm='Real';fixture.componentInstance.onSearchChange();
    http.expectOne(r=>r.url==='/api/PortalOrders'&&r.params.get('search')==='Real').flush(page);
    events.next();http.expectOne(r=>r.url==='/api/PortalOrders'&&r.params.get('search')==='Real').flush({...page,items:[{...row,totalAmount:5000}]});fixture.detectChanges();
    expect(fixture.componentInstance.searchTerm).toBe('Real');expect(fixture.componentInstance.orders[0].totalAmount).toBe(5000);
    fixture.componentInstance.updateStatus(fixture.componentInstance.orders[0], 'Accepted');
    http.expectOne('/api/Order/confirmOrder/internal-guid').flush({ orderStatus: 2 });
    const acceptedPage = {...page, received: 0, accepted: 1, items: [{...row, status: 'Accepted'}]};
    http.expectOne(r=>r.url==='/api/PortalOrders'&&r.params.get('status')==='Accepted'&&r.params.get('search')==='Real')
      .flush(acceptedPage);
    fixture.componentInstance.catalogQuery = '000123';
    fixture.componentInstance.findOrderProducts();
    http.expectOne(r=>r.url==='/api/Storefront/Products'&&r.params.get('barcode')==='000123'&&!r.params.has('q'))
      .flush({ data: [{ id: 'product-2', title: 'Bread', price: 120 }] });
    expect(fixture.componentInstance.searchedBarcode).toBe('000123');
    fixture.componentInstance.lineOrderId = row.id;
    fixture.componentInstance.lineDraft = [
      { lineId: 'existing-line', productId: 'product-1', quantity: 2, name: 'Milk', unitPrice: 100 },
      { lineId: null, productId: 'product-2', quantity: 1, name: 'Bread', unitPrice: 120 },
    ];
    expect(fixture.componentInstance.lineTotal).toBe(320);
    fixture.componentInstance.saveLiveOrderLines({ close() {} });
    const edit = http.expectOne('/api/PortalOrders/internal-guid/lines');
    expect(edit.request.method).toBe('PUT');
    expect(edit.request.body).toEqual([
      { lineId: 'existing-line', productId: 'product-1', quantity: 2 },
      { lineId: null, productId: 'product-2', quantity: 1 },
    ]);
    edit.flush(null);
    http.expectOne(r=>r.url==='/api/PortalOrders'&&r.params.get('status')==='Accepted').flush(acceptedPage);
    expect(fixture.componentInstance.selectedStatus).toBe('Accepted');
    expect(fixture.componentInstance.showOrderActions('Received')).toBeFalse();
    expect(fixture.componentInstance.showOrderActions('Accepted')).toBeTrue();
    expect(fixture.componentInstance.statusCounts.accepted).toBe(1);
    fixture.destroy();http.verify();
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
    const page = { items: [acceptedRow], total: 1, totalOrders: 1, page: 1, pageSize: 10, received: 0, active: 1, completed: 0 };
    http.expectOne(r => r.url === '/api/PortalOrders').flush(page);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.loadRiders();
    http.expectOne('/api/Rider/GetAllRiders').flush([
      { id: 'rider-online', name: 'Burhan', phoneNumber: '03147439735', email: 'burhanamjad944@gmail.com', isOnline: true, isActive: true },
      { id: 'rider-offline', name: 'Offline Rider', phoneNumber: '03000000000', email: 'off@example.com', isOnline: false, isActive: true },
    ]);

    expect(component.getRiderCounts().all).toBe(2);
    expect(component.getRiderCounts().available).toBe(1);
    expect(component.getFilteredRiders().map(r => r.name)).toEqual(['Burhan']);

    const order = component.orders[0];
    component.assignRider(order, component.riders[0]);
    const assignReq = http.expectOne('/api/Order/AssignOrderToRider/order-guid-1/rider-online');
    expect(assignReq.request.method).toBe('GET');
    assignReq.flush({ message: 'Order assigned successfully' });

    const assignedRow = {
      ...acceptedRow,
      status: 'AssignedToRider',
      riderId: 'rider-online',
      riderName: 'Burhan',
      riderPhone: '03147439735',
      riderEmail: 'burhanamjad944@gmail.com',
    };
    http.expectOne(r => r.url === '/api/PortalOrders' && r.params.get('status') === 'AssignedToRider')
      .flush({ ...page, items: [assignedRow], dispatched: 1 });
    fixture.detectChanges();
    expect(component.selectedStatus).toBe('AssignedToRider');
    expect(component.orders[0].assignedRider?.name).toBe('Burhan');
    expect(component.orders[0].status).toBe('Rider assigned');

    component.unassignRider(component.orders[0]);
    const unassignReq = http.expectOne('/api/Order/UnassignRider/order-guid-1');
    expect(unassignReq.request.method).toBe('PATCH');
    unassignReq.flush({ id: 'order-guid-1' });
    http.expectOne(r => r.url === '/api/PortalOrders' && r.params.get('status') === 'Accepted').flush(page);
    fixture.detectChanges();

    expect(component.selectedStatus).toBe('Accepted');
    expect(component.orders[0].assignedRider).toBeUndefined();
    expect(component.orders[0].status).toBe('Accepted');

    component.loadRiders(true);
    expect(component.riders).toEqual([]);
    http.expectOne('/api/Rider/GetAllRiders').flush([
      { id: 'rider-offline', name: 'Offline Rider', phoneNumber: '', isOnline: false, isActive: true },
    ]);
    expect(component.riderFilterTab).toBe('all');
    expect(component.getFilteredRiders().map(rider => rider.id)).toEqual(['rider-offline']);

    fixture.destroy();
    http.verify();
  }));
});
