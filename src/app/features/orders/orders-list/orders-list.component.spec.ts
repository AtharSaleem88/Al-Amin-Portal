import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';

import { OrdersList } from './orders-list.component';

describe('OrdersList', () => {
  let component: OrdersList;
  let fixture: ComponentFixture<OrdersList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [OrdersList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OrdersList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('opens the order details modal with scrollable layout and unclipped close button', fakeAsync(() => {
    const viewBtn = fixture.nativeElement.querySelector('tbody .cat-action-btn') as HTMLButtonElement;
    viewBtn.click();
    fixture.detectChanges();
    tick();

    const modalWindow = document.querySelector('ngb-modal-window.orders-modal-window') as HTMLElement;
    expect(modalWindow).toBeTruthy();
    expect(modalWindow.querySelector('.modal-dialog.modal-dialog-scrollable')).toBeTruthy();
    const header = modalWindow.querySelector('.modal-header') as HTMLElement;
    const closeBtn = modalWindow.querySelector('.modal-header .btn-close') as HTMLElement;
    expect(closeBtn.getBoundingClientRect().right).toBeLessThanOrEqual(header.getBoundingClientRect().right + 1);

    closeBtn.click();
    tick(300);
  }));
});
