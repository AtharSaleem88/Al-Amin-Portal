import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { CustomerWalletsComponent } from './wallets.component';

describe('CustomerWalletsComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CustomerWalletsComponent],
      providers: portalSmokeProviders,
    });
  });

  it('filters wallets by high balance (> 3000) and status', () => {
    const component = TestBed.createComponent(CustomerWalletsComponent).componentInstance;
    component.selectedBalanceRange = 'high';
    expect(component.filteredWallets.every(w => w.currentBalance > 3000)).toBeTrue();

    component.setStatusTab('Active');
    expect(component.filteredWallets.every(w => w.walletStatus === 'Active' && w.currentBalance > 3000)).toBeTrue();

    component.resetFilters();
    expect(component.selectedBalanceRange).toBe('all');
    expect(component.selectedStatus).toBe('all');
  });

  it('opens the wallet statement modal with scrollable layout and unclipped close button', fakeAsync(() => {
    const fixture = TestBed.createComponent(CustomerWalletsComponent);
    fixture.detectChanges();
    tick();

    const statementBtns = fixture.nativeElement.querySelectorAll('tbody .cat-action-btn');
    const statementBtn = statementBtns[1] as HTMLButtonElement;
    statementBtn.click();
    fixture.detectChanges();
    tick();

    const modalWindow = document.querySelector('ngb-modal-window.wallet-modal-window') as HTMLElement;
    expect(modalWindow).toBeTruthy();
    expect(modalWindow.querySelector('.modal-dialog.modal-dialog-scrollable')).toBeTruthy();
    const header = modalWindow.querySelector('.modal-header') as HTMLElement;
    const closeBtn = modalWindow.querySelector('.modal-header .btn-close') as HTMLElement;
    expect(closeBtn.getBoundingClientRect().right).toBeLessThanOrEqual(header.getBoundingClientRect().right + 1);

    closeBtn.click();
    tick(300);
  }));
});
