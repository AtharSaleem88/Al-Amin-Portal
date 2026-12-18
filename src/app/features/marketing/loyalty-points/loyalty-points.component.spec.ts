import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { LoyaltyPointsComponent } from './loyalty-points.component';

describe('LoyaltyPointsComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LoyaltyPointsComponent],
      providers: portalSmokeProviders,
    });
  });

  it('clamps simulator points safely when cart total or redeem value changes', () => {
    const fixture = TestBed.createComponent(LoyaltyPointsComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.simCartTotal = 500;
    component.simPointsToRedeem = 1000;
    component.clampSimPoints();

    expect(component.maxRedeemablePoints).toBe(250);
    expect(component.effectiveSimPoints).toBe(250);
    expect(component.simDiscountAmount).toBe(250);
    expect(component.simFinalPayable).toBe(250);

    component.config.redeemValueInPkr = 0;
    expect(component.maxRedeemablePoints).toBe(0);
    expect(component.effectiveSimPoints).toBe(0);
    component.config.redeemValueInPkr = 1;
  });

  it('filters customers by selected tier and search term', () => {
    const component = TestBed.createComponent(LoyaltyPointsComponent).componentInstance;
    component.setTierTab('Gold VIP Member');
    expect(component.filteredCustomers.length).toBeGreaterThan(0);
    expect(component.filteredCustomers.every(c => c.tier === 'Gold VIP Member')).toBeTrue();

    component.resetFilters();
    expect(component.selectedTier).toBe('all');
  });

  it('opens the adjust points modal with scrollable layout and unclipped close button', fakeAsync(() => {
    const fixture = TestBed.createComponent(LoyaltyPointsComponent);
    fixture.detectChanges();
    tick();

    const adjustBtn = fixture.nativeElement.querySelector('tbody .cat-action-btn') as HTMLButtonElement;
    adjustBtn.click();
    fixture.detectChanges();
    tick();

    const modalWindow = document.querySelector('ngb-modal-window.loyalty-modal-window') as HTMLElement;
    expect(modalWindow).toBeTruthy();
    expect(modalWindow.querySelector('.modal-dialog.modal-dialog-scrollable')).toBeTruthy();
    const header = modalWindow.querySelector('.modal-header') as HTMLElement;
    const closeBtn = modalWindow.querySelector('.modal-header .btn-close') as HTMLElement;
    expect(closeBtn.getBoundingClientRect().right).toBeLessThanOrEqual(header.getBoundingClientRect().right + 1);

    closeBtn.click();
    tick(300);
  }));
});
