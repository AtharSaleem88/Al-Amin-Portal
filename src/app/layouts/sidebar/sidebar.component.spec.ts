import { portalSmokeProviders } from '../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Sidebar } from './sidebar.component';

describe('Sidebar', () => {
  let component: Sidebar;
  let fixture: ComponentFixture<Sidebar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [Sidebar]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Sidebar);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the three Marketing screens under Marketing Hub for admins', () => {
    const adminMenu = component.filterMenuByRole('Admin');
    const marketing = adminMenu.find(item => item.key === 'marketing');

    expect(marketing?.subMenu.map(({ link }: { link: string }) => link)).toEqual([
      '/marketing/push-notifications',
      '/marketing/loyalty-points',
      '/marketing/wallets',
    ]);
    expect(component.filterMenuByRole('Moderator').some(item => item.key === 'marketing')).toBeFalse();
  });
});
